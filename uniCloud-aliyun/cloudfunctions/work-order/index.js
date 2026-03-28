'use strict';

const db = uniCloud.database();
const dbCmd = db.command;
const collection = db.collection('work_orders');
const usersCollection = db.collection('users');
const acceptanceCollection = db.collection('acceptance_orders');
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

async function sendPushToUser(username, title, content, payload) {
  try {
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
    const now = Date.now();
    try {
      await messageCol.add({
        username: user && user.username ? String(user.username) : '',
        name: user && user.name ? String(user.name) : '',
        title: title != null ? String(title) : '',
        content: content != null ? String(content) : '',
        type: payload && payload.type ? String(payload.type) : 'work-order',
        source: 'work-order.sendPushToUser',
        link: payload && payload.url ? String(payload.url) : '',
        payload: payload || {},
        status: 'unread',
        create_time: now
      });
    } catch (e) {}
    const cid = user && user.pushClientId != null ? String(user.pushClientId).trim() : '';
    if (!uniPush || !cid) {
      if (!uniPush) {
        console.error('sendPushToUser uniPush not initialized, skip push, message saved only');
      } else {
        console.error('sendPushToUser missing pushClientId for user', uname);
      }
      return;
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

function normalizeRole(role) {
  const r = String(role || '').toLowerCase();
  if (r === 'approver' || r === 'approve') return 'approve';
  if (r === 'manager' || r === 'manger') return 'manger';
  if (r === 'developer' || r === 'develop' || r === 'admin') return 'developer';
  if (r === 'report' || r === 'reporter') return 'reporter';
  if (r === 'audit' || r === 'auditor') return 'auditor';
  if (r === 'record' || r === 'recorder') return 'recorder';
  if (r === 'in_house') return 'in_house';
  if (r === 'out_house') return 'out_house';
  if (r === 'worker') return 'worker';
  if (r === 'debugger') return 'debugger';
  if (r === 'judge') return 'judge';
  if (r === 'achive' || r === 'archive') return 'achive';
  return r;
}

async function getUserRolesByUsername(username) {
  const name = String(username || '').trim();
  if (!name) return [];
  const res = await usersCollection.where({ username: name, status: 'active' }).get();
  const u = res.data && res.data[0];
  if (!u) return [];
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
  return roles;
}

function normalizeDepartmentList(rawDepartments, primaryDepartment) {
  const list = [];
  const append = (value) => {
    if (value == null) return;
    const text = String(value).trim();
    if (!text) return;
    text
      .split(/[，,、/;\s]+/)
      .map((it) => String(it || '').trim())
      .filter((it) => !!it)
      .forEach((it) => {
        if (!list.includes(it)) {
          list.push(it);
        }
      });
  };
  if (Array.isArray(rawDepartments)) {
    rawDepartments.forEach((it) => append(it));
  } else {
    append(rawDepartments);
  }
  append(primaryDepartment);
  return list;
}

async function getUserDepartmentsByUsername(username) {
  const uname = username != null ? String(username).trim() : '';
  if (!uname) return [];
  const res = await usersCollection
    .where({ username: uname, status: 'active' })
    .field({ department: true, departments: true })
    .limit(1)
    .get();
  const user = res && Array.isArray(res.data) && res.data.length ? res.data[0] : null;
  if (!user) return [];
  const department = user && user.department != null ? String(user.department) : '';
  const departments = user && user.departments != null ? user.departments : null;
  return normalizeDepartmentList(departments, department);
}

function resolveGuardUsername(data) {
  const raw = data && typeof data === 'object' ? data : {};
  const candidates = [
    raw.username,
    raw.operatorUsername,
    raw.creatorUsername,
    raw.applicantUsername,
    raw.workerUsername,
    raw.judgeUsername,
    raw.archiverUsername
  ];
  for (let i = 0; i < candidates.length; i++) {
    const v = candidates[i] != null ? String(candidates[i]).trim() : '';
    if (v) return v;
  }
  return '';
}

async function ensureEngineeringDepartmentAccess(data) {
  const username = resolveGuardUsername(data);
  if (!username) {
    return {
      ok: false,
      message: '缺少用户信息，无法校验部门权限'
    };
  }
  const departments = await getUserDepartmentsByUsername(username);
  if (departments.includes('工程部')) {
    return { ok: true };
  }
  return {
    ok: false,
    message: '仅工程部可访问新建工程'
  };
}

async function listEngineeringArchivers(data) {
  const guard = await ensureEngineeringDepartmentAccess(data);
  if (!guard.ok) {
    return {
      code: 403,
      message: guard.message || '仅工程部可访问新建工程',
      data: null
    };
  }
  const company = data && data.company != null ? String(data.company).trim() : '';
  const userRes = await usersCollection
    .where({ status: 'active' })
    .field({
      username: true,
      name: true,
      company: true,
      department: true,
      departments: true,
      role: true,
      roles: true
    })
    .get();
  const rows = Array.isArray(userRes.data) ? userRes.data : [];
  const list = rows.filter((u) => {
    const username = u && u.username != null ? String(u.username).trim() : '';
    if (!username) return false;
    if (company) {
      const uc = u && u.company != null ? String(u.company).trim() : '';
      if (uc !== company) return false;
    }
    const roleList = [];
    if (Array.isArray(u && u.roles)) {
      u.roles.forEach((it) => {
        const nr = normalizeRole(it);
        if (nr && !roleList.includes(nr)) {
          roleList.push(nr);
        }
      });
    }
    if (u && u.role != null) {
      const nr = normalizeRole(u.role);
      if (nr && !roleList.includes(nr)) {
        roleList.push(nr);
      }
    }
    if (!roleList.includes('achive')) return false;
    const departments = normalizeDepartmentList(
      u && u.departments != null ? u.departments : null,
      u && u.department != null ? String(u.department) : ''
    );
    if (!departments.includes('工程部')) return false;
    return true;
  });
  return {
    code: 200,
    message: '查询成功',
    data: list
  };
}

function isTimeoutOrder(doc, now) {
  const status = doc && doc.status != null ? String(doc.status) : 'not_started';
  const nowTs = typeof now === 'number' ? now : Date.now();
  if (status === 'preparing') {
    const enterTimeRaw = doc && doc.preparingEnterTime;
    const enterTime = typeof enterTimeRaw === 'number' ? enterTimeRaw : 0;
    if (!enterTime) return false;
    const diff = nowTs - enterTime;
    if (!(diff > 0)) return false;
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    return diff > sevenDaysMs;
  }
  return false;
}

function isPreparingWillTimeoutSoon(doc, now) {
  const status = doc && doc.status != null ? String(doc.status) : 'not_started';
  const nowTs = typeof now === 'number' ? now : Date.now();
  if (status !== 'preparing') {
    return false;
  }
  const enterTimeRaw = doc && doc.preparingEnterTime;
  const enterTime = typeof enterTimeRaw === 'number' ? enterTimeRaw : 0;
  if (!enterTime) return false;
  const diff = nowTs - enterTime;
  if (!(diff > 0)) return false;
  const fourDaysMs = 4 * 24 * 60 * 60 * 1000;
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  return diff > fourDaysMs && diff <= sevenDaysMs;
}

function normalizePauseCancelRequest(request) {
  if (!request || typeof request !== 'object' || Array.isArray(request)) return null;
  const raw = request || {};
  const typeRaw = raw.type != null ? String(raw.type).toLowerCase() : '';
  const statusRaw = raw.status != null ? String(raw.status).toLowerCase() : '';
  const reasonRaw = raw.reason != null ? String(raw.reason) : '';
  const createTime = typeof raw.createTime === 'number' ? raw.createTime : 0;
  if (!typeRaw && !statusRaw && !reasonRaw.trim() && !createTime) {
    return null;
  }
  return Object.assign({}, raw, {
    type: typeRaw === 'cancelled' ? 'cancelled' : 'paused',
    status: statusRaw
  });
}

function getPauseCancelHistoryKey(request) {
  const req = normalizePauseCancelRequest(request);
  if (!req) return '';
  const createTime = typeof req.createTime === 'number' ? req.createTime : 0;
  const type = req.type != null ? String(req.type) : '';
  const status = req.status != null ? String(req.status) : '';
  const reason = req.reason != null ? String(req.reason) : '';
  const decisionTime = typeof req.decisionTime === 'number' ? req.decisionTime : 0;
  const resumeTime = typeof req.resumeTime === 'number' ? req.resumeTime : 0;
  return [type, status, createTime, decisionTime, resumeTime, reason].join('|');
}

function normalizePauseCancelHistory(history) {
  if (!Array.isArray(history)) return [];
  const list = [];
  const seen = {};
  for (let i = 0; i < history.length; i++) {
    const item = normalizePauseCancelRequest(history[i]);
    if (!item) continue;
    const key = getPauseCancelHistoryKey(item);
    if (!key || seen[key]) continue;
    seen[key] = true;
    list.push(item);
  }
  return list;
}

function appendPauseCancelHistory(history, request) {
  const req = normalizePauseCancelRequest(request);
  if (!req) return normalizePauseCancelHistory(history);
  const list = normalizePauseCancelHistory(history);
  const key = getPauseCancelHistoryKey(req);
  if (!key) return list;
  const exists = list.some((it) => getPauseCancelHistoryKey(it) === key);
  if (!exists) {
    list.push(req);
  }
  return list;
}

async function syncAcceptanceStatusByWorkOrderId(workOrderId, status, now) {
  const id = workOrderId != null ? String(workOrderId) : '';
  const nextStatus = status != null ? String(status) : '';
  if (!id || !nextStatus) return;
  const ts = typeof now === 'number' ? now : Date.now();
  await acceptanceCollection
    .where({
      workOrderId: id
    })
    .update({
      status: nextStatus,
      acceptanceStatus: nextStatus,
      updatedAt: ts
    });
}

async function batchDeleteOrders(data) {
  const guard = await ensureEngineeringDepartmentAccess(data);
  if (!guard.ok) {
    return {
      code: 403,
      message: guard.message || '仅工程部可访问新建工程',
      data: null
    };
  }
  const idsInput = data && data.ids != null ? data.ids : [];
  const operatorUsername =
    data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  const company = data && data.company != null ? String(data.company) : '';
  const ids = Array.isArray(idsInput)
    ? idsInput
        .map((v) => (v != null ? String(v) : ''))
        .filter((v) => !!v)
    : [];
  if (!ids.length) {
    return {
      code: 400,
      message: '缺少要删除的工单ID列表',
      data: null
    };
  }
  if (!operatorUsername) {
    return {
      code: 400,
      message: '缺少操作人信息',
      data: null
    };
  }
  const roles = await getUserRolesByUsername(operatorUsername);
  if (!roles.includes('developer')) {
    return {
      code: 403,
      message: '仅开发/管理员可以批量删除工单',
      data: null
    };
  }
  const andConds = [
    {
      _id: dbCmd.in(ids)
    }
  ];
  if (company) {
    andConds.push({ creatorCompany: company });
  }
  const res = await collection.where(dbCmd.and(andConds)).get();
  const list = Array.isArray(res.data) ? res.data : [];
  if (!list.length) {
    return {
      code: 404,
      message: '未找到可删除的工单',
      data: {
        requested: ids.length,
        deleted: 0
      }
    };
  }
  const deleteIds = list
    .map((doc) => (doc && (doc._id || doc.id) ? String(doc._id || doc.id) : ''))
    .filter((v) => !!v);
  let deleted = 0;
  for (let i = 0; i < deleteIds.length; i++) {
    const id = deleteIds[i];
    await collection.doc(id).remove();
    deleted++;
  }
  let acceptanceDeleted = 0;
  if (deleteIds.length > 0) {
    const acceptanceAndConds = [
      {
        workOrderId: dbCmd.in(deleteIds)
      }
    ];
    if (company) {
      acceptanceAndConds.push({ creatorCompany: company });
    }
    const acceptanceRemoveRes = await acceptanceCollection
      .where(dbCmd.and(acceptanceAndConds))
      .remove();
    acceptanceDeleted =
      acceptanceRemoveRes && typeof acceptanceRemoveRes.deleted === 'number'
        ? acceptanceRemoveRes.deleted
        : 0;
  }
  return {
    code: 200,
    message: '批量删除成功',
    data: {
      requested: ids.length,
      deleted,
      acceptanceDeleted
    }
  };
}

async function batchDeleteAcceptanceOrders(data) {
  const idsInput = data && data.ids != null ? data.ids : [];
  const operatorUsername =
    data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  const company = data && data.company != null ? String(data.company) : '';
  const ids = Array.isArray(idsInput)
    ? idsInput
        .map((v) => (v != null ? String(v) : ''))
        .filter((v) => !!v)
    : [];
  if (!ids.length) {
    return {
      code: 400,
      message: '缺少要删除的验收单ID列表',
      data: null
    };
  }
  if (!operatorUsername) {
    return {
      code: 400,
      message: '缺少操作人信息',
      data: null
    };
  }
  const roles = await getUserRolesByUsername(operatorUsername);
  if (!roles.includes('developer')) {
    return {
      code: 403,
      message: '仅开发/管理员可以批量删除验收单',
      data: null
    };
  }
  const andConds = [
    {
      _id: dbCmd.in(ids)
    }
  ];
  if (company) {
    andConds.push({ creatorCompany: company });
  }
  const res = await acceptanceCollection.where(dbCmd.and(andConds)).get();
  const list = Array.isArray(res.data) ? res.data : [];
  if (!list.length) {
    return {
      code: 404,
      message: '未找到可删除的验收单',
      data: {
        requested: ids.length,
        deleted: 0
      }
    };
  }
  const deleteIds = list
    .map((doc) => (doc && doc._id ? String(doc._id) : ''))
    .filter((v) => !!v);
  let deleted = 0;
  for (let i = 0; i < deleteIds.length; i++) {
    const id = deleteIds[i];
    await acceptanceCollection.doc(id).remove();
    deleted++;
  }
  return {
    code: 200,
    message: '批量删除验收单成功',
    data: {
      requested: ids.length,
      deleted
    }
  };
}

exports.main = async (event, context) => {
  const action = event && event.action ? String(event.action) : '';
  const data = event && event.data ? event.data : {};
  try {
    switch (action) {
      case 'add':
        return await addOrder(data);
      case 'list':
        return await listOrders(data);
      case 'acceptanceList':
        return await listAcceptanceOrders(data);
      case 'acceptanceBatchDelete':
        return await batchDeleteAcceptanceOrders(data);
      case 'syncAcceptanceFromOrders':
        return await syncAcceptanceFromWorkOrders(data);
      case 'acceptanceAdd':
        return await addAcceptanceOrder(data);
      case 'acceptanceGet':
        return await getAcceptanceDetail(data);
      case 'acceptanceUpdate':
        return await updateAcceptanceOnly(data);
      case 'detail':
        return await getOrderDetail(data);
      case 'startWork':
        return await startWork(data);
      case 'submitJudge':
        return await submitJudge(data);
      case 'submitFinish':
        return await submitFinish(data);
      case 'judge':
        return await submitAcceptance(data);
      case 'archive':
        return await archiveOrder(data);
      case 'rejectArchive':
        return await rejectArchive(data);
      case 'applyPauseOrCancel':
        return await applyPauseOrCancel(data);
      case 'approvePauseOrCancel':
        return await approvePauseOrCancel(data);
      case 'rejectPauseOrCancel':
        return await rejectPauseOrCancel(data);
      case 'resumeWorkOrder':
        return await resumeWorkOrder(data);
      case 'batchDelete':
        return await batchDeleteOrders(data);
      case 'migrateTesterToDebugger':
        return await migrateTesterToDebugger();
      case 'submitDebug':
        return await submitDebug(data);
      case 'rejectDebug':
        return await rejectDebug(data);
      case 'transferWorker':
        return await transferWorker(data);
      case 'transferDebugger':
        return await transferDebugger(data);
      case 'cancelOrderByCreator':
        return await cancelOrderByCreator(data);
      case 'getProjectTypeStats':
        return await getProjectTypeStats(data);
      case 'listEngineeringArchivers':
        return await listEngineeringArchivers(data);
      case 'createMockTimeoutOrders':
        return await createMockTimeoutOrders(data);
      default:
        return {
          code: 400,
          message: '不支持的操作类型',
          data: null
        };
    }
  } catch (error) {
    return {
      code: 500,
      message: error && error.message ? error.message : '服务器错误',
      data: null
    };
  }
};

async function getProjectTypeStats(data) {
  const company = data && data.company != null ? String(data.company) : '';
  const cmd = db.command;
  let query = collection;
  const andConds = [];
  if (company) {
    andConds.push({ creatorCompany: company });
  }
  if (andConds.length > 0) {
    query = query.where(cmd.and(andConds));
  }
  const res = await query.field({ projectType: 1 }).get();
  const rows = Array.isArray(res.data) ? res.data : [];
  const counters = {};
  rows.forEach(doc => {
    if (!doc) return;
    const raw = doc.projectType != null ? String(doc.projectType) : '';
    const key = raw || '未填写工程类别';
    if (!counters[key]) {
      counters[key] = 0;
    }
    counters[key] += 1;
  });
  const types = Object.keys(counters);
  const list = types.map(type => ({
    type,
    count: counters[type]
  }));
  list.sort((a, b) => b.count - a.count);
  return {
    code: 200,
    message: 'ok',
    data: list
  };
}

async function createMockTimeoutOrders(data) {
  const username = data && data.username != null ? String(data.username) : '';
  const company = data && data.company != null ? String(data.company) : '';
  if (!username) {
    return {
      code: 400,
      message: '缺少用户名',
      data: null
    };
  }
  const roles = await getUserRolesByUsername(username);
  if (!(roles.includes('developer') || roles.includes('manger'))) {
    return {
      code: 403,
      message: '仅开发/管理员或经理可以创建模拟工单',
      data: null
    };
  }
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const base = {
    projectType: '模拟工程',
    projectInfoId: '',
    workArea: '模拟区域',
    content: '用于预览超时图标的模拟工单',
    workerName: '',
    debuggername: '',
    workerUsername: '',
    debuggerUsername: '',
    creatorUsername: username,
    creatorCompany: company,
    skipWork: false,
    skipDebug: false,
    attachments: []
  };
  const nearName = `【模拟】待交图即将超时_${now}`;
  const timeoutName = `【模拟】待交图已超时_${now}`;

  const nearRes = await addOrder({
    ...base,
    projectName: nearName
  });
  if (!nearRes || nearRes.code !== 200 || !nearRes.data || !nearRes.data.id) {
    return nearRes || {
      code: 500,
      message: '创建即将超时模拟工单失败',
      data: null
    };
  }
  const timeoutRes = await addOrder({
    ...base,
    projectName: timeoutName
  });
  if (!timeoutRes || timeoutRes.code !== 200 || !timeoutRes.data || !timeoutRes.data.id) {
    return timeoutRes || {
      code: 500,
      message: '创建超时模拟工单失败',
      data: null
    };
  }

  const nearId = String(nearRes.data.id);
  const timeoutId = String(timeoutRes.data.id);

  await collection.doc(nearId).update({
    status: 'preparing',
    preparingEnterTime: now - 5 * dayMs,
    updatedAt: now
  });

  await collection.doc(timeoutId).update({
    status: 'preparing',
    preparingEnterTime: now - 8 * dayMs,
    updatedAt: now
  });

  return {
    code: 200,
    message: '已创建模拟工单',
    data: {
      nearTimeoutId: nearId,
      timeoutId
    }
  };
}

async function addOrder(data) {
  const nameRaw = data && data.projectName != null ? String(data.projectName) : '';
  const name = nameRaw.trim();
  if (!name) {
    return {
      code: 400,
      message: '工程名称不能为空',
      data: null
    };
  }
  const projectType = data && data.projectType != null ? String(data.projectType) : '';
  const projectInfoId = data && data.projectInfoId != null ? String(data.projectInfoId) : '';
  const workArea = data && data.workArea != null ? String(data.workArea) : '';
  const content = data && data.content != null ? String(data.content) : '';
  const orderModuleRaw = data && data.orderModule != null ? String(data.orderModule).trim() : '';
  const orderModule = orderModuleRaw === 'relocation' ? 'relocation' : '';
  const relocationMetaInput = data && typeof data.relocationMeta === 'object' && data.relocationMeta
    ? data.relocationMeta
    : null;
  const relocationMeta = relocationMetaInput
    ? {
        businessImpact:
          relocationMetaInput.businessImpact != null
            ? String(relocationMetaInput.businessImpact)
            : '',
        relocationReason:
          relocationMetaInput.relocationReason != null
            ? String(relocationMetaInput.relocationReason)
            : '',
        mainWorkload:
          relocationMetaInput.mainWorkload != null
            ? String(relocationMetaInput.mainWorkload)
            : ''
      }
    : null;
  const workerName = data && data.workerName != null ? String(data.workerName) : '';
  const debuggername = data && data.debuggername != null ? String(data.debuggername) : '';
  const workerUsername = data && data.workerUsername != null ? String(data.workerUsername) : '';
  const debuggerUsername = data && data.debuggerUsername != null ? String(data.debuggerUsername) : '';
  const skipWork = !!(data && data.skipWork);
  const skipDebugByName = debuggername.trim() === '无需调试';
  const skipDebug = !!(data && data.skipDebug) || skipDebugByName;
  const attachmentsInput = Array.isArray(data && data.attachments ? data.attachments : null)
    ? data.attachments
    : null;
  const attachments = [];
  if (Array.isArray(attachmentsInput)) {
    for (let i = 0; i < attachmentsInput.length && attachments.length < 32; i++) {
      const it = attachmentsInput[i] || {};
      const fid = it.fileID != null ? String(it.fileID) : '';
      const fname = it.filename != null ? String(it.filename) : '';
      const cpath = it.cloudPath != null ? String(it.cloudPath) : '';
      if (!fid) continue;
      attachments.push({
        fileID: fid,
        filename: fname,
        cloudPath: cpath
      });
    }
  }
  const creatorUsername = data && data.creatorUsername != null ? String(data.creatorUsername) : '';
  const creatorCompany = data && data.creatorCompany != null ? String(data.creatorCompany) : '';
  const creator = creatorUsername;
  if (!creator) {
    return {
      code: 400,
      message: '缺少创建人信息',
      data: null
    };
  }
  const deptGuard = await ensureEngineeringDepartmentAccess({ creatorUsername });
  if (!deptGuard.ok) {
    return {
      code: 403,
      message: deptGuard.message || '仅工程部可访问新建工程',
      data: null
    };
  }
  const creatorRoles = await getUserRolesByUsername(creator);
  const canCreate =
    creatorRoles.includes('manger') ||
    creatorRoles.includes('developer') ||
    creatorRoles.includes('reporter') ||
    creatorRoles.includes('admin_2') ||
    creator === 'JL-刘洋' ||
    creator === 'JL-夏德运';
  if (!canCreate) {
    return {
      code: 403,
      message: '仅上报人员、经理或开发/管理员可以创建工单',
      data: null
    };
  }
  if (skipWork && skipDebug) {
    return {
      code: 400,
      message: '施工和调试不能同时无需',
      data: null
    };
  }
  const duplicateConds = [];
  if (projectInfoId) {
    duplicateConds.push({ projectInfoId });
  } else {
    duplicateConds.push({ projectName: name });
  }
  if (creatorCompany) {
    duplicateConds.push({ creatorCompany });
  }
  const duplicateWhere =
    duplicateConds.length > 1 ? dbCmd.and(duplicateConds) : duplicateConds[0];
  const duplicateRes = await collection.where(duplicateWhere).limit(1).get();
  const duplicateList = Array.isArray(duplicateRes.data) ? duplicateRes.data : [];
  if (duplicateList.length > 0) {
    return {
      code: 400,
      message: '该工程已创建工单，不能重复创建',
      data: null
    };
  }
  const now = Date.now();
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const dateStr = y + '-' + m + day;
  const ymd = '' + y + m + day;
  const countRes = await collection.where({ createDate: dateStr }).count();
  const seq = (countRes && typeof countRes.total === 'number' ? countRes.total : 0) + 1;
  const seqStr = String(seq).padStart(3, '0');
  const projectId = 'MINI_' + ymd + '_' + seqStr;
  const archiveName = name ? name + '归档' : '';
  let status = 'not_started';
  let debugStatus = 'not_debugged';
  let workTime = 0;
  let testTime = 0;
  let archiveTime = 0;
  let archiverUsername = '';
  let archiverName = '';
  if (skipWork && !skipDebug) {
    status = 'archived';
    archiveTime = now;
    archiverUsername = creatorUsername;
    archiverName = creatorUsername;
  }
  if (skipDebug && !skipWork) {
    debugStatus = 'not_debugged';
    testTime = 0;
  }
  const doc = {
    projectInfoId,
    projectId,
    projectName: name,
    projectType,
    workArea,
    content,
    orderModule,
    relocationMeta,
    workerName,
    workerUsername,
    debuggername: skipDebug ? '无需调试' : debuggername,
    debuggerUsername: skipDebug ? '' : debuggerUsername,
    attachments,
    creatorUsername,
    creatorCompany,
    creator,
    archiveName,
    status,
    debugStatus,
    debugInfo: null,
    createTime: now,
    workTime,
    testTime,
    timeout: false,
    preparingEnterTime: 0,
    notStartedEnterTime: now,
    startInfo: null,
    judgeInfo: null,
    finishInfo: null,
    archiveTime,
    archiverUsername,
    archiverName,
    skipWork,
    skipDebug,
    createdAt: now,
    updatedAt: now,
    createDate: dateStr,
    updateDate: dateStr
  };
  const res = await collection.add(doc);
  const id = res && (res.id || res._id) ? String(res.id || res._id) : '';
  if (id) {
    const existingAcceptanceRes = await acceptanceCollection.where({ workOrderId: id }).limit(1).get();
    const existingAcceptanceList = Array.isArray(existingAcceptanceRes.data) ? existingAcceptanceRes.data : [];
    if (existingAcceptanceList.length === 0) {
      const acceptanceDoc = {
        workOrderId: id,
        projectId,
        projectName: name,
        projectType,
        workArea,
        workerName,
        workerUsername,
        debuggername,
        debuggerUsername,
        creatorUsername,
        creatorCompany,
        creator,
        archiveName,
        status,
        createTime: now,
        workTime,
        archiveTime,
        acceptanceStatus: '',
        acceptanceRemark: '',
        acceptanceAttachments: [],
        acceptanceTime: 0,
        content,
        createdAt: now,
        updatedAt: now
      };
      await acceptanceCollection.add(acceptanceDoc);
    }
  }
  try {
    const titlePrefix = '【新工单】';
    const baseTitle = titlePrefix + '工单通知';
    const contentPrefix = '您有一条“' + name + '”的工单，请尽快开工';
    if (workerUsername) {
      await sendPushToUser(workerUsername, baseTitle, contentPrefix, {
        type: 'work-order',
        orderId: id,
        action: 'view'
      });
    }
    if (debuggerUsername) {
      await sendPushToUser(debuggerUsername, baseTitle, contentPrefix, {
        type: 'work-order',
        orderId: id,
        action: 'view'
      });
    }
  } catch (e) {}
  return {
    code: 200,
    message: '创建成功',
    data: {
      id,
      projectId,
      projectInfoId,
      projectName: name,
      projectType,
      workArea,
      content,
      orderModule,
      relocationMeta,
      workerName,
      workerUsername,
      debuggername,
      debuggerUsername,
      debugStatus: doc.debugStatus != null ? String(doc.debugStatus) : 'not_debugged',
      attachments,
      creatorUsername,
      creatorCompany,
      creator,
      archiveName,
      status: 'not_started',
      createTime: now,
      workTime: 0,
      timeout: false,
      startInfo: null,
      judgeInfo: null,
      finishInfo: null,
      archiveTime: 0,
      archiverUsername: '',
      archiverName: '',
      createDate: dateStr,
      updateDate: dateStr
    }
  };
}

async function listOrders(data) {
  const company = data && data.company != null ? String(data.company) : '';
  const username = data && data.username != null ? String(data.username) : '';
  const roleRaw = data && data.role != null ? String(data.role) : '';
  const role = roleRaw.toLowerCase();
  const moduleRaw = data && data.module != null ? String(data.module).trim() : '';
  const module = moduleRaw === 'relocation' ? 'relocation' : '';
  const viewScope = data && data.viewScope != null ? String(data.viewScope) : '';
  const cmd = db.command;
  const guard = await ensureEngineeringDepartmentAccess({ username });
  if (!guard.ok) {
    return {
      code: 403,
      message: guard.message || '仅工程部可访问新建工程',
      data: []
    };
  }
  let query = collection;
  const andConds = [];
  if (module) {
    andConds.push({ orderModule: module });
  }
  if (company) {
    if (username) {
      andConds.push(
        cmd.or([
          { creatorCompany: company },
          { creatorUsername: username }
        ])
      );
    } else {
      andConds.push({ creatorCompany: company });
    }
  }
  if (username) {
    const roles = await getUserRolesByUsername(username);
    const normalizedRole = normalizeRole(role);
    if (normalizedRole && !roles.includes(normalizedRole)) {
      roles.push(normalizedRole);
    }
    const canViewAll =
      roles.includes('developer') ||
      roles.includes('admin_2') ||
      roles.includes('recorder') ||
      roles.includes('judge') ||
      roles.includes('achive');
    if (canViewAll) {
    } else if (viewScope === 'debug_pool') {
    } else {
      andConds.push(
        cmd.or([
          { creatorUsername: username },
          { workerUsername: username },
          { debuggerUsername: username },
          { judgeUsername: username },
          { archiverUsername: username }
        ])
      );
    }
  }
  if (andConds.length > 0) {
    query = query.where(cmd.and(andConds));
  }
  const batchSize = 200;
  const rows = [];
  let skip = 0;
  while (true) {
    const res = await query
      .orderBy('createdAt', 'desc')
      .skip(skip)
      .limit(batchSize)
      .get();
    const part = Array.isArray(res.data) ? res.data : [];
    if (part.length > 0) {
      rows.push(...part);
    }
    if (part.length < batchSize) {
      break;
    }
    skip += batchSize;
  }
  const filteredRows = viewScope === 'debug_pool'
    ? rows.filter((doc) => {
      const skipDebug = !!(doc && doc.skipDebug);
      const debuggername = doc && doc.debuggername != null ? String(doc.debuggername).trim() : '';
      if (skipDebug || debuggername === '无需调试') return false;
      return true;
    })
    : rows;
  const now = Date.now();
  const list = filteredRows.map(doc => {
    const id = doc._id != null ? String(doc._id) : (doc.id != null ? String(doc.id) : '');
    const name = doc.projectName != null ? String(doc.projectName) : '';
    const projectType = doc.projectType != null ? String(doc.projectType) : '';
    const workArea = doc.workArea != null ? String(doc.workArea) : '';
    const content = doc.content != null ? String(doc.content) : '';
    const archiveName = doc.archiveName != null ? String(doc.archiveName) : (name ? name + '归档' : '');
    const creator = doc.creator != null ? String(doc.creator) : (doc.creatorUsername != null ? String(doc.creatorUsername) : '');
    const creatorUsername = doc.creatorUsername != null ? String(doc.creatorUsername) : '';
    const status = doc.status != null ? String(doc.status) : 'not_started';
    const workerName = doc.workerName != null ? String(doc.workerName) : '';
    const workerUsername = doc.workerUsername != null ? String(doc.workerUsername) : '';
    const debuggername = doc.debuggername != null ? String(doc.debuggername) : '';
    const debuggerUsername = doc.debuggerUsername != null ? String(doc.debuggerUsername) : '';
    const debugStatus = doc.debugStatus != null ? String(doc.debugStatus) : 'not_debugged';
    const judgeUsername = doc.judgeUsername != null ? String(doc.judgeUsername) : '';
    const judgeName = doc.judgeName != null ? String(doc.judgeName) : '';
    const archiverUsername = doc.archiverUsername != null ? String(doc.archiverUsername) : '';
    const archiverName = doc.archiverName != null ? String(doc.archiverName) : '';
    const createTime = typeof doc.createTime === 'number' ? doc.createTime : (typeof doc.createdAt === 'number' ? doc.createdAt : Date.now());
    const workTime = typeof doc.workTime === 'number' ? doc.workTime : 0;
    const testTime = typeof doc.testTime === 'number' ? doc.testTime : 0;
    const timeout = isTimeoutOrder(doc, now);
    const willTimeoutSoon = !timeout && isPreparingWillTimeoutSoon(doc, now);
    const startInfo = doc.startInfo || null;
    const judgeInfo = doc.judgeInfo || null;
    const finishInfo = doc.finishInfo || null;
    const archiveTime = typeof doc.archiveTime === 'number' ? doc.archiveTime : 0;
    const orderModule = doc.orderModule != null ? String(doc.orderModule) : '';
    const skipWork = !!doc.skipWork;
    const skipDebug = !!doc.skipDebug;
    return {
      id,
      status,
      projectType,
      workArea,
      projectName: name,
      archiveName,
      creator,
      creatorUsername,
      createTime,
      workerName,
      workerUsername,
      debuggername,
      debuggerUsername,
      debugStatus,
      judgeUsername,
      judgeName,
      archiverUsername,
      archiverName,
      workTime,
      testTime,
      timeout,
      willTimeoutSoon,
      content,
      startInfo,
      judgeInfo,
      finishInfo,
      archiveTime,
      orderModule,
      skipWork,
      skipDebug
    };
  });
  return {
    code: 200,
    message: '查询成功',
    data: list
  };
}

async function listAcceptanceOrders(data) {
  const company = data && data.company != null ? String(data.company) : '';
  const username = data && data.username != null ? String(data.username) : '';
  const roleRaw = data && data.role != null ? String(data.role) : '';
  const role = roleRaw.toLowerCase();
  const cmd = db.command;
  let query = acceptanceCollection;
  const andConds = [];
  if (company) {
    andConds.push({ creatorCompany: company });
  }
  if (username) {
    const roles = await getUserRolesByUsername(username);
    const isDeveloper = roles.includes('developer');
    const isAdmin2 = roles.includes('admin_2');
    const isManger = roles.includes('manger');
    const isDebugger = roles.includes('debugger');
    const isWorker = roles.includes('worker');
    const isSpecialUser =
      username === 'JL-刘洋' || username === 'JL-夏德运';
    const canViewAll = isDeveloper || isAdmin2 || isManger || isDebugger || isSpecialUser;
    if (canViewAll) {
    } else if (isWorker) {
      andConds.push({ workerUsername: username });
    } else {
      andConds.push(
        cmd.or([
          { creatorUsername: username },
          { workerUsername: username },
          { debuggerUsername: username }
        ])
      );
    }
  }
  if (andConds.length > 0) {
    query = query.where(cmd.and(andConds));
  }
  const batchSize = 200;
  const rows = [];
  let skip = 0;
  while (true) {
    const res = await query
      .orderBy('acceptanceTime', 'desc')
      .skip(skip)
      .limit(batchSize)
      .get();
    const part = Array.isArray(res.data) ? res.data : [];
    if (part.length > 0) {
      rows.push(...part);
    }
    if (part.length < batchSize) {
      break;
    }
    skip += batchSize;
  }
  const list = rows.map((doc) => {
    if (!doc) return null;
    const workOrderId = doc.workOrderId != null ? String(doc.workOrderId) : '';
    const acceptanceId = doc._id != null ? String(doc._id) : '';
    const id = workOrderId || '';
    const name = doc.projectName != null ? String(doc.projectName) : '';
    const projectType = doc.projectType != null ? String(doc.projectType) : '';
    const workArea = doc.workArea != null ? String(doc.workArea) : '';
    const archiveName =
      doc.archiveName != null ? String(doc.archiveName) : name ? name + '归档' : '';
    const creator =
      doc.creator != null
        ? String(doc.creator)
        : doc.creatorUsername != null
        ? String(doc.creatorUsername)
        : '';
    const creatorUsername =
      doc.creatorUsername != null ? String(doc.creatorUsername) : creator;
    const status = doc.status != null ? String(doc.status) : '';
    const workerName = doc.workerName != null ? String(doc.workerName) : '';
    const workerUsername = doc.workerUsername != null ? String(doc.workerUsername) : '';
    const debuggername = doc.debuggername != null ? String(doc.debuggername) : '';
    const debuggerUsername =
      doc.debuggerUsername != null ? String(doc.debuggerUsername) : '';
    const createTime =
      typeof doc.createTime === 'number'
        ? doc.createTime
        : typeof doc.createdAt === 'number'
        ? doc.createdAt
        : 0;
    const workTime = typeof doc.workTime === 'number' ? doc.workTime : 0;
    const archiveTime = typeof doc.archiveTime === 'number' ? doc.archiveTime : 0;
    const acceptanceStatus =
      doc.acceptanceStatus != null ? String(doc.acceptanceStatus) : '';
    const acceptanceRemark =
      doc.acceptanceRemark != null ? String(doc.acceptanceRemark) : '';
    const acceptanceAttachments = Array.isArray(doc.acceptanceAttachments)
      ? doc.acceptanceAttachments
      : [];
    const acceptanceTime =
      typeof doc.acceptanceTime === 'number' ? doc.acceptanceTime : 0;
    const content = doc.content != null ? String(doc.content) : '';
    return {
      id,
      acceptanceId,
      hasWorkOrder: !!workOrderId,
      status,
      projectType,
      workArea,
      projectName: name,
      archiveName,
      creator,
      creatorUsername,
      createTime,
      workerName,
      workerUsername,
      debuggername,
      debuggerUsername,
      workTime,
      archiveTime,
      acceptanceStatus,
      acceptanceRemark,
      acceptanceAttachments,
      acceptanceTime,
      content
    };
  }).filter((it) => !!it);
  return {
    code: 200,
    message: '查询成功',
    data: list
  };
}

async function syncAcceptanceFromWorkOrders(data) {
  const company = data && data.company != null ? String(data.company) : '';
  const username = data && data.username != null ? String(data.username) : '';
  const roleRaw = data && data.role != null ? String(data.role) : '';
  const role = roleRaw.toLowerCase();
  const cmd = db.command;
  let orderQuery = collection;
  const andConds = [];
  if (company) {
    andConds.push({ creatorCompany: company });
  }
  if (username) {
    if (role === 'developer' || role === 'admin_2') {
    } else {
      andConds.push(
        cmd.or([
          { creatorUsername: username },
          { workerUsername: username },
          { debuggerUsername: username }
        ])
      );
    }
  }
  if (andConds.length > 0) {
    orderQuery = orderQuery.where(cmd.and(andConds));
  }
  const ordersRes = await orderQuery.get();
  const orderRows = Array.isArray(ordersRes.data) ? ordersRes.data : [];
  if (!orderRows.length) {
    return {
      code: 200,
      message: '没有可同步的工单',
      data: {
        created: 0,
        totalOrders: 0
      }
    };
  }
  const ids = [];
  const orderMap = {};
  for (let i = 0; i < orderRows.length; i++) {
    const doc = orderRows[i] || {};
    const orderId =
      doc._id != null
        ? String(doc._id)
        : doc.id != null
        ? String(doc.id)
        : '';
    if (!orderId) continue;
    ids.push(orderId);
    orderMap[orderId] = doc;
  }
  if (!ids.length) {
    return {
      code: 200,
      message: '没有可同步的工单',
      data: {
        created: 0,
        totalOrders: 0
      }
    };
  }
  const existingRes = await acceptanceCollection
    .where({
      workOrderId: cmd.in(ids)
    })
    .get();
  const existingRows = Array.isArray(existingRes.data) ? existingRes.data : [];
  const existsSet = new Set();
  for (let i = 0; i < existingRows.length; i++) {
    const d = existingRows[i] || {};
    const wid = d.workOrderId != null ? String(d.workOrderId) : '';
    if (wid) {
      existsSet.add(wid);
    }
  }
  let created = 0;
  const now = Date.now();
  for (let i = 0; i < ids.length; i++) {
    const orderId = ids[i];
    if (existsSet.has(orderId)) continue;
    const doc = orderMap[orderId] || {};
    const judgeInfo = doc && doc.judgeInfo ? doc.judgeInfo : {};
    const attachmentsInput = Array.isArray(
      judgeInfo && judgeInfo.attachments ? judgeInfo.attachments : null
    )
      ? judgeInfo.attachments
      : [];
    const timeInput =
      judgeInfo && typeof judgeInfo.time === 'number' ? judgeInfo.time : 0;
    const hasAcceptance = attachmentsInput.length > 0;
    const acceptanceStatus = hasAcceptance ? 'accepted' : '';
    const base = {
      workOrderId: orderId,
      projectId: doc && doc.projectId != null ? String(doc.projectId) : '',
      projectName:
        doc && doc.projectName != null ? String(doc.projectName) : '',
      projectType:
        doc && doc.projectType != null ? String(doc.projectType) : '',
      workArea: doc && doc.workArea != null ? String(doc.workArea) : '',
      workerName: doc && doc.workerName != null ? String(doc.workerName) : '',
      workerUsername:
        doc && doc.workerUsername != null ? String(doc.workerUsername) : '',
      debuggername:
        doc && doc.debuggername != null ? String(doc.debuggername) : '',
      debuggerUsername:
        doc && doc.debuggerUsername != null ? String(doc.debuggerUsername) : '',
      creatorUsername:
        doc && doc.creatorUsername != null ? String(doc.creatorUsername) : '',
      creatorCompany:
        doc && doc.creatorCompany != null ? String(doc.creatorCompany) : '',
      creator: doc && doc.creator != null ? String(doc.creator) : '',
      archiveName:
        doc && doc.archiveName != null ? String(doc.archiveName) : '',
      status: doc && doc.status != null ? String(doc.status) : '',
      createTime:
        doc && typeof doc.createTime === 'number' ? doc.createTime : null,
      workTime:
        doc && typeof doc.workTime === 'number' ? doc.workTime : null,
      archiveTime:
        doc && typeof doc.archiveTime === 'number' ? doc.archiveTime : null,
      acceptanceStatus,
      acceptanceRemark: '',
      acceptanceAttachments: attachmentsInput,
      acceptanceTime: timeInput,
      createdAt: now,
      updatedAt: now,
      content: doc && doc.content != null ? String(doc.content) : ''
    };
    await acceptanceCollection.add(base);
    created++;
  }
  return {
    code: 200,
    message: '同步完成',
    data: {
      created,
      totalOrders: ids.length
    }
  };
}

async function addAcceptanceOrder(data) {
  const projectNameRaw = data && data.projectName != null ? String(data.projectName) : '';
  const projectName = projectNameRaw.trim();
  if (!projectName) {
    return {
      code: 400,
      message: '工程名称不能为空',
      data: null
    };
  }
  const creatorUsernameRaw =
    data && data.creatorUsername != null ? String(data.creatorUsername) : '';
  const creatorCompanyRaw =
    data && data.creatorCompany != null ? String(data.creatorCompany) : '';
  const creatorUsername = creatorUsernameRaw.trim();
  const creatorCompany = creatorCompanyRaw.trim();
  if (!creatorUsername) {
    return {
      code: 400,
      message: '缺少创建人信息',
      data: null
    };
  }
  const now = Date.now();
  const doc = {
    workOrderId: '',
    projectId: '',
    projectName,
    projectType: '',
    workArea: '',
    workerName: '',
    workerUsername: '',
    debuggername: '',
    debuggerUsername: '',
    creatorUsername,
    creatorCompany,
    creator: creatorUsername,
    archiveName: '',
    status: '',
    createTime: now,
    workTime: 0,
    archiveTime: 0,
    acceptanceStatus: '',
    acceptanceRemark: '',
    acceptanceAttachments: [],
    acceptanceTime: 0,
    hasWorkOrder: false,
    content: '',
    createdAt: now,
    updatedAt: now
  };
  const res = await acceptanceCollection.add(doc);
  const id =
    res && res.id != null
      ? String(res.id)
      : res && res._id != null
      ? String(res._id)
      : '';
  return {
    code: 200,
    message: '验收单已创建',
    data: {
      id,
      projectName
    }
  };
}

async function getAcceptanceDetail(data) {
  const id = data && data.id != null ? String(data.id) : '';
  if (!id) {
    return {
      code: 400,
      message: '缺少验收单ID',
      data: null
    };
  }
  const res = await acceptanceCollection.doc(id).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '验收单不存在',
      data: null
    };
  }
  const doc = res.data[0] || {};
  const workOrderId = doc.workOrderId != null ? String(doc.workOrderId) : '';
  const acceptanceId = doc._id != null ? String(doc._id) : id;
  const name = doc.projectName != null ? String(doc.projectName) : '';
  const projectType = doc.projectType != null ? String(doc.projectType) : '';
  const workArea = doc.workArea != null ? String(doc.workArea) : '';
  const archiveName =
    doc.archiveName != null ? String(doc.archiveName) : name ? name + '归档' : '';
  const creator =
    doc.creator != null
      ? String(doc.creator)
      : doc.creatorUsername != null
      ? String(doc.creatorUsername)
      : '';
  const creatorUsername =
    doc.creatorUsername != null ? String(doc.creatorUsername) : creator;
  const creatorCompany =
    doc.creatorCompany != null ? String(doc.creatorCompany) : '';
  const status = doc.status != null ? String(doc.status) : '';
  const workerName = doc.workerName != null ? String(doc.workerName) : '';
  const workerUsername = doc.workerUsername != null ? String(doc.workerUsername) : '';
  const debuggername = doc.debuggername != null ? String(doc.debuggername) : '';
  const debuggerUsername =
    doc.debuggerUsername != null ? String(doc.debuggerUsername) : '';
  const createTime =
    typeof doc.createTime === 'number'
      ? doc.createTime
      : typeof doc.createdAt === 'number'
      ? doc.createdAt
      : 0;
  const workTime = typeof doc.workTime === 'number' ? doc.workTime : 0;
  const archiveTime = typeof doc.archiveTime === 'number' ? doc.archiveTime : 0;
  const acceptanceStatus =
    doc.acceptanceStatus != null ? String(doc.acceptanceStatus) : '';
  const acceptanceRemark =
    doc.acceptanceRemark != null ? String(doc.acceptanceRemark) : '';
  const acceptanceAttachments = Array.isArray(doc.acceptanceAttachments)
    ? doc.acceptanceAttachments
    : [];
  const acceptanceTime =
    typeof doc.acceptanceTime === 'number' ? doc.acceptanceTime : 0;
  const content = doc.content != null ? String(doc.content) : '';
  return {
    code: 200,
    message: '获取成功',
    data: {
      id: workOrderId || '',
      acceptanceId,
      hasWorkOrder: !!workOrderId,
      projectId: doc.projectId || '',
      projectName: name,
      projectType,
      workArea,
      archiveName,
      creator,
      creatorUsername,
      creatorCompany,
      status,
      workerName,
      workerUsername,
      debuggername,
      debuggerUsername,
      createTime,
      workTime,
      archiveTime,
      acceptanceStatus,
      acceptanceRemark,
      acceptanceAttachments,
      acceptanceTime,
      content
    }
  };
}

async function updateAcceptanceOnly(data) {
  const id = data && data.id != null ? String(data.id) : '';
  if (!id) {
    return {
      code: 400,
      message: '缺少验收单ID',
      data: null
    };
  }
  const remarkRaw = data && data.remark != null ? String(data.remark) : '';
  const remark = remarkRaw.trim();
  const attachmentsInput = Array.isArray(
    data && data.attachments ? data.attachments : null
  )
    ? data.attachments
    : null;
  const attachments = [];
  if (Array.isArray(attachmentsInput)) {
    for (let i = 0; i < attachmentsInput.length && attachments.length < 32; i++) {
      const it = attachmentsInput[i] || {};
      const fid = it.fileID != null ? String(it.fileID) : '';
      const fname = it.filename != null ? String(it.filename) : '';
      const cpath = it.cloudPath != null ? String(it.cloudPath) : '';
      if (!fid) continue;
      attachments.push({
        fileID: fid,
        filename: fname,
        cloudPath: cpath
      });
    }
  }
  const now = Date.now();
  const timeInput =
    typeof data.time === 'number' && data.time > 0 ? data.time : now;
  const hasContent = remark.length > 0 || attachments.length > 0;
  const acceptanceStatus = hasContent ? 'accepted' : '';
  const updateData = {
    acceptanceRemark: remark,
    acceptanceAttachments: attachments,
    acceptanceTime: timeInput,
    acceptanceStatus,
    updatedAt: now
  };
  if (data && data.projectType != null) {
    updateData.projectType = String(data.projectType);
  }
  if (data && data.workArea != null) {
    updateData.workArea = String(data.workArea);
  }
  if (data && data.workerName != null) {
    updateData.workerName = String(data.workerName);
  }
  if (data && data.workerUsername != null) {
    updateData.workerUsername = String(data.workerUsername);
  }
  await acceptanceCollection.doc(id).update(updateData);
  return {
    code: 200,
    message: '验收信息已保存',
    data: {
      id,
      acceptanceRemark: remark,
      acceptanceAttachments: attachments,
      acceptanceTime: timeInput,
      acceptanceStatus
    }
  };
}

async function getOrderDetail(data) {
  const guard = await ensureEngineeringDepartmentAccess(data);
  const missingUserInfoMessage = '缺少用户信息，无法校验部门权限';
  if (!guard.ok && guard.message !== missingUserInfoMessage) {
    return {
      code: 403,
      message: guard.message || '仅工程部可访问新建工程',
      data: null
    };
  }
  const id = data && data.id != null ? String(data.id) : '';
  if (!id) {
    return {
      code: 400,
      message: '缺少工单ID',
      data: null
    };
  }
  const res = await collection.doc(id).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '工单不存在',
      data: null
    };
  }
  const doc = res.data[0] || {};
  const projectInfoId = doc.projectInfoId != null ? String(doc.projectInfoId) : '';
  const name = doc.projectName != null ? String(doc.projectName) : '';
  const archiveName = doc.archiveName != null ? String(doc.archiveName) : (name ? name + '归档' : '');
  const creator = doc.creator != null ? String(doc.creator) : (doc.creatorUsername != null ? String(doc.creatorUsername) : '');
  const status = doc.status != null ? String(doc.status) : 'not_started';
  const workerName = doc.workerName != null ? String(doc.workerName) : '';
  const workerUsername = doc.workerUsername != null ? String(doc.workerUsername) : '';
  const debuggername = doc.debuggername != null ? String(doc.debuggername) : '';
  const debuggerUsername = doc.debuggerUsername != null ? String(doc.debuggerUsername) : '';
  const projectType = doc.projectType != null ? String(doc.projectType) : '';
  const workArea = doc.workArea != null ? String(doc.workArea) : '';
  const content = doc.content != null ? String(doc.content) : '';
  const attachments = Array.isArray(doc.attachments) ? doc.attachments : [];
  const createTime = typeof doc.createTime === 'number' ? doc.createTime : (typeof doc.createdAt === 'number' ? doc.createdAt : Date.now());
  const workTime = typeof doc.workTime === 'number' ? doc.workTime : 0;
  const testTime = typeof doc.testTime === 'number' ? doc.testTime : 0;
  const debugStatus = doc.debugStatus != null ? String(doc.debugStatus) : 'not_debugged';
  const timeout = isTimeoutOrder(doc);
  const willTimeoutSoon = !timeout && isPreparingWillTimeoutSoon(doc);
  const startInfo = doc.startInfo || null;
  const judgeInfo = doc.judgeInfo || null;
  const finishInfo = doc.finishInfo || null;
  const archiveReviewInfo = doc.archiveReviewInfo || null;
  const archiveTime = typeof doc.archiveTime === 'number' ? doc.archiveTime : 0;
  const archiverUsername = doc.archiverUsername != null ? String(doc.archiverUsername) : '';
  const archiverName = doc.archiverName != null ? String(doc.archiverName) : '';
  const skipWork = !!doc.skipWork;
  const skipDebug = !!doc.skipDebug;
  return {
    code: 200,
    message: '获取成功',
    data: {
      id,
      projectId: doc.projectId || '',
      projectInfoId,
      projectName: name,
      projectType,
      workArea,
      content,
      archiveName,
      creator,
      creatorUsername: doc.creatorUsername || '',
      creatorCompany: doc.creatorCompany || '',
      status,
      workerName,
      workerUsername,
      debuggername,
      debuggerUsername,
      debugStatus,
      attachments,
      createTime,
      workTime,
      testTime,
      timeout,
      willTimeoutSoon,
      startInfo,
      judgeInfo,
      finishInfo,
      archiveTime,
      archiverUsername,
      archiverName,
      archiveReviewInfo,
      debugInfo: doc.debugInfo || null,
      pauseCancelRequest: doc.pauseCancelRequest || null,
      pauseCancelHistory: normalizePauseCancelHistory(doc.pauseCancelHistory || []),
      skipWork,
      skipDebug
    }
  };
}

async function submitDebug(data) {
  const id = data && data.id != null ? String(data.id) : '';
  const operatorUsername =
    data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  const remark = data && data.remark != null ? String(data.remark) : '';
  const attachmentsInput = Array.isArray(data && data.attachments ? data.attachments : null)
    ? data.attachments
    : null;
  if (!id) {
    return {
      code: 400,
      message: '缺少工单ID',
      data: null
    };
  }
  if (!operatorUsername) {
    return {
      code: 400,
      message: '缺少操作人信息',
      data: null
    };
  }
  const guard = await ensureEngineeringDepartmentAccess({ operatorUsername });
  if (!guard.ok) {
    return {
      code: 403,
      message: guard.message || '仅工程部可访问新建工程',
      data: null
    };
  }
  const roles = await getUserRolesByUsername(operatorUsername);
  if (!(roles.includes('debugger') || roles.includes('developer') || roles.includes('manger'))) {
    return {
      code: 403,
      message: '仅调试人员或经理、开发/管理员可以提交调试信息',
      data: null
    };
  }
  const res = await collection.doc(id).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '工单不存在',
      data: null
    };
  }
  const doc = res.data[0] || {};
  if (doc.debugInfo === null) {
    await collection.doc(id).update({
      debugInfo: dbCmd.remove()
    });
  }
  const debuggerUsername = doc.debuggerUsername != null ? String(doc.debuggerUsername) : '';
  if (
    debuggerUsername &&
    operatorUsername !== debuggerUsername &&
    !(roles.includes('developer') || roles.includes('manger'))
  ) {
    return {
      code: 403,
      message: '仅指定调试人员或经理、开发/管理员可以提交调试信息',
      data: null
    };
  }
  const attachments = [];
  if (Array.isArray(attachmentsInput)) {
    for (let i = 0; i < attachmentsInput.length && attachments.length < 32; i++) {
      const it = attachmentsInput[i] || {};
      const fid = it.fileID != null ? String(it.fileID) : '';
      const fname = it.filename != null ? String(it.filename) : '';
      const cpath = it.cloudPath != null ? String(it.cloudPath) : '';
      const category = it.category != null ? String(it.category) : '';
      if (!fid) continue;
      attachments.push({
        fileID: fid,
        filename: fname,
        cloudPath: cpath,
        category
      });
    }
  }
  const now = Date.now();
  const debugInfo = {
    remark,
    attachments,
    time: now,
    operatorUsername
  };
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const dateStr = y + '-' + m + '-' + day;
  await collection.doc(id).update({
    debugInfo,
    debugStatus: 'debugged',
    testTime: now,
    updatedAt: now,
    updateDate: dateStr
  });
  try {
    const projectName = doc && doc.projectName != null ? String(doc.projectName) : '';
    const judgeInfo = doc && doc.judgeInfo ? doc.judgeInfo : null;
    const judgeUsername =
      judgeInfo && judgeInfo.operatorUsername != null
        ? String(judgeInfo.operatorUsername)
        : doc && doc.judgeUsername != null
        ? String(doc.judgeUsername)
        : '';
    if (judgeUsername && projectName) {
      const title = '【需提地址】工单通知';
      const content =
        '工单“' + projectName + '”已调试完成，请尽快提交标准化地址。';
      await sendPushToUser(judgeUsername, title, content, {
        type: 'work-order',
        orderId: id,
        action: 'view'
      });
    }
  } catch (e) {}
  return {
    code: 200,
    message: '调试信息已保存',
    data: {
      id,
      debugInfo,
      debugStatus: 'debugged',
      testTime: now
    }
  };
}

async function startWork(data) {
  const guard = await ensureEngineeringDepartmentAccess(data);
  if (!guard.ok) {
    return {
      code: 403,
      message: guard.message || '仅工程部可访问新建工程',
      data: null
    };
  }
  const id = data && data.id != null ? String(data.id) : '';
  const operatorUsername = data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  const remark = data && data.remark != null ? String(data.remark) : '';
  const judgeUsername = data && data.judgeUsername != null ? String(data.judgeUsername) : '';
  const judgeNameInput = data && data.judgeName != null ? String(data.judgeName) : '';
  const attachmentsInput = Array.isArray(data && data.attachments ? data.attachments : null)
    ? data.attachments
    : null;
  if (!id) {
    return {
      code: 400,
      message: '缺少工单ID',
      data: null
    };
  }
  if (!operatorUsername) {
    return {
      code: 400,
      message: '缺少操作人信息',
      data: null
    };
  }
  if (!judgeUsername) {
    return {
      code: 400,
      message: '缺少稽核人员信息',
      data: null
    };
  }
  const roles = await getUserRolesByUsername(operatorUsername);
  if (!(roles.includes('worker') || roles.includes('manger') || roles.includes('developer'))) {
    return {
      code: 403,
      message: '仅施工人员或经理、开发/管理员可以登记开工信息',
      data: null
    };
  }
  const res = await collection.doc(id).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '工单不存在',
      data: null
    };
  }
  const doc = res.data[0] || {};
  const status = doc.status != null ? String(doc.status) : 'not_started';
  if (status !== 'not_started') {
    return {
      code: 400,
      message: '当前状态不可登记开工信息',
      data: null
    };
  }
  const creatorCompany = doc.creatorCompany != null ? String(doc.creatorCompany) : '';
  const judgeRoles = await getUserRolesByUsername(judgeUsername);
  if (!(judgeRoles.includes('judge') || judgeRoles.includes('manger') || judgeRoles.includes('developer'))) {
    return {
      code: 403,
      message: '稽核人员角色不正确',
      data: null
    };
  }
  const judgeRes = await usersCollection.where({ username: judgeUsername, status: 'active' }).get();
  const judgeUser = judgeRes.data && judgeRes.data[0];
  if (!judgeUser) {
    return {
      code: 404,
      message: '稽核人员不存在',
      data: null
    };
  }
  const judgeCompany = judgeUser.company != null ? String(judgeUser.company) : '';
  if (creatorCompany && judgeCompany && creatorCompany !== judgeCompany) {
    return {
      code: 403,
      message: '稽核人员公司与工单不一致',
      data: null
    };
  }
  const workerUsername = doc.workerUsername != null ? String(doc.workerUsername) : '';
  if (workerUsername && operatorUsername !== workerUsername && !(roles.includes('manger') || roles.includes('developer'))) {
    return {
      code: 403,
      message: '仅指定施工人员或经理、开发/管理员可以登记开工信息',
      data: null
    };
  }
  if (doc.startInfo === null) {
    await collection.doc(id).update({
      startInfo: dbCmd.remove()
    });
  }
  const attachments = [];
  if (Array.isArray(attachmentsInput)) {
    for (let i = 0; i < attachmentsInput.length && attachments.length < 32; i++) {
      const it = attachmentsInput[i] || {};
      const fid = it.fileID != null ? String(it.fileID) : '';
      const fname = it.filename != null ? String(it.filename) : '';
      const cpath = it.cloudPath != null ? String(it.cloudPath) : '';
      if (!fid) continue;
      attachments.push({
        fileID: fid,
        filename: fname,
        cloudPath: cpath
      });
    }
  }
  const now = Date.now();
  const judgeName = judgeNameInput || (judgeUser && judgeUser.name != null ? String(judgeUser.name) : '');
  const startInfo = {
    remark,
    attachments,
    time: now,
    operatorUsername
  };
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const dateStr = y + '-' + m + '-' + day;
  await collection.doc(id).update({
    startInfo,
    status: 'in_progress',
    workTime: now,
    judgeUsername,
    judgeName,
    updatedAt: now,
    updateDate: dateStr
  });
  return {
    code: 200,
    message: '开工信息已保存',
    data: {
      id,
      startInfo,
      judgeUsername,
      judgeName,
      status: 'in_progress',
      workTime: now
    }
  };
}

async function submitJudge(data) {
  const guard = await ensureEngineeringDepartmentAccess(data);
  if (!guard.ok) {
    return {
      code: 403,
      message: guard.message || '仅工程部可访问新建工程',
      data: null
    };
  }
  const id = data && data.id != null ? String(data.id) : '';
  const operatorUsername = data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  const remark = data && data.remark != null ? String(data.remark) : '';
  const addressInfoInput = data && data.addressInfo != null ? String(data.addressInfo) : '';
  if (!id) {
    return {
      code: 400,
      message: '缺少工单ID',
      data: null
    };
  }
  if (!operatorUsername) {
    return {
      code: 400,
      message: '缺少操作人信息',
      data: null
    };
  }
  const roles = await getUserRolesByUsername(operatorUsername);
  if (!(roles.includes('judge') || roles.includes('developer') || roles.includes('manger'))) {
    return {
      code: 403,
      message: '仅稽核角色或经理、开发/管理员可以提交稽核意见',
      data: null
    };
  }
  const res = await collection.doc(id).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '工单不存在',
      data: null
    };
  }
  const doc = res.data[0] || {};
  const status = doc.status != null ? String(doc.status) : 'not_started';
  if (status !== 'in_progress') {
    return {
      code: 400,
      message: '仅待稽核状态可以提交稽核意见',
      data: null
    };
  }
  if (doc.judgeInfo === null) {
    await collection.doc(id).update({
      judgeInfo: dbCmd.remove()
    });
  }
  const now = Date.now();
  let finalAddressInfo = addressInfoInput != null ? String(addressInfoInput).trim() : '';
  if (!finalAddressInfo) {
    const debugInfo = doc && doc.debugInfo ? doc.debugInfo : null;
    const jump =
      debugInfo && debugInfo.remark != null ? String(debugInfo.remark).trim() : '';
    if (jump) {
      finalAddressInfo = jump;
    }
  }
  const judgeInfo = {
    remark,
    addressInfo: finalAddressInfo,
    time: now,
    operatorUsername
  };
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const dateStr = y + '-' + m + '-' + day;
  await collection.doc(id).update({
    judgeInfo,
    status: 'preparing',
    preparingEnterTime: now,
    updatedAt: now,
    updateDate: dateStr
  });
  try {
    const projectName = doc && doc.projectName != null ? String(doc.projectName) : '';
    const workerUsername = doc && doc.workerUsername != null ? String(doc.workerUsername) : '';
    if (workerUsername && projectName) {
      const title = '【待交图】工单通知';
      const content =
        '您的工单“' +
        projectName +
        '”已经稽核通过，7日内提交完工资料，超时考核！';
      await sendPushToUser(workerUsername, title, content, {
        type: 'work-order',
        orderId: id,
        action: 'view'
      });
    }
  } catch (e) {}
  return {
    code: 200,
    message: '稽核意见已保存',
    data: {
      id,
      judgeInfo,
      status: 'preparing'
    }
  };
}

async function submitAcceptance(data) {
  const guard = await ensureEngineeringDepartmentAccess(data);
  if (!guard.ok) {
    return {
      code: 403,
      message: guard.message || '仅工程部可访问新建工程',
      data: null
    };
  }
  const id = data && data.id != null ? String(data.id) : '';
  const remark = data && data.remark != null ? String(data.remark) : '';
  const timeInput =
    data && typeof data.time === 'number' && isFinite(data.time) ? data.time : Date.now();
  const attachmentsInput = Array.isArray(data && data.attachments ? data.attachments : null)
    ? data.attachments
    : [];
  if (!id) {
    return {
      code: 400,
      message: '缺少工单ID',
      data: null
    };
  }
  const res = await collection.doc(id).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '工单不存在',
      data: null
    };
  }
  const doc = res.data[0] || {};
  const judgeInfo = {
    remark,
    attachments: attachmentsInput,
    time: timeInput
  };
  const now = timeInput;
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const dateStr = y + '-' + m + '-' + day;
  await collection.doc(id).update({
    judgeInfo,
    updatedAt: now,
    updateDate: dateStr
  });
  const base = {
    workOrderId: id,
    projectId: doc && doc.projectId != null ? String(doc.projectId) : '',
    projectName: doc && doc.projectName != null ? String(doc.projectName) : '',
    projectType: doc && doc.projectType != null ? String(doc.projectType) : '',
    workArea: doc && doc.workArea != null ? String(doc.workArea) : '',
    workerName: doc && doc.workerName != null ? String(doc.workerName) : '',
    workerUsername: doc && doc.workerUsername != null ? String(doc.workerUsername) : '',
    debuggername: doc && doc.debuggername != null ? String(doc.debuggername) : '',
    debuggerUsername: doc && doc.debuggerUsername != null ? String(doc.debuggerUsername) : '',
    creatorUsername: doc && doc.creatorUsername != null ? String(doc.creatorUsername) : '',
    creatorCompany: doc && doc.creatorCompany != null ? String(doc.creatorCompany) : '',
    creator: doc && doc.creator != null ? String(doc.creator) : '',
    archiveName: doc && doc.archiveName != null ? String(doc.archiveName) : '',
    status: doc && doc.status != null ? String(doc.status) : '',
    createTime: doc && typeof doc.createTime === 'number' ? doc.createTime : null,
    workTime: doc && typeof doc.workTime === 'number' ? doc.workTime : null,
    archiveTime: doc && typeof doc.archiveTime === 'number' ? doc.archiveTime : null,
    acceptanceStatus: 'accepted',
    acceptanceRemark: remark,
    acceptanceAttachments: attachmentsInput,
    acceptanceTime: timeInput,
    updatedAt: now,
    content: doc && doc.content != null ? String(doc.content) : ''
  };
  const existing = await acceptanceCollection.where({ workOrderId: id }).limit(1).get();
  const list = Array.isArray(existing.data) ? existing.data : [];
  if (list.length > 0) {
    const first = list[0] || {};
    const docId = first._id || first.id;
    if (docId) {
      await acceptanceCollection.doc(String(docId)).update(base);
    }
  } else {
    base.createdAt = now;
    await acceptanceCollection.add(base);
  }
  return {
    code: 200,
    message: '验收信息已保存',
    data: {
      id,
      judgeInfo
    }
  };
}

function validateFinishAttachmentName(name) {
  const n = String(name || '').toLowerCase();
  if (!n) return false;
  const allowed = ['.xls', '.xlsx', '.csv', '.doc', '.docx', '.pdf', '.zip', '.rar', '.7z', '.jpg', '.jpeg', '.png', '.dwg'];
  for (let i = 0; i < allowed.length; i++) {
    if (n.endsWith(allowed[i])) return true;
  }
  return false;
}

async function submitFinish(data) {
  const guard = await ensureEngineeringDepartmentAccess(data);
  if (!guard.ok) {
    return {
      code: 403,
      message: guard.message || '仅工程部可访问新建工程',
      data: null
    };
  }
  const id = data && data.id != null ? String(data.id) : '';
  const operatorUsername = data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  const remark = data && data.remark != null ? String(data.remark) : '';
  const archiveUsername = data && data.archiveUsername != null ? String(data.archiveUsername) : '';
  const archiveNameInput = data && data.archiveName != null ? String(data.archiveName) : '';
  const attachmentsInput = Array.isArray(data && data.attachments ? data.attachments : null)
    ? data.attachments
    : null;
  if (!id) {
    return {
      code: 400,
      message: '缺少工单ID',
      data: null
    };
  }
  if (!operatorUsername) {
    return {
      code: 400,
      message: '缺少操作人信息',
      data: null
    };
  }
  const roles = await getUserRolesByUsername(operatorUsername);
  if (!(roles.includes('worker') || roles.includes('developer') || roles.includes('manger'))) {
    return {
      code: 403,
      message: '仅施工人员或经理、开发/管理员可以提交完工资料',
      data: null
    };
  }
  const res = await collection.doc(id).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '工单不存在',
      data: null
    };
  }
  const doc = res.data[0] || {};
  const status = doc.status != null ? String(doc.status) : 'not_started';
  if (status !== 'preparing') {
    return {
      code: 400,
      message: '仅待提资状态可以提交完工资料',
      data: null
    };
  }
  if (!archiveUsername) {
    return {
      code: 400,
      message: '缺少归档人员信息',
      data: null
    };
  }
  const archiveUserRes = await usersCollection.where({ username: archiveUsername, status: 'active' }).get();
  const archiveUser = archiveUserRes.data && archiveUserRes.data[0];
  if (!archiveUser) {
    return {
      code: 404,
      message: '归档人员不存在',
      data: null
    };
  }
  const archiveRoleList = [];
  if (Array.isArray(archiveUser.roles)) {
    archiveUser.roles.forEach((it) => {
      const nr = normalizeRole(it);
      if (nr && !archiveRoleList.includes(nr)) {
        archiveRoleList.push(nr);
      }
    });
  }
  if (archiveUser.role != null) {
    const nr = normalizeRole(archiveUser.role);
    if (nr && !archiveRoleList.includes(nr)) {
      archiveRoleList.push(nr);
    }
  }
  if (!archiveRoleList.includes('achive')) {
    return {
      code: 400,
      message: '所选归档人员不是归档角色',
      data: null
    };
  }
  const archiveDepartmentList = normalizeDepartmentList(
    archiveUser && archiveUser.departments != null ? archiveUser.departments : null,
    archiveUser && archiveUser.department != null ? String(archiveUser.department) : ''
  );
  if (!archiveDepartmentList.includes('工程部')) {
    return {
      code: 400,
      message: '仅可选择工程部归档人员',
      data: null
    };
  }
  if (doc.finishInfo === null) {
    await collection.doc(id).update({
      finishInfo: dbCmd.remove()
    });
  }
  const attachments = [];
  if (Array.isArray(attachmentsInput)) {
    for (let i = 0; i < attachmentsInput.length && attachments.length < 32; i++) {
      const it = attachmentsInput[i] || {};
      const fid = it.fileID != null ? String(it.fileID) : '';
      const fname = it.filename != null ? String(it.filename) : '';
      const cpath = it.cloudPath != null ? String(it.cloudPath) : '';
      const category = it.category != null ? String(it.category) : '';
      if (!fid) continue;
      if (!validateFinishAttachmentName(fname)) {
        return {
          code: 400,
          message: '完工资料仅支持上传指定格式文件',
          data: null
        };
      }
      attachments.push({
        fileID: fid,
        filename: fname,
        cloudPath: cpath,
        category
      });
    }
  }
  const now = Date.now();
  const finishInfo = {
    remark,
    attachments,
    time: now,
    operatorUsername
  };
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const dateStr = y + '-' + m + '-' + day;
  await collection.doc(id).update({
    finishInfo,
    status: 'archive_review',
    archiverUsername: archiveUsername,
    archiverName: archiveNameInput || (archiveUser && archiveUser.name != null ? String(archiveUser.name) : ''),
    updatedAt: now,
    updateDate: dateStr
  });
  return {
    code: 200,
    message: '完工资料已保存',
    data: {
      id,
      finishInfo,
      status: 'archive_review'
    }
  };
}

async function archiveOrder(data) {
  const guard = await ensureEngineeringDepartmentAccess(data);
  if (!guard.ok) {
    return {
      code: 403,
      message: guard.message || '仅工程部可访问新建工程',
      data: null
    };
  }
  const id = data && data.id != null ? String(data.id) : '';
  const operatorUsername = data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  const remark = data && data.remark != null ? String(data.remark) : '';
  const archiveNameInput = data && data.archiveName != null ? String(data.archiveName) : '';
  if (!id) {
    return {
      code: 400,
      message: '缺少工单ID',
      data: null
    };
  }
  if (!operatorUsername) {
    return {
      code: 400,
      message: '缺少操作人信息',
      data: null
    };
  }
  const roles = await getUserRolesByUsername(operatorUsername);
  if (!(roles.includes('achive') || roles.includes('developer') || roles.includes('manger'))) {
    return {
      code: 403,
      message: '仅归档角色或经理、开发/管理员可以归档工单',
      data: null
    };
  }
  const res = await collection.doc(id).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '工单不存在',
      data: null
    };
  }
  const doc = res.data[0] || {};
  const status = doc.status != null ? String(doc.status) : 'not_started';
  if (status === 'archived') {
    return {
      code: 400,
      message: '工单已归档',
      data: null
    };
  }
  if (status !== 'archive_review') {
    return {
      code: 400,
      message: '仅待归档审核状态可以归档工单',
      data: null
    };
  }
  const userRes = await usersCollection.where({ username: operatorUsername, status: 'active' }).get();
  const u = userRes.data && userRes.data[0];
  const archiverName = u && u.name ? String(u.name) : operatorUsername;
  const projectName = doc.projectName != null ? String(doc.projectName) : '';
  const archiveName =
    archiveNameInput ||
    (doc.archiveName != null ? String(doc.archiveName) : projectName ? projectName + '归档' : '');
  const now = Date.now();
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const dateStr = y + '-' + m + '-' + day;
  const archiveReviewInfo = {
    remark,
    result: 'approved',
    operatorUsername,
    time: now
  };
  await collection.doc(id).update({
    status: 'archived',
    archiveTime: now,
    archiverUsername: operatorUsername,
    archiverName,
    archiveName,
    archiveReviewInfo,
    updatedAt: now,
    updateDate: dateStr
  });
  return {
    code: 200,
    message: '工单已归档',
    data: {
      id,
      status: 'archived',
      archiveTime: now,
      archiverUsername: operatorUsername,
      archiverName,
      archiveName,
      archiveReviewInfo
    }
  };
}

async function rejectArchive(data) {
  const guard = await ensureEngineeringDepartmentAccess(data);
  if (!guard.ok) {
    return {
      code: 403,
      message: guard.message || '仅工程部可访问新建工程',
      data: null
    };
  }
  const id = data && data.id != null ? String(data.id) : '';
  const operatorUsername = data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  const remark = data && data.remark != null ? String(data.remark) : '';
  if (!id) {
    return {
      code: 400,
      message: '缺少工单ID',
      data: null
    };
  }
  if (!operatorUsername) {
    return {
      code: 400,
      message: '缺少操作人信息',
      data: null
    };
  }
  const roles = await getUserRolesByUsername(operatorUsername);
  if (!(roles.includes('achive') || roles.includes('developer') || roles.includes('manger'))) {
    return {
      code: 403,
      message: '仅归档角色或经理、开发/管理员可以驳回归档审核',
      data: null
    };
  }
  const res = await collection.doc(id).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '工单不存在',
      data: null
    };
  }
  const doc = res.data[0] || {};
  const status = doc.status != null ? String(doc.status) : 'not_started';
  if (status !== 'archive_review') {
    return {
      code: 400,
      message: '仅待归档审核状态可以驳回归档',
      data: null
    };
  }
  const now = Date.now();
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const dateStr = y + '-' + m + '-' + day;
  const archiveReviewInfo = {
    remark,
    result: 'rejected',
    operatorUsername,
    time: now
  };
  await collection.doc(id).update({
    status: 'preparing',
    archiveReviewInfo,
    preparingEnterTime: now,
    updatedAt: now,
    updateDate: dateStr
  });
  try {
    const projectName = doc && doc.projectName != null ? String(doc.projectName) : '';
    const workerUsername = doc && doc.workerUsername != null ? String(doc.workerUsername) : '';
    if (workerUsername && projectName) {
      const title = '【完工资料未通过】工单通知';
      const content =
        '工单“' +
        projectName +
        '”完工资料审核未通过，请根据审核意见修改后提交';
      await sendPushToUser(workerUsername, title, content, {
        type: 'work-order',
        orderId: id,
        action: 'view'
      });
    }
  } catch (e) {}
  return {
    code: 200,
    message: '归档审核已驳回',
    data: {
      id,
      status: 'preparing',
      archiveReviewInfo
    }
  };
}

async function rejectDebug(data) {
  const id = data && data.id != null ? String(data.id) : '';
  const operatorUsername =
    data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  const remark = data && data.remark != null ? String(data.remark) : '';
  if (!id) {
    return {
      code: 400,
      message: '缺少工单ID',
      data: null
    };
  }
  if (!operatorUsername) {
    return {
      code: 400,
      message: '缺少操作人信息',
      data: null
    };
  }
  const guard = await ensureEngineeringDepartmentAccess({ operatorUsername });
  if (!guard.ok) {
    return {
      code: 403,
      message: guard.message || '仅工程部可访问新建工程',
      data: null
    };
  }
  const roles = await getUserRolesByUsername(operatorUsername);
  if (!(roles.includes('developer') || roles.includes('manger'))) {
    return {
      code: 403,
      message: '仅工单创建人或开发/管理员可以驳回调试信息',
      data: null
    };
  }
  const res = await collection.doc(id).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '工单不存在',
      data: null
    };
  }
  const doc = res.data[0] || {};
  const status = doc.status != null ? String(doc.status) : 'not_started';
  if (status === 'cancelled') {
    return {
      code: 400,
      message: '已取消的工单不可驳回调试信息',
      data: null
    };
  }
  const debugStatus = doc.debugStatus != null ? String(doc.debugStatus) : 'not_debugged';
  if (debugStatus !== 'debugged') {
    return {
      code: 400,
      message: '仅已提交调试信息的工单可以驳回调试',
      data: null
    };
  }
  const debuggerUsername = doc.debuggerUsername != null ? String(doc.debuggerUsername) : '';
  const projectName = doc.projectName != null ? String(doc.projectName) : '';
  const now = Date.now();
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const dateStr = y + '-' + m + '-' + day;
  const debugReviewInfo = {
    remark,
    result: 'rejected',
    operatorUsername,
    time: now
  };
  await collection.doc(id).update({
    debugStatus: 'not_debugged',
    debugInfo: dbCmd.remove(),
    debugReviewInfo,
    updatedAt: now,
    updateDate: dateStr
  });
  try {
    if (debuggerUsername && projectName) {
      const title = '【调试未通过】工单通知';
      const content =
        '工单“' + projectName + '”调试资料审核未通过，请根据审核意见修改后重新提交';
      await sendPushToUser(debuggerUsername, title, content, {
        type: 'work-order',
        orderId: id,
        action: 'view_debug'
      });
    }
  } catch (e) {}
  return {
    code: 200,
    message: '调试信息已驳回',
    data: {
      id,
      status: status,
      debugStatus: 'not_debugged',
      debugReviewInfo
    }
  };
}

async function applyPauseOrCancel(data) {
  const guard = await ensureEngineeringDepartmentAccess(data);
  if (!guard.ok) {
    return {
      code: 403,
      message: guard.message || '仅工程部可访问新建工程',
      data: null
    };
  }
  const id = data && data.id != null ? String(data.id) : '';
  const operatorUsername = data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  const applyType = data && data.applyType != null ? String(data.applyType) : '';
  const reason = data && data.reason != null ? String(data.reason) : '';
  if (!id) {
    return {
      code: 400,
      message: '缺少工单ID',
      data: null
    };
  }
  if (!operatorUsername) {
    return {
      code: 400,
      message: '缺少操作人信息',
      data: null
    };
  }
  if (!reason.trim()) {
    return {
      code: 400,
      message: '申请原因不能为空',
      data: null
    };
  }
  const type = applyType === 'cancelled' ? 'cancelled' : 'paused';
  const roles = await getUserRolesByUsername(operatorUsername);
  if (!(roles.includes('worker') || roles.includes('developer'))) {
    return {
      code: 403,
      message: '仅施工人员或开发/管理员可以申请暂停/取消',
      data: null
    };
  }
  const res = await collection.doc(id).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '工单不存在',
      data: null
    };
  }
  const doc = res.data[0] || {};
  const status = doc.status != null ? String(doc.status) : 'not_started';
  if (status === 'archive_review' || status === 'archived' || status === 'cancelled') {
    return {
      code: 400,
      message: '当前状态不可申请暂停/取消',
      data: null
    };
  }
  const workerUsername = doc.workerUsername != null ? String(doc.workerUsername) : '';
  if (roles.includes('worker') && workerUsername && operatorUsername !== workerUsername && !roles.includes('developer')) {
    return {
      code: 403,
      message: '仅指定施工人员或开发/管理员可以申请暂停/取消',
      data: null
    };
  }
  const creatorUsername = doc.creatorUsername != null ? String(doc.creatorUsername) : '';
  if (!creatorUsername) {
    return {
      code: 400,
      message: '工单缺少创建人信息',
      data: null
    };
  }
  const now = Date.now();
  const applicantName = operatorUsername;
  const currentRequest = normalizePauseCancelRequest(doc.pauseCancelRequest || null);
  if (currentRequest && currentRequest.status === 'pending') {
    return {
      code: 400,
      message: '当前已有待审批的暂停/取消申请',
      data: null
    };
  }
  let pauseCancelHistory = normalizePauseCancelHistory(doc.pauseCancelHistory || []);
  if (currentRequest && currentRequest.status && currentRequest.status !== 'pending') {
    pauseCancelHistory = appendPauseCancelHistory(pauseCancelHistory, currentRequest);
  }
  const request = {
    type,
    reason: reason.trim(),
    status: 'pending',
    applicantUsername: operatorUsername,
    applicantName,
    approverUsername: creatorUsername,
    createTime: now,
    decisionTime: 0
  };
  try {
    await collection.doc(id).update({
      pauseCancelRequest: request,
      pauseCancelHistory,
      updatedAt: now
    });
  } catch (error) {
    const errMsg = error && error.message ? String(error.message) : '';
    const shouldRetry = errMsg.includes('Cannot create field');
    if (!shouldRetry) {
      throw error;
    }
    await collection.doc(id).update({
      pauseCancelRequest: dbCmd.remove(),
      pauseCancelHistory: [],
      updatedAt: now
    });
    await collection.doc(id).update({
      pauseCancelRequest: request,
      pauseCancelHistory,
      updatedAt: now
    });
  }
  const projectName = doc.projectName != null ? String(doc.projectName) : '';
  const title =
    type === 'cancelled'
      ? '工单取消审批'
      : '工单暂停审批';
  const content =
    (projectName ? '工程：' + projectName + '，' : '') +
    '申请类型：' +
    (type === 'cancelled' ? '取消工单' : '暂停工单') +
    '，申请人：' +
    applicantName +
    '，原因：' +
    reason.trim();
  try {
    await sendPushToUser(creatorUsername, title, content, {
      type: 'work-order',
      orderId: id,
      action: 'approvePauseOrCancel'
    });
  } catch (e) {}
  return {
    code: 200,
    message: '申请已提交',
    data: {
      id,
      pauseCancelRequest: request
    }
  };
}

async function approvePauseOrCancel(data) {
  const guard = await ensureEngineeringDepartmentAccess(data);
  if (!guard.ok) {
    return {
      code: 403,
      message: guard.message || '仅工程部可访问新建工程',
      data: null
    };
  }
  const id = data && data.id != null ? String(data.id) : '';
  const operatorUsername = data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  if (!id) {
    return {
      code: 400,
      message: '缺少工单ID',
      data: null
    };
  }
  if (!operatorUsername) {
    return {
      code: 400,
      message: '缺少操作人信息',
      data: null
    };
  }
  const res = await collection.doc(id).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '工单不存在',
      data: null
    };
  }
  const doc = res.data[0] || {};
  const request = doc.pauseCancelRequest || null;
  if (!request || request.status !== 'pending') {
    return {
      code: 400,
      message: '当前不存在待审批的申请',
      data: null
    };
  }
  const creatorUsername = doc.creatorUsername != null ? String(doc.creatorUsername) : '';
  const roles = await getUserRolesByUsername(operatorUsername);
  const isDeveloper = roles.includes('developer');
  if (!creatorUsername || (creatorUsername !== operatorUsername && !isDeveloper)) {
    return {
      code: 403,
      message: '仅工单创建人或开发/管理员可以审批该申请',
      data: null
    };
  }
  const type = request.type === 'cancelled' ? 'cancelled' : 'paused';
  const now = Date.now();
  const nextStatus = type;
  const currentStatus = doc.status != null ? String(doc.status) : 'not_started';
  const updatedRequest = Object.assign({}, request, {
    status: 'approved',
    decisionTime: now,
    previousStatus: currentStatus,
    resumeTime: 0
  });
  await collection.doc(id).update({
    status: nextStatus,
    pauseCancelRequest: updatedRequest,
    updatedAt: now
  });
  await syncAcceptanceStatusByWorkOrderId(id, nextStatus, now);
  return {
    code: 200,
    message: '已同意申请',
    data: {
      id,
      status: nextStatus,
      pauseCancelRequest: updatedRequest
    }
  };
}

async function resumeWorkOrder(data) {
  const guard = await ensureEngineeringDepartmentAccess(data);
  if (!guard.ok) {
    return {
      code: 403,
      message: guard.message || '仅工程部可访问新建工程',
      data: null
    };
  }
  const id = data && data.id != null ? String(data.id) : '';
  const operatorUsername = data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  if (!id) {
    return {
      code: 400,
      message: '缺少工单ID',
      data: null
    };
  }
  if (!operatorUsername) {
    return {
      code: 400,
      message: '缺少操作人信息',
      data: null
    };
  }
  const res = await collection.doc(id).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '工单不存在',
      data: null
    };
  }
  const doc = res.data[0] || {};
  const status = doc.status != null ? String(doc.status) : 'not_started';
  if (status !== 'paused' && status !== 'cancelled') {
    return {
      code: 400,
      message: '仅暂停或已取消的工单可以恢复',
      data: null
    };
  }
  const request = doc.pauseCancelRequest || null;
  const hasApprovedRequest = !!(request && request.status === 'approved');
  const allowRestoreCancelledWithoutRequest = status === 'cancelled' && !hasApprovedRequest;
  if (!hasApprovedRequest && !allowRestoreCancelledWithoutRequest) {
    return {
      code: 400,
      message: '当前工单不存在已批准的暂停/取消工单，无法恢复工单',
      data: null
    };
  }
  const creatorUsername = doc.creatorUsername != null ? String(doc.creatorUsername) : '';
  const roles = await getUserRolesByUsername(operatorUsername);
  const isDeveloper = roles.includes('developer');
  if (!creatorUsername || (creatorUsername !== operatorUsername && !isDeveloper)) {
    return {
      code: 403,
      message: '仅工单创建人或开发/管理员可以恢复工单',
      data: null
    };
  }
  const prev = hasApprovedRequest && request && request.previousStatus != null ? String(request.previousStatus) : '';
  let nextStatus = prev || 'not_started';
  if (allowRestoreCancelledWithoutRequest || nextStatus === 'paused' || nextStatus === 'cancelled') {
    nextStatus = 'not_started';
  }
  const now = Date.now();
  let pauseCancelHistory = normalizePauseCancelHistory(doc.pauseCancelHistory || []);
  const updatedRequest = hasApprovedRequest
    ? Object.assign({}, request, {
        resumeTime: now
      })
    : null;
  if (updatedRequest) {
    pauseCancelHistory = appendPauseCancelHistory(pauseCancelHistory, updatedRequest);
  }
  const updateData = {
    status: nextStatus,
    pauseCancelRequest: {},
    pauseCancelHistory,
    updatedAt: now
  };
  if (nextStatus === 'not_started') {
    updateData.notStartedEnterTime = now;
  }
  await collection.doc(id).update(updateData);
  await syncAcceptanceStatusByWorkOrderId(id, nextStatus, now);
  return {
    code: 200,
    message: '工单已恢复',
    data: {
      id,
      status: nextStatus,
      pauseCancelRequest: {},
      pauseCancelHistory
    }
  };
}

async function transferWorker(data) {
  const guard = await ensureEngineeringDepartmentAccess(data);
  if (!guard.ok) {
    return {
      code: 403,
      message: guard.message || '仅工程部可访问新建工程',
      data: null
    };
  }
  const id = data && data.id != null ? String(data.id) : '';
  const operatorUsername =
    data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  const workerUsername =
    data && data.workerUsername != null ? String(data.workerUsername) : '';
  const workerName = data && data.workerName != null ? String(data.workerName) : '';
  if (!id) {
    return {
      code: 400,
      message: '缺少工单ID',
      data: null
    };
  }
  if (!operatorUsername) {
    return {
      code: 400,
      message: '缺少操作人信息',
      data: null
    };
  }
  if (!workerUsername) {
    return {
      code: 400,
      message: '缺少新的施工人员账号',
      data: null
    };
  }
  const res = await collection.doc(id).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '工单不存在',
      data: null
    };
  }
  const doc = res.data[0] || {};
  const creatorUsername = doc.creatorUsername != null ? String(doc.creatorUsername) : '';
  const roles = await getUserRolesByUsername(operatorUsername);
  const isDeveloper = roles.includes('developer');
  if (!creatorUsername || (creatorUsername !== operatorUsername && !isDeveloper)) {
    return {
      code: 403,
      message: '仅工单创建人或开发/管理员可以转派施工人员',
      data: null
    };
  }
  const status = doc.status != null ? String(doc.status) : 'not_started';
  const skipWork = !!doc.skipWork;
  if (skipWork) {
    return {
      code: 400,
      message: '当前工单无需施工，无需转派施工人员',
      data: null
    };
  }
  if (status !== 'not_started') {
    return {
      code: 400,
      message: '仅未施工状态的工单可以转派施工人员',
      data: null
    };
  }
  const now = Date.now();
  await collection.doc(id).update({
    workerUsername,
    workerName,
    updatedAt: now
  });
  return {
    code: 200,
    message: '施工人员已转派',
    data: {
      id,
      workerUsername,
      workerName
    }
  };
}

async function transferDebugger(data) {
  const guard = await ensureEngineeringDepartmentAccess(data);
  if (!guard.ok) {
    return {
      code: 403,
      message: guard.message || '仅工程部可访问新建工程',
      data: null
    };
  }
  const id = data && data.id != null ? String(data.id) : '';
  const operatorUsername =
    data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  const debuggerUsername =
    data && data.debuggerUsername != null ? String(data.debuggerUsername) : '';
  const debuggername =
    data && data.debuggername != null ? String(data.debuggername) : '';
  if (!id) {
    return {
      code: 400,
      message: '缺少工单ID',
      data: null
    };
  }
  if (!operatorUsername) {
    return {
      code: 400,
      message: '缺少操作人信息',
      data: null
    };
  }
  if (!debuggerUsername) {
    return {
      code: 400,
      message: '缺少新的调试人员账号',
      data: null
    };
  }
  const res = await collection.doc(id).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '工单不存在',
      data: null
    };
  }
  const doc = res.data[0] || {};
  const creatorUsername = doc.creatorUsername != null ? String(doc.creatorUsername) : '';
  const roles = await getUserRolesByUsername(operatorUsername);
  const isDeveloper = roles.includes('developer');
  if (!creatorUsername || (creatorUsername !== operatorUsername && !isDeveloper)) {
    return {
      code: 403,
      message: '仅工单创建人或开发/管理员可以转派调试人员',
      data: null
    };
  }
  const skipDebug = !!doc.skipDebug;
  if (skipDebug) {
    return {
      code: 400,
      message: '当前工单无需调试，无需转派调试人员',
      data: null
    };
  }
  const debugStatus = doc.debugStatus != null ? String(doc.debugStatus) : 'not_debugged';
  if (debugStatus === 'debugged') {
    return {
      code: 400,
      message: '已调试完成的工单不可转派调试人员',
      data: null
    };
  }
  const now = Date.now();
  await collection.doc(id).update({
    debuggerUsername,
    debuggername,
    updatedAt: now
  });
  return {
    code: 200,
    message: '调试人员已转派',
    data: {
      id,
      debuggerUsername,
      debuggername
    }
  };
}

async function cancelOrderByCreator(data) {
  const guard = await ensureEngineeringDepartmentAccess(data);
  if (!guard.ok) {
    return {
      code: 403,
      message: guard.message || '仅工程部可访问新建工程',
      data: null
    };
  }
  const id = data && data.id != null ? String(data.id) : '';
  const operatorUsername =
    data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  if (!id) {
    return {
      code: 400,
      message: '缺少工单ID',
      data: null
    };
  }
  if (!operatorUsername) {
    return {
      code: 400,
      message: '缺少操作人信息',
      data: null
    };
  }
  const res = await collection.doc(id).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '工单不存在',
      data: null
    };
  }
  const doc = res.data[0] || {};
  const creatorUsername = doc.creatorUsername != null ? String(doc.creatorUsername) : '';
  const roles = await getUserRolesByUsername(operatorUsername);
  const isDeveloper = roles.includes('developer');
  if (!creatorUsername || (creatorUsername !== operatorUsername && !isDeveloper)) {
    return {
      code: 403,
      message: '仅工单创建人或开发/管理员可以撤销工单',
      data: null
    };
  }
  const status = doc.status != null ? String(doc.status) : 'not_started';
  const debugStatus = doc.debugStatus != null ? String(doc.debugStatus) : 'not_debugged';
  const skipDebug = !!doc.skipDebug;
  if (status === 'archived' || status === 'archive_review' || status === 'cancelled') {
    return {
      code: 400,
      message: '当前状态不可撤销工单',
      data: null
    };
  }
  let canCancel = false;
  if (status === 'not_started') {
    canCancel = true;
  } else if (!skipDebug && debugStatus !== 'debugged') {
    canCancel = true;
  }
  if (!canCancel) {
    return {
      code: 400,
      message: '仅未施工或调试阶段的工单可以撤销',
      data: null
    };
  }
  const now = Date.now();
  const approvedRequest = {
    type: 'cancelled',
    reason: '创建人撤销工单',
    status: 'approved',
    applicantUsername: operatorUsername,
    applicantName: operatorUsername,
    approverUsername: operatorUsername,
    approvedBy: operatorUsername,
    createTime: now,
    decisionTime: now,
    previousStatus: status
  };
  let pauseCancelHistory = normalizePauseCancelHistory(doc.pauseCancelHistory || []);
  const currentRequest = normalizePauseCancelRequest(doc.pauseCancelRequest || null);
  if (currentRequest && currentRequest.status && currentRequest.status !== 'pending') {
    pauseCancelHistory = appendPauseCancelHistory(pauseCancelHistory, currentRequest);
  }
  await collection.doc(id).update({
    status: 'cancelled',
    pauseCancelRequest: approvedRequest,
    pauseCancelHistory,
    updatedAt: now
  });
  await syncAcceptanceStatusByWorkOrderId(id, 'cancelled', now);
  return {
    code: 200,
    message: '工单已撤销',
    data: {
      id,
      status: 'cancelled'
    }
  };
}

async function rejectPauseOrCancel(data) {
  const guard = await ensureEngineeringDepartmentAccess(data);
  if (!guard.ok) {
    return {
      code: 403,
      message: guard.message || '仅工程部可访问新建工程',
      data: null
    };
  }
  const id = data && data.id != null ? String(data.id) : '';
  const operatorUsername = data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  if (!id) {
    return {
      code: 400,
      message: '缺少工单ID',
      data: null
    };
  }
  if (!operatorUsername) {
    return {
      code: 400,
      message: '缺少操作人信息',
      data: null
    };
  }
  const res = await collection.doc(id).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '工单不存在',
      data: null
    };
  }
  const doc = res.data[0] || {};
  const request = doc.pauseCancelRequest || null;
  if (!request || request.status !== 'pending') {
    return {
      code: 400,
      message: '当前不存在待审批的申请',
      data: null
    };
  }
  const creatorUsername = doc.creatorUsername != null ? String(doc.creatorUsername) : '';
  const roles = await getUserRolesByUsername(operatorUsername);
  const isDeveloper = roles.includes('developer');
  if (!creatorUsername || (creatorUsername !== operatorUsername && !isDeveloper)) {
    return {
      code: 403,
      message: '仅工单创建人或开发/管理员可以审批该申请',
      data: null
    };
  }
  const now = Date.now();
  const updatedRequest = Object.assign({}, request, {
    status: 'rejected',
    decisionTime: now
  });
  const pauseCancelHistory = appendPauseCancelHistory(doc.pauseCancelHistory || [], updatedRequest);
  await collection.doc(id).update({
    pauseCancelRequest: {},
    pauseCancelHistory,
    updatedAt: now
  });
  return {
    code: 200,
    message: '已拒绝申请',
    data: {
      id,
      pauseCancelRequest: {},
      pauseCancelHistory
    }
  };
}

async function migrateTesterToDebugger() {
  const cmd = db.command;
  const batchSize = 200;
  let skip = 0;
  let scanned = 0;
  let migrated = 0;

  while (true) {
    const res = await collection.skip(skip).limit(batchSize).get();
    const list = Array.isArray(res.data) ? res.data : [];
    if (!list.length) {
      break;
    }
    for (let i = 0; i < list.length; i++) {
      const doc = list[i] || {};
      const id = doc._id || doc.id;
      if (!id) continue;
      const update = {};
      if (doc.testerName && !doc.debuggername) {
        update.debuggername = String(doc.testerName);
      }
      if (doc.testerUsername && !doc.debuggerUsername) {
        update.debuggerUsername = String(doc.testerUsername);
      }
      if (doc.testerName !== undefined) {
        update.testerName = cmd.remove();
      }
      if (doc.testerUsername !== undefined) {
        update.testerUsername = cmd.remove();
      }
      if (Object.keys(update).length === 0) {
        continue;
      }
      await collection.doc(id).update(update);
      migrated++;
    }
    scanned += list.length;
    if (list.length < batchSize) {
      break;
    }
    skip += batchSize;
  }

  return {
    code: 200,
    message: '迁移完成',
    data: {
      scanned,
      migrated
    }
  };
}
