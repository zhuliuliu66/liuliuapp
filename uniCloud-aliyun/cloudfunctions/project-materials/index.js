'use strict';

const db = uniCloud.database();
const collection = db.collection('project_materials');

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
      case 'getByWorkerAndCode':
        return await getProjectMaterialsByWorkerAndCode(event);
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
  const { projectName, materialCode, materialName, specification, unit, quantity, completedQuantity, modifier, company, worker, workerName, workerUsername } = event;
  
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
  const { id, projectName, materialCode, materialName, specification, unit, quantity, completedQuantity, modifier, company, worker, workerName, workerUsername } = event;
  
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
  const { materials, company, worker, workerName, workerUsername } = event;
  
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
  const { workerName = '', workerUsername = '', materialCode = '', company = '' } = event || {};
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

async function importProjectMaterials(event) {
  const { projectName, materials, company, worker, workerName, workerUsername } = event;
  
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

// 清空指定工程的所有物料
async function clearProjectMaterials(event) {
  const { projectName } = event;
  
  if (!projectName) {
    return {
      code: 400,
      message: '工程名称不能为空',
      data: null
    };
  }
  
  const result = await collection.where({ projectName }).remove();
  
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

    // 从 project_info 集合获取候选（仅按 project_name 包含匹配）
    const projectInfo = db.collection('project_info');
    let infoPipe = projectInfo.aggregate();
    if (hasKw) {
      infoPipe = infoPipe.match({
        project_name: { $regex: fuzzyPattern, $options: 'i' }
      });
    }
    const infoListRes = await infoPipe
      .project({ _id: 0, projectName: '$project_name', latestCreateTime: '$updated_date' })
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
      mergedMap.set(item.projectName, {
        projectName: item.projectName,
        materialCount: 0,
        latestCreateTime: item.latestCreateTime || null
      });
    });
    matList.forEach(item => {
      const existing = mergedMap.get(item.projectName);
      if (existing) {
        existing.materialCount = item.materialCount || existing.materialCount || 0;
        // 取最近的时间
        if (item.latestCreateTime && (!existing.latestCreateTime || item.latestCreateTime > existing.latestCreateTime)) {
          existing.latestCreateTime = item.latestCreateTime;
        }
      } else {
        mergedMap.set(item.projectName, {
          projectName: item.projectName,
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
