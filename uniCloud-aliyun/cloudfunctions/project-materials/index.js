'use strict';

const db = uniCloud.database();
const collection = db.collection('project_materials');
const workOrderCollection = db.collection('work_orders');
const hiddenProjectsCollection = db.collection('warehouse_hidden_projects');

exports.main = async (event, context) => {
  const { action } = event;
  
  try {
    switch (action) {
      case 'list':
        return await getProjectMaterialsList(event);
      case 'add':
        return await addProjectMaterial(event);
      case 'update':
        return await updateProjectMaterial(event);
      case 'delete':
        return await deleteProjectMaterial(event);
      case 'batchSave':
        return await batchSaveProjectMaterials(event);
      case 'getByProject':
        return await getProjectMaterialsByProject(event);
      case 'importProject':
        return await importProjectMaterials(event);
      case 'clearProject':
        return await clearProjectMaterials(event);
      case 'getProjectList':
        return await getProjectList(event);
      case 'parseProjectExcel':
        return await parseProjectExcel(event);
      case 'getByWorkerAndCode':
        return await getProjectMaterialsByWorkerAndCode(event);
      case 'getByWorkerAndCodes':
        return await getProjectMaterialsByWorkerAndCodes(event);
      case 'getForOngoingByCompanyAndCode':
        return await getProjectMaterialsForOngoingByCompanyAndCode(event);
      case 'syncProjectFieldsFromWorkOrders':
        return await syncProjectFieldsFromWorkOrders(event);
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

// 获取工程物料列表
async function getProjectMaterialsList(event) {
  const { page = 1, pageSize = 10, searchKeyword = '', projectName = '', company = '' } = event;
  
  let where = {};
  
  if (searchKeyword) {
    where = Object.assign({}, where, {
      $or: [
        { projectName: new RegExp(searchKeyword, 'i') },
        { materialName: new RegExp(searchKeyword, 'i') },
        { materialCode: new RegExp(searchKeyword, 'i') }
      ]
    });
  }
  
  if (projectName) {
    where.projectName = projectName;
  }
  
  if (company) {
    where.company = company;
  }
  
  let query = collection;
  if (Object.keys(where).length > 0) {
    query = query.where(where);
  }
  
  const skip = (page - 1) * pageSize;
  const result = await query
    .orderBy('createTime', 'desc')
    .skip(skip)
    .limit(pageSize)
    .get();
  
  const countResult = await query.count();
  
  return {
    code: 200,
    message: '获取成功',
    data: {
      list: result.data,
      total: countResult.total,
      page,
      pageSize
    }
  };
}

async function addProjectMaterial(event) {
  const { projectName, materialCode, materialName, specification, unit, quantity, completedQuantity, modifier, company, warehouse, worker, workerName, workerUsername } = event;
  
  if (!projectName || !materialCode || !materialName) {
    return {
      code: 400,
      message: '工程名称、物料编码和物料名称不能为空',
      data: null
    };
  }
  
  const materialData = {
    projectName,
    materialCode,
    materialName,
    specification: specification || '',
    unit: unit || '',
    quantity: quantity || 0,
    completedQuantity: completedQuantity || 0,
    modifier: modifier || '',
    company: company || '',
    warehouse: warehouse || '',
    worker: worker || '',
    workerName: workerName || '',
    workerUsername: workerUsername || '',
    createTime: new Date(),
    updateTime: new Date()
  };
  
  const result = await collection.add(materialData);
  
  return {
    code: 200,
    message: '添加成功',
    data: { id: result.id, ...materialData }
  };
}

async function updateProjectMaterial(event) {
  const { id, projectName, materialCode, materialName, specification, unit, quantity, completedQuantity, modifier, company, warehouse, worker, workerName, workerUsername } = event;
  
  if (!id) {
    return {
      code: 400,
      message: '记录ID不能为空',
      data: null
    };
  }
  
  const updateData = {
    updateTime: new Date()
  };
  
  if (projectName !== undefined) updateData.projectName = projectName;
  if (materialCode !== undefined) updateData.materialCode = materialCode;
  if (materialName !== undefined) updateData.materialName = materialName;
  if (specification !== undefined) updateData.specification = specification;
  if (unit !== undefined) updateData.unit = unit;
  if (quantity !== undefined) updateData.quantity = quantity;
  if (completedQuantity !== undefined) updateData.completedQuantity = completedQuantity;
  if (modifier !== undefined) updateData.modifier = modifier;
  if (company !== undefined) updateData.company = company;
  if (warehouse !== undefined) updateData.warehouse = warehouse;
  if (worker !== undefined) updateData.worker = worker;
  if (workerName !== undefined) updateData.workerName = workerName;
  if (workerUsername !== undefined) updateData.workerUsername = workerUsername;
  
  const result = await collection.doc(id).update(updateData);
  
  return {
    code: 200,
    message: '更新成功',
    data: result
  };
}

// 删除工程物料
async function deleteProjectMaterial(event) {
  const { id } = event;
  
  if (!id) {
    return {
      code: 400,
      message: '记录ID不能为空',
      data: null
    };
  }
  
  const result = await collection.doc(id).remove();
  
  return {
    code: 200,
    message: '删除成功',
    data: result
  };
}

async function batchSaveProjectMaterials(event) {
  const { materials, company, worker, workerName, workerUsername, warehouse } = event;
  
  if (!Array.isArray(materials) || materials.length === 0) {
    return {
      code: 400,
      message: '物料数据不能为空',
      data: null
    };
  }
  
  try {
    const currentTime = new Date();
    const addPromises = [];
    
    materials.forEach(material => {
      const materialData = {
        projectName: material.projectName || '',
        materialCode: material.materialCode || '',
        materialName: material.materialName || '',
        specification: material.specification || '',
        unit: material.unit || '',
        quantity: material.quantity || 0,
        completedQuantity: material.completedQuantity || 0,
        modifier: material.modifier || '',
        company: material.company || company || '',
        warehouse: material.warehouse || warehouse || '',
        worker: material.worker || worker || '',
        workerName: material.workerName || workerName || '',
        workerUsername: material.workerUsername || workerUsername || '',
        createTime: currentTime,
        updateTime: currentTime
      };
      
      addPromises.push(collection.add(materialData));
    });
    
    // 并发执行所有添加操作
    const results = await Promise.all(addPromises);
    
    return {
      code: 200,
      message: `批量保存成功，共保存${materials.length}条记录`,
      data: results
    };
  } catch (error) {
    console.error('批量保存工程物料时出错:', error);
    return {
      code: 500,
      message: '批量保存失败: ' + error.message,
      data: null
    };
  }
}

async function syncProjectFieldsFromWorkOrders(event) {
  const pageSize = 200;
  let page = 0;
  let updatedCount = 0;
  let scannedCount = 0;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const res = await collection
      .orderBy('createTime', 'desc')
      .skip(page * pageSize)
      .limit(pageSize)
      .get();
    const list = Array.isArray(res.data) ? res.data : [];
    if (!list.length) {
      break;
    }
    for (let i = 0; i < list.length; i++) {
      const doc = list[i] || {};
      scannedCount++;
      const id = doc._id || doc.id;
      if (!id) continue;
      const projectNameRaw = doc.projectName != null ? String(doc.projectName) : '';
      const projectName = projectNameRaw.trim();
      if (!projectName) continue;
      const companyRaw = doc.company != null ? String(doc.company) : '';
      const company = companyRaw.trim();
      let query = workOrderCollection.where({ projectName });
      if (company) {
        query = workOrderCollection.where({
          projectName,
          creatorCompany: company
        });
      }
      const wRes = await query.limit(1).get();
      const wList = Array.isArray(wRes.data) ? wRes.data : [];
      if (!wList.length) {
        continue;
      }
      const w = wList[0] || {};
      const projectType = w.projectType != null ? String(w.projectType) : '';
      const workArea = w.workArea != null ? String(w.workArea) : '';
      const updateData = {};
      if (projectType) {
        updateData.projectType = projectType;
      }
      if (workArea) {
        updateData.workArea = workArea;
      }
      if (Object.keys(updateData).length === 0) {
        continue;
      }
      updateData.updateTime = new Date();
      await collection.doc(id).update(updateData);
      updatedCount++;
    }
    if (list.length < pageSize) {
      break;
    }
    page++;
  }
  return {
    code: 200,
    message: '同步完成',
    data: {
      scanned: scannedCount,
      updated: updatedCount
    }
  };
}

// 根据工程名称获取物料
async function getProjectMaterialsByProject(event) {
  const { projectName } = event;
  
  if (!projectName) {
    return {
      success: false,
      code: 400,
      message: '工程名称不能为空',
      data: null
    };
  }
  
  try {
    const result = await collection
      .where({ projectName })
      .orderBy('createTime', 'desc')
      .get();
    
    return {
      success: true,
      code: 200,
      message: '获取成功',
      data: result.data
    };
  } catch (error) {
    console.error('获取工程物料失败:', error);
    return {
      success: false,
      code: 500,
      message: '获取工程物料失败',
      data: [],
      error: error.message
    };
  }
}

async function getProjectMaterialsByWorkerAndCode(event) {
  const { workerName = '', workerUsername = '', materialCode = '', company = '', warehouse = '' } = event || {};
  const code = (materialCode || '').trim();
  const wName = (workerName || '').trim();
  const wUser = (workerUsername || '').trim();
  if (!code || (!wName && !wUser)) {
    return {
      success: false,
      code: 400,
      message: '物料编码和施工人员不能为空',
      data: []
    };
  }
  const where = {
    materialCode: code
  };
  if (company) {
    where.company = company;
  }
  const wh = (warehouse || '').trim();
  if (wh) {
    where.warehouse = wh;
  }
  const or = [];
  if (wUser) {
    or.push({ workerUsername: wUser });
  }
  if (wName) {
    or.push({ workerName: wName });
    or.push({ worker: wName });
  }
  if (or.length > 0) {
    where.$or = or;
  }
  try {
    const result = await collection
      .where(where)
      .orderBy('createTime', 'desc')
      .get();
    return {
      success: true,
      code: 200,
      message: '获取成功',
      data: result.data
    };
  } catch (error) {
    console.error('按施工人员和物料编码获取工程物料失败:', error);
    return {
      success: false,
      code: 500,
      message: '获取工程物料失败',
      data: [],
      error: error.message
    };
  }
}

async function getProjectMaterialsForOngoingByCompanyAndCode(event) {
  const { company = '', materialCode = '' } = event || {};
  const code = (materialCode || '').trim();
  const comp = (company || '').trim();
  if (!code || !comp) {
    return {
      success: false,
      code: 400,
      message: '公司和物料编码不能为空',
      data: []
    };
  }
  try {
    const result = await collection
      .where({
        company: comp,
        materialCode: code,
        quantity: db.command.gt(0)
      })
      .orderBy('createTime', 'desc')
      .get();
    const rows = Array.isArray(result.data) ? result.data : [];
    const filtered = rows.filter(item => {
      const raw = item && (item.completedQuantity != null ? item.completedQuantity : (item.completed_quantity != null ? item.completed_quantity : null));
      if (raw === null || raw === '' || raw === undefined) {
        return true;
      }
      const num = Number(raw);
      return !isNaN(num) && num === 0;
    });
    return {
      success: true,
      code: 200,
      message: '获取成功',
      data: filtered
    };
  } catch (error) {
    console.error('按公司和物料编码获取工程物料失败:', error);
    return {
      success: false,
      code: 500,
      message: '获取工程物料失败',
      data: [],
      error: error.message
    };
  }
}

async function getProjectMaterialsByWorkerAndCodes(event) {
  const { workerName = '', workerUsername = '', materialCodes = [], company = '', warehouses = [] } = event || {};
  const list = Array.isArray(materialCodes) ? materialCodes.map(c => String(c || '').trim()).filter(c => c.length > 0) : [];
  const wName = (workerName || '').trim();
  const wUser = (workerUsername || '').trim();
  if (list.length === 0 || (!wName && !wUser)) {
    return {
      success: false,
      code: 400,
      message: '物料编码列表和施工人员不能为空',
      data: []
    };
  }
  const where = {
    materialCode: db.command.in(list)
  };
  if (company) {
    where.company = company;
  }
  const ws = Array.isArray(warehouses)
    ? warehouses.map(w => String(w || '').trim()).filter(w => w.length > 0)
    : [];
  if (ws.length > 0) {
    where.warehouse = db.command.in(ws);
  }
  const or = [];
  if (wUser) {
    or.push({ workerUsername: wUser });
  }
  if (wName) {
    or.push({ workerName: wName });
    or.push({ worker: wName });
  }
  if (or.length > 0) {
    where.$or = or;
  }
  try {
    const result = await collection
      .where(where)
      .orderBy('createTime', 'desc')
      .get();
    const rows = Array.isArray(result.data) ? result.data : [];
    const summary = {};
    rows.forEach(item => {
      const code = item && item.materialCode != null ? String(item.materialCode).trim() : '';
      const wh = item && item.warehouse != null ? String(item.warehouse).trim() : '';
      if (!code || !wh) {
        return;
      }
      const raw = item && (item.completedQuantity != null ? item.completedQuantity : (item.completed_quantity != null ? item.completed_quantity : 0));
      const num = Number(raw);
      if (isNaN(num)) {
        return;
      }
      const key = wh + '||' + code;
      summary[key] = (summary[key] || 0) + num;
    });
    return {
      success: true,
      code: 200,
      message: '获取成功',
      data: summary
    };
  } catch (error) {
    console.error('按施工人员和物料编码列表获取工程物料失败:', error);
    return {
      success: false,
      code: 500,
      message: '获取工程物料失败',
      data: [],
      error: error.message
    };
  }
}

async function importProjectMaterials(event) {
  const { projectName, materials, company, warehouse, worker, workerName, workerUsername } = event;
  
  if (!projectName || !Array.isArray(materials)) {
    return {
      code: 400,
      message: '工程名称和物料数据不能为空',
      data: null
    };
  }
  
  try {
    await collection.where({ projectName }).remove();
    
    // 逐个添加新物料（避免batch方法兼容性问题）
    if (materials.length > 0) {
      const currentTime = new Date();
      const addPromises = [];
      
      materials.forEach(material => {
        const materialData = {
          projectName,
          materialCode: material.materialCode || '',
          materialName: material.materialName || '',
          specification: material.specification || '',
          unit: material.unit || '',
          quantity: material.quantity || 0,
          completedQuantity: material.completedQuantity || 0,
          modifier: material.modifier || '',
          company: material.company || company || '',
          warehouse: material.warehouse || warehouse || '',
          worker: material.worker || worker || '',
          workerName: material.workerName || workerName || '',
          workerUsername: material.workerUsername || workerUsername || '',
          createTime: currentTime,
          updateTime: currentTime
        };
        
        addPromises.push(collection.add(materialData));
      });
      
      // 并发执行所有添加操作
      await Promise.all(addPromises);
    }
    
    return {
      code: 200,
      message: `工程物料导入成功，共导入${materials.length}条记录`,
      data: { projectName, count: materials.length }
    };
  } catch (error) {
    console.error('导入工程物料时出错:', error);
    return {
      code: 500,
      message: '导入失败: ' + error.message,
      data: null
    };
  }
}

async function parseProjectExcel(event) {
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

    const rows = [];
    sheet.eachRow((row, rowNumber) => {
      const values = row.values;
      if (!values || values.length === 0) {
        return;
      }
      const arr = [];
      for (let i = 1; i < values.length; i++) {
        const v = values[i];
        if (v && typeof v === 'object' && v.text != null) {
          arr.push(String(v.text));
        } else if (v != null) {
          arr.push(String(v));
        } else {
          arr.push('');
        }
      }
      rows.push(arr);
    });

    if (rows.length < 3) {
      return {
        code: 400,
        message: 'Excel行数不足，至少需要3行（工程名称、表头、数据）',
        data: null
      };
    }

    const projectNameRow = rows[0];
    let projectName = '';
    if (Array.isArray(projectNameRow)) {
      const parts = projectNameRow
        .map(col => (col != null ? String(col).trim() : ''))
        .filter(col => col.length > 0);
      if (parts.length > 0) {
        projectName = parts.join(' ');
      }
    }
    if (!projectName) {
      projectName = '未命名工程';
    }

    const data = [];
    for (let i = 2; i < rows.length; i++) {
      const values = rows[i];
      if (!values || values.length < 5) {
        continue;
      }

      let materialCode, materialName, specification, unit, quantity;
      if (values.length >= 6) {
        materialCode = (values[1] || '').trim();
        materialName = (values[2] || '').trim();
        specification = (values[3] || '').trim();
        unit = (values[4] || '').trim();
        const parsedQuantity = parseFloat(values[5]);
        quantity = isNaN(parsedQuantity) ? 0 : parsedQuantity;
      } else {
        materialCode = (values[0] || '').trim();
        materialName = (values[1] || '').trim();
        specification = (values[2] || '').trim();
        unit = (values[3] || '').trim();
        const parsedQuantity = parseFloat(values[4]);
        quantity = isNaN(parsedQuantity) ? 0 : parsedQuantity;
      }

      if (materialCode && materialName && quantity > 0) {
        data.push({
          projectName,
          materialCode,
          materialName,
          specification,
          unit,
          quantity
        });
      }
    }

    return {
      code: 200,
      message: '解析成功',
      data: {
        projectName,
        materials: data
      }
    };
  } catch (error) {
    console.error('解析工程Excel失败:', error);
    return {
      code: 500,
      message: '解析Excel失败: ' + error.message,
      data: null
    };
  }
}

// 清空指定工程的所有物料（仅仓库模块），并标记为隐藏
async function clearProjectMaterials(event) {
  const { projectName } = event || {};
  
  if (!projectName) {
    return {
      code: 400,
      message: '工程名称不能为空',
      data: null
    };
  }
  
  const result = await collection.where({ projectName }).remove();
  
  try {
    await hiddenProjectsCollection.add({
      projectName,
      createdAt: new Date()
    });
  } catch (e) {}
  
  return {
    code: 200,
    message: '清空成功',
    data: { deleted: result.deleted }
  };
}

// 获取工程列表
async function getProjectList(event) {
  const { keyword = '', page = 1, pageSize = 20, matchMode = 'prefix' } = event || {};
  const safePage = Math.max(1, Number(page) || 1);
  const safePageSize = Math.min(50, Math.max(1, Number(pageSize) || 20));

  try {
    // 关键词过滤（仅工程名字段，包含匹配，不做前缀限制）
    const kw = (keyword || '').trim();
    const hasKw = !!kw;
    const fuzzyPattern = hasKw ? escapeRegExp(kw) : '';

    const hiddenRes = await hiddenProjectsCollection.get();
    const hiddenList = Array.isArray(hiddenRes.data) ? hiddenRes.data : [];
    const hiddenNames = new Set(
      hiddenList
        .map(item => (item && item.projectName != null ? String(item.projectName) : ''))
        .filter(name => !!name)
    );

    // 从 project_info 集合获取候选（按工程名称包含匹配）
    const projectInfo = db.collection('project_info');
    let infoPipe = projectInfo.aggregate();
    if (hasKw) {
      infoPipe = infoPipe.match({
        $or: [
          { projectName: { $regex: fuzzyPattern, $options: 'i' } },
          { project_name: { $regex: fuzzyPattern, $options: 'i' } }
        ]
      });
    }
    const infoListRes = await infoPipe
      .project({
        _id: 0,
        projectId: '$_id',
        projectName: {
          $ifNull: ['$projectName', '$project_name']
        },
        latestCreateTime: {
          $ifNull: ['$updateDate', '$updated_date']
        }
      })
      .sort({ latestCreateTime: -1 })
      .end();
    const infoList = Array.isArray(infoListRes.data) ? infoListRes.data : [];

    // 从 project_materials 去重获取候选（仅按工程名匹配），并统计物料数量与最近更新时间
    let matPipe = collection.aggregate();
    if (hasKw) {
      matPipe = matPipe.match({
        projectName: { $regex: fuzzyPattern, $options: 'i' }
      });
    }
    const matAggRes = await matPipe
      .group({
        _id: '$projectName',
        materialCount: db.command.aggregate.sum(1),
        latestCreateTime: db.command.aggregate.max('$updateTime')
      })
      .project({ _id: 0, projectName: '$_id', materialCount: 1, latestCreateTime: 1 })
      .end();
    const matList = Array.isArray(matAggRes.data) ? matAggRes.data : [];

    // 合并去重（以工程名为键），优先使用 project_info 的工程名，补充 materialCount
    const mergedMap = new Map();
    infoList.forEach(item => {
      if (!item || !item.projectName || hiddenNames.has(item.projectName)) {
        return;
      }
      mergedMap.set(item.projectName, {
        projectName: item.projectName,
        projectId: item.projectId || '',
        materialCount: 0,
        latestCreateTime: item.latestCreateTime || null
      });
    });
    matList.forEach(item => {
      if (!item || !item.projectName || hiddenNames.has(item.projectName)) {
        return;
      }
      const existing = mergedMap.get(item.projectName);
      if (existing) {
        existing.materialCount = item.materialCount || existing.materialCount || 0;
        if (item.latestCreateTime && (!existing.latestCreateTime || item.latestCreateTime > existing.latestCreateTime)) {
          existing.latestCreateTime = item.latestCreateTime;
        }
      } else {
        mergedMap.set(item.projectName, {
          projectName: item.projectName,
          projectId: '',
          materialCount: item.materialCount || 0,
          latestCreateTime: item.latestCreateTime || null
        });
      }
    });

    // 排序（按最新时间降序，其次按工程名）
    const mergedList = Array.from(mergedMap.values()).sort((a, b) => {
      const ta = a.latestCreateTime ? new Date(a.latestCreateTime).getTime() : 0;
      const tb = b.latestCreateTime ? new Date(b.latestCreateTime).getTime() : 0;
      if (tb !== ta) return tb - ta;
      return (a.projectName || '').localeCompare(b.projectName || '');
    });

    // 分页
    const total = mergedList.length;
    const skip = (safePage - 1) * safePageSize;
    const pageItems = mergedList.slice(skip, skip + safePageSize);
    const hasMore = skip + pageItems.length < total;

    return {
      success: true,
      code: 200,
      message: '获取工程列表成功',
      data: pageItems,
      page: safePage,
      pageSize: safePageSize,
      keyword: kw,
      matchMode,
      total,
      hasMore
    };
  } catch (error) {
    console.error('获取工程列表失败:', error);
    return {
      success: false,
      code: 500,
      message: '获取工程列表失败',
      data: [],
      error: error.message
    };
  }
}

// 安全转义正则特殊字符
function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
