'use strict';

const db = uniCloud.database();

exports.main = async (event, context) => {
  const { action, data } = event;
  
  try {
    switch (action) {
      case 'create':
        return await createOutboundOrder(data);
      case 'listUsedProjects':
        return await listUsedProjects(data);
      case 'batchDelete':
        return await batchDeleteOutboundOrders(data);
      case 'save_draft':
        return await saveDraftOutboundOrder(data);
      case 'list':
        return await getOutboundOrderList(data);
      case 'detail':
        return await getOutboundOrderDetail(data);
      case 'approve':
        return await approveOutboundOrder(data);
      case 'reject':
        return await rejectOutboundOrder(data);
      case 'complete':
        return await completeOutboundOrder(data);
      case 'cancel':
        return await cancelOutboundOrder(data);
      case 'getNextDailyId':
        return await getNextDailyId();
      case 'export_pdf':
        return await exportOutboundOrderPdf(data);
      case 'export_excel':
        return await exportOutboundOrderExcel(data);
      case 'export_zip_pdf':
        return await exportOutboundOrdersPdfZip(data);
      case 'export_zip_excel':
        return await exportOutboundOrdersExcelZip(data);
      case 'delete_draft':
        return await deleteDraftOutbound(data);
      case 'stats_cable_monthly':
        return await getCableMonthlyStats(data);
      case 'stats_gjx_monthly':
        return await getGjxMonthlyStats(data);
      case 'stats_splitter_monthly':
        return await getSplitterMonthlyStats(data);
      case 'stats_fx_monthly':
        return await getFxMonthlyStats(data);
      default:
        return {
          code: 400,
          message: '无效的操作类型'
        };
    }
  } catch (error) {
    console.error('云函数执行错误:', error);
    return {
      code: 500,
      message: '服务器内部错误',
      error: error.message
    };
  }
};

// 创建出库单
async function createOutboundOrder(data) {
  const { materials, creator, recipient, department, purpose, project_name, approver, approver_name, warehouse_admin, warehouse_admin_name, composition_details, company } = data;
  
  // 验证必要字段
  if (!materials || !Array.isArray(materials) || materials.length === 0) {
    return {
      code: 400,
      message: '物料清单不能为空'
    };
  }
  
  if (!creator) {
    return {
      code: 400,
      message: '创建人不能为空'
    };
  }
  
  if (!recipient) {
    return {
      code: 400,
      message: '领用人不能为空'
    };
  }
  if (!warehouse_admin) {
    return { code: 400, message: '仓库管理员不能为空' };
  }
  if (!company) {
    return {
      code: 400,
      message: '公司不能为空'
    };
  }
  
  const normalizeRole = (role) => {
    const r = String(role || '').toLowerCase();
    if (r === 'approver' || r === 'approve') return 'approve';
    if (r === 'manager' || r === 'manger') return 'manger';
    if (r === 'developer' || r === 'admin' || r === 'develop') return 'developer';
    return r;
  };
  const usersCol = db.collection('users');
  const ures = await usersCol.where({ username: creator, status: 'active' }).get();
  const u = ures.data && ures.data[0];
  if (!u) {
    return { code: 403, message: '创建人不存在或未激活' };
  }
  if (String(u.company || '') !== String(company || '')) {
    return { code: 403, message: '创建人公司与单据公司不一致' };
  }
  const role = normalizeRole(u.role);
  if (!['out_house', 'manger', 'developer'].includes(role)) {
    return { code: 403, message: '无权限创建出库单' };
  }
  if (recipient) {
    try {
      const borrowCol = db.collection('borrow_orders');
      const cmd = db.command;
      const where = {
        recipient: String(recipient).trim(),
        status: 'approved',
        converted: cmd.neq(true),
        company: String(company)
      };
      const cntRes = await borrowCol.where(where).count();
      const total = typeof cntRes.total === 'number' ? cntRes.total : 0;
      if (role !== 'developer' && total > 3) {
        return { code: 403, message: '该领料人员存在超过3张未平料借料单，禁止继续出库' };
      }
    } catch (e) {
      return { code: 500, message: '校验领料人员未平料借料单数量失败' };
    }
  }
  
  // 生成出库单号：OUT + YYYYMMDD + 三位递增序号
  const next = await getNextDailyId();
  if (!(next && next.code === 200 && next.data && next.data.id)) {
    return { code: 500, message: '无法生成出库单号' };
  }
  const orderNo = `OUT${next.data.id}`;
  
  // 验证物料编码是否存在于物料品类库
  const materialCodes = materials.map(item => item.material_code).filter(code => code);
  if (materialCodes.length > 0) {
    const materialCategoryCollection = db.collection('material_category');
    const existingMaterials = await materialCategoryCollection
      .where({
        code: db.command.in(materialCodes)
      })
      .get();
    
    const existingCodes = existingMaterials.data.map(item => item.code);
    const invalidCodes = materialCodes.filter(code => !existingCodes.includes(code));
    
    if (invalidCodes.length > 0) {
      return {
        code: 400,
        message: `以下物料编码在物料品类库中不存在: ${invalidCodes.join(', ')}`
      };
    }
  }
  
  // 检查库存是否充足
  const stockCheckResult = await checkStock(materials, company);
  if (stockCheckResult.code !== 200) {
    return stockCheckResult;
  }

  // 提交审核后立即扣减库存
  const invResult = await updateInventoryForOutbound(materials, company);
  if (invResult.code !== 200) {
    return invResult;
  }
  
  // 校验仓库管理员
  const usersCol2 = db.collection('users');
  const waRes = await usersCol2.where({ username: warehouse_admin, status: 'active' }).get();
  const wa = waRes.data && waRes.data[0];
  if (!wa) return { code: 404, message: '仓库管理员不存在' };
  if (String(wa.company || '') !== String(company || '')) return { code: 403, message: '仓库管理员公司不匹配' };
  const waRole = normalizeRole(wa.role);
  if (waRole !== 'approve') return { code: 403, message: '仓库管理员必须为 approve 角色' };

  // 创建出库单
  const outboundOrderCollection = db.collection('outbound_orders');
  const createTime = Date.now();
  
  const result = await outboundOrderCollection.add({
    order_number: orderNo,
    creator: creator,
    company: company,
    recipient: recipient,
    department: department || '',
    materials: materials,
    status: 'pending',
    inventory_deducted: true,
    purpose: purpose || '',
    project_name: project_name || '',
    approver: approver || '',
    approver_name: approver_name || '',
    warehouse_admin: warehouse_admin || '',
    warehouse_admin_name: warehouse_admin_name || '',
    composition_details: Array.isArray(composition_details) ? composition_details : [],
    create_time: createTime,
    update_time: createTime
  });
  
  return {
    code: 200,
    message: '出库单创建成功',
    data: {
      id: result.id,
      order_number: orderNo
    }
  };
}

// 保存/更新草稿出库单
async function saveDraftOutboundOrder(data) {
  const { materials, creator, recipient, department, purpose, project_name, approver, approver_name, warehouse_admin, warehouse_admin_name, composition_details, company, id } = data || {};
  if (!creator) {
    return { code: 400, message: '创建人不能为空' };
  }
  if (!company) {
    return { code: 400, message: '公司不能为空' };
  }
  const normalizeRole = (role) => {
    const r = String(role || '').toLowerCase();
    if (r === 'approver' || r === 'approve') return 'approve';
    if (r === 'manager' || r === 'manger') return 'manger';
    if (r === 'developer' || r === 'admin' || r === 'develop') return 'developer';
    return r;
  };
  const usersCol = db.collection('users');
  const ures = await usersCol.where({ username: creator, status: 'active' }).get();
  const u = ures.data && ures.data[0];
  if (!u) {
    return { code: 403, message: '创建人不存在或未激活' };
  }
  if (String(u.company || '') !== String(company || '')) {
    return { code: 403, message: '创建人公司与单据公司不一致' };
  }
  const role = normalizeRole(u.role);
  if (!['out_house', 'manger', 'developer'].includes(role)) {
    return { code: 403, message: '无权限创建出库草稿' };
  }
  const outboundOrderCollection = db.collection('outbound_orders');
  const now = Date.now();
  const safeMaterials = Array.isArray(materials) ? materials : [];
  const safeComp = Array.isArray(composition_details) ? composition_details : [];
  const baseDoc = {
    creator,
    company,
    recipient: recipient || '',
    department: department || '',
    materials: safeMaterials,
    status: 'draft',
    purpose: purpose || '',
    project_name: project_name || '',
    approver: approver || '',
    approver_name: approver_name || '',
    warehouse_admin: warehouse_admin || '',
    warehouse_admin_name: warehouse_admin_name || '',
    composition_details: safeComp,
    update_time: now
  };
  if (id) {
    const getRes = await outboundOrderCollection.doc(id).get();
    if (!getRes.data || getRes.data.length === 0) {
      return { code: 404, message: '草稿不存在' };
    }
    const doc = getRes.data[0];
    if (String(doc.creator || '') !== String(creator || '')) {
      return { code: 403, message: '仅创建人可编辑草稿' };
    }
    await outboundOrderCollection.doc(id).update(baseDoc);
    return { code: 200, message: '草稿已保存', data: { id, order_number: doc.order_number || '' } };
  } else {
    const createDoc = { 
      order_number: '',
      create_time: now, 
      ...baseDoc 
    };
    const res = await outboundOrderCollection.add(createDoc);
    return { code: 200, message: '草稿已创建', data: { id: res.id, order_number: '' } };
  }
}

// 删除草稿出库单
async function deleteDraftOutbound(data) {
  const { id, creator, company } = data || {};
  if (!id) return { code: 400, message: '缺少草稿ID' };
  if (!creator) return { code: 400, message: '缺少创建人' };
  if (!company) return { code: 400, message: '缺少公司信息' };
  const outboundOrderCollection = db.collection('outbound_orders');
  const res = await outboundOrderCollection.doc(id).get();
  if (!res.data || res.data.length === 0) {
    return { code: 404, message: '草稿不存在' };
  }
  const doc = res.data[0];
  if (String(doc.status || '') !== 'draft') {
    return { code: 403, message: '仅可删除草稿' };
  }
  if (String(doc.creator || '') !== String(creator || '')) {
    return { code: 403, message: '仅创建人可删除草稿' };
  }
  if (String(doc.company || '') !== String(company || '')) {
    return { code: 403, message: '公司不匹配，无法删除草稿' };
  }
  await outboundOrderCollection.doc(id).remove();
  return { code: 200, message: '草稿删除成功' };
}

async function getOutboundMaterialMonthlyStats(data, materialCodes) {
  const { year, company } = data || {};
  const now = new Date();
  const targetYear = Number(year) || now.getFullYear();
  const outboundOrderCollection = db.collection('outbound_orders');
  const where = {};
  if (company) {
    where.company = company;
  }
  const res = await outboundOrderCollection.where(where).get();
  const monthly = [];
  for (let i = 0; i < 12; i++) {
    const row = {};
    materialCodes.forEach(code => {
      row[code] = 0;
    });
    monthly.push(row);
  }
  res.data.forEach(doc => {
    const ts = doc.create_time;
    if (!ts) {
      return;
    }
    const d = new Date(ts);
    if (isNaN(d.getTime())) {
      return;
    }
    const y = d.getFullYear();
    if (y !== targetYear) {
      return;
    }
    const mIndex = d.getMonth();
    if (mIndex < 0 || mIndex > 11) {
      return;
    }
    const materials = Array.isArray(doc.materials) ? doc.materials : [];
    materials.forEach(item => {
      const code = item.material_code || item.materialCode || '';
      if (!materialCodes.includes(code)) {
        return;
      }
      const rawQty = item.quantity ?? item.qty ?? item.requested_quantity ?? 0;
      const qty = Number(rawQty) || 0;
      monthly[mIndex][code] = (monthly[mIndex][code] || 0) + qty;
    });
  });
  const months = [];
  for (let i = 0; i < 12; i++) {
    const values = materialCodes.map(code => {
      return {
        code,
        quantity: monthly[i][code] || 0
      };
    });
    months.push({
      month: i + 1,
      values
    });
  }
  return {
    code: 200,
    message: '获取成功',
    data: {
      year: targetYear,
      materialCodes,
      months
    }
  };
}

async function getCableMonthlyStats(data) {
  const codes = ['GL001', 'GL002', 'GL003', 'GL004', 'GL005'];
  return await getOutboundMaterialMonthlyStats(data, codes);
}

async function getGjxMonthlyStats(data) {
  const codes = ['GJX002', 'GJX003', 'GJX004'];
  return await getOutboundMaterialMonthlyStats(data, codes);
}

async function getSplitterMonthlyStats(data) {
  const codes = ['GFLQ001', 'GFLQ002', 'GFLQ003', 'GFLQ004', 'GFLQ005', 'GFLQ006'];
  return await getOutboundMaterialMonthlyStats(data, codes);
}

async function getFxMonthlyStats(data) {
  const codes = ['GFX002', 'GFX003', 'GFX004'];
  return await getOutboundMaterialMonthlyStats(data, codes);
}

// 获取出库单列表
async function getOutboundOrderList(data) {
  const { page = 1, pageSize = 10, status, creator, recipient, keyword, adv_creator, adv_material, start_time, end_time, company } = data || {};
  
  const outboundOrderCollection = db.collection('outbound_orders');
  let query = outboundOrderCollection;
  
  // 添加筛选条件
  const whereConditions = {};
  if (status) {
    whereConditions.status = status;
  }
  if (creator) {
    whereConditions.creator = creator;
  }
  if (recipient) {
    whereConditions.recipient = recipient;
  }
  if (company) {
    whereConditions.company = company;
  }
  
  // 构建高级搜索过滤条件
  const andParts = [];
  if (Object.keys(whereConditions).length > 0) {
    andParts.push(whereConditions);
  }

  // 关键字模糊搜索：项目名称或出库单号
  if (keyword && String(keyword).trim() !== '') {
    const kw = String(keyword).trim();
    const reg = new RegExp(kw, 'i');
    andParts.push(db.command.or([
      { project_name: reg },
      { order_number: reg }
    ]));
  }

  // 高级搜索：创建人（creator 或 creator_name）
  if (adv_creator && String(adv_creator).trim() !== '') {
    const regCreator = new RegExp(String(adv_creator).trim(), 'i');
    andParts.push(db.command.or([
      { creator: regCreator },
      { creator_name: regCreator }
    ]));
  }

  // 高级搜索：物料（materials.material_name 或 materials.material_code）
  if (adv_material && String(adv_material).trim() !== '') {
    const regMat = new RegExp(String(adv_material).trim(), 'i');
    andParts.push(db.command.or([
      { 'materials.material_name': regMat },
      { 'materials.material_code': regMat }
    ]));
  }

  // 高级搜索：创建时间范围
  if ((start_time && Number(start_time) > 0) || (end_time && Number(end_time) > 0)) {
    const range = {};
    if (start_time && Number(start_time) > 0) {
      range[db.command.gte] = Number(start_time);
    }
    if (end_time && Number(end_time) > 0) {
      range[db.command.lte] = Number(end_time);
    }
    andParts.push({ create_time: range });
  }

  const filterExpr = andParts.length > 0 ? db.command.and(andParts) : {};
  query = andParts.length > 0 ? query.where(filterExpr) : query;
  
  // 获取总数
  const countResult = await query.count();
  const total = countResult.total;
  
  // 获取分页数据
  const result = await query
    .orderBy('create_time', 'desc')
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .get();
  
  return {
    code: 200,
    message: '获取成功',
    data: {
      list: result.data,
      total: total,
      page: page,
      pageSize: pageSize
    }
  };
}

// 获取出库单详情
async function getOutboundOrderDetail(data) {
  const { id } = data;
  
  if (!id) {
    return {
      code: 400,
      message: '出库单ID不能为空'
    };
  }
  
  const outboundOrderCollection = db.collection('outbound_orders');
  const result = await outboundOrderCollection.doc(id).get();
  
  if (result.data.length === 0) {
    return {
      code: 404,
      message: '出库单不存在'
    };
  }
  
  return {
    code: 200,
    message: '获取成功',
    data: result.data[0]
  };
}

async function listUsedProjects(data) {
  const company = String(data && data.company != null ? data.company : '').trim();
  const col = db.collection('outbound_orders');
  const cmd = db.command;
  const where = { status: cmd.in(['pending', 'approved', 'completed']) };
  if (company.length > 0) {
    where.company = company;
  }
  const res = await col.where(where).field({ composition_details: 1, order_number: 1 }).get();
  const projectMap = new Map();
  const list = res && Array.isArray(res.data) ? res.data : [];
  list.forEach(order => {
    const idVal = order && order._id != null ? String(order._id).trim() : '';
    const orderNo = order && order.order_number != null ? String(order.order_number).trim() : '';
    const comp = Array.isArray(order && order.composition_details) ? order.composition_details : [];
    comp.forEach(item => {
      const name = item && item.projectName != null ? String(item.projectName).trim() : '';
      if (!name) return;
      const key = name.toLowerCase();
      const base = projectMap.get(key) || { projectName: name, orderNumbers: [], orderIds: [], records: [] };
      if (orderNo && !base.orderNumbers.includes(orderNo)) {
        base.orderNumbers.push(orderNo);
      }
      if (idVal && !base.orderIds.includes(idVal)) {
        base.orderIds.push(idVal);
      }
      const codeRaw = item && item.materialCode != null ? item.materialCode : '';
      const nameRaw = item && item.materialName != null ? item.materialName : '';
      const specRaw = item && item.specification != null ? item.specification : '';
      const unitRaw = item && item.unit != null ? item.unit : '';
      const qtyRaw = item && item.quantity != null ? item.quantity : 0;
      const rec = {
        projectName: name,
        materialCode: codeRaw != null ? String(codeRaw).trim() : '',
        materialName: nameRaw != null ? String(nameRaw).trim() : '',
        specification: specRaw != null ? String(specRaw).trim() : '',
        unit: unitRaw != null ? String(unitRaw).trim() : '',
        quantity: Number(qtyRaw) || 0,
        orderId: idVal,
        orderNumber: orderNo
      };
      base.records.push(rec);
      projectMap.set(key, base);
    });
  });
  const dataList = Array.from(projectMap.values());
  return { code: 200, message: 'ok', data: dataList };
}

// 审批通过出库单
async function approveOutboundOrder(data) {
  const { id, approver, comment } = data;
  
  if (!id) {
    return {
      code: 400,
      message: '出库单ID不能为空'
    };
  }
  
  const outboundOrderCollection = db.collection('outbound_orders');
  
  // 获取出库单详情
  const orderResult = await outboundOrderCollection.doc(id).get();
  if (orderResult.data.length === 0) {
    return {
      code: 404,
      message: '出库单不存在'
    };
  }
  
  const order = orderResult.data[0];
  if (order.status !== 'pending') {
    return {
      code: 400,
      message: '该出库单已处理，无法重复审批'
    };
  }
  
  if (!approver) {
    return { code: 400, message: '审批人不能为空' };
  }
  const normalizeRole = (role) => {
    const r = String(role || '').toLowerCase();
    if (r === 'approver' || r === 'approve') return 'approve';
    if (r === 'manager' || r === 'manger') return 'manger';
    if (r === 'developer' || r === 'admin' || r === 'develop') return 'developer';
    return r;
  };
  const usersCol = db.collection('users');
  const ures = await usersCol.where({ username: approver, status: 'active' }).get();
  const u = ures.data && ures.data[0];
  if (!u) return { code: 404, message: '审批人不存在' };
  if (String(u.company || '') !== String(order.company || '')) {
    return { code: 403, message: '审批人公司与单据公司不一致' };
  }
  const role = normalizeRole(u.role);
  if (!['manger', 'developer'].includes(role)) {
    return { code: 403, message: '无权限审批出库单' };
  }

  // 若尚未扣减库存（旧数据兼容），在审批通过时补扣
  const alreadyDeducted = !!order.inventory_deducted;
  if (!alreadyDeducted) {
    const stockCheckResult = await checkStock(order.materials, order.company);
    if (stockCheckResult.code !== 200) {
      return stockCheckResult;
    }
    const invResult = await updateInventoryForOutbound(order.materials, order.company);
    if (invResult.code !== 200) {
      return invResult;
    }
  }

  // 更新出库单状态
  const updateTime = Date.now();
  await outboundOrderCollection.doc(id).update({
    status: 'approved',
    approver: approver,
    approval_time: updateTime,
    approval_comment: comment || '',
    update_time: updateTime,
    inventory_deducted: true
  });
  
  return {
    code: 200,
    message: '审批通过'
  };
}

// 拒绝出库单
async function rejectOutboundOrder(data) {
  const { id, approver, comment } = data;
  
  if (!id) {
    return {
      code: 400,
      message: '出库单ID不能为空'
    };
  }
  
  const outboundOrderCollection = db.collection('outbound_orders');
  
  // 获取出库单详情
  const orderResult = await outboundOrderCollection.doc(id).get();
  if (orderResult.data.length === 0) {
    return {
      code: 404,
      message: '出库单不存在'
    };
  }
  
  const order = orderResult.data[0];
  if (order.status !== 'pending') {
    return {
      code: 400,
      message: '该出库单已处理，无法重复审批'
    };
  }
  
  if (!approver) {
    return { code: 400, message: '审批人不能为空' };
  }
  const normalizeRole = (role) => {
    const r = String(role || '').toLowerCase();
    if (r === 'approver' || r === 'approve') return 'approve';
    if (r === 'manager' || r === 'manger') return 'manger';
    if (r === 'developer' || r === 'admin' || r === 'develop') return 'developer';
    return r;
  };
  const usersCol = db.collection('users');
  const ures = await usersCol.where({ username: approver, status: 'active' }).get();
  const u = ures.data && ures.data[0];
  if (!u) return { code: 404, message: '审批人不存在' };
  if (String(u.company || '') !== String(order.company || '')) {
    return { code: 403, message: '审批人公司与单据公司不一致' };
  }
  const role = normalizeRole(u.role);
  if (!['manger', 'developer'].includes(role)) {
    return { code: 403, message: '无权限审批出库单' };
  }

  // 若已扣减库存，则驳回时恢复库存
  const needRevert = !!order.inventory_deducted;
  if (needRevert && Array.isArray(order.materials) && order.materials.length > 0) {
    const revert = await revertInventoryForOutbound(order.materials, order.company);
    if (!revert || revert.code !== 200) {
      return revert || { code: 500, message: '库存恢复失败' };
    }
  }

  // 更新出库单状态
  const updateTime = Date.now();
  await outboundOrderCollection.doc(id).update({
    status: 'rejected',
    approver: approver,
    approval_time: updateTime,
    approval_comment: comment || '',
    update_time: updateTime,
    inventory_deducted: false
  });

  return {
    code: 200,
    message: '出库单已拒绝'
  };
}

// 完成出库（实际出库）
async function completeOutboundOrder(data) {
  const { id, actual_materials, operator } = data;
  
  if (!id) {
    return {
      code: 400,
      message: '出库单ID不能为空'
    };
  }
  if (!operator) {
    return { code: 400, message: '操作人不能为空' };
  }
  
  const outboundOrderCollection = db.collection('outbound_orders');
  
  // 获取出库单详情
  const orderResult = await outboundOrderCollection.doc(id).get();
  if (orderResult.data.length === 0) {
    return {
      code: 404,
      message: '出库单不存在'
    };
  }
  
  const order = orderResult.data[0];
  if (order.status !== 'approved') {
    return {
      code: 400,
      message: '该出库单未审批通过，无法出库'
    };
  }
  
  const normalizeRole = (role) => {
    const r = String(role || '').toLowerCase();
    if (r === 'approver' || r === 'approve') return 'approve';
    if (r === 'manager' || r === 'manger') return 'manger';
    if (r === 'developer' || r === 'admin' || r === 'develop') return 'developer';
    return r;
  };
  const usersCol = db.collection('users');
  const ures = await usersCol.where({ username: operator, status: 'active' }).get();
  const u = ures.data && ures.data[0];
  if (!u) return { code: 404, message: '操作人不存在' };
  if (String(u.company || '') !== String(order.company || '')) {
    return { code: 403, message: '操作人公司与单据公司不一致' };
  }
  const role = normalizeRole(u.role);
  if (role !== 'approve') {
    return { code: 403, message: '仅仓库管理员(approve)可完成出库' };
  }
  if (String(order.warehouse_admin || '') !== String(u.username || '')) {
    return { code: 403, message: '非指定仓库管理员，无法完成出库' };
  }
  
  // 更新出库单状态
  const updateTime = Date.now();
  await outboundOrderCollection.doc(id).update({
    status: 'completed',
    actual_date: updateTime,
    update_time: updateTime
  });
  
  return {
    code: 200,
    message: '出库完成'
  };
}

// 取消出库（审批通过后允许取消并恢复库存）
async function cancelOutboundOrder(data) {
  const { id, operator } = data || {};
  if (!id) return { code: 400, message: '出库单ID不能为空' };
  if (!operator) return { code: 400, message: '操作人不能为空' };
  const outboundOrderCollection = db.collection('outbound_orders');
  const orderResult = await outboundOrderCollection.doc(id).get();
  if (!orderResult.data || orderResult.data.length === 0) return { code: 404, message: '出库单不存在' };
  const order = orderResult.data[0];
  if (order.status !== 'approved') return { code: 400, message: '仅待出库的单据可取消' };
  const normalizeRole = (role) => {
    const r = String(role || '').toLowerCase();
    if (r === 'approver' || r === 'approve') return 'approve';
    if (r === 'manager' || r === 'manger') return 'manger';
    if (r === 'developer' || r === 'admin' || r === 'develop') return 'developer';
    return r;
  };
  const usersCol = db.collection('users');
  const ures = await usersCol.where({ username: operator, status: 'active' }).get();
  const u = ures.data && ures.data[0];
  if (!u) return { code: 404, message: '操作人不存在' };
  if (String(u.company || '') !== String(order.company || '')) return { code: 403, message: '操作人公司与单据公司不一致' };
  const role = normalizeRole(u.role);
  if (role !== 'approve') return { code: 403, message: '仅仓库管理员(approve)可取消出库' };
  if (String(order.warehouse_admin || '') !== String(u.username || '')) return { code: 403, message: '非指定仓库管理员，无法取消出库' };
  const revert = await revertInventoryForOutbound(order.materials, order.company);
  if (revert.code !== 200) return revert;
  const updateTime = Date.now();
  await outboundOrderCollection.doc(id).update({ status: 'canceled', update_time: updateTime, inventory_deducted: false });
  return { code: 200, message: '已取消出库' };
}

async function batchDeleteOutboundOrders(data) {
  const { ids, operator } = data || {};
  if (!Array.isArray(ids) || ids.length === 0) {
    return { code: 400, message: '缺少要删除的出库单ID列表' };
  }
  if (!operator) {
    return { code: 400, message: '操作人不能为空' };
  }
  const usersCol = db.collection('users');
  const ures = await usersCol.where({ username: operator, status: 'active' }).get();
  const user = ures.data && ures.data[0];
  if (!user) {
    return { code: 404, message: '操作人不存在或未激活' };
  }
  const normalizeRole = (role) => {
    const r = String(role || '').toLowerCase();
    if (r === 'approver' || r === 'approve') return 'approve';
    if (r === 'manager' || r === 'manger') return 'manger';
    if (r === 'developer' || r === 'admin' || r === 'develop') return 'developer';
    return r;
  };
  const role = normalizeRole(user.role);
  if (role !== 'developer') {
    return { code: 403, message: '仅开发角色账号可批量删除出库单' };
  }
  const col = db.collection('outbound_orders');
  const success = [];
  const failed = [];
  for (const rawId of ids) {
    const id = String(rawId || '').trim();
    if (!id) continue;
    try {
      const detail = await col.doc(id).get();
      if (!detail.data || detail.data.length === 0) {
        failed.push({ id, message: '出库单不存在' });
        continue;
      }
      const order = detail.data[0];
      const materials = Array.isArray(order.materials) ? order.materials : [];
      const needRevert = !!order.inventory_deducted && materials.length > 0;
      if (needRevert) {
        const revert = await revertInventoryForOutbound(materials, order.company);
        if (!revert || revert.code !== 200) {
          const msg = revert && revert.message ? revert.message : '库存回退失败';
          failed.push({ id, message: msg });
          continue;
        }
      }
      await col.doc(id).remove();
      success.push(id);
    } catch (e) {
      failed.push({ id, message: e && e.message ? e.message : '删除失败' });
    }
  }
  return {
    code: 200,
    message: '批量删除完成',
    data: { success, failed }
  };
}

// 导出 PDF（服务端生成并返回 base64）
async function exportOutboundOrderPdf(data) {
  const { id, order: orderInput } = data || {};
  let order = orderInput;
  if (!order) {
    if (!id) {
      return { code: 400, message: '缺少出库单ID或订单数据' };
    }
    const outboundOrderCollection = db.collection('outbound_orders');
    const result = await outboundOrderCollection.doc(id).get();
    if (!result.data || result.data.length === 0) {
      return { code: 404, message: '出库单不存在' };
    }
    order = result.data[0];
  }
  if (order.status !== 'completed') {
    return { code: 403, message: '仅已完成的出库单可以导出' };
  }

  // 动态加载 pdfkit
  let PDFDocument;
  try { PDFDocument = require('pdfkit'); } catch (e) {
    return { code: 500, message: '服务器缺少 pdfkit 依赖，请在云函数依赖中添加', error: e.message };
  }
  const path = require('path');
  const fs = require('fs');

  // 生成 PDF 内容（纵向）
  const doc = new PDFDocument({ size: 'A4', layout: 'portrait', margin: 40 });
  const chunks = [];
  return await new Promise((resolve) => {
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', async () => {
      try {
        const buffer = Buffer.concat(chunks);
        const base64 = buffer.toString('base64');
        let fileID = null;
        try {
          const cloudPath = `outbound_pdfs/${order.order_number || Date.now()}.pdf`;
          const uploadRes = await uniCloud.uploadFile({
            cloudPath,
            fileContent: buffer
          });
          if (uploadRes && uploadRes.fileID) {
            fileID = uploadRes.fileID;
          }
        } catch (e) {}
        resolve({
          code: 200,
          message: '导出成功',
          data: {
            filename: `出库单_${order.order_number || Date.now()}.pdf`,
            base64,
            fileID,
            fontUsed: cnFontPath || 'default'
          }
        });
      } catch (e) {
        resolve({ code: 500, message: '生成PDF失败', error: e && e.message ? e.message : String(e) });
      }
    });

    // 选择中文字体，避免中文乱码
    const fontCandidates = [
      'fonts/NotoSansSC-Regular.otf',
      'fonts/SourceHanSansCN-Regular.otf',
      'fonts/msyh.ttf',
      'C:/Windows/Fonts/simhei.ttf',
      'C:/Windows/Fonts/msyh.ttf',
      'C:/Windows/Fonts/msyhl.ttf',
      '/usr/share/fonts/truetype/noto/NotoSansCJKsc-Regular.ttf'
    ];
    let cnFontPath = null;
    for (const rel of fontCandidates) {
      const p = path.isAbsolute(rel) ? rel : path.join(__dirname, rel);
      if (fs.existsSync(p)) { cnFontPath = p; break; }
    }
    // 兜底：扫描项目 fonts 目录下的 .ttf/.otf 文件，选择首个
    if (!cnFontPath) {
      const fontsDir = path.join(__dirname, 'fonts');
      if (fs.existsSync(fontsDir)) {
        const files = fs.readdirSync(fontsDir).filter(name => /\.(ttf|otf)$/i.test(name));
        if (files.length > 0) {
          cnFontPath = path.join(fontsDir, files[0]);
        }
      }
    }
    if (cnFontPath) {
      doc.registerFont('CN', cnFontPath);
      doc.font('CN');
    }

    const statusText = String(order.status || '');
    const outboundTime = order.actual_date || order.update_time || null;
    const approvalStatusLabel = (s) => {
      if (s === 'approved' || s === 'completed') return '审批通过';
      if (s === 'pending') return '待审批';
      if (s === 'rejected') return '已拒绝';
      if (s === 'canceled') return '已取消';
      if (s === 'draft') return '草稿';
      return s || '未知状态';
    };
    const materialStatusLabel = (s) => {
      if (s === 'completed') return '已出库';
      if (s === 'approved') return '待出库';
      if (s === 'pending') return '待审批';
      if (s === 'rejected') return '已拒绝';
      if (s === 'canceled') return '已取消';
      return s || '未知状态';
    };

    const startX = doc.page.margins.left;
    const contentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const colWidth = contentWidth / 4;
    const lineHeight = 18;

    doc.fontSize(18).text('出 库 单', startX, doc.y, { width: contentWidth, align: 'center' });
    doc.moveDown(0.5);

    doc.fontSize(12).text(`工程名称：${order.project_name || '-'}`, startX, doc.y, { width: contentWidth, align: 'left' });
    doc.moveDown(0.3);

    doc.fontSize(11);
    let y = doc.y;
    const row1 = [
      `创建人员：${order.creator || '-'}`,
      `审批人员：${order.approver_name || order.approver || '-'}`,
      `领料人员：${order.recipient || '-'}`,
      `物料状态：${materialStatusLabel(statusText)}`
    ];
    const row2 = [
      `创建时间：${formatDateOnly(order.create_time)}`,
      `审批时间：${formatDateOnly(order.approval_time)}`,
      `领料时间：${formatDateOnly(outboundTime)}`,
      `审批状态：${approvalStatusLabel(statusText)}`
    ];
    const metaRows = [row1, row2];
    metaRows.forEach((row) => {
      let x = startX;
      row.forEach((txt) => {
        doc.text(String(txt || ''), x, y, { width: colWidth, align: 'left' });
        x += colWidth;
      });
      y += lineHeight;
    });
    doc.y = y;
    doc.moveDown(0.8);

    doc.fontSize(16).text('物料汇总清单', startX, doc.y, { width: contentWidth, align: 'center' });
    doc.moveDown(0.3);
    doc.fontSize(11);
    const summaryRows = (order.materials || []).map((m, i) => [
      String(i + 1),
      m.warehouse || '',
      m.material_code || '',
      m.material_name || '',
      m.specification || '',
      m.unit || '',
      String(m.requested_quantity || 0),
      order.order_number || ''
    ]);
    drawTable(doc, ['序号', '仓库', '物料编码', '物料名称', '规格型号', '单位', '申请数量', '出库单号'], summaryRows);

    doc.moveDown(0.5);
    doc.fontSize(11).text('附件：出库清单明细表', startX, doc.y, { width: contentWidth, align: 'left' });

  const comp = Array.isArray(order.composition_details) ? order.composition_details : [];
  if (comp.length > 0) {
      doc.addPage({ size: 'A4', layout: 'landscape', margin: 40 });
      const detailContentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
      const detailStartX = doc.page.margins.left;
      const detailTitle = order.order_number ? `出库清单明细表_${order.order_number}` : '出库清单明细表';
      doc.fontSize(16).text(detailTitle, detailStartX, doc.y, { width: detailContentWidth, align: 'center' });
      doc.moveDown(0.3);
      doc.fontSize(11);
      const detailRows = comp.map((c, idx) => [
        String(idx + 1),
        c.projectName || order.project_name || '',
        c.materialCode || '',
        c.materialName || '',
        c.specification || '',
        c.unit || '',
        String(c.quantity || 0),
        c.remark || ''
      ]);
      drawTable(doc, ['序号', '工程名称', '物料编码', '物料名称', '规格型号', '单位', '数量', '备注'], detailRows);
    }

    doc.end();
  });
}

// 导出 Excel（xlsx，服务端生成 base64）
async function exportOutboundOrderExcel(data) {
  const { id, order: orderInput } = data || {};
  let order = orderInput;
  if (!order) {
    if (!id) {
      return { code: 400, message: '缺少出库单ID或订单数据' };
    }
    const outboundOrderCollection = db.collection('outbound_orders');
    const result = await outboundOrderCollection.doc(id).get();
    if (!result.data || result.data.length === 0) {
      return { code: 404, message: '出库单不存在' };
    }
    order = result.data[0];
  }
  if (order.status !== 'completed') {
    return { code: 403, message: '仅已完成的出库单可以导出' };
  }

  // 动态加载 exceljs
  let ExcelJS;
  try { ExcelJS = require('exceljs'); } catch (e) {
    return { code: 500, message: '服务器缺少 exceljs 依赖，请在云函数依赖中添加', error: e.message };
  }

  const wb = new ExcelJS.Workbook();
  wb.creator = '出库管理系统';
  wb.created = new Date();

  const makeSheet = (title, headers, rows) => {
    const ws = wb.addWorksheet(title);
    // 列定义（尽量与 PDF 调整保持一致的视觉宽度）
    const widths = headers.length === 9
      ? [6, 16, 9, 20, 16, 10, 10, 16, 30]
      : headers.length === 8
      // 汇总：适当减小“仓库/物料编码/规格型号”，增加“出库单号”
      ? [6, 12, 12, 22, 18, 10, 12, 26]
      : new Array(headers.length).fill(14);
    ws.columns = headers.map((h, i) => ({ header: h, key: `c${i}`, width: widths[i] }));

    // 标题行（合并居中）
    ws.spliceRows(1, 0, []);
    const lastCol = String.fromCharCode('A'.charCodeAt(0) + headers.length - 1);
    ws.mergeCells(`A1:${lastCol}1`);
    ws.getCell('A1').value = title;
    ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getCell('A1').font = { bold: true, size: 14 };

    // 表头样式
    const headerRow = ws.getRow(2);
    headerRow.font = { bold: true };
    headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
    headerRow.height = 20;
    headerRow.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } };
      cell.border = {
        top: { style: 'thin' }, left: { style: 'thin' },
        bottom: { style: 'thin' }, right: { style: 'thin' }
      };
    });

    // 出库单号列头部字体适度减小
    const orderNoIdx = headers.indexOf('出库单号') + 1; // exceljs 列从1开始
    if (orderNoIdx > 0) {
      headerRow.getCell(orderNoIdx).font = { bold: true, size: 11 };
    }

    // 数据行
    rows.forEach((r) => ws.addRow(r.map(v => v ?? '')));
    ws.eachRow((row, rowNumber) => {
      if (rowNumber <= 2) return;
      row.height = 18;
      row.eachCell((cell, colNumber) => {
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: false };
        cell.border = {
          top: { style: 'thin' }, left: { style: 'thin' },
          bottom: { style: 'thin' }, right: { style: 'thin' }
        };
        if (orderNoIdx > 0 && colNumber === orderNoIdx) {
          cell.font = { size: 10 };
        }
      });
    });

    // 冻结首行与表头
    ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 2 }];
    return ws;
  };

  makeSheet('出库清单汇总表', ['序号', '仓库', '物料编码', '物料名称', '规格型号', '单位', '申请数量', '出库单号'], (order.materials || []).map((m, i) => [
    String(i + 1), m.warehouse || '', m.material_code || '', m.material_name || '', m.specification || '', m.unit || '', Number(m.requested_quantity || 0), order.order_number || ''
  ]));

  makeSheet('出库清单明细表', ['序号', '工程名称', '物料编码', '物料名称', '规格型号', '单位', '数量', '备注', '出库单号'], (order.composition_details || []).map((c, i) => [
    String(i + 1), c.projectName || '', c.materialCode || '', c.materialName || '', c.specification || '', c.unit || '', Number(c.quantity || 0), c.remark || '', order.order_number || ''
  ]));

  const buffer = await wb.xlsx.writeBuffer();
  const base64 = Buffer.from(buffer).toString('base64');
  let fileID = null;
  try {
    const cloudPath = `outbound_excels/${order.order_number || Date.now()}.xlsx`;
    const uploadRes = await uniCloud.uploadFile({
      cloudPath,
      fileContent: buffer
    });
    if (uploadRes && uploadRes.fileID) {
      fileID = uploadRes.fileID;
    }
  } catch (e) {}
  return {
    code: 200,
    message: '导出成功',
    data: {
      filename: `出库单_${order.order_number || Date.now()}.xlsx`,
      base64,
      fileID
    }
  };
}

async function exportOutboundOrdersPdfZip(data) {
  const { ids } = data || {};
  if (!Array.isArray(ids) || ids.length === 0) {
    return { code: 400, message: '缺少要导出的出库单ID列表' };
  }
  let JSZip;
  try { JSZip = require('jszip'); } catch (e) {
    return { code: 500, message: '服务器缺少 jszip 依赖，请在云函数依赖中添加', error: e.message };
  }
  const zip = new JSZip();
  const success = [];
  const failed = [];
  for (const rawId of ids) {
    const id = rawId != null ? String(rawId).trim() : '';
    if (!id) continue;
    try {
      const res = await exportOutboundOrderPdf({ id });
      if (!res || res.code !== 200 || !res.data || !res.data.base64) {
        const msg = res && res.message ? String(res.message) : '导出失败';
        failed.push({ id, message: msg });
        continue;
      }
      const d = res.data;
      const b64 = String(d.base64 || '');
      if (!b64) {
        failed.push({ id, message: '导出结果为空' });
        continue;
      }
      const buf = Buffer.from(b64, 'base64');
      const fname = d.filename && String(d.filename).length > 0
        ? String(d.filename)
        : `OUT_${id}.pdf`;
      zip.file(fname, buf);
      success.push(id);
    } catch (e) {
      const msg = e && e.message ? String(e.message || e) : '导出异常';
      failed.push({ id, message: msg });
    }
  }
  if (success.length === 0) {
    return {
      code: 400,
      message: '没有可导出的出库单',
      data: { success: [], failed }
    };
  }
  const buffer = await zip.generateAsync({ type: 'nodebuffer' });
  const base64 = buffer.toString('base64');
  let fileID = null;
  try {
    const cloudPath = `outbound_zip/${Date.now()}_${success.length}.zip`;
    const uploadRes = await uniCloud.uploadFile({
      cloudPath,
      fileContent: buffer
    });
    if (uploadRes && uploadRes.fileID) {
      fileID = uploadRes.fileID;
    }
  } catch (e) {}
  const filename = `出库单批量导出_${Date.now()}.zip`;
  return {
    code: 200,
    message: '批量导出完成',
    data: {
      filename,
      base64,
      fileID,
      total: Array.isArray(ids) ? ids.length : 0,
      success,
      failed
    }
  };
}

async function exportOutboundOrdersExcelZip(data) {
  const { ids } = data || {};
  if (!Array.isArray(ids) || ids.length === 0) {
    return { code: 400, message: '缺少要导出的出库单ID列表' };
  }
  let JSZip;
  try { JSZip = require('jszip'); } catch (e) {
    return { code: 500, message: '服务器缺少 jszip 依赖，请在云函数依赖中添加', error: e.message };
  }
  const zip = new JSZip();
  const success = [];
  const failed = [];
  for (const rawId of ids) {
    const id = rawId != null ? String(rawId).trim() : '';
    if (!id) continue;
    try {
      const res = await exportOutboundOrderExcel({ id });
      if (!res || res.code !== 200 || !res.data || !res.data.base64) {
        const msg = res && res.message ? String(res.message) : '导出失败';
        failed.push({ id, message: msg });
        continue;
      }
      const d = res.data;
      const b64 = String(d.base64 || '');
      if (!b64) {
        failed.push({ id, message: '导出结果为空' });
        continue;
      }
      const buf = Buffer.from(b64, 'base64');
      const fname = d.filename && String(d.filename).length > 0
        ? String(d.filename)
        : `OUT_${id}.xlsx`;
      zip.file(fname, buf);
      success.push(id);
    } catch (e) {
      const msg = e && e.message ? String(e.message || e) : '导出异常';
      failed.push({ id, message: msg });
    }
  }
  if (success.length === 0) {
    return {
      code: 400,
      message: '没有可导出的出库单',
      data: { success: [], failed }
    };
  }
  const buffer = await zip.generateAsync({ type: 'nodebuffer' });
  const base64 = buffer.toString('base64');
  let fileID = null;
  try {
    const cloudPath = `outbound_zip/${Date.now()}_${success.length}.zip`;
    const uploadRes = await uniCloud.uploadFile({
      cloudPath,
      fileContent: buffer
    });
    if (uploadRes && uploadRes.fileID) {
      fileID = uploadRes.fileID;
    }
  } catch (e) {}
  const filename = `出库单Excel批量导出_${Date.now()}.zip`;
  return {
    code: 200,
    message: '批量导出完成',
    data: {
      filename,
      base64,
      fileID,
      total: Array.isArray(ids) ? ids.length : 0,
      success,
      failed
    }
  };
}

function formatTimeLocal(ts) {
  if (!ts) return '-';
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${y}-${m}-${day} ${hh}:${mm}:${ss}`;
}

function formatDateOnly(ts) {
  const full = formatTimeLocal(ts);
  if (!full) return '-';
  return String(full).slice(0, 10);
}

// 简易表格绘制
function drawTable(doc, headers, rows) {
  const startX = doc.page.margins.left;
  const bottomY = doc.page.height - doc.page.margins.bottom;
  const contentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  let y = doc.y;

  // 根据页面可用宽度自适应列宽
  const isDetail8Cols = headers.length === 8 && headers.indexOf('工程名称') >= 0;
  const isSummary8Cols = headers.length === 8 && headers.indexOf('仓库') >= 0 && headers.indexOf('申请数量') >= 0;
  const weights = headers.length === 9
    ? [0.06, 0.13, 0.09, 0.16, 0.14, 0.08, 0.08, 0.08, 0.18]
    : isSummary8Cols
    // 汇总：序号 / 仓库 / 物料编码 / 物料名称 / 规格型号 / 单位 / 申请数量 / 出库单号
    ? [0.06, 0.12, 0.12, 0.18, 0.15, 0.08, 0.10, 0.19]
    : isDetail8Cols
    // 明细（横向）：序号 / 工程名称 / 物料编码 / 物料名称 / 规格型号 / 单位 / 数量 / 备注
    // 在上一版基础上：序号-0.01，编码-0.04，名称-0.03，规格型号-0.03，工程名称+0.11
    // 上一版：0.06, 0.37, 0.13, 0.13, 0.13, 0.06, 0.07, 0.05
    // 本版：0.05, 0.48, 0.09, 0.10, 0.10, 0.06, 0.07, 0.05
    ? [0.05, 0.48, 0.09, 0.10, 0.10, 0.06, 0.07, 0.05]
    // 其他情况回退平均分配
    : new Array(headers.length).fill(1 / headers.length);
  const colWidths = weights.map(w => Math.floor(w * contentWidth));

  const drawHeader = () => {
    let x = startX;
    const headerHeight = 22;
    for (let i = 0; i < headers.length; i++) {
      doc.save();
      doc.rect(x, y, colWidths[i], headerHeight).fill('#f2f2f2').stroke();
      doc.restore();
      doc.text(headers[i], x + 4, y + 4, { width: colWidths[i] - 8, align: 'center' });
      x += colWidths[i];
    }
    y += headerHeight;
  };

  drawHeader();

  const lineHeight = 16;
  for (const r of rows) {
    const rowHeight = lineHeight;

    if (y + rowHeight > bottomY - 10) {
      doc.addPage();
      y = doc.page.margins.top;
      drawHeader();
    }

    let x = startX;
    for (let i = 0; i < headers.length; i++) {
      const cellText = String(r[i] ?? '');
      doc.rect(x, y, colWidths[i], rowHeight).stroke();
      const maxWidth = colWidths[i] - 8;
      const fitText = (text, maxW) => {
        const t = String(text ?? '');
        if (doc.widthOfString(t) <= maxW) return t;
        const ellipsis = '…';
        let low = 0, high = t.length;
        while (low < high) {
          const mid = Math.floor((low + high) / 2);
          const s = t.slice(0, mid) + ellipsis;
          if (doc.widthOfString(s) <= maxW) low = mid + 1; else high = mid;
        }
        return t.slice(0, Math.max(low - 1, 0)) + ellipsis;
      };
      const drawText = fitText(cellText, maxWidth);
      doc.text(drawText, x + 4, y + 4, { width: maxWidth, align: 'center', lineBreak: false });
      x += colWidths[i];
    }
    y += rowHeight;
  }
}

// 检查库存是否充足
async function checkStock(materials, company) {
  try {
    const inventoryCollection = db.collection('inventory');
    const cmd = db.command;
    for (const material of materials) {
      const code = material.material_code;
      const warehouse = material.warehouse;
      const requested_quantity = material.requested_quantity;
      if (!code || !warehouse || !requested_quantity) {
        return { code: 400, message: `物料信息不完整: ${JSON.stringify(material)}` };
      }
      const cond = company ? { material_code: code, warehouse, company } : { material_code: code, warehouse };
      const result = await inventoryCollection.where(cond).get();
      if (!result.data || result.data.length === 0) {
        return { code: 400, message: `物料 ${code} 在仓库 ${warehouse} 中无库存` };
      }
      const totalAvailable = result.data.reduce((sum, inv) => sum + Number(inv.available_quantity ?? inv.quantity ?? 0), 0);
      if (totalAvailable < Number(requested_quantity)) {
        return { code: 400, message: `物料 ${code} 库存不足，可用数量: ${totalAvailable}，申请数量: ${requested_quantity}` };
      }
    }
    return { code: 200, message: '库存检查通过' };
  } catch (error) {
    console.error('库存检查失败:', error);
    return {
      code: 500,
      message: '库存检查失败: ' + error.message
    };
  }
}

// 更新库存（出库）
async function updateInventoryForOutbound(materials, company) {
  try {
    const inventoryCollection = db.collection('inventory');
    const cmd = db.command;
    for (const material of materials) {
      const code = material.material_code;
      const warehouse = material.warehouse;
      const quantity = Number(material.actual_quantity ?? material.requested_quantity ?? 0);
      if (!code || !warehouse || !(quantity > 0)) {
        throw new Error(`物料信息不完整: ${JSON.stringify(material)}`);
      }
      const cond = company ? { material_code: code, warehouse, company } : { material_code: code, warehouse };
      const res = await inventoryCollection.where(cond).get();
      if (!res.data || res.data.length === 0) {
        throw new Error(`物料 ${code} 在仓库 ${warehouse} 中无库存记录`);
      }
      const inv = res.data[0];
      await inventoryCollection.doc(inv._id).update({
        quantity: cmd.inc(-quantity),
        available_quantity: cmd.inc(-quantity),
        last_outbound_time: Date.now(),
        update_time: Date.now()
      });
      console.log(`出库更新: ${code} 在 ${warehouse} 扣减 ${quantity}`);
    }
    return { code: 200, message: '库存更新成功' };
  } catch (error) {
    console.error('出库库存更新失败:', error);
    return {
      code: 500,
      message: '出库库存更新失败: ' + error.message
    };
  }
}

// 恢复库存（取消出库）
async function revertInventoryForOutbound(materials, company) {
  try {
    const inventoryCollection = db.collection('inventory');
    const cmd = db.command;
    for (const material of materials) {
      const code = material.material_code;
      const warehouse = material.warehouse;
      const quantity = Number(material.actual_quantity ?? material.requested_quantity ?? 0);
      if (!code || !warehouse || !(quantity > 0)) {
        throw new Error(`物料信息不完整: ${JSON.stringify(material)}`);
      }
      const cond = company ? { material_code: code, warehouse, company } : { material_code: code, warehouse };
      const res = await inventoryCollection.where(cond).get();
      if (!res.data || res.data.length === 0) {
        throw new Error(`物料 ${code} 在仓库 ${warehouse} 中无库存记录`);
      }
      const inv = res.data[0];
      await inventoryCollection.doc(inv._id).update({
        quantity: cmd.inc(quantity),
        available_quantity: cmd.inc(quantity),
        update_time: Date.now()
      });
      console.log(`取消出库恢复: ${code} 在 ${warehouse} 增加 ${quantity}`);
    }
    return { code: 200, message: '库存恢复成功' };
  } catch (error) {
    console.error('取消出库库存恢复失败:', error);
    return {
      code: 500,
      message: '取消出库库存恢复失败: ' + error.message
    };
  }
}

async function getNextDailyId() {
  const seqCol = db.collection('daily_sequences');
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const dateStr = `${year}${month}${day}`;
  const monthStr = `${year}${month}`;
  const key = `OUT:${monthStr}`;
  const cmd = db.command;
  const ts = Date.now();
  try {
    const upd = await seqCol.doc(key).update({ seq: cmd.inc(1), date: dateStr, prefix: 'OUT', update_time: ts });
    if (upd.updated === 1) {
      const doc = await seqCol.doc(key).get();
      const seq = Number(doc.data && doc.data[0] && doc.data[0].seq) || 1;
      const id = `${dateStr}${String(seq).padStart(3, '0')}`;
      return { code: 200, message: 'ok', data: { id, date: dateStr, seq } };
    }
    try {
      await seqCol.add({ _id: key, date: dateStr, prefix: 'OUT', seq: 0, update_time: ts });
    } catch (e) {}
    const upd2 = await seqCol.doc(key).update({ seq: cmd.inc(1), update_time: Date.now() });
    const doc2 = await seqCol.doc(key).get();
    const seq2 = Number(doc2.data && doc2.data[0] && doc2.data[0].seq) || 1;
    const id2 = `${dateStr}${String(seq2).padStart(3, '0')}`;
    return { code: 200, message: 'ok', data: { id: id2, date: dateStr, seq: seq2 } };
  } catch (e) {
    return { code: 500, message: '获取当天出库单ID失败: ' + (e && e.message ? e.message : 'unknown') };
  }
}

function generateDraftOutboundNo() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hour = String(now.getHours()).padStart(2, '0');
  const minute = String(now.getMinutes()).padStart(2, '0');
  const second = String(now.getSeconds()).padStart(2, '0');
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `OUTD${year}${month}${day}${hour}${minute}${second}${random}`;
}
