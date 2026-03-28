'use strict';

const db = uniCloud.database();
let uniPush = null;
try {
  uniPush = uniCloud.getPushManager({ appId: '__UNI__773152B', name: 'unipush2' });
  console.log('inbound-order uniPush init success for appId __UNI__773152B');
} catch (e) {
  console.error('init uniPush error', e);
}

async function sendPushToUser(username, title, content, payload) {
  try {
    if (!uniPush) {
      console.error('sendPushToUser skip: uniPush not initialized');
      return;
    }
    const uname = username != null ? String(username).trim() : '';
    if (!uname) {
      console.error('sendPushToUser skip: empty username');
      return;
    }
    console.log('sendPushToUser start', uname, title);
    const usersCol = db.collection('users');
    const messageCol = db.collection('messages');
    let user = null;
    let ures = await usersCol.where({ username: uname, status: 'active' }).limit(1).get();
    if (ures && Array.isArray(ures.data) && ures.data.length > 0) {
      user = ures.data[0];
    } else {
      ures = await usersCol.where({ name: uname, status: 'active' }).limit(1).get();
      if (ures && Array.isArray(ures.data) && ures.data.length > 0) {
        user = ures.data[0];
      }
    }
    if (!user) {
      console.error('sendPushToUser skip: user not found by username or name', uname);
      return;
    }
    const cid = user && user.pushClientId != null ? String(user.pushClientId).trim() : '';
    if (!cid) {
      console.error('sendPushToUser skip: missing pushClientId for user', uname);
      return;
    }
    console.log('sendPushToUser user found', {
      username: user.username,
      name: user.name,
      pushClientId: cid
    });
    const now = Date.now();
    try {
      await messageCol.add({
        username: user && user.username ? String(user.username) : '',
        name: user && user.name ? String(user.name) : '',
        title: title != null ? String(title) : '',
        content: content != null ? String(content) : '',
        type: payload && payload.type ? String(payload.type) : 'inbound',
        source: 'inbound-order.sendPushToUser',
        link: payload && payload.url ? String(payload.url) : '',
        payload: payload || {},
        status: 'unread',
        create_time: now
      });
    } catch (e) {
    }
    const body = {
      push_clientid: cid,
      force_notification: true,
      title: title != null ? String(title) : '',
      content: content != null ? String(content) : '',
      payload: payload || {}
    };
    console.log('sendPushToUser sending', uname, cid, body);
    const res = await uniPush.sendMessage(body);
    console.log('sendPushToUser result', res);
  } catch (err) {
    console.error('sendPushToUser error', err);
  }
}

exports.main = async (event, context) => {
  const { action, data } = event || {};
  console.log('inbound-order main start', {
    action,
    hasData: !!data,
    dataKeys: data && typeof data === 'object' ? Object.keys(data) : []
  });
  try {
    switch (action) {
      case 'create':
        console.log('inbound-order dispatch create', data);
        return await createInboundOrder(data);
      case 'save_draft':
        return await saveDraftInbound(data);
      case 'list':
        return await getInboundOrderList(data);
      case 'detail':
        return await getInboundOrderDetail(data);
      case 'approve':
        console.log('inbound-order dispatch approve', data);
        return await approveInboundOrder(data);
      case 'reject':
        return await rejectInboundOrder(data);
      case 'getApprovers':
        return await getApprovers(data);
      case 'delete_draft':
        return await deleteDraftInbound(data);
      case 'export_pdf':
        return await exportInboundOrderPdf(data);
      case 'export_excel':
        return await exportInboundOrderExcel(data);
      case 'export_zip_pdf':
        return await exportInboundOrdersPdfZip(data);
      case 'export_zip_excel':
        return await exportInboundOrdersExcelZip(data);
      case 'stats_cable_monthly':
        return await getCableMonthlyStats(data);
      case 'stats_gjx_monthly':
        return await getGjxMonthlyStats(data);
      case 'stats_splitter_monthly':
        return await getSplitterMonthlyStats(data);
      case 'stats_fx_monthly':
        return await getFiberBoxMonthlyStats(data);
      case 'batchDelete':
        return await batchDeleteInboundOrders(data);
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

// 创建入库单
async function createInboundOrder(data) {
  const { materials, creator, approver, recipient, company, attachments } = data;
  console.log('createInboundOrder start', {
    creator,
    approver,
    company,
    materialsCount: Array.isArray(materials) ? materials.length : -1
  });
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
  
  if (!approver) {
    return {
      code: 400,
      message: '审批人不能为空'
    };
  }
  if (!recipient) {
    return {
      code: 400,
      message: '收货人不能为空'
    };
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
    if (r === 'in_house') return 'in_house';
    if (r === 'out_house') return 'out_house';
    if (r === 'worker') return 'worker';
    return r;
  };
  const getUserRoles = (user) => {
    const list = [];
    if (user && Array.isArray(user.roles)) {
      user.roles.forEach(val => {
        const nr = normalizeRole(val);
        if (nr && !list.includes(nr)) {
          list.push(nr);
        }
      });
    }
    if (user && user.role != null) {
      const nr = normalizeRole(user.role);
      if (nr && !list.includes(nr)) {
        list.push(nr);
      }
    }
    return list;
  };
  const usersCol = db.collection('users');
  const ures = await usersCol.where({ username: creator, status: 'active' }).get();
  const u = ures.data && ures.data[0];
  if (!u) return { code: 403, message: '创建人不存在或未激活' };
  if (String(u.company || '') !== String(company || '')) {
    return { code: 403, message: '创建人公司与单据公司不一致' };
  }
  const roles = getUserRoles(u);
  const canCreate = roles.includes('in_house') || roles.includes('manger') || roles.includes('developer');
  if (!canCreate) {
    return { code: 403, message: '无权限创建入库单' };
  }
  const dept = String(u.department || data && data.department || '');
  const rRes = await usersCol.where({ username: recipient, status: 'active' }).get();
  const rUser = rRes.data && rRes.data[0];
  if (!rUser) {
    return { code: 404, message: '收货人不存在' };
  }
  if (String(rUser.company || '') !== String(company || '')) {
    return { code: 403, message: '收货人公司与单据公司不一致' };
  }
  const rRoles = getUserRoles(rUser);
  if (!rRoles.includes('out_house')) {
    return { code: 403, message: '收货人必须为出库角色账号' };
  }
  
  const next = await getNextInboundDailyId();
  if (!(next && next.code === 200 && next.data && next.data.id)) {
    return { code: 500, message: '无法生成入库单号' };
  }
  const orderNo = `IN${next.data.id}`;
  console.log('createInboundOrder got orderNo', orderNo);
  
  // 验证物料编码是否存在于物料品类库
  const materialCodes = materials.map(item => item.materialCode).filter(code => code);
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
  
  // 创建入库单
  const inboundOrderCollection = db.collection('inbound_orders');
  const createTime = Date.now();
  
  const result = await inboundOrderCollection.add({
    order_number: orderNo,
    creator: creator,
    approver: approver,
    recipient: recipient,
    company: company,
    department: dept,
    status: 'pending',
    materials: materials,
    attachments: Array.isArray(attachments) ? attachments : [],
    create_time: createTime,
    update_time: createTime
  });
  console.log('createInboundOrder db add result', result);
  try {
    const payload = {
      type: 'inbound',
      orderId: result.id,
      orderNumber: orderNo,
      company
    };
    if (approver) {
      console.log('createInboundOrder push approver', approver, payload);
      await sendPushToUser(
        approver,
        '有新的入库单待审批',
        `入库单${orderNo}已提交，请尽快审批`,
        payload
      );
    }
  } catch (e) {
    console.error('createInboundOrder push error', e);
  }
  return {
    code: 200,
    message: '入库单创建成功',
    data: {
      id: result.id,
      order_no: orderNo
    }
  };
}

async function saveDraftInbound(data) {
  const { materials, creator, company, attachments, id } = data || {};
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
    if (r === 'in_house') return 'in_house';
    if (r === 'out_house') return 'out_house';
    if (r === 'worker') return 'worker';
    return r;
  };
  const getUserRoles = (user) => {
    const list = [];
    if (user && Array.isArray(user.roles)) {
      user.roles.forEach(val => {
        const nr = normalizeRole(val);
        if (nr && !list.includes(nr)) {
          list.push(nr);
        }
      });
    }
    if (user && user.role != null) {
      const nr = normalizeRole(user.role);
      if (nr && !list.includes(nr)) {
        list.push(nr);
      }
    }
    return list;
  };
  const usersCol = db.collection('users');
  const ures = await usersCol.where({ username: creator, status: 'active' }).get();
  const u = ures.data && ures.data[0];
  if (!u) return { code: 403, message: '创建人不存在或未激活' };
  if (String(u.company || '') !== String(company || '')) {
    return { code: 403, message: '创建人公司与单据公司不一致' };
  }
  const roles = getUserRoles(u);
  const canCreate = roles.includes('in_house') || roles.includes('manger') || roles.includes('developer');
  if (!canCreate) {
    return { code: 403, message: '无权限创建入库草稿' };
  }
  const dept = String(u.department || data && data.department || '');
  const inboundOrderCollection = db.collection('inbound_orders');
  const now = Date.now();
  const safeMaterials = Array.isArray(materials) ? materials : [];
  const safeAttachments = Array.isArray(attachments) ? attachments : [];
  if (id) {
    const getRes = await inboundOrderCollection.doc(id).get();
    if (!getRes.data || getRes.data.length === 0) {
      return { code: 404, message: '草稿不存在' };
    }
    const doc = getRes.data[0];
    if (String(doc.creator || '') !== String(creator || '')) {
      return { code: 403, message: '仅创建人可编辑草稿' };
    }
    await inboundOrderCollection.doc(id).update({
      materials: safeMaterials,
      attachments: safeAttachments,
      status: 'draft',
      company: company,
      department: dept,
      update_time: now
    });
    return { code: 200, message: '草稿已保存', data: { id, order_no: doc.order_number || doc.order_no || '' } };
  } else {
    const res = await inboundOrderCollection.add({
      order_number: '',
      creator: creator,
      approver: '',
      company: company,
      department: dept,
      status: 'draft',
      materials: safeMaterials,
      attachments: safeAttachments,
      create_time: now,
      update_time: now
    });
    return { code: 200, message: '草稿已创建', data: { id: res.id, order_no: '' } };
  }
}

async function deleteDraftInbound(data) {
  const { id, creator, company } = data || {};
  if (!id) return { code: 400, message: '缺少草稿ID' };
  if (!creator) return { code: 400, message: '缺少创建人' };
  if (!company) return { code: 400, message: '缺少公司信息' };
  const inboundOrderCollection = db.collection('inbound_orders');
  const res = await inboundOrderCollection.doc(id).get();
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
  await inboundOrderCollection.doc(id).remove();
  return { code: 200, message: '草稿删除成功' };
}

// 获取入库单列表
async function getInboundOrderList(data) {
  const { page = 1, pageSize = 10, status, creator, company } = data;
  
  const inboundOrderCollection = db.collection('inbound_orders');
  let query = inboundOrderCollection;
  
  // 添加筛选条件
  const whereConditions = {};
  if (status) {
    whereConditions.status = status;
  }
  if (creator) {
    whereConditions.creator = creator;
  }
  if (company) {
    whereConditions.company = company;
  }
  
  if (Object.keys(whereConditions).length > 0) {
    query = query.where(whereConditions);
  }
  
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

// 获取入库单详情
async function getInboundOrderDetail(data) {
  const { id } = data;
  
  if (!id) {
    return {
      code: 400,
      message: '入库单ID不能为空'
    };
  }
  
  const inboundOrderCollection = db.collection('inbound_orders');
  const result = await inboundOrderCollection.doc(id).get();
  
  if (result.data.length === 0) {
    return {
      code: 404,
      message: '入库单不存在'
    };
  }
  
  return {
    code: 200,
    message: '获取成功',
    data: result.data[0]
  };
}

// 审批通过入库单
async function approveInboundOrder(data) {
  const { id, approver, comment } = data;
  console.log('approveInboundOrder start', { id, approver });
  if (!id) {
    return {
      code: 400,
      message: '入库单ID不能为空'
    };
  }
  if (!approver) {
    return { code: 400, message: '审批人不能为空' };
  }
  
  const inboundOrderCollection = db.collection('inbound_orders');
  
  // 获取入库单详情
  const orderResult = await inboundOrderCollection.doc(id).get();
  if (orderResult.data.length === 0) {
    return {
      code: 404,
      message: '入库单不存在'
    };
  }
  
  const order = orderResult.data[0];
  console.log('approveInboundOrder order loaded', {
    orderNo: order.order_number,
    status: order.status,
    company: order.company,
    department: order.department,
    creator: order.creator
  });
  if (order.status !== 'pending') {
    return {
      code: 400,
      message: '该入库单已处理，无法重复审批'
    };
  }
  const usersCol = db.collection('users');
  const ures = await usersCol.where({ username: approver, status: 'active' }).get();
  const u = ures.data && ures.data[0];
  if (!u) return { code: 404, message: '审批人不存在' };
  if (String(u.company || '') !== String(order.company || '')) {
    return { code: 403, message: '审批人公司与单据公司不一致' };
  }
  const normalizeRole = (role) => {
    const r = String(role || '').toLowerCase();
    if (r === 'approver' || r === 'approve') return 'approve';
    if (r === 'manager' || r === 'manger') return 'manger';
    if (r === 'developer' || r === 'admin' || r === 'develop') return 'developer';
    if (r === 'in_house') return 'in_house';
    if (r === 'out_house') return 'out_house';
    if (r === 'worker') return 'worker';
    return r;
  };
  const roles = [];
  if (Array.isArray(u.roles)) {
    u.roles.forEach(val => {
      const nr = normalizeRole(val);
      if (nr && !roles.includes(nr)) {
        roles.push(nr);
      }
    });
  }
  if (u.role != null) {
    const nr = normalizeRole(u.role);
    if (nr && !roles.includes(nr)) {
      roles.push(nr);
    }
  }
  if (!roles.includes('manger') && !roles.includes('developer')) {
    return { code: 403, message: '无权限审批入库单' };
  }
  
  // 更新入库单状态
  const updateTime = Date.now();
  await inboundOrderCollection.doc(id).update({
    status: 'approved',
    approval_time: updateTime,
    approval_comment: comment || '',
    update_time: updateTime
  });
  
  // 更新库存
  const updateResult = await updateInventory(order.materials, order.company, order.department);
  if (updateResult.code !== 200) {
    // 如果库存更新失败，回滚入库单状态
    await inboundOrderCollection.doc(id).update({
      status: 'pending',
      approval_time: null,
      approval_comment: '',
      update_time: updateTime
    });
    return updateResult;
  }
  try {
    const orderNo = order && order.order_number ? String(order.order_number) : '';
    const company = order && order.company ? String(order.company) : '';
    const dept = order && order.department ? String(order.department).trim() : '';
    const creatorUser = order && order.creator ? String(order.creator).trim() : '';
    const recipientUser = order && order.recipient ? String(order.recipient).trim() : '';
    const payload = {
      type: 'inbound',
      orderId: id,
      orderNumber: orderNo,
      company
    };
    const notified = new Set();
    if (creatorUser) {
      console.log('approveInboundOrder push creator', creatorUser, payload);
      await sendPushToUser(
        creatorUser,
        `入库单${orderNo}已审批通过`,
        `您提交的${orderNo}已审批通过，特此通知。`,
        payload
      );
      notified.add(creatorUser);
    }
    if (recipientUser && !notified.has(recipientUser)) {
      console.log('approveInboundOrder push recipient', recipientUser, payload);
      await sendPushToUser(
        recipientUser,
        '有新的入库信息',
        '有新的入库信息，点击查看详情',
        payload
      );
      notified.add(recipientUser);
    }
  } catch (e) {
    console.error('approveInboundOrder push error', e);
  }
  return {
    code: 200,
    message: '审批通过，库存已更新'
  };
}

// 拒绝入库单
async function rejectInboundOrder(data) {
  const { id, approver, comment } = data;
  
  if (!id) {
    return {
      code: 400,
      message: '入库单ID不能为空'
    };
  }
  if (!approver) {
    return { code: 400, message: '审批人不能为空' };
  }
  
  const inboundOrderCollection = db.collection('inbound_orders');
  
  // 获取入库单详情
  const orderResult = await inboundOrderCollection.doc(id).get();
  if (orderResult.data.length === 0) {
    return {
      code: 404,
      message: '入库单不存在'
    };
  }
  
  const order = orderResult.data[0];
  if (order.status !== 'pending') {
    return {
      code: 400,
      message: '该入库单已处理，无法重复审批'
    };
  }
  const usersCol = db.collection('users');
  const ures = await usersCol.where({ username: approver, status: 'active' }).get();
  const u = ures.data && ures.data[0];
  if (!u) return { code: 404, message: '审批人不存在' };
  if (String(u.company || '') !== String(order.company || '')) {
    return { code: 403, message: '审批人公司与单据公司不一致' };
  }
  const normalizeRole = (role) => {
    const r = String(role || '').toLowerCase();
    if (r === 'approver' || r === 'approve') return 'approve';
    if (r === 'manager' || r === 'manger') return 'manger';
    if (r === 'developer' || r === 'admin' || r === 'develop') return 'developer';
    if (r === 'in_house') return 'in_house';
    if (r === 'out_house') return 'out_house';
    if (r === 'worker') return 'worker';
    return r;
  };
  const roles = [];
  if (Array.isArray(u.roles)) {
    u.roles.forEach(val => {
      const nr = normalizeRole(val);
      if (nr && !roles.includes(nr)) {
        roles.push(nr);
      }
    });
  }
  if (u.role != null) {
    const nr = normalizeRole(u.role);
    if (nr && !roles.includes(nr)) {
      roles.push(nr);
    }
  }
  if (!roles.includes('manger') && !roles.includes('developer')) {
    return { code: 403, message: '无权限审批入库单' };
  }
  
  // 更新入库单状态
  const updateTime = Date.now();
  await inboundOrderCollection.doc(id).update({
    status: 'rejected',
    approval_time: updateTime,
    approval_comment: comment || '',
    update_time: updateTime
  });
  
  return {
    code: 200,
    message: '入库单已拒绝'
  };
}

// 获取审批人列表（可按公司过滤）
async function getApprovers(data) {
  const { company } = data || {};
  const usersCollection = db.collection('users');
  const cmd = db.command;
  const where = {
    status: 'active'
  };
  const andConds = [where];
  if (company) {
    andConds.push({ company });
  }
  andConds.push(
    cmd.or([
      { role: 'manger' },
      { roles: 'manger' }
    ])
  );
  const result = await usersCollection
    .where(cmd.and(andConds))
    .field({
      username: true,
      name: true,
      department: true
    })
    .get();
  return {
    code: 200,
    message: '获取成功',
    data: result.data
  };
}

async function getMaterialMonthlyStats(data, materialCodes) {
  const { year, company } = data || {};
  const now = new Date();
  const targetYear = Number(year) || now.getFullYear();
  const inboundOrderCollection = db.collection('inbound_orders');
  const where = {};
  if (company) {
    where.company = company;
  }
  const res = await inboundOrderCollection.where(where).get();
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
  const cableCodes = ['GL001', 'GL002', 'GL003', 'GL004', 'GL005'];
  return await getMaterialMonthlyStats(data, cableCodes);
}

async function getGjxMonthlyStats(data) {
  const codes = ['GJX002', 'GJX003', 'GJX004'];
  return await getMaterialMonthlyStats(data, codes);
}

async function getSplitterMonthlyStats(data) {
  const codes = ['GFLQ001', 'GFLQ002', 'GFLQ003', 'GFLQ004', 'GFLQ005', 'GFLQ006'];
  return await getMaterialMonthlyStats(data, codes);
}

async function getFiberBoxMonthlyStats(data) {
  const codes = ['GFX002', 'GFX003', 'GFX004'];
  return await getMaterialMonthlyStats(data, codes);
}

// 更新库存
async function updateInventory(materials, company, department) {
  try {
    const inventoryCollection = db.collection('inventory');
    const materialCategoryCollection = db.collection('material_category');
    
    for (const material of materials) {
      const materialCode = material.materialCode || material.material_code || '';
      const warehouse = material.warehouse || '';
      const quantity = material.quantity ?? material.qty ?? material.requested_quantity ?? 0;
      const materialName = material.materialName || material.name || '';
      const unit = material.unit || '';
      const specVal = material.spec || material.specification || '';
      
      if (!materialCode || !warehouse || !quantity) {
        throw new Error(`物料信息不完整: ${JSON.stringify(material)}`);
      }
      
      // 查找该仓库中是否已存在该物料编码
      const baseWhere = { material_code: materialCode, warehouse: warehouse };
      const where = company ? { ...baseWhere, company } : baseWhere;
      const existingInventory = await inventoryCollection.where(where).get();
      
      if (existingInventory.data.length > 0) {
        // 如果存在，叠加数量
        const currentItem = existingInventory.data[0];
        const incQty = Number(quantity) || 0;
        const newQuantity = Number(currentItem.quantity || 0) + incQty;
        const newAvailable = Number(
          (currentItem.available_quantity !== undefined ? currentItem.available_quantity : currentItem.quantity) || 0
        ) + incQty;
        
        const updateData = {
          quantity: newQuantity,
          available_quantity: newAvailable,
          last_inbound_time: Date.now(),
          update_time: Date.now()
        };
        if (!currentItem.department && department) {
          updateData.department = department;
        }
        await inventoryCollection.doc(currentItem._id).update(updateData);
        
        console.log(`更新库存: ${materialCode} 在 ${warehouse} 数量从 ${currentItem.quantity} 更新为 ${newQuantity}`);
      } else {
        // 如果不存在，检查物料品类库中是否存在该物料编码
        const materialCategory = await materialCategoryCollection
          .where({
            code: materialCode
          })
          .get();
        
        if (materialCategory.data.length === 0) {
          throw new Error(`物料编码 ${materialCode} 在物料品类库中不存在，请先在物料品类库中添加该物料信息`);
        }
        
        const categoryInfo = materialCategory.data[0];
        
        // 验证物料信息是否匹配
        if (categoryInfo.name !== materialName) {
          console.warn(`物料名称不匹配: 品类库中为 ${categoryInfo.name}，入库单中为 ${materialName}`);
        }
        
        if (categoryInfo.unit !== unit) {
          console.warn(`物料单位不匹配: 品类库中为 ${categoryInfo.unit}，入库单中为 ${unit}`);
        }
        
        // 在该仓库新增该物料信息
        await inventoryCollection.add({
          material_code: materialCode,
          material_name: categoryInfo.name,
          spec: specVal || categoryInfo.spec,
          unit: categoryInfo.unit,
          warehouse: warehouse,
          quantity: Number(quantity) || 0,
          available_quantity: Number(quantity) || 0,
          category: categoryInfo.category,
          company: company || '',
          department: department || '',
          last_inbound_time: Date.now(),
          create_time: Date.now(),
          update_time: Date.now()
        });
        
        console.log(`新增库存: ${materialCode} 在 ${warehouse} 数量 ${quantity}`);
      }
    }
    
    return { code: 200, message: '库存更新成功' };
  } catch (error) {
    console.error('更新库存失败:', error);
    return { code: 500, message: error.message };
  }
}

async function revertInboundInventory(materials, company) {
  try {
    const inventoryCollection = db.collection('inventory');
    for (const material of materials) {
      const materialCode = material.materialCode || material.material_code || '';
      const warehouse = material.warehouse || '';
      const quantityRaw = material.quantity ?? material.qty ?? material.requested_quantity ?? 0;
      const quantity = Number(quantityRaw) || 0;
      if (!materialCode || !warehouse || !(quantity > 0)) {
        throw new Error(`物料信息不完整: ${JSON.stringify(material)}`);
      }
      const baseWhere = { material_code: materialCode, warehouse: warehouse };
      const where = company ? { ...baseWhere, company } : baseWhere;
      const existingInventory = await inventoryCollection.where(where).get();
      if (!existingInventory.data || existingInventory.data.length === 0) {
        throw new Error(`物料 ${materialCode} 在仓库 ${warehouse} 中无库存记录，无法回退`);
      }
      const currentItem = existingInventory.data[0];
      const curQty = Number(currentItem.quantity || 0);
      const curAvail = Number(
        (currentItem.available_quantity !== undefined ? currentItem.available_quantity : currentItem.quantity) || 0
      );
      if (curQty < quantity || curAvail < quantity) {
        throw new Error(`物料 ${materialCode} 在仓库 ${warehouse} 当前库存不足，无法回退 ${quantity}`);
      }
      const newQuantity = curQty - quantity;
      const newAvailable = curAvail - quantity;
      await inventoryCollection.doc(currentItem._id).update({
        quantity: newQuantity,
        available_quantity: newAvailable,
        update_time: Date.now()
      });
    }
    return { code: 200, message: '库存回退成功' };
  } catch (error) {
    console.error('入库回退库存失败:', error);
    return { code: 500, message: error.message };
  }
}

async function batchDeleteInboundOrders(data) {
  const { ids, operator } = data || {};
  if (!Array.isArray(ids) || ids.length === 0) {
    return { code: 400, message: '缺少要删除的入库单ID列表' };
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
    if (r === 'in_house') return 'in_house';
    if (r === 'out_house') return 'out_house';
    if (r === 'worker') return 'worker';
    return r;
  };
  const roles = [];
  if (Array.isArray(user.roles)) {
    user.roles.forEach(val => {
      const nr = normalizeRole(val);
      if (nr && !roles.includes(nr)) {
        roles.push(nr);
      }
    });
  }
  if (user.role != null) {
    const nr = normalizeRole(user.role);
    if (nr && !roles.includes(nr)) {
      roles.push(nr);
    }
  }
  if (!roles.includes('developer')) {
    return { code: 403, message: '仅开发角色账号可批量删除入库单' };
  }
  const col = db.collection('inbound_orders');
  const success = [];
  const failed = [];
  for (const rawId of ids) {
    const id = String(rawId || '').trim();
    if (!id) continue;
    try {
      const detail = await col.doc(id).get();
      if (!detail.data || detail.data.length === 0) {
        failed.push({ id, message: '入库单不存在' });
        continue;
      }
      const order = detail.data[0];
      const status = String(order.status || '');
      const materials = Array.isArray(order.materials) ? order.materials : [];
      if (status === 'approved' && materials.length > 0) {
        const revert = await revertInboundInventory(materials, order.company);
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

async function getNextInboundDailyId() {
  const seqCol = db.collection('daily_sequences');
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const dateStr = `${y}${m}${d}`;
  const monthStr = `${y}${m}`;
  const key = `IN:${monthStr}`;
  const cmd = db.command;
  const ts = Date.now();
  try {
    const upd = await seqCol.doc(key).update({ seq: cmd.inc(1), date: dateStr, prefix: 'IN', update_time: ts });
    if (upd.updated === 1) {
      const doc = await seqCol.doc(key).get();
      const seq = Number(doc.data && doc.data[0] && doc.data[0].seq) || 1;
      const id = `${dateStr}${String(seq).padStart(3, '0')}`;
      return { code: 200, message: 'ok', data: { id, date: dateStr, seq } };
    }
    try {
      await seqCol.add({ _id: key, date: dateStr, prefix: 'IN', seq: 0, update_time: ts });
    } catch (e) {}
    const upd2 = await seqCol.doc(key).update({ seq: cmd.inc(1), update_time: Date.now() });
    const doc2 = await seqCol.doc(key).get();
    const seq2 = Number(doc2.data && doc2.data[0] && doc2.data[0].seq) || 1;
    const id2 = `${dateStr}${String(seq2).padStart(3, '0')}`;
    return { code: 200, message: 'ok', data: { id: id2, date: dateStr, seq: seq2 } };
  } catch (e) {
    return { code: 500, message: '获取入库单ID失败: ' + (e && e.message ? e.message : 'unknown') };
  }
}

async function exportInboundOrderPdf(data) {
  const { id, order: orderInput } = data || {};
  let order = orderInput;
  if (!order) {
    if (!id) return { code: 400, message: '缺少入库单ID或订单数据' };
    const col = db.collection('inbound_orders');
    const res = await col.doc(id).get();
    if (!res.data || res.data.length === 0) return { code: 404, message: '入库单不存在' };
    order = res.data[0];
  }
  if (String(order.status || '') !== 'approved') {
    return { code: 403, message: '仅审批通过的入库单可以导出' };
  }

  let PDFDocument;
  try { PDFDocument = require('pdfkit'); } catch (e) {
    return { code: 500, message: '服务器缺少 pdfkit 依赖，请在云函数依赖中添加', error: e.message };
  }
  const path = require('path');
  const fs = require('fs');

  const doc = new PDFDocument({ size: 'A4', layout: 'portrait', margin: 40 });
  const chunks = [];
  let cnFontPath = null;

  return await new Promise((resolve) => {
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', async () => {
      try {
        const buffer = Buffer.concat(chunks);
        const base64 = buffer.toString('base64');
        let fileID = null;
        try {
          const cloudPath = `inbound_pdfs/${order.order_number || Date.now()}.pdf`;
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
            filename: `入库单_${order.order_number || Date.now()}.pdf`,
            base64,
            fileID,
            fontUsed: cnFontPath || 'default'
          }
        });
      } catch (e) {
        resolve({ code: 500, message: '生成PDF失败', error: e && e.message ? e.message : String(e) });
      }
    });

    const fontCandidates = [
      'fonts/MechSong-Extralight-2.ttf',
      'fonts/NotoSansSC-Regular.otf',
      'fonts/SourceHanSansCN-Regular.otf',
      'fonts/msyh.ttf',
      'C:/Windows/Fonts/simhei.ttf',
      'C:/Windows/Fonts/msyh.ttf',
      'C:/Windows/Fonts/msyhl.ttf',
      '/usr/share/fonts/truetype/noto/NotoSansCJKsc-Regular.ttf'
    ];
    for (const rel of fontCandidates) {
      const p = path.isAbsolute(rel) ? rel : path.join(__dirname, rel);
      if (fs.existsSync(p)) { cnFontPath = p; break; }
    }
    if (!cnFontPath) {
      const fontsDir = path.join(__dirname, 'fonts');
      if (fs.existsSync(fontsDir)) {
        const files = fs.readdirSync(fontsDir).filter(name => /(ttf|otf)$/i.test(name));
        if (files.length > 0) cnFontPath = path.join(fontsDir, files[0]);
      }
    }
    if (cnFontPath) { doc.registerFont('CN', cnFontPath); doc.font('CN'); }

    const contentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    doc.fontSize(18).text(`入库单【${order.order_number || '-'}` + '】', doc.page.margins.left, doc.y, { width: contentWidth, align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(12);
    const statusLabel = (s) => s === 'approved' ? '已审批' : s === 'pending' ? '待审批' : (s || '-');
    const materialsArr = Array.isArray(order.materials) ? order.materials : [];
    const warehouses = Array.from(
      new Set(
        materialsArr
          .map(m => m.warehouse || '')
          .filter(v => v && `${v}`.length > 0)
      )
    ).join('、');
    const pairs = [
      [`审批状态：${statusLabel(order.status)}`, `入库单号：${order.order_number || '-'}`],
      [`创建人：${order.creator || '-'}`, `创建时间：${formatTimeLocal(order.create_time)}`],
      [`审批人：${order.approver || '-'}`, `审批时间：${formatTimeLocal(order.approval_time)}`],
      [`项目经理：${(order.materials && order.materials[0] && (order.materials[0].remark || '')) || '-'}`, `仓库信息：${warehouses || '-'}`]
    ];
    drawMetaTwoCols(doc, pairs);
    doc.moveDown(0.6);

    doc.fontSize(16).text('入库明细', doc.page.margins.left, doc.y, { width: contentWidth, align: 'center' });
    doc.moveDown(0.3);
    doc.fontSize(11);
    const rows = (order.materials || []).map((m, i) => [
      String(i + 1),
      m.materialCode || m.material_code || '',
      m.materialName || m.material_name || '',
      m.specification || m.spec || '',
      m.unit || '',
      String(m.quantity ?? m.requested_quantity ?? 0),
      m.remark || ''
    ]);
    drawTable(doc, ['序号', '物料编码', '物料名称', '规格型号', '单位', '数量', '项目经理'], rows);
    doc.end();
  });
}

async function exportInboundOrderExcel(data) {
  const { id, order: orderInput } = data || {};
  let order = orderInput;
  if (!order) {
    if (!id) return { code: 400, message: '缺少入库单ID或订单数据' };
    const col = db.collection('inbound_orders');
    const res = await col.doc(id).get();
    if (!res.data || res.data.length === 0) return { code: 404, message: '入库单不存在' };
    order = res.data[0];
  }
  if (String(order.status || '') !== 'approved') {
    return { code: 403, message: '仅审批通过的入库单可以导出' };
  }

  let ExcelJS;
  try { ExcelJS = require('exceljs'); } catch (e) {
    return { code: 500, message: '服务器缺少 exceljs 依赖，请在云函数依赖中添加', error: e.message };
  }

  const wb = new ExcelJS.Workbook();
  wb.creator = '入库管理系统';
  wb.created = new Date();

  const ws = wb.addWorksheet('入库清单');

  ws.columns = [
    { header: '序号', key: 'idx', width: 8 },
    { header: '仓库', key: 'warehouse', width: 16 },
    { header: '物料编码', key: 'code', width: 18 },
    { header: '物料名称', key: 'name', width: 22 },
    { header: '规格型号', key: 'spec', width: 18 },
    { header: '单位', key: 'unit', width: 8 },
    { header: '数量', key: 'qty', width: 10 },
    { header: '备注', key: 'remark', width: 24 }
  ];

  const statusLabel = (s) => s === 'approved' ? '已审批' : s === 'pending' ? '待审批' : (s || '-');
  const materialsArr = Array.isArray(order.materials) ? order.materials : [];
  const warehouses = Array.from(
    new Set(
      materialsArr
        .map(m => m && (m.warehouse || ''))
        .filter(v => v && `${v}`.length > 0)
    )
  ).join('、');
  const projectManager = (() => {
    for (let i = 0; i < materialsArr.length; i++) {
      const m = materialsArr[i];
      const pm = m && m.remark != null ? String(m.remark).trim() : '';
      if (pm.length > 0) return pm;
    }
    return '-';
  })();

  const titleRow = ws.addRow([`入库单：${order.order_number || '-'}`]);
  titleRow.font = { size: 16, bold: true };
  ws.mergeCells(1, 1, 1, ws.columns.length);
  titleRow.alignment = { horizontal: 'center', vertical: 'middle' };
  titleRow.height = 24;

  const infoRow1 = ws.addRow([
    `审批状态：${statusLabel(order.status)}`,
    `创建人：${order.creator || '-'}`,
    `审批人：${order.approver || '-'}`,
    `项目经理：${projectManager}`
  ]);
  ws.mergeCells(2, 1, 2, 2);
  ws.mergeCells(2, 3, 2, 4);
  ws.mergeCells(2, 5, 2, 6);
  ws.mergeCells(2, 7, 2, 8);
  infoRow1.font = { size: 11 };

  const infoRow2 = ws.addRow([
    `创建时间：${formatTimeLocal(order.create_time)}`,
    `审批时间：${formatTimeLocal(order.approval_time)}`,
    `仓库信息：${warehouses || '-'}`,
    `公司：${order.company || '-'}`
  ]);
  ws.mergeCells(3, 1, 3, 2);
  ws.mergeCells(3, 3, 3, 4);
  ws.mergeCells(3, 5, 3, 6);
  ws.mergeCells(3, 7, 3, 8);
  infoRow2.font = { size: 11 };

  ws.addRow([]);

  const headerRow = ws.addRow(ws.columns.map(c => c.header));
  headerRow.font = { bold: true, size: 11 };
  headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
  headerRow.height = 20;

  const materials = Array.isArray(order.materials) ? order.materials : [];
  materials.forEach((m, idx) => {
    ws.addRow({
      idx: idx + 1,
      warehouse: m && m.warehouse ? m.warehouse : '',
      code: m && (m.materialCode || m.material_code || ''),
      name: m && (m.materialName || m.material_name || ''),
      spec: m && (m.specification || m.spec || ''),
      unit: m && m.unit ? m.unit : '',
      qty: Number(m && (m.quantity != null ? m.quantity : (m.requested_quantity != null ? m.requested_quantity : 0))),
      remark: m && m.remark ? m.remark : ''
    });
  });

  ws.eachRow((row, rowNumber) => {
    row.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin' }, left: { style: 'thin' },
        bottom: { style: 'thin' }, right: { style: 'thin' }
      };
    });
    if (rowNumber >= 5) {
      row.height = 18;
      row.alignment = { vertical: 'middle', wrapText: false };
    }
  });

  const buffer = await wb.xlsx.writeBuffer();
  const base64 = Buffer.from(buffer).toString('base64');
  let fileID = null;
  try {
    const cloudPath = `inbound_excels/${order.order_number || Date.now()}.xlsx`;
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
      filename: `入库单_${order.order_number || Date.now()}.xlsx`,
      base64,
      fileID
    }
  };
}

async function exportInboundOrdersPdfZip(data) {
  const { ids } = data || {};
  if (!Array.isArray(ids) || ids.length === 0) {
    return { code: 400, message: '缺少要导出的入库单ID列表' };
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
      const res = await exportInboundOrderPdf({ id });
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
        : `IN_${id}.pdf`;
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
      message: '没有可导出的入库单',
      data: { success: [], failed }
    };
  }
  const buffer = await zip.generateAsync({ type: 'nodebuffer' });
  const base64 = buffer.toString('base64');
  let fileID = null;
  try {
    const cloudPath = `inbound_zip/${Date.now()}_${success.length}.zip`;
    const uploadRes = await uniCloud.uploadFile({
      cloudPath,
      fileContent: buffer
    });
    if (uploadRes && uploadRes.fileID) {
      fileID = uploadRes.fileID;
    }
  } catch (e) {}
  const filename = `入库单批量导出_${Date.now()}.zip`;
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

async function exportInboundOrdersExcelZip(data) {
  const { ids } = data || {};
  if (!Array.isArray(ids) || ids.length === 0) {
    return { code: 400, message: '缺少要导出的入库单ID列表' };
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
      const res = await exportInboundOrderExcel({ id });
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
        : `IN_${id}.xlsx`;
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
      message: '没有可导出的入库单',
      data: { success: [], failed }
    };
  }
  const buffer = await zip.generateAsync({ type: 'nodebuffer' });
  const base64 = buffer.toString('base64');
  let fileID = null;
  try {
    const cloudPath = `inbound_zip/${Date.now()}_${success.length}.zip`;
    const uploadRes = await uniCloud.uploadFile({
      cloudPath,
      fileContent: buffer
    });
    if (uploadRes && uploadRes.fileID) {
      fileID = uploadRes.fileID;
    }
  } catch (e) {}
  const filename = `入库单Excel批量导出_${Date.now()}.zip`;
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

function drawTable(doc, headers, rows) {
  const startX = doc.page.margins.left;
  const bottomY = doc.page.height - doc.page.margins.bottom;
  const contentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  let y = doc.y;
  const weights = headers.length === 7
    ? [0.06, 0.16, 0.22, 0.18, 0.10, 0.10, 0.18]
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
    if (y + rowHeight > bottomY - 10) { doc.addPage(); y = doc.page.margins.top; drawHeader(); }
    let x = startX;
    for (let i = 0; i < headers.length; i++) {
      const cellText = String(r[i] ?? '');
      doc.rect(x, y, colWidths[i], rowHeight).stroke();
      const maxWidth = colWidths[i] - 8;
      const fitText = (t, maxW) => {
        const s = String(t ?? '');
        if (doc.widthOfString(s) <= maxW) return s;
        const ellipsis = '…';
        let low = 0, high = s.length;
        while (low < high) {
          const mid = Math.floor((low + high) / 2);
          const v = s.slice(0, mid) + ellipsis;
          if (doc.widthOfString(v) <= maxW) low = mid + 1; else high = mid;
        }
        return s.slice(0, Math.max(low - 1, 0)) + ellipsis;
      };
      const drawText = fitText(cellText, maxWidth);
      doc.text(drawText, x + 4, y + 4, { width: maxWidth, align: 'center', lineBreak: false });
      x += colWidths[i];
    }
    y += rowHeight;
  }
}

function drawMetaTwoCols(doc, pairs) {
  const startX = doc.page.margins.left;
  const bottomY = doc.page.height - doc.page.margins.bottom;
  const contentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const colWidths = [Math.floor(contentWidth / 2), contentWidth - Math.floor(contentWidth / 2)];
  let y = doc.y;
  const lineHeight = 20;
  const fit = (t, maxW) => {
    const s = String(t || '');
    if (doc.widthOfString(s) <= maxW) return s;
    const ellipsis = '…';
    let low = 0, high = s.length;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      const v = s.slice(0, mid) + ellipsis;
      if (doc.widthOfString(v) <= maxW) low = mid + 1; else high = mid;
    }
    return s.slice(0, Math.max(low - 1, 0)) + ellipsis;
  };
  for (const row of pairs) {
    if (y + lineHeight > bottomY - 10) { doc.addPage(); y = doc.page.margins.top; }
    let x = startX;
    for (let i = 0; i < 2; i++) {
      const w = colWidths[i];
      const txt = fit(String(row[i] ?? ''), w - 8);
      doc.text(txt, x + 4, y + 4, { width: w - 8, align: 'left', lineBreak: false });
      x += w;
    }
    y += lineHeight;
  }
  doc.y = y;
}
