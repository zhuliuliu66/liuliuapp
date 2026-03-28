'use strict';

const db = uniCloud.database();
let uniPush = null;
try {
  if (typeof uniCloud !== 'undefined' && uniCloud && typeof uniCloud.getPushManager === 'function') {
    uniPush = uniCloud.getPushManager({
      appId: '__UNI__773152B'
    });
  }
} catch (e) {
  uniPush = null;
}

const CABLE_CODES = ['GL001', 'GL002', 'GL003', 'GL004', 'GL005'];
const FX_CODES = ['GFX002', 'GFX003', 'GFX004'];
const GJX_CODES = ['GJX002', 'GJX003', 'GJX004'];
const BALANCE_REQUIRED_CODES = CABLE_CODES.concat(FX_CODES).concat(GJX_CODES);

function isBalanceRequiredMaterialCode(code) {
  const val = code != null ? String(code).trim() : '';
  if (!val) {
    return false;
  }
  return BALANCE_REQUIRED_CODES.includes(val);
}

function orderContainsBalanceRequiredMaterial(order) {
  const mats = Array.isArray(order && order.materials) ? order.materials : [];
  for (let i = 0; i < mats.length; i++) {
    const item = mats[i];
    const rawCode = item && (item.material_code != null ? item.material_code : item.materialCode);
    if (isBalanceRequiredMaterialCode(rawCode)) {
      return true;
    }
  }
  return false;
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
    const now = Date.now();
    try {
      await messageCol.add({
        username: user && user.username ? String(user.username) : '',
        name: user && user.name ? String(user.name) : '',
        title: title != null ? String(title) : '',
        content: content != null ? String(content) : '',
        type: payload && payload.type ? String(payload.type) : 'borrow',
        source: 'borrow-order.sendPushToUser',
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
  try {
    switch (action) {
      case 'getMaterialByCode':
        return await getMaterialByCode(data);
      case 'countUnbalancedForRecipients':
        return await countUnbalancedForRecipients(data);
      case 'create':
        return await createBorrowOrder(data);
      case 'approve':
        return await approveBorrowOrder(data);
      case 'reject':
        return await rejectBorrowOrder(data);
      case 'convertToOutbound':
        return await convertToOutbound(data);
      case 'confirmOutbound':
        return await confirmBorrowOutbound(data);
      case 'cancelOutbound':
        return await cancelBorrowOutbound(data);
      case 'list':
        return await listBorrowOrders(data);
      case 'getById':
        return await getBorrowOrderById(data);
      case 'listUsedProjects':
        return await listUsedProjects(data);
      case 'export_pdf':
        return await exportBorrowOrderPdf(data);
      case 'export_excel':
        return await exportBorrowOrderExcel(data);
      case 'export_zip_pdf':
        return await exportBorrowOrdersPdfZip(data);
      case 'export_zip_excel':
        return await exportBorrowOrdersExcelZip(data);
      case 'batchDelete':
        return await batchDeleteBorrowOrders(data);
      default:
        return { code: 400, message: '无效的操作类型' };
    }
  } catch (err) {
    console.error('borrow-order error', err);
    return { code: 500, message: err.message };
  }
};

async function getMaterialByCode(data) {
  const code = String(data?.code || '').trim();
  if (!code) return { code: 400, message: '编码不能为空' };
  const col = db.collection('material_category');
  const res = await col.where({ code }).get();
  const item = res.data && res.data[0];
  return { code: 200, message: 'ok', data: item ? { name: item.name, spec: item.spec, unit: item.unit, code: item.code } : null };
}

async function createBorrowOrder(data) {
  const { materials = [], recipient = '', department = '', purpose = '', approver = '', approver_name = '', warehouse_admin = '', warehouse_admin_name = '', creator = '', remark = '', company = '' } = data || {};
  if (!Array.isArray(materials) || materials.length === 0) return { code: 400, message: '物料不能为空' };
  if (!company) return { code: 400, message: '公司不能为空' };
  if (!creator) return { code: 400, message: '创建人不能为空' };
  if (!warehouse_admin) return { code: 400, message: '仓库管理员不能为空' };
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
  const users = db.collection('users');
  const ures = await users.where({ username: creator, status: 'active' }).get();
  const u = ures.data && ures.data[0];
  if (!u) return { code: 403, message: '创建人不存在或未激活' };
  if (String(u.company || '') !== String(company || '')) {
    return { code: 403, message: '创建人公司与单据公司不一致' };
  }
  const roles = getUserRoles(u);
  const isDeveloper = roles.includes('developer');
  const isOutHouse = roles.includes('out_house');
  if (!isOutHouse && !isDeveloper) {
    return { code: 403, message: '无权限创建借料单，仅允许出库角色账号创建' };
  }
  let isRecipientDebugger = false;
  if (recipient) {
    try {
      const recRes = await users.where({ username: String(recipient).trim(), status: 'active' }).get();
      const rec = recRes.data && recRes.data[0];
      if (rec) {
        const recRoles = getUserRoles(rec);
        isRecipientDebugger = recRoles.includes('debugger');
      }
    } catch (e) {}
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
      const listRes = await borrowCol.where(where).field({ materials: 1 }).get();
      const rows = listRes && Array.isArray(listRes.data) ? listRes.data : [];
      let total = 0;
      rows.forEach(order => {
        if (orderContainsBalanceRequiredMaterial(order)) {
          total += 1;
        }
      });
      if (!isDeveloper && !isRecipientDebugger && total > 3) {
        return { code: 403, message: '该领料人员存在超过3张未平料借料单，禁止继续借料' };
      }
    } catch (e) {
      return { code: 500, message: '校验领料人员未平料借料单数量失败' };
    }
  }
  if (recipient) {
    try {
      const checkRes = await uniCloud.callFunction({
        name: 'outbound-order',
        data: {
          action: 'check_recipient_cable_rules',
          data: {
            recipient: String(recipient).trim(),
            company: String(company).trim(),
            materials: Array.isArray(materials) ? materials : []
          }
        }
      });
      const result = checkRes && checkRes.result ? checkRes.result : null;
      if (!result || result.code !== 200) {
        const msg = result && result.message ? String(result.message) : '校验物料消耗库存状况失败';
        return { code: 500, message: msg };
      }
      const payload = result.data || {};
      const abnormalCount = Number(payload.abnormalCount || 0);
      const invalidItems = Array.isArray(payload.invalidItems) ? payload.invalidItems : [];
      if (!isDeveloper && abnormalCount >= 3) {
        return { code: 403, message: '该领料人员在物料消耗信息库中存在3条及以上库存异常记录，禁止继续借料' };
      }
      if (invalidItems.length > 0) {
        const desc = invalidItems.map(it => {
          const wh = it && it.warehouse ? String(it.warehouse).trim() : '';
          const code = it && it.material_code ? String(it.material_code).trim() : '';
          const label = it && it.stockStatusLabel ? String(it.stockStatusLabel).trim() : '';
          return `${wh}-${code}(${label || '未知状态'})`;
        }).join('；');
        return {
          code: 400,
          message: `仅允许库存状况为“库存告急”的光缆类物料(GL001-GL005)借料，以下物料不满足条件：${desc}`
        };
      }
    } catch (e) {
      return { code: 500, message: '校验物料消耗库存状况失败' };
    }
  }
  const users2 = db.collection('users');
  const waRes = await users2.where({ username: warehouse_admin, status: 'active' }).get();
  const wa = waRes.data && waRes.data[0];
  if (!wa) return { code: 404, message: '仓库管理员不存在' };
  if (String(wa.company || '') !== String(company || '')) return { code: 403, message: '仓库管理员公司与单据公司不一致' };
  const waRoles = getUserRoles(wa);
  const isApprove = waRoles.includes('approve');
  if (!isApprove) return { code: 403, message: '仓库管理员必须为 approve 角色' };

  // 校验物料编码存在
  const codes = materials.map(m => m.material_code).filter(Boolean);
  if (codes.length) {
    const mc = db.collection('material_category');
    const exist = await mc.where({ code: db.command.in(codes) }).get();
    const existCodes = exist.data.map(i => i.code);
    const invalid = codes.filter(c => !existCodes.includes(c));
    if (invalid.length) return { code: 400, message: `无效物料编码: ${invalid.join(',')}` };
  }

  // 提交审核后立即扣减库存（按申请数量占用库存）
  const invResult = await updateInventoryForOutbound(
    materials.map(m => ({ ...m, actual_quantity: m.requested_quantity })),
    company
  );
  if (!invResult || invResult.code !== 200) {
    return invResult || { code: 500, message: '库存扣减失败' };
  }

  const nextBorrow = await getNextBorrowDailyId();
  if (!(nextBorrow && nextBorrow.code === 200 && nextBorrow.data && nextBorrow.data.id)) {
    return { code: 500, message: '无法生成借料单号' };
  }
  const orderNo = `JLD${nextBorrow.data.id}`;
  const now = Date.now();
  const col = db.collection('borrow_orders');
  const ret = await col.add({
    order_number: orderNo,
    status: 'pending',
    creator,
    company,
    recipient,
    department,
    purpose,
    approver,
    approver_name,
    warehouse_admin,
    warehouse_admin_name,
    remark,
    materials,
    inventory_deducted: true,
    outbound_ready: false,
    written_off: false,
    create_time: now,
    update_time: now
  });
  try {
    const orderId = ret && ret.id ? String(ret.id) : '';
    const companyStr = String(company || '');
    const basePayload = {
      type: 'borrow',
      orderId: orderId,
      orderNumber: orderNo,
      company: companyStr
    };
    const approverUser = approver ? String(approver).trim() : '';
    if (approverUser) {
      await sendPushToUser(
        approverUser,
        '有新的借料单待审批',
        `借料单${orderNo}已提交，请尽快审批`,
        basePayload
      );
    }
  } catch (e) {
    console.error('createBorrowOrder push error', e);
  }
  return { code: 200, message: '创建成功', id: ret.id, order_number: orderNo };
}

async function countUnbalancedForRecipients(data) {
  const { recipients, company } = data || {};
  const list = Array.isArray(recipients) ? recipients.map(r => String(r || '').trim()).filter(r => r.length > 0) : [];
  if (!list.length) {
    return { code: 400, message: '领料人员列表不能为空' };
  }
  const col = db.collection('borrow_orders');
  const cmd = db.command;
  const where = {
    recipient: cmd.in(list),
    status: 'approved',
    converted: cmd.neq(true)
  };
  if (company) {
    where.company = String(company);
  }
  const res = await col.where(where).field({ recipient: 1, materials: 1 }).get();
  const counts = {};
  const rows = res && Array.isArray(res.data) ? res.data : [];
  rows.forEach(item => {
    if (!orderContainsBalanceRequiredMaterial(item)) {
      return;
    }
    const k = item && item.recipient != null ? String(item.recipient).trim() : '';
    if (!k) return;
    counts[k] = (counts[k] || 0) + 1;
  });
  return { code: 200, message: 'ok', data: { counts } };
}

async function approveBorrowOrder(data) {
  const { id, approver } = data || {};
  if (!id) return { code: 400, message: 'id不能为空' };
  const col = db.collection('borrow_orders');
  // 先读取详情，成功扣减库存后再标记审批通过，避免出现“已审批但未扣减库存”的状态
  const detail = await col.doc(id).get();
  const order = detail.data[0];
  if (!order) return { code: 404, message: '借料单不存在' };
  if (!Array.isArray(order.materials) || order.materials.length === 0) {
    return { code: 400, message: '物料清单为空' };
  }
  if (!approver) return { code: 400, message: '审批人不能为空' };
  const users = db.collection('users');
  const ures = await users.where({ username: approver, status: 'active' }).get();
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
    return { code: 403, message: '无权限审批借料单' };
  }

  // 若尚未扣减库存（旧数据兼容），在审批通过时补扣
  const alreadyDeducted = !!order.inventory_deducted;
  if (!alreadyDeducted) {
    const upd = await updateInventoryForOutbound(
      order.materials.map(m => ({ ...m, actual_quantity: m.requested_quantity })),
      order.company
    );
    if (!upd || upd.code !== 200) return upd || { code: 500, message: '库存扣减失败' };
  }

  // 更新状态与标记，确保前端可识别并允许转换
  await col.doc(id).update({
    status: 'approved',
    inventory_deducted: true,
    outbound_ready: true,
    approval_time: Date.now(),
    update_time: Date.now()
  });
  try {
    const orderNo = order && order.order_number ? String(order.order_number) : '';
    const company = order && order.company ? String(order.company) : '';
    const basePayload = {
      type: 'borrow',
      orderId: id,
      orderNumber: orderNo,
      company
    };
    const recipient = order && order.recipient ? String(order.recipient).trim() : '';
    if (recipient) {
      await sendPushToUser(recipient, '借料单审批通过', `借料单${orderNo}已审批通过`, basePayload);
    }
    const warehouseAdmin = order && order.warehouse_admin ? String(order.warehouse_admin).trim() : '';
    if (warehouseAdmin) {
      await sendPushToUser(warehouseAdmin, '借料单待出库', `借料单${orderNo}已审批通过，请尽快出库`, basePayload);
    }
  } catch (e) {
    console.error('approveBorrowOrder push error', e);
  }
  return { code: 200, message: '审批通过' };
}

async function rejectBorrowOrder(data) {
  const { id, approver } = data || {};
  if (!id) return { code: 400, message: 'id不能为空' };
  if (!approver) return { code: 400, message: '审批人不能为空' };
  const col = db.collection('borrow_orders');
  const detail = await col.doc(id).get();
  const order = detail.data && detail.data[0];
  if (!order) return { code: 404, message: '借料单不存在' };
  const status = String(order.status || '');
  if (status !== 'pending') {
    return { code: 400, message: '仅待审批的借料单可以拒绝' };
  }
  const users = db.collection('users');
  const ures = await users.where({ username: approver, status: 'active' }).get();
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
    return { code: 403, message: '无权限审批借料单' };
  }

  // 若已扣减库存，则驳回时恢复库存
  const needRevert = !!order.inventory_deducted;
  if (needRevert && Array.isArray(order.materials) && order.materials.length > 0) {
    const revert = await revertInventoryForBorrow(order.materials, order.company);
    if (!revert || revert.code !== 200) {
      return revert || { code: 500, message: '库存恢复失败' };
    }
  }

  const now = Date.now();
  await col.doc(id).update({
    status: 'rejected',
    approval_time: now,
    update_time: now,
    inventory_deducted: false,
    outbound_ready: false
  });
  return { code: 200, message: '借料单已拒绝' };
}

async function listUsedProjects(data) {
  const company = String(data && data.company != null ? data.company : '').trim();
  const col = db.collection('borrow_orders');
  const where = { converted: true };
  if (company.length > 0) {
    where.company = company;
  }
  const res = await col.where(where).field({ composition_details: 1, order_number: 1 }).get();
  const usedMap = new Map();
  const list = res && Array.isArray(res.data) ? res.data : [];
  list.forEach(order => {
    const idVal = order && order._id != null ? String(order._id).trim() : '';
    const orderNo = order && order.order_number != null ? String(order.order_number).trim() : '';
    const comp = Array.isArray(order && order.composition_details) ? order.composition_details : [];
    comp.forEach(item => {
      const name = item && item.projectName != null ? String(item.projectName).trim() : '';
      if (name.length > 0) {
        const key = name.toLowerCase();
        const existing = usedMap.get(key);
        const nums = existing && Array.isArray(existing.orderNumbers) ? existing.orderNumbers.slice() : [];
        const ids = existing && Array.isArray(existing.orderIds) ? existing.orderIds.slice() : [];
        if (orderNo.length > 0 && !nums.includes(orderNo)) {
          nums.push(orderNo);
        }
        if (idVal.length > 0 && !ids.includes(idVal)) {
          ids.push(idVal);
        }
        usedMap.set(key, { projectName: name, orderNumbers: nums, orderIds: ids });
      }
    });
  });
  const dataList = Array.from(usedMap.values());
  return { code: 200, message: 'ok', data: dataList };
}

async function confirmBorrowOutbound(data) {
  const { id, operator } = data || {};
  if (!id) return { code: 400, message: 'id不能为空' };
  if (!operator) return { code: 400, message: '操作人不能为空' };

  const col = db.collection('borrow_orders');
  const detail = await col.doc(id).get();
  const order = detail.data && detail.data[0];
  if (!order) return { code: 404, message: '借料单不存在' };

  const status = String(order.status || '');
  if (status !== 'approved') {
    return { code: 400, message: '仅审批通过的借料单可以确认出库' };
  }

  const users = db.collection('users');
  const ures = await users.where({ username: operator, status: 'active' }).get();
  const u = ures.data && ures.data[0];
  if (!u) return { code: 404, message: '操作人不存在' };
  if (String(u.company || '') !== String(order.company || '')) {
    return { code: 403, message: '操作人公司与单据公司不一致' };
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
  if (!roles.includes('approve')) {
    return { code: 403, message: '仅仓库管理员可以确认出库' };
  }

  const wa = String(order.warehouse_admin || '');
  if (!wa || wa !== String(operator || '')) {
    return { code: 403, message: '仅指定仓库管理员可以确认出库' };
  }

  if (order.written_off) {
    return { code: 200, message: '已确认出库', already: true };
  }

  const now = Date.now();
  await col.doc(id).update({
    written_off: true,
    outbound_confirm_time: now,
    update_time: now
  });
  try {
    const orderNo = order && order.order_number ? String(order.order_number) : '';
    const creatorUser = order && order.creator ? String(order.creator).trim() : '';
    const company = order && order.company ? String(order.company) : '';
    const payload = {
      type: 'borrow',
      orderId: id,
      orderNumber: orderNo,
      company
    };
    if (creatorUser) {
      await sendPushToUser(
        creatorUser,
        `借料单${orderNo}已出库`,
        `您开具的${orderNo}已出库，特此通知。`,
        payload
      );
    }
  } catch (e) {
    console.error('confirmBorrowOutbound push error', e);
  }
  return { code: 200, message: '确认出库成功' };
}

async function cancelBorrowOutbound(data) {
  const { id, operator } = data || {};
  if (!id) return { code: 400, message: 'id不能为空' };
  if (!operator) return { code: 400, message: '操作人不能为空' };

  const col = db.collection('borrow_orders');
  const detail = await col.doc(id).get();
  const order = detail.data && detail.data[0];
  if (!order) return { code: 404, message: '借料单不存在' };

  const status = String(order.status || '');
  if (status !== 'approved') {
    return { code: 400, message: '仅待确认的借料单可以取消出库' };
  }

  const users = db.collection('users');
  const ures = await users.where({ username: operator, status: 'active' }).get();
  const u = ures.data && ures.data[0];
  if (!u) return { code: 404, message: '操作人不存在' };
  if (String(u.company || '') !== String(order.company || '')) {
    return { code: 403, message: '操作人公司与单据公司不一致' };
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
  if (!roles.includes('approve')) {
    return { code: 403, message: '仅仓库管理员可以取消出库' };
  }

  const wa = String(order.warehouse_admin || '');
  if (!wa || wa !== String(operator || '')) {
    return { code: 403, message: '仅指定仓库管理员可以取消出库' };
  }

  if (order.written_off) {
    return { code: 400, message: '已确认出库的借料单不能取消出库' };
  }

  if (!Array.isArray(order.materials) || order.materials.length === 0) {
    return { code: 400, message: '物料清单为空，无法取消出库' };
  }

  const revert = await revertInventoryForBorrow(order.materials, order.company);
  if (!revert || revert.code !== 200) {
    return revert || { code: 500, message: '库存恢复失败' };
  }

  const now = Date.now();
  await col.doc(id).update({
    status: 'canceled',
    inventory_deducted: false,
    outbound_ready: false,
    written_off: false,
    outbound_confirm_time: null,
    update_time: now
  });
  return { code: 200, message: '已取消出库' };
}

async function revertInventoryForBorrow(materials, company) {
  try {
    const inventoryCollection = db.collection('inventory');
    const cmd = db.command;
    const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    for (const material of materials) {
      const code = String(material.material_code || '').trim();
      const wh = String(material.warehouse || '').trim();
      const qty = Number(material.actual_quantity ?? material.requested_quantity ?? 0);
      if (!code || !wh || !(qty > 0)) {
        throw new Error(`物料信息不完整: ${JSON.stringify(material)}`);
      }
      const queries = [];
      queries.push(company ? { material_code: code, warehouse: wh, company } : { material_code: code, warehouse: wh });
      queries.push(company ? { code: code, warehouse: wh, company } : { code: code, warehouse: wh });
      const reCode = new RegExp('^' + escapeRe(code) + '$', 'i');
      const reWh = new RegExp('^' + escapeRe(wh) + '$', 'i');
      queries.push(company ? { material_code: reCode, warehouse: reWh, company } : { material_code: reCode, warehouse: reWh });
      queries.push(company ? { code: reCode, warehouse: reWh, company } : { code: reCode, warehouse: reWh });
      let matches = [];
      for (const q of queries) {
        const r = await inventoryCollection.where(q).get();
        if (r.data && r.data.length > 0) { matches = r.data; break; }
      }
      if (matches.length === 0 && company) {
        const queriesNoCompany = [
          { material_code: code, warehouse: wh },
          { code: code, warehouse: wh },
          { material_code: reCode, warehouse: reWh },
          { code: reCode, warehouse: reWh }
        ];
        for (const q of queriesNoCompany) {
          const r = await inventoryCollection.where(q).get();
          if (r.data && r.data.length > 0) { matches = r.data; break; }
        }
      }
      if (matches.length === 0) {
        throw new Error(`物料 ${code} 在仓库 ${wh} 中无库存记录`);
      }
      const inv = matches[0];
      await inventoryCollection.doc(inv._id).update({
        quantity: cmd.inc(qty),
        available_quantity: cmd.inc(qty),
        update_time: Date.now()
      });
    }
    return { code: 200, message: '库存恢复成功' };
  } catch (e) {
    console.error('revert inventory for borrow failed', e);
    return { code: 500, message: e.message };
  }
}

async function batchDeleteBorrowOrders(data) {
  const { ids, operator } = data || {};
  if (!Array.isArray(ids) || ids.length === 0) {
    return { code: 400, message: '缺少要删除的借料单ID列表' };
  }
  if (!operator) {
    return { code: 400, message: '操作人不能为空' };
  }
  const users = db.collection('users');
  const ures = await users.where({ username: operator, status: 'active' }).get();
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
    return { code: 403, message: '仅开发角色账号可批量删除借料单' };
  }
  const col = db.collection('borrow_orders');
  const success = [];
  const failed = [];
  for (const rawId of ids) {
    const id = String(rawId || '').trim();
    if (!id) continue;
    try {
      const detail = await col.doc(id).get();
      if (!detail.data || detail.data.length === 0) {
        failed.push({ id, message: '借料单不存在' });
        continue;
      }
      const order = detail.data[0];
      const materials = Array.isArray(order.materials) ? order.materials : [];
      const needRevert = !!order.inventory_deducted && materials.length > 0;
      if (needRevert) {
        const revert = await revertInventoryForBorrow(materials, order.company);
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

async function convertToOutbound(data) {
  const { id, importedMaterials = [], projectName = '', compositionDetails = [], approverUsername = '', approverName = '', operatorUsername = '' } = data || {};
  if (!id) return { code: 400, message: 'id不能为空' };
  if (!operatorUsername) return { code: 400, message: '操作人不能为空' };
  const col = db.collection('borrow_orders');
  const res = await col.doc(id).get();
  if (!res.data.length) return { code: 404, message: '借料单不存在' };
  const order = res.data[0];
  const status = String(order.status || '');
  if (status !== 'approved') {
    return { code: 400, message: '仅审批通过的借料单可以进行材料平衡' };
  }
  if (order.converted) {
    return { code: 400, message: '该借料单已完成材料平衡' };
  }
  const users = db.collection('users');
  const ures = await users.where({ username: operatorUsername, status: 'active' }).get();
  const u = ures.data && ures.data[0];
  if (!u) return { code: 404, message: '操作人不存在' };
  if (String(u.company || '') !== String(order.company || '')) {
    return { code: 403, message: '操作人公司与单据公司不一致' };
  }
  const normalizeRole = (role) => {
    const r = String(role || '').toLowerCase();
    if (r === 'approver' || r === 'approve') return 'approve';
    if (r === 'manager' || r === 'manger') return 'manger';
    if (r === 'developer' || r === 'admin' || r === 'develop') return 'developer';
    return r;
  };
  const role = normalizeRole(u.role);
  const recipientStr = String(order.recipient || '').trim();
  const usernameStr = String(u.username || '').trim();
  const nameStr = String(u.name || '').trim();
  const isRecipient = recipientStr.length > 0 && (recipientStr === usernameStr || recipientStr === nameStr);
  const isDeveloper = role === 'developer';
  if (!isRecipient && !isDeveloper) {
    return { code: 403, message: '仅领料人员或开发角色账号可以执行材料平衡' };
  }

  const orig = (order.materials || []).map(m => {
    const mc1 = m && m.material_code != null ? String(m.material_code) : '';
    const mc2 = m && m.code != null ? String(m.code) : '';
    const material_code = mc1.length > 0 ? mc1 : mc2;
    const mn1 = m && m.material_name != null ? String(m.material_name) : '';
    const mn2 = m && m.name != null ? String(m.name) : '';
    const material_name = mn1.length > 0 ? mn1 : mn2;
    const sp1 = m && m.specification != null ? String(m.specification) : '';
    const sp2 = m && m.spec != null ? String(m.spec) : '';
    const specification = sp1.length > 0 ? sp1 : sp2;
    const unit = m && m.unit != null ? String(m.unit) : '';
    const rq = m && m.requested_quantity != null ? Number(m.requested_quantity) : 0;
    const quantity = isNaN(rq) ? 0 : rq;
    return {
      material_code,
      material_name,
      specification,
      unit,
      quantity
    };
  });
  const imp = (importedMaterials || []).map(m => {
    const mc1 = m && m.material_code != null ? String(m.material_code) : '';
    const mc2 = m && m.code != null ? String(m.code) : '';
    const material_code = mc1.length > 0 ? mc1 : mc2;
    const mn1 = m && m.material_name != null ? String(m.material_name) : '';
    const mn2 = m && m.name != null ? String(m.name) : '';
    const material_name = mn1.length > 0 ? mn1 : mn2;
    const sp1 = m && m.specification != null ? String(m.specification) : '';
    const sp2 = m && m.spec != null ? String(m.spec) : '';
    const specification = sp1.length > 0 ? sp1 : sp2;
    const unit = m && m.unit != null ? String(m.unit) : '';
    const qn = m && m.quantity != null ? Number(m.quantity) : 0;
    const quantity = isNaN(qn) ? 0 : qn;
    return {
      material_code,
      material_name,
      specification,
      unit,
      quantity
    };
  });

  const diff = diffMaterials(orig, imp);
  if (diff.length) {
    return { code: 200, converted: false, diff };
  }
  await col.doc(id).update({
    converted: true,
    status: 'completed',
    conversion_time: Date.now(),
    composition_details: Array.isArray(compositionDetails) ? compositionDetails : [],
    update_time: Date.now()
  });
  return { code: 200, converted: true };
}

function diffMaterials(a, b) {
  const borrowMap = new Map();
  a.forEach(m => {
    const code = m && m.material_code != null ? String(m.material_code).trim() : '';
    if (!code) return;
    const qn = m && m.quantity != null ? Number(m.quantity) : 0;
    const qty = isNaN(qn) ? 0 : qn;
    const existing = borrowMap.get(code);
    const prev = existing != null ? existing : {
      material_code: code,
      material_name: m && m.material_name != null ? String(m.material_name) : '',
      specification: m && m.specification != null ? String(m.specification) : '',
      unit: m && m.unit != null ? String(m.unit) : '',
      quantity: 0
    };
    prev.quantity += qty;
    if (prev.material_name == null || String(prev.material_name).length === 0) {
      prev.material_name = m && m.material_name != null ? String(m.material_name) : '';
    }
    if (prev.specification == null || String(prev.specification).length === 0) {
      prev.specification = m && m.specification != null ? String(m.specification) : '';
    }
    if (prev.unit == null || String(prev.unit).length === 0) {
      prev.unit = m && m.unit != null ? String(m.unit) : '';
    }
    borrowMap.set(code, prev);
  });

  const balanceMap = new Map();
  b.forEach(m => {
    const code = m && m.material_code != null ? String(m.material_code).trim() : '';
    if (!code) return;
    const qn = m && m.quantity != null ? Number(m.quantity) : 0;
    const qty = isNaN(qn) ? 0 : qn;
    const existing = balanceMap.get(code);
    const prev = existing != null ? existing : {
      material_code: code,
      material_name: m && m.material_name != null ? String(m.material_name) : '',
      specification: m && m.specification != null ? String(m.specification) : '',
      unit: m && m.unit != null ? String(m.unit) : '',
      quantity: 0
    };
    prev.quantity += qty;
    if (prev.material_name == null || String(prev.material_name).length === 0) {
      prev.material_name = m && m.material_name != null ? String(m.material_name) : '';
    }
    if (prev.specification == null || String(prev.specification).length === 0) {
      prev.specification = m && m.specification != null ? String(m.specification) : '';
    }
    if (prev.unit == null || String(prev.unit).length === 0) {
      prev.unit = m && m.unit != null ? String(m.unit) : '';
    }
    balanceMap.set(code, prev);
  });

  const codes = new Set([...borrowMap.keys(), ...balanceMap.keys()]);
  const items = [];
  codes.forEach(code => {
    const orig = borrowMap.get(code) || {};
    const imp = balanceMap.get(code) || {};
    const borrowQty = orig.quantity != null ? orig.quantity : 0;
    const balanceQty = imp.quantity != null ? imp.quantity : 0;
    const diff = borrowQty - balanceQty;
    const material_name = (orig.material_name != null && String(orig.material_name).length > 0)
      ? String(orig.material_name)
      : (imp.material_name != null ? String(imp.material_name) : '');
    const specification = (orig.specification != null && String(orig.specification).length > 0)
      ? String(orig.specification)
      : (imp.specification != null ? String(imp.specification) : '');
    const unit = (orig.unit != null && String(orig.unit).length > 0)
      ? String(orig.unit)
      : (imp.unit != null ? String(imp.unit) : '');
    let pass = false;
    let ratio = 0;
    if (borrowQty === 0) {
      pass = diff === 0;
    } else {
      ratio = Math.abs(diff) / borrowQty;
      if (borrowQty < 1000) {
        pass = ratio < 0.15;
      } else if (borrowQty < 3000) {
        pass = ratio < 0.08;
      } else if (borrowQty < 9000) {
        pass = ratio < 0.05;
      } else {
        pass = ratio < 0.04;
      }
    }
    items.push({
      material_code: code,
      material_name,
      specification,
      unit,
      borrowQty,
      balanceQty,
      diff,
      ratio,
      pass
    });
  });

  if (!items.length) {
    return [];
  }

  const cableCodes = ['GL001', 'GL002', 'GL003', 'GL004', 'GL005'];
  items.sort((a, b2) => {
    const ia = cableCodes.indexOf(a.material_code);
    const ib = cableCodes.indexOf(b2.material_code);
    const ra = ia === -1 ? cableCodes.length : ia;
    const rb = ib === -1 ? cableCodes.length : ib;
    if (ra === rb) {
      return String(a.material_code).localeCompare(String(b2.material_code));
    }
    return ra - rb;
  });

  const onlyBorrow = [];
  const onlyImported = [];
  const mismatch = [];

  items.forEach(it => {
    const hasBorrow = it.borrowQty != null && it.borrowQty !== 0;
    const hasBalance = it.balanceQty != null && it.balanceQty !== 0;
    if (!hasBorrow && hasBalance) {
      onlyImported.push(it);
    } else if (hasBorrow && !hasBalance) {
      onlyBorrow.push(it);
    } else if (hasBorrow && hasBalance && !it.pass) {
      mismatch.push(it);
    }
  });

  const diff = [];
  if (onlyBorrow.length) diff.push({ type: 'only_in_borrow', items: onlyBorrow });
  if (onlyImported.length) diff.push({ type: 'only_in_imported', items: onlyImported });
  if (mismatch.length) diff.push({ type: 'mismatch', items: mismatch });
  return diff;
}

async function createOutboundFromBorrow(order, projectName, compositionDetails, approverUsername, approverName) {
  const outboundCol = db.collection('outbound_orders');
  const now = Date.now();
  const nextOut = await getNextOutboundDailyId();
  if (!(nextOut && nextOut.code === 200 && nextOut.data && nextOut.data.id)) {
    return { code: 500, message: '无法生成出库单号' };
  }
  const orderNo = `OUT${nextOut.data.id}`;
  const materials = (order.materials || []).map(m => ({
    material_code: m.material_code,
    material_name: m.material_name,
    specification: m.specification,
    unit: m.unit,
    requested_quantity: Number(m.requested_quantity || 0),
    warehouse: m.warehouse || ''
  }));
  const ret = await outboundCol.add({
    order_number: orderNo,
    creator: order.creator || '',
    company: order.company || '',
    recipient: order.recipient || '',
    department: order.department || '',
    materials,
    status: 'pending',
    purpose: order.purpose || '',
    project_name: projectName || '',
    approver: approverUsername || order.approver || '',
    approver_name: approverName || order.approver_name || '',
    warehouse_admin: order.warehouse_admin || '',
    warehouse_admin_name: order.warehouse_admin_name || '',
    composition_details: Array.isArray(compositionDetails) ? compositionDetails : [],
    source_borrow_order_id: order._id || '',
    source_borrow_order_number: order.order_number || '',
    conversion_date: now,
    create_time: now,
    update_time: now
  });
  return { code: 200, message: '出库单创建成功', id: ret.id, order_number: orderNo };
}

async function updateInventoryForOutbound(materials, company) {
  try {
    const inventoryCollection = db.collection('inventory');
    const cmd = db.command;
    const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    for (const material of materials) {
      const code = String(material.material_code || '').trim();
      const wh = String(material.warehouse || '').trim();
      const qty = Number(material.actual_quantity ?? material.requested_quantity ?? 0);
      if (!code || !wh || !(qty > 0)) {
        throw new Error(`物料信息不完整: ${JSON.stringify(material)}`);
      }
      const queries = [];
      queries.push(company ? { material_code: code, warehouse: wh, company } : { material_code: code, warehouse: wh });
      queries.push(company ? { code: code, warehouse: wh, company } : { code: code, warehouse: wh });
      const reCode = new RegExp('^' + escapeRe(code) + '$', 'i');
      const reWh = new RegExp('^' + escapeRe(wh) + '$', 'i');
      queries.push(company ? { material_code: reCode, warehouse: reWh, company } : { material_code: reCode, warehouse: reWh });
      queries.push(company ? { code: reCode, warehouse: reWh, company } : { code: reCode, warehouse: reWh });
      let matches = [];
      for (const q of queries) {
        const r = await inventoryCollection.where(q).get();
        if (r.data && r.data.length > 0) { matches = r.data; break; }
      }
      if (matches.length === 0 && company) {
        const queriesNoCompany = [
          { material_code: code, warehouse: wh },
          { code: code, warehouse: wh },
          { material_code: reCode, warehouse: reWh },
          { code: reCode, warehouse: reWh }
        ];
        for (const q of queriesNoCompany) {
          const r = await inventoryCollection.where(q).get();
          if (r.data && r.data.length > 0) { matches = r.data; break; }
        }
      }
      if (matches.length === 0) {
        throw new Error(`物料 ${code} 在仓库 ${wh} 中无库存记录`);
      }
      let remaining = qty;
      const now = Date.now();
      for (const inv of matches) {
        if (remaining <= 0) break;
        const avail = Number(inv.available_quantity ?? inv.quantity ?? 0) || 0;
        if (avail <= 0) continue;
        const deduct = Math.min(remaining, avail);
        const curQty = Number(inv.quantity ?? 0) || 0;
        const curAvail = Number(inv.available_quantity ?? curQty) || 0;
        const newQty = Math.max(0, curQty - deduct);
        const newAvail = Math.max(0, curAvail - deduct);
        await inventoryCollection.doc(inv._id).update({
          quantity: newQty,
          available_quantity: newAvail,
          last_outbound_time: now,
          update_time: now
        });
        remaining -= deduct;
      }
      if (remaining > 0) {
        return { code: 400, message: `物料 ${code} 库存不足，缺少 ${remaining}` };
      }
    }
    return { code: 200, message: '库存更新成功' };
  } catch (e) {
    console.error('update inventory failed', e);
    return { code: 500, message: e.message };
  }
}

async function getNextBorrowDailyId() {
  const seqCol = db.collection('daily_sequences');
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const dateStr = `${y}${m}${d}`;
  const monthStr = `${y}${m}`;
  const key = `JLD:${monthStr}`;
  const cmd = db.command;
  const ts = Date.now();
  try {
    const upd = await seqCol.doc(key).update({ seq: cmd.inc(1), date: dateStr, prefix: 'JLD', update_time: ts });
    if (upd.updated === 1) {
      const doc = await seqCol.doc(key).get();
      const seq = Number(doc.data && doc.data[0] && doc.data[0].seq) || 1;
      const id = `${dateStr}${String(seq).padStart(3, '0')}`;
      return { code: 200, message: 'ok', data: { id, date: dateStr, seq } };
    }
    try { await seqCol.add({ _id: key, date: dateStr, prefix: 'JLD', seq: 0, update_time: ts }); } catch (e) {}
    const upd2 = await seqCol.doc(key).update({ seq: cmd.inc(1), update_time: Date.now() });
    const doc2 = await seqCol.doc(key).get();
    const seq2 = Number(doc2.data && doc2.data[0] && doc2.data[0].seq) || 1;
    const id2 = `${dateStr}${String(seq2).padStart(3, '0')}`;
    return { code: 200, message: 'ok', data: { id: id2, date: dateStr, seq: seq2 } };
  } catch (e) {
    return { code: 500, message: '获取借料单ID失败: ' + (e && e.message ? e.message : 'unknown') };
  }
}

async function getNextOutboundDailyId() {
  const seqCol = db.collection('daily_sequences');
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const dateStr = `${y}${m}${d}`;
  const monthStr = `${y}${m}`;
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
    try { await seqCol.add({ _id: key, date: dateStr, prefix: 'OUT', seq: 0, update_time: ts }); } catch (e) {}
    const upd2 = await seqCol.doc(key).update({ seq: cmd.inc(1), update_time: Date.now() });
    const doc2 = await seqCol.doc(key).get();
    const seq2 = Number(doc2.data && doc2.data[0] && doc2.data[0].seq) || 1;
    const id2 = `${dateStr}${String(seq2).padStart(3, '0')}`;
    return { code: 200, message: 'ok', data: { id: id2, date: dateStr, seq: seq2 } };
  } catch (e) {
    return { code: 500, message: '获取出库单ID失败: ' + (e && e.message ? e.message : 'unknown') };
  }
}

async function listBorrowOrders(data) {
  const { page = 1, pageSize = 20, keyword = '', adv_creator = '', adv_material = '', start_time, end_time, company } = data || {};
  const col = db.collection('borrow_orders');
  const cmd = db.command;

  const andConds = [];
  if (company) {
    andConds.push({ company });
  }
  if (keyword) {
    andConds.push(
      cmd.or([
        { order_number: new RegExp(keyword, 'i') },
        { purpose: new RegExp(keyword, 'i') },
        { recipient: new RegExp(keyword, 'i') },
        { department: new RegExp(keyword, 'i') },
        // 关键字匹配物料名称或编码
        { materials: cmd.elemMatch({ material_name: new RegExp(keyword, 'i') }) },
        { materials: cmd.elemMatch({ material_code: new RegExp(keyword, 'i') }) }
      ])
    );
  }
  if (adv_creator) {
    andConds.push({ creator: new RegExp(String(adv_creator), 'i') });
  }
  if (adv_material) {
    andConds.push(
      cmd.or([
        { materials: cmd.elemMatch({ material_name: new RegExp(String(adv_material), 'i') }) },
        { materials: cmd.elemMatch({ material_code: new RegExp(String(adv_material), 'i') }) }
      ])
    );
  }
  if (typeof start_time === 'number' && !Number.isNaN(start_time)) {
    andConds.push({ create_time: cmd.gte(start_time) });
  }
  if (typeof end_time === 'number' && !Number.isNaN(end_time)) {
    andConds.push({ create_time: cmd.lte(end_time) });
  }

  const where = andConds.length ? cmd.and(andConds) : {};

  const totalRes = await col.where(where).count();
  const res = await col.where(where).orderBy('create_time', 'desc').skip((page - 1) * pageSize).limit(pageSize).get();
  return { code: 200, message: 'ok', data: { list: res.data, total: totalRes.total, page, pageSize } };
}

async function getBorrowOrderById(data) {
  const { id } = data || {};
  if (!id) return { code: 400, message: 'id不能为空' };
  const col = db.collection('borrow_orders');
  const res = await col.doc(id).get();
  const item = res.data && res.data[0];
  if (!item) return { code: 404, message: '借料单不存在' };
  const converted = !!item.converted;
  const hasComp = Array.isArray(item.composition_details) && item.composition_details.length > 0;
  if (converted && !hasComp) {
    try {
      const outboundCol = db.collection('outbound_orders');
      let outbound = null;
      const sid = item._id || id;
      if (sid) {
        const r1 = await outboundCol.where({ source_borrow_order_id: sid }).limit(1).get();
        if (r1.data && r1.data.length > 0) {
          outbound = r1.data[0];
        }
      }
      if (!outbound) {
        const sn = item.order_number || '';
        if (sn) {
          const r2 = await outboundCol.where({ source_borrow_order_number: sn }).limit(1).get();
          if (r2.data && r2.data.length > 0) {
            outbound = r2.data[0];
          }
        }
      }
      if (outbound && Array.isArray(outbound.composition_details) && outbound.composition_details.length > 0) {
        item.composition_details = outbound.composition_details;
      }
    } catch (e) {
      console.error('borrow-order getById load outbound composition_details failed', e);
    }
  }
  return { code: 200, message: 'ok', data: item };
}

async function exportBorrowOrderPdf(data) {
  const { id, order: orderInput } = data || {};
  let order = null;
  if (id) {
    const col = db.collection('borrow_orders');
    const res = await col.doc(id).get();
    if (!res.data || res.data.length === 0) return { code: 404, message: '借料单不存在' };
    const dbOrder = res.data[0];
    if (orderInput && Array.isArray(orderInput.composition_details) && orderInput.composition_details.length > 0) {
      dbOrder.composition_details = orderInput.composition_details;
    }
    order = dbOrder;
  } else {
    order = orderInput;
    if (!order) return { code: 400, message: '缺少借料单ID或订单数据' };
  }
  const status = String(order.status || '');
  if (status !== 'approved' && status !== 'completed') {
    return { code: 403, message: '仅审批通过的借料单可以导出' };
  }

  let PDFDocument;
  try { PDFDocument = require('pdfkit'); } catch (e) {
    return { code: 500, message: '服务器缺少 pdfkit 依赖，请在云函数依赖中添加', error: e.message };
  }
  const path = require('path');
  const fs = require('fs');

  const doc = new PDFDocument({ size: 'A4', margin: 40 });
  const chunks = [];
  return await new Promise((resolve) => {
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', async () => {
      try {
        const buffer = Buffer.concat(chunks);
        const base64 = buffer.toString('base64');
        let fileID = null;
        try {
          const cloudPath = `borrow_pdfs/${order.order_number || Date.now()}.pdf`;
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
            filename: `借料单_${order.order_number || Date.now()}.pdf`,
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
    let cnFontPath = null;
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

    const statusText = String(order.status || '');
    const writtenOff = !!order.written_off;
    const approvalStatusLabel = (s) => {
      if (s === 'approved') return '审批通过';
      if (s === 'pending') return '待审批';
      if (s === 'rejected') return '已拒绝';
      if (s === 'completed') return '已完成';
      if (s === 'canceled') return '已取消';
      return s || '未知状态';
    };
    const materialStatusLabel = (s, w) => {
      if (s === 'approved' && !w) return '待出库';
      if ((s === 'approved' && w) || s === 'completed') return '已出库';
      if (s === 'pending') return '待审批';
      if (s === 'rejected') return '已拒绝';
      if (s === 'canceled') return '已取消';
      return '未知状态';
    };
    const outboundTime = order.outbound_confirm_time || order.update_time || null;

    doc.fontSize(16).text('借 料 单', { align: 'center' });
    doc.moveDown(0.3);
    doc.fontSize(11);
    const startX = doc.page.margins.left;
    const contentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const colWidth = contentWidth / 4;
    const lineHeight = 18;
    doc.text(`借料用途：${order.purpose || '-'}`, startX, doc.y, { width: contentWidth, align: 'left' });
    let y = doc.y + lineHeight;
    const row1 = [
      `创建人员：${order.creator || '-'}`,
      `创建时间：${formatDateOnly(order.create_time)}`,
      `审批人员：${order.approver_name || order.approver || '-'}`,
      `审批时间：${formatDateOnly(order.approval_time)}`
    ];
  const row2 = [
    `领料人员：${order.recipient || '-'}`,
    `领料时间：${formatDateOnly(outboundTime)}`,
      `物料状态：${materialStatusLabel(statusText, writtenOff)}`,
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
    doc.moveDown(0.6);

    const detailTitleY = doc.y;
    doc.fontSize(14).text('借料明细', doc.page.margins.left, detailTitleY, {
      width: contentWidth,
      align: 'center'
    });
    doc.moveDown(0.3);
    doc.fontSize(11);
    const rows = (order.materials || []).map((m, i) => [
      String(i + 1),
      order.order_number || '',
      (m && (m.warehouse || '')) || '',
      m.material_code || m.code || '',
      m.material_name || m.name || '',
      m.specification || m.spec || '',
      m.unit || '',
      String(m.requested_quantity || 0),
      m.remark || ''
    ]);
    drawTable(doc, ['序号', '借料单号', '仓库', '物料编码', '物料名称', '规格型号', '单位', '数量', '备注'], rows);
    const compList = Array.isArray(order.composition_details) ? order.composition_details : [];
    if (compList.length > 0) {
      const gap = 60;
      const compStartY = doc.y + gap;
      const compTitleY = compStartY;
      doc.y = compStartY;
      doc.fontSize(14).text('物料分解清单', doc.page.margins.left, compTitleY, {
        width: contentWidth,
        align: 'center'
      });
      doc.moveDown(0.3);
      doc.fontSize(11);
      const compRows = compList.map((c, i) => [
        String(i + 1),
        c && c.projectName ? String(c.projectName) : '',
        c && c.materialCode ? String(c.materialCode) : '',
        c && c.materialName ? String(c.materialName) : '',
        c && c.specification ? String(c.specification) : '',
        c && c.unit ? String(c.unit) : '',
        String(c && c.quantity != null ? c.quantity : 0),
        c && c.remark ? String(c.remark) : ''
      ]);
      drawTable(doc, ['序号', '工程名称', '物料编码', '物料名称', '规格型号', '单位', '数量', '备注'], compRows);
    }
    doc.end();
  });
}

async function exportBorrowOrderExcel(data) {
  const { id, order: orderInput } = data || {};
  let order = orderInput;
  if (!order) {
    if (!id) return { code: 400, message: '缺少借料单ID或订单数据' };
    const col = db.collection('borrow_orders');
    const res = await col.doc(id).get();
    if (!res.data || res.data.length === 0) return { code: 404, message: '借料单不存在' };
    order = res.data[0];
  }
  const status = String(order.status || '');
  if (status !== 'approved' && status !== 'completed') {
    return { code: 403, message: '仅审批通过的借料单可以导出' };
  }

  let ExcelJS;
  try { ExcelJS = require('exceljs'); } catch (e) {
    return { code: 500, message: '服务器缺少 exceljs 依赖，请在云函数依赖中添加', error: e.message };
  }

  const wb = new ExcelJS.Workbook();
  wb.creator = '借料管理系统';
  wb.created = new Date();

  const ws = wb.addWorksheet('借料清单');

  ws.columns = [
    { header: '序号', key: 'idx', width: 8 },
    { header: '借料单号', key: 'orderNumber', width: 18 },
    { header: '仓库', key: 'warehouse', width: 16 },
    { header: '物料编码', key: 'code', width: 18 },
    { header: '物料名称', key: 'name', width: 22 },
    { header: '规格型号', key: 'spec', width: 18 },
    { header: '单位', key: 'unit', width: 8 },
    { header: '数量', key: 'qty', width: 10 },
    { header: '备注', key: 'remark', width: 24 }
  ];

  const titleRow = ws.addRow(['借 料 单']);
  titleRow.font = { size: 16, bold: true };
  ws.mergeCells(1, 1, 1, ws.columns.length);
  titleRow.alignment = { horizontal: 'center', vertical: 'middle' };
  titleRow.height = 24;

  const statusText = String(order.status || '');
  const writtenOff = !!order.written_off;
  const approvalStatusLabel = (s) => {
    if (s === 'approved') return '审批通过';
    if (s === 'pending') return '待审批';
    if (s === 'rejected') return '已拒绝';
    if (s === 'completed') return '已完成';
    if (s === 'canceled') return '已取消';
    return s || '未知状态';
  };
  const materialStatusLabel = (s, w) => {
    if (s === 'approved' && !w) return '待出库';
    if ((s === 'approved' && w) || s === 'completed') return '已出库';
    if (s === 'pending') return '待审批';
    if (s === 'rejected') return '已拒绝';
    if (s === 'canceled') return '已取消';
    return '未知状态';
  };
  const outboundTime = order.outbound_confirm_time || order.update_time || null;

  const purposeRow = ws.addRow([`借料用途：${order.purpose || '-'}`]);
  ws.mergeCells(2, 1, 2, ws.columns.length);
  purposeRow.font = { size: 11 };

  const infoRow1 = ws.addRow([
    `创建人员：${order.creator || '-'}`,
    '',
    `审批人员：${order.approver_name || order.approver || '-'}`,
    '',
    `领料人员：${order.recipient || '-'}`,
    '',
    `物料状态：${materialStatusLabel(statusText, writtenOff)}`,
    '',
    ''
  ]);
  ws.mergeCells(3, 1, 3, 2);
  ws.mergeCells(3, 3, 3, 4);
  ws.mergeCells(3, 5, 3, 6);
  ws.mergeCells(3, 7, 3, 9);
  infoRow1.font = { size: 11 };

  const infoRow2 = ws.addRow([
    `创建时间：${formatDateOnly(order.create_time)}`,
    '',
    `审批时间：${formatDateOnly(order.approval_time)}`,
    '',
    `领料时间：${formatDateOnly(outboundTime)}`,
    '',
    `审批状态：${approvalStatusLabel(statusText)}`,
    '',
    ''
  ]);
  ws.mergeCells(4, 1, 4, 2);
  ws.mergeCells(4, 3, 4, 4);
  ws.mergeCells(4, 5, 4, 6);
  ws.mergeCells(4, 7, 4, 9);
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
      orderNumber: order.order_number || '',
      warehouse: m && m.warehouse ? m.warehouse : '',
      code: m && (m.material_code || m.code || ''),
      name: m && (m.material_name || m.name || ''),
      spec: m && (m.specification || m.spec || ''),
      unit: m && m.unit ? m.unit : '',
      qty: Number(m && m.requested_quantity != null ? m.requested_quantity : 0),
      remark: m && m.remark ? m.remark : ''
    });
  });

  ws.eachRow((row, rowNumber) => {
    row.eachCell((cell) => {
      if (rowNumber >= 7) {
        cell.border = {
          top: { style: 'thin' }, left: { style: 'thin' },
          bottom: { style: 'thin' }, right: { style: 'thin' }
        };
      }
    });
    if (rowNumber >= 7) {
      row.height = 18;
      row.alignment = { vertical: 'middle', wrapText: false };
    }
  });

  const compList = Array.isArray(order.composition_details) ? order.composition_details : [];
  if (compList.length > 0) {
    const ws2 = wb.addWorksheet('物料分解清单');
    ws2.columns = [
      { header: '序号', key: 'idx', width: 8 },
      { header: '工程名称', key: 'projectName', width: 22 },
      { header: '物料编码', key: 'materialCode', width: 18 },
      { header: '物料名称', key: 'materialName', width: 22 },
      { header: '规格型号', key: 'specification', width: 18 },
      { header: '单位', key: 'unit', width: 8 },
      { header: '数量', key: 'quantity', width: 10 },
      { header: '备注', key: 'remark', width: 24 }
    ];
    const titleRow2 = ws2.addRow(['物料分解清单']);
    titleRow2.font = { size: 16, bold: true };
    ws2.mergeCells(1, 1, 1, ws2.columns.length);
    titleRow2.alignment = { horizontal: 'center', vertical: 'middle' };
    titleRow2.height = 24;
    ws2.addRow([]);
    const headerRow2 = ws2.addRow(ws2.columns.map(c => c.header));
    headerRow2.font = { bold: true, size: 11 };
    headerRow2.alignment = { horizontal: 'center', vertical: 'middle' };
    headerRow2.height = 20;
    compList.forEach((c, idx) => {
      ws2.addRow({
        idx: idx + 1,
        projectName: c && c.projectName ? String(c.projectName) : '',
        materialCode: c && c.materialCode ? String(c.materialCode) : '',
        materialName: c && c.materialName ? String(c.materialName) : '',
        specification: c && c.specification ? String(c.specification) : '',
        unit: c && c.unit ? String(c.unit) : '',
        quantity: Number(c && c.quantity != null ? c.quantity : 0),
        remark: c && c.remark ? String(c.remark) : ''
      });
    });
    ws2.eachRow((row, rowNumber) => {
      row.eachCell((cell) => {
        if (rowNumber >= 3) {
          cell.border = {
            top: { style: 'thin' }, left: { style: 'thin' },
            bottom: { style: 'thin' }, right: { style: 'thin' }
          };
        }
      });
      if (rowNumber >= 3) {
        row.height = 18;
        row.alignment = { vertical: 'middle', wrapText: false };
      }
    });
  }

  const buffer = await wb.xlsx.writeBuffer();
  const base64 = Buffer.from(buffer).toString('base64');
  let fileID = null;
  try {
    const cloudPath = `borrow_excels/${order.order_number || Date.now()}.xlsx`;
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
      filename: `借料单_${order.order_number || Date.now()}.xlsx`,
      base64,
      fileID
    }
  };
}

async function exportBorrowOrdersPdfZip(data) {
  const { ids } = data || {};
  if (!Array.isArray(ids) || ids.length === 0) {
    return { code: 400, message: '缺少要导出的借料单ID列表' };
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
      const res = await exportBorrowOrderPdf({ id });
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
        : `JLD_${id}.pdf`;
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
      message: '没有可导出的借料单',
      data: { success: [], failed }
    };
  }
  const buffer = await zip.generateAsync({ type: 'nodebuffer' });
  const base64 = buffer.toString('base64');
  let fileID = null;
  try {
    const cloudPath = `borrow_zip/${Date.now()}_${success.length}.zip`;
    const uploadRes = await uniCloud.uploadFile({
      cloudPath,
      fileContent: buffer
    });
    if (uploadRes && uploadRes.fileID) {
      fileID = uploadRes.fileID;
    }
  } catch (e) {}
  const filename = `借料单批量导出_${Date.now()}.zip`;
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

async function exportBorrowOrdersExcelZip(data) {
  const { ids } = data || {};
  if (!Array.isArray(ids) || ids.length === 0) {
    return { code: 400, message: '缺少要导出的借料单ID列表' };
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
      const res = await exportBorrowOrderExcel({ id });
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
        : `JLD_${id}.xlsx`;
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
      message: '没有可导出的借料单',
      data: { success: [], failed }
    };
  }
  const buffer = await zip.generateAsync({ type: 'nodebuffer' });
  const base64 = buffer.toString('base64');
  let fileID = null;
  try {
    const cloudPath = `borrow_zip/${Date.now()}_${success.length}.zip`;
    const uploadRes = await uniCloud.uploadFile({
      cloudPath,
      fileContent: buffer
    });
    if (uploadRes && uploadRes.fileID) {
      fileID = uploadRes.fileID;
    }
  } catch (e) {}
  const filename = `借料单Excel批量导出_${Date.now()}.zip`;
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

function drawTable(doc, headers, rows) {
  const startX = doc.page.margins.left;
  const bottomY = doc.page.height - doc.page.margins.bottom;
  const contentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  let y = doc.y;
  const weights = headers.length === 9
    ? [0.06, 0.16, 0.12, 0.13, 0.18, 0.13, 0.06, 0.08, 0.08]
    : headers.length === 7
    ? [0.06, 0.16, 0.22, 0.18, 0.10, 0.10, 0.18]
    : headers.length === 8
    ? [0.06, 0.30, 0.11, 0.13, 0.15, 0.08, 0.08, 0.09]
    : new Array(headers.length).fill(1 / headers.length);
  const colWidths = weights.map(w => Math.floor(w * contentWidth));
  const drawHeader = () => {
    let x = startX;
    const headerHeight = 22;
    for (let i = 0; i < headers.length; i++) {
      doc.save();
      doc.rect(x, y, colWidths[i], headerHeight).fill('#f2f2f2');
      doc.restore();
      doc.text(headers[i], x + 4, y + 4, { width: colWidths[i] - 8, align: 'center' });
      x += colWidths[i];
    }
    y += headerHeight;
  };
  drawHeader();
  const isWrapCol = (i) => /工程名称/.test(String(headers[i] || ''));
  const lineHeight = 16;
  for (const r of rows) {
    let rowHeight = lineHeight;
    for (let i = 0; i < headers.length; i++) {
      const cellText = String(r[i] ?? '');
      const maxWidth = colWidths[i] - 8;
      if (isWrapCol(i)) {
        const h = doc.heightOfString(cellText, { width: maxWidth });
        const total = h + 8;
        if (total > rowHeight) rowHeight = total;
      }
    }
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
      if (isWrapCol(i)) {
        doc.text(cellText, x + 4, y + 4, { width: maxWidth, align: 'center' });
      } else {
        const drawText = fitText(cellText, maxWidth);
        doc.text(drawText, x + 4, y + 4, { width: maxWidth, align: 'center', lineBreak: false });
      }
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
