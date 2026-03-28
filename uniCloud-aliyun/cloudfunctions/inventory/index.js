'use strict';

const db = uniCloud.database();
const collection = db.collection('inventory');

exports.main = async (event, context) => {
  const { action } = event;
  
  try {
    switch (action) {
      case 'list':
        return await getInventoryList(event);
      case 'warehouses':
        return await listWarehouses(event);
      case 'add':
        return await addInventoryItem(event);
      case 'update':
        return await updateInventoryItem(event);
      case 'delete':
        return await deleteInventoryItem(event);
      case 'batchUpdate':
        return await batchUpdateInventory(event);
      case 'batchInsert':
        return await batchInsertInventory(event);
      case 'batchSave':
        return await batchSaveInventory(event);
      case 'clearAll':
        return await clearAllInventory();
      case 'updateStock':
        return await updateStock(event);
      case 'getByMaterialCode':
        return await getInventoryByMaterialCode(event);
      case 'cleanDuplicates':
        return await cleanDuplicateInventory(event);
      case 'analyzeDuplicates':
        return await analyzeDuplicateInventory(event);
      case 'cleanupUnusedFields':
        return await cleanupUnusedInventoryFields(event);
      case 'backfillCompany':
        return await backfillCompany(event);
      case 'parseInventoryExcel':
        return await parseInventoryExcel(event);
      default:
        return {
          code: 400,
          message: '不支持的操作类型',
          data: null
        };
    }
  } catch (error) {
    console.error('云函数执行错误:', error);
    return {
      code: 500,
      message: '服务器内部错误',
      data: null,
      error: error.message
    };
  }
}

// 分析重复数据
async function analyzeDuplicateInventory(event) {
  try {
    // 获取所有库存数据
    const allData = await collection.get();
    const inventoryList = allData.data;
    
    // 分析重复数据
    const combinations = {};
    const duplicateGroups = {};
    
    inventoryList.forEach((item, index) => {
      const key = `${item.material_code}_${item.warehouse}`;
      if (!combinations[key]) {
        combinations[key] = [];
      }
      combinations[key].push({...item, originalIndex: index});
    });

    // 找出重复的组合
    Object.keys(combinations).forEach(key => {
      if (combinations[key].length > 1) {
        duplicateGroups[key] = combinations[key];
      }
    });

    const duplicateCount = Object.keys(duplicateGroups).length;
    const duplicateRecords = Object.values(duplicateGroups).reduce((sum, group) => sum + group.length, 0);
    const redundantRecords = duplicateRecords - duplicateCount; // 多余的记录数

    return {
      code: 200,
      message: '重复数据分析完成',
      data: {
        totalRecords: inventoryList.length,
        duplicateGroups: duplicateCount,
        duplicateRecords: duplicateRecords,
        redundantRecords: redundantRecords,
        duplicateDetails: duplicateGroups
      }
    };
  } catch (error) {
    console.error('分析重复数据失败:', error);
    return {
      code: 500,
      message: '分析重复数据失败: ' + error.message,
      data: null
    };
  }
}

// 清理重复数据
async function cleanDuplicateInventory(event) {
  const { dryRun = true } = event; // 默认为试运行模式
  
  try {
    // 获取所有库存数据
    const allData = await collection.get();
    const inventoryList = allData.data;
    
    // 分析重复数据
    const combinations = {};
    const toDelete = [];
    
    inventoryList.forEach(item => {
      const key = `${item.material_code}_${item.warehouse}`;
      if (!combinations[key]) {
        combinations[key] = [];
      }
      combinations[key].push(item);
    });

    // 找出需要删除的记录（保留最新的，删除其他的）
    Object.keys(combinations).forEach(key => {
      const group = combinations[key];
      if (group.length > 1) {
        // 按更新时间排序，保留最新的
        group.sort((a, b) => (b.update_time || 0) - (a.update_time || 0));
        // 除了第一个（最新的），其他都要删除
        toDelete.push(...group.slice(1));
      }
    });

    if (dryRun) {
      // 试运行模式，只返回分析结果
      return {
        code: 200,
        message: '试运行完成，未实际删除数据',
        data: {
          totalRecords: inventoryList.length,
          duplicateGroups: Object.keys(combinations).filter(key => combinations[key].length > 1).length,
          recordsToDelete: toDelete.length,
          expectedFinalCount: inventoryList.length - toDelete.length,
          toDeleteDetails: toDelete.map(item => ({
            id: item._id,
            material_code: item.material_code,
            warehouse: item.warehouse,
            quantity: item.quantity,
            update_time: item.update_time
          }))
        }
      };
    } else {
      // 实际删除模式
      let deletedCount = 0;
      const errors = [];
      
      for (const item of toDelete) {
        try {
          await collection.doc(item._id).remove();
          deletedCount++;
        } catch (error) {
          errors.push({
            id: item._id,
            error: error.message
          });
        }
      }
      
      return {
        code: 200,
        message: '重复数据清理完成',
        data: {
          totalRecords: inventoryList.length,
          recordsToDelete: toDelete.length,
          deletedCount: deletedCount,
          failedCount: toDelete.length - deletedCount,
          finalCount: inventoryList.length - deletedCount,
          errors: errors
        }
      };
    }
  } catch (error) {
    console.error('清理重复数据失败:', error);
    return {
      code: 500,
      message: '清理重复数据失败: ' + error.message,
      data: null
    };
  }
};

// 获取库存列表
async function getInventoryList(event) {
  const { pageSize = 10, page = 1, pageNum = 1, warehouse, keyword, getAllData = false, company, department, role } = event;
  const currentPage = page || pageNum; // 兼容两种参数名
  
  let query = collection;
  const roleLower = role != null ? String(role).trim().toLowerCase() : '';
  const isDebugger = roleLower === 'debugger';
  const hiddenMaterialNamesForDebugger = ['通信光缆', '光分配架', '光缆交接箱'];
  
  const where = {};
  if (warehouse) {
    if (Array.isArray(warehouse)) {
      const list = warehouse.filter(item => !!item);
      if (list.length > 0) {
        where.warehouse = db.command.in(list);
      }
    } else if (typeof warehouse === 'object') {
      const values = Object.values(warehouse).filter(v => !!v && typeof v === 'string');
      if (values.length > 0) {
        where.warehouse = values.length === 1 ? values[0] : db.command.in(values);
      }
    } else {
      where.warehouse = warehouse;
    }
  }
  if (company) {
    where.company = company;
  }
  if (department) {
    where.department = department;
  }
  if (keyword) {
    where.$or = [
      { material_code: new RegExp(keyword, 'i') },
      { warehouse: new RegExp(keyword, 'i') }
    ];
  }
  if (isDebugger) {
    const materialCategoryCollection = db.collection('material_category');
    const hiddenCodeRes = await materialCategoryCollection.where({
      name: db.command.in(hiddenMaterialNamesForDebugger)
    }).get();
    const hiddenCodes = Array.isArray(hiddenCodeRes.data)
      ? [...new Set(hiddenCodeRes.data.map(item => item && item.code ? String(item.code).trim() : '').filter(Boolean))]
      : [];
    if (hiddenCodes.length > 0) {
      where.material_code = db.command.nin(hiddenCodes);
    }
  }
  
  if (Object.keys(where).length > 0) {
    query = query.where(where);
  }
  
  // 获取总数
  const countResult = await query.count();
  const total = countResult.total;
  
  // 根据getAllData参数决定是否分页
  let result;
  if (getAllData) {
    // 获取所有数据，分批拉取以避免默认限制
    const pageSizeAll = 500;
    let allData = [];
    let offset = 0;
    while (true) {
      const batch = await query
        .skip(offset)
        .limit(pageSizeAll)
        .orderBy('update_time', 'desc')
        .get();
      const rows = batch.data || [];
      allData = allData.concat(rows);
      if (rows.length < pageSizeAll) break;
      offset += rows.length;
    }
    result = { data: allData };
  } else {
    // 分页查询库存数据
    result = await query
      .skip((currentPage - 1) * pageSize)
      .limit(pageSize)
      .orderBy('update_time', 'desc')
      .get();
  }
  
  // 获取物料品类库数据用于关联
  const materialCategoryCollection = db.collection('material_category');
  const materialCodes = [...new Set(result.data.map(item => item.material_code || item.code).filter(code => code))];
  
  let materialMap = {};
  if (materialCodes.length > 0) {
    const materialResult = await materialCategoryCollection
      .where({
        code: db.command.in(materialCodes)
      })
      .get();
    
    // 创建物料编码到物料信息的映射
    materialResult.data.forEach(material => {
      materialMap[material.code] = material;
    });
  }
  
  // 合并库存数据和物料信息
  const enrichedList = result.data.map(item => {
    const codeKey = item.material_code || item.code;
    const material = materialMap[codeKey] || {};
    return {
      ...item,
      // 保持原有字段
      code: codeKey,
      // 从物料品类库补充信息
      name: material.name || item.name || '',
      specification: material.spec || material.specification || item.specification || '',
      unit: material.unit || item.unit || '',
      category: material.category || item.category || '',
      // 库存特有字段
      quantity: item.quantity || item.available_quantity || 0,
      available_quantity: item.available_quantity || item.quantity || 0
    };
  });
  
  return {
    code: 200,
    message: '查询成功',
    data: {
      list: enrichedList,
      total: total,
      page: currentPage,
      pageSize: pageSize,
      totalPages: Math.ceil(total / pageSize)
    }
  };
}

// 获取唯一仓库列表（支持公司和部门过滤）
async function listWarehouses(event) {
  const { company, department } = event || {};
  try {
    let query = collection;
    const where = {};
    if (company) where.company = company;
    if (department) where.department = department;
    if (Object.keys(where).length > 0) {
      query = query.where(where);
    }
    const pageSize = 500;
    let offset = 0;
    const set = new Set();
    while (true) {
      const batch = await query.skip(offset).limit(pageSize).get();
      const rows = batch.data || [];
      rows.forEach(item => { if (item && item.warehouse) set.add(item.warehouse); });
      if (rows.length < pageSize) break;
      offset += rows.length;
    }
    return { code: 200, message: '仓库列表获取成功', data: { warehouses: Array.from(set), total: set.size } };
  } catch (error) {
    console.error('获取仓库列表失败:', error);
    return { code: 500, message: '获取仓库列表失败: ' + error.message, data: { warehouses: [] } };
  }
}

// 清理库存集合中不再使用的字段
async function cleanupUnusedInventoryFields(event) {
  try {
    const all = await collection.get();
    let updated = 0;
    const errors = [];

    for (const doc of all.data) {
      try {
        const newDoc = {
          warehouse: doc.warehouse,
          material_code: doc.material_code || doc.code,
          quantity: (doc.quantity !== undefined ? doc.quantity : (doc.available_quantity || 0)),
          available_quantity: (doc.available_quantity !== undefined ? doc.available_quantity : (doc.quantity || 0)),
          min_stock: doc.min_stock || 0,
          max_stock: doc.max_stock || 0,
          location: doc.location || '',
          last_inbound_time: doc.last_inbound_time || null,
          last_outbound_time: doc.last_outbound_time || null,
          create_time: doc.create_time || Date.now(),
          update_time: Date.now()
        };

        await collection.doc(doc._id).set(newDoc);
        updated++;
      } catch (e) {
        errors.push({ id: doc._id, error: e.message });
      }
    }

    return {
      code: 200,
      message: '字段清理完成',
      data: { total: all.data.length, updated, failed: errors.length, errors }
    };
  } catch (error) {
    console.error('字段清理失败:', error);
    return {
      code: 500,
      message: '字段清理失败: ' + error.message,
      data: null
    };
  }
}

// 添加库存项
async function addInventoryItem(event) {
  const { material_code, warehouse } = event;
  if (!material_code) {
    return { code: 400, message: '缺少物料编码参数', data: null };
  }
  const baseWhere = warehouse ? { material_code, warehouse } : { material_code };
  const where = event.company ? { ...baseWhere, company: event.company } : baseWhere;
  const existResult = await collection.where(where).get();
  if (existResult.data.length > 0) {
    return { code: 400, message: '物料编码已存在', data: null };
  }
  const now = Date.now();
  const itemData = {
    warehouse: warehouse || '',
    material_code,
    quantity: event.quantity ?? 0,
    available_quantity: event.available_quantity ?? (event.quantity ?? 0),
    min_stock: event.min_stock ?? 0,
    max_stock: event.max_stock ?? 0,
    location: event.location ?? '',
    last_inbound_time: event.last_inbound_time ?? null,
    last_outbound_time: event.last_outbound_time ?? null,
    company: event.company || event.companyId || event.org || '',
    department: event.department || '',
    create_time: now,
    update_time: now
  };
  const result = await collection.add(itemData);
  return { code: 200, message: '添加成功', data: { id: result.id } };
}

// 更新库存项
async function updateInventoryItem(event) {
  const { _id, ...updateData } = event;
  
  if (!_id) {
    return {
      code: 400,
      message: '缺少必要的ID参数',
      data: null
    };
  }
  
  updateData.update_time = Date.now();
  
  const result = await collection.doc(_id).update(updateData);
  
  return {
    code: 200,
    message: '更新成功',
    data: { updated: result.updated }
  };
}

// 删除库存项
async function deleteInventoryItem(event) {
  const { _id } = event;
  
  if (!_id) {
    return {
      code: 400,
      message: '缺少必要的ID参数',
      data: null
    };
  }
  
  const result = await collection.doc(_id).remove();
  
  return {
    code: 200,
    message: '删除成功',
    data: { deleted: result.deleted }
  };
}

// 批量更新库存
async function batchUpdateInventory(event) {
  const { items } = event;
  
  if (!Array.isArray(items) || items.length === 0) {
    return {
      code: 400,
      message: '批量更新数据格式错误',
      data: null
    };
  }
  
  const updatePromises = items.map(async item => {
    const { _id, ...updateData } = item;
    if (!_id) {
      return { updated: 0 };
    }
    if (Object.prototype.hasOwnProperty.call(updateData, 'department')) {
      delete updateData.department;
    }
    updateData.update_time = Date.now();
    return collection.doc(_id).update(updateData);
  });
  
  const results = await Promise.all(updatePromises);
  
  return {
    code: 200,
    message: '批量更新成功',
    data: { 
      updated: results.reduce((sum, result) => sum + (result.updated || 0), 0),
      total: items.length
    }
  };
}

// 批量新增库存
async function batchInsertInventory(event) {
  const { items } = event;
  
  if (!Array.isArray(items) || items.length === 0) {
    return {
      code: 400,
      message: '批量新增数据格式错误',
      data: null
    };
  }
  
  const now = Date.now();
  const insertItems = items.map(item => ({
    warehouse: item.warehouse || '',
    material_code: item.material_code || item.code || '',
    quantity: item.quantity ?? 0,
    available_quantity: item.available_quantity ?? (item.quantity ?? 0),
    min_stock: item.min_stock ?? 0,
    max_stock: item.max_stock ?? 0,
    location: item.location ?? '',
    last_inbound_time: item.last_inbound_time ?? null,
    last_outbound_time: item.last_outbound_time ?? null,
    company: item.company || event.company || '',
    department: item.department || event.department || '',
    create_time: now,
    update_time: now
  }));
  
  try {
    const result = await collection.add(insertItems);
    
    return {
      code: 200,
      message: '批量新增成功',
      data: { 
        inserted: result.inserted || insertItems.length,
        total: insertItems.length,
        ids: result.ids || []
      }
    };
  } catch (error) {
    console.error('批量新增失败:', error);
    return {
      code: 500,
      message: '批量新增失败: ' + error.message,
      data: null
    };
  }
}

// 批量保存（同时处理新增和更新）
async function batchSaveInventory(event) {
  const { insertItems = [], updateItems = [] } = event;
  
  const results = {
    inserted: 0,
    updated: 0,
    errors: []
  };
  
  try {
    // 处理新增
    if (insertItems.length > 0) {
      const insertResult = await batchInsertInventory({ items: insertItems, company: event.company, department: event.department });
      if (insertResult.code === 200) {
        results.inserted = insertResult.data.inserted;
      } else {
        results.errors.push('新增失败: ' + insertResult.message);
      }
    }
    
    // 处理更新
    if (updateItems.length > 0) {
      const updateResult = await batchUpdateInventory({ items: updateItems });
      if (updateResult.code === 200) {
        results.updated = updateResult.data.updated;
      } else {
        results.errors.push('更新失败: ' + updateResult.message);
      }
    }
    
    return {
      code: 200,
      message: '批量保存完成',
      data: results
    };
  } catch (error) {
    console.error('批量保存失败:', error);
    return {
      code: 500,
      message: '批量保存失败: ' + error.message,
      data: null
    };
  }
}

// 清空所有库存数据
async function clearAllInventory() {
  try {
    // 删除所有库存记录
    const result = await collection.where({}).remove();
    
    return {
      code: 200,
      message: '所有库存数据已清空',
      data: {
        deleted: result.deleted
      }
    };
  } catch (error) {
    console.error('清空库存数据失败:', error);
    return {
      code: 500,
      message: '清空库存数据失败: ' + error.message,
      data: null
    };
  }
}

// 更新库存数量（支持入库和出库）
async function updateStock(event) {
  const { warehouse, material_code, quantity, type = 'inbound', company, department } = event;
  
  if (!warehouse || !material_code || quantity === undefined) {
    return {
      code: 400,
      message: '缺少必要参数：warehouse, material_code, quantity',
      data: null
    };
  }
  
  try {
    // 查找现有库存记录
    const baseWhere = { warehouse: warehouse, material_code: material_code };
    const where = company ? { ...baseWhere, company } : baseWhere;
    const existResult = await collection.where(where).get();
    
    const now = Date.now();
    
    if (existResult.data.length > 0) {
      // 更新现有记录
      const currentRecord = existResult.data[0];
      const newQuantity = type === 'inbound' 
        ? currentRecord.quantity + quantity 
        : Math.max(0, currentRecord.quantity - quantity);
      
      const updateData = {
        quantity: newQuantity,
        available_quantity: newQuantity,
        update_time: now
      };
      if (!currentRecord.department && department) {
        updateData.department = department;
      }
      
      if (type === 'inbound') {
        updateData.last_inbound_time = now;
      } else {
        updateData.last_outbound_time = now;
      }
      
      const result = await collection.doc(currentRecord._id).update(updateData);
      
      return {
        code: 200,
        message: '库存更新成功',
        data: { 
          updated: result.updated,
          newQuantity: newQuantity
        }
      };
    } else {
      // 创建新记录（仅限入库）
      if (type !== 'inbound') {
        return {
          code: 400,
          message: '库存不存在，无法出库',
          data: null
        };
      }
      
      const newRecord = {
        warehouse: warehouse,
        material_code: material_code,
        quantity: quantity,
        available_quantity: quantity,
        min_stock: 0,
        max_stock: 0,
        location: '',
        last_inbound_time: now,
        company: company || '',
        department: department || '',
        create_time: now,
        update_time: now
      };
      
      const result = await collection.add(newRecord);
      
      return {
        code: 200,
        message: '库存创建成功',
        data: { 
          id: result.id,
          newQuantity: quantity
        }
      };
    }
  } catch (error) {
    console.error('更新库存失败:', error);
    return {
      code: 500,
      message: '更新库存失败: ' + error.message,
      data: null
    };
  }
}

// 根据物料编码获取库存信息
async function getInventoryByMaterialCode(event) {
  const { material_code, warehouse, company, department } = event;
  
  if (!material_code) {
    return {
      code: 400,
      message: '缺少物料编码参数',
      data: null
    };
  }
  
  try {
    const baseCond = company ? { material_code: material_code, company } : { material_code: material_code };
    let query = collection.where(baseCond);
    
    if (warehouse) {
      query = query.where({ warehouse: warehouse });
    }
    if (department) {
      query = query.where({ department: department });
    }
    
    const result = await query.get();
    
    return {
      code: 200,
      message: '查询成功',
      data: result.data
    };
  } catch (error) {
    console.error('查询库存失败:', error);
    return {
      code: 500,
      message: '查询库存失败: ' + error.message,
      data: null
    };
  }
}

async function parseInventoryExcel(event) {
  const { fileBase64, filename } = event || {};
  if (!fileBase64) {
    return {
      code: 400,
      message: '缺少Excel文件内容',
      data: null
    };
  }
  let ExcelJS;
  try {
    ExcelJS = require('exceljs');
  } catch (e) {
    return {
      code: 500,
      message: '服务器缺少 exceljs 依赖，请在云函数依赖中添加',
      data: null,
      error: e.message
    };
  }
  try {
    const workbook = new ExcelJS.Workbook();
    const buffer = Buffer.from(fileBase64, 'base64');
    await workbook.xlsx.load(buffer);
    const sheet = workbook.worksheets[0];
    if (!sheet) {
      return {
        code: 400,
        message: 'Excel中未找到工作表',
        data: null
      };
    }
    const expectedHeaders = ['序号', '仓库名称', '物料编码', '物料名称', '规格型号', '单位', '数量'];
    const headerRow = sheet.getRow(1);
    const headers = [];
    for (let i = 1; i <= expectedHeaders.length; i++) {
      const cell = headerRow.getCell(i);
      let text = '';
      const v = cell.value;
      if (v && typeof v === 'object' && v.text != null) {
        text = String(v.text).trim();
      } else if (v != null) {
        text = String(v).trim();
      }
      headers.push(text);
    }
    const normalize = function(s) {
      if (s == null) return '';
      const str = String(s).trim();
      const fullWidthReplaced = str.replace(/[\uFF01-\uFF5E]/g, function(ch) {
        return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
      });
      return fullWidthReplaced.replace(/\s+/g, '');
    };
    const normalizedExpected = expectedHeaders.map(normalize);
    const normalizedActual = headers.map(normalize);
    let headerOk = true;
    for (let i = 0; i < normalizedExpected.length; i++) {
      if (normalizedActual[i] !== normalizedExpected[i]) {
        headerOk = false;
        break;
      }
    }
    if (!headerOk) {
      return {
        code: 400,
        message: 'Excel表头格式不正确。\n期望表头: ' + expectedHeaders.join(', ') + '\n实际表头: ' + headers.join(', ') + '\n\n请确认 Excel 文件的表头与模板完全一致。',
        data: null
      };
    }
    const items = [];
    const lastRow = sheet.lastRow ? sheet.lastRow.number : sheet.rowCount;
    for (let rowNumber = 2; rowNumber <= lastRow; rowNumber++) {
      const row = sheet.getRow(rowNumber);
      const values = [];
      for (let i = 1; i <= expectedHeaders.length; i++) {
        const cell = row.getCell(i);
        let text = '';
        const v = cell.value;
        if (v && typeof v === 'object' && v.text != null) {
          text = String(v.text).trim();
        } else if (v != null) {
          text = String(v).trim();
        }
        values.push(text);
      }
      const hasValue = values.some(function(v) {
        return v != null && String(v).trim().length > 0;
      });
      if (!hasValue) {
        continue;
      }
      const warehouse = values[1] || '';
      const code = values[2] || '';
      const name = values[3] || '';
      const spec = values[4] || '';
      const unit = values[5] || '';
      const qtyStr = values[6] || '';
      const qtyNum = parseInt(qtyStr, 10);
      const quantity = isNaN(qtyNum) ? 0 : qtyNum;
      items.push({
        warehouse,
        code,
        name,
        specification: spec,
        unit,
        quantity
      });
    }
    return {
      code: 200,
      message: '解析成功',
      data: {
        items
      }
    };
  } catch (error) {
    console.error('解析库存Excel失败:', error);
    return {
      code: 500,
      message: '解析Excel失败: ' + error.message,
      data: null
    };
  }
}

async function backfillCompany(event) {
  const { companyName = '江苏倚天', onlyEmpty = true, warehouse } = event;
  if (!companyName) {
    return { code: 400, message: '公司名不能为空', data: null };
  }
  const pageSize = 500;
  let updated = 0;
  let checked = 0;
  let offset = 0;
  while (true) {
    let query = collection;
    if (warehouse) {
      query = query.where({ warehouse });
    }
    const res = await query.skip(offset).limit(pageSize).get();
    const rows = res.data || [];
    if (!rows.length) break;
    for (const doc of rows) {
      const needFill = onlyEmpty ? (!doc.company || String(doc.company).trim() === '') : true;
      if (needFill) {
        await collection.doc(doc._id).update({ company: companyName, update_time: Date.now() });
        updated++;
      }
      checked++;
    }
    offset += rows.length;
    if (rows.length < pageSize) break;
  }
  return { code: 200, message: '公司字段补齐完成', data: { updated, checked, company: companyName, onlyEmpty: !!onlyEmpty, warehouse: warehouse || '' } };
}
