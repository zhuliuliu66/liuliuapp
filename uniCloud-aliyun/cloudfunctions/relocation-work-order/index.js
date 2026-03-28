'use strict';

const db = uniCloud.database();
const dbCmd = db.command;
const collection = db.collection('relocation_work_orders');
const usersCollection = db.collection('users');
const acceptanceCollection = db.collection('relocation_acceptance_orders');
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
  if (r === 'admin_3') return 'admin_3';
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
    .where({ username: uname })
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
  if (departments.includes('维护部')) {
    return { ok: true };
  }
  return {
    ok: false,
    message: '仅维护部可访问迁改工程'
  };
}

async function getUserDisplayName(username, fallbackName) {
  const u = username != null ? String(username).trim() : '';
  const fallback = fallbackName != null ? String(fallbackName) : '';
  if (!u) return fallback;
  try {
    const res = await usersCollection.where({ username: u, status: 'active' }).limit(1).get();
    const row = res && Array.isArray(res.data) ? res.data[0] : null;
    if (row && row.name != null) {
      const n = String(row.name);
      if (n) return n;
    }
  } catch (e) {}
  return fallback || u;
}

function createDefaultStepData() {
  return {
    step0: { username: '', name: '', time: 0 },
    step1: { username: '', name: '', opinion: '', time: 0 },
    step2: { username: '', name: '', opinion: '', dingTalkApprovalNo: '', time: 0 },
    step3: { username: '', name: '', remark: '', time: 0 },
    step4: { username: '', name: '', opinion: '', time: 0 },
    step5: { username: '', name: '', remark: '', time: 0 },
    step6: { username: '', name: '', opinion: '', time: 0 }
  };
}

function normalizeStepData(rawStep, rawDoc) {
  const out = createDefaultStepData();
  const doc = rawDoc && typeof rawDoc === 'object' ? rawDoc : {};
  const step = rawStep && typeof rawStep === 'object' ? rawStep : {};
  const writeBase = (key) => {
    const src = step[key] && typeof step[key] === 'object' ? step[key] : {};
    out[key].username = src.username != null ? String(src.username) : '';
    out[key].name = src.name != null ? String(src.name) : '';
    out[key].time = typeof src.time === 'number' ? src.time : 0;
  };
  writeBase('step0');
  writeBase('step1');
  writeBase('step2');
  writeBase('step3');
  writeBase('step4');
  writeBase('step5');
  writeBase('step6');
  out.step1.opinion =
    step && step.step1 && step.step1.opinion != null ? String(step.step1.opinion) : '';
  out.step2.opinion =
    step && step.step2 && step.step2.opinion != null ? String(step.step2.opinion) : '';
  out.step2.dingTalkApprovalNo =
    step && step.step2 && step.step2.dingTalkApprovalNo != null ? String(step.step2.dingTalkApprovalNo) : '';
  out.step3.remark =
    step && step.step3 && step.step3.remark != null ? String(step.step3.remark) : '';
  out.step4.opinion =
    step && step.step4 && step.step4.opinion != null ? String(step.step4.opinion) : '';
  out.step5.remark =
    step && step.step5 && step.step5.remark != null ? String(step.step5.remark) : '';
  out.step6.opinion =
    step && step.step6 && step.step6.opinion != null ? String(step.step6.opinion) : '';
  if (!out.step0.username) {
    out.step0.username = doc.creatorUsername != null ? String(doc.creatorUsername) : '';
  }
  if (!out.step0.name) {
    out.step0.name =
      doc.creator != null
        ? String(doc.creator)
        : doc.creatorUsername != null
        ? String(doc.creatorUsername)
        : '';
  }
  if (!(out.step0.time > 0)) {
    out.step0.time =
      typeof doc.createTime === 'number'
        ? doc.createTime
        : typeof doc.createdAt === 'number'
        ? doc.createdAt
        : 0;
  }
  if (!out.step1.username && doc.internalReviewerUsername != null) {
    out.step1.username = String(doc.internalReviewerUsername);
  }
  if (!out.step1.name && doc.internalReviewerName != null) {
    out.step1.name = String(doc.internalReviewerName);
  }
  if (!(out.step1.time > 0) && typeof doc.internalReviewTime === 'number') {
    out.step1.time = doc.internalReviewTime;
  }
  if (!out.step2.username && doc.unicomApproverUsername != null) {
    out.step2.username = String(doc.unicomApproverUsername);
  }
  if (!out.step2.name && doc.unicomApproverName != null) {
    out.step2.name = String(doc.unicomApproverName);
  }
  if (!(out.step2.time > 0) && typeof doc.unicomApprovalTime === 'number') {
    out.step2.time = doc.unicomApprovalTime;
  }
  if (!out.step2.dingTalkApprovalNo) {
    const legacyApprovalNo =
      doc &&
      doc.archiveReviewInfo &&
      typeof doc.archiveReviewInfo === 'object' &&
      doc.archiveReviewInfo.dingTalkApprovalNo != null
        ? String(doc.archiveReviewInfo.dingTalkApprovalNo)
        : '';
    if (legacyApprovalNo) {
      out.step2.dingTalkApprovalNo = legacyApprovalNo;
    }
  }
  const finishInfo = doc && doc.finishInfo && typeof doc.finishInfo === 'object' ? doc.finishInfo : {};
  if (!out.step3.username && finishInfo.operatorUsername != null) {
    out.step3.username = String(finishInfo.operatorUsername);
  }
  if (!out.step3.name && doc.workerName != null) {
    out.step3.name = String(doc.workerName);
  }
  if (!out.step3.remark && finishInfo.remark != null) {
    out.step3.remark = String(finishInfo.remark);
  }
  if (!(out.step3.time > 0)) {
    out.step3.time =
      typeof doc.workTime === 'number'
        ? doc.workTime
        : typeof finishInfo.time === 'number'
        ? finishInfo.time
        : typeof doc.completionReviewTime === 'number'
        ? doc.completionReviewTime
        : 0;
  }
  const archiveReviewInfo =
    doc && doc.archiveReviewInfo && typeof doc.archiveReviewInfo === 'object'
      ? doc.archiveReviewInfo
      : {};
  if (!out.step4.username && doc.archiverUsername != null) {
    out.step4.username = String(doc.archiverUsername);
  }
  if (!out.step4.name && doc.archiverName != null) {
    out.step4.name = String(doc.archiverName);
  }
  if (!out.step4.opinion && archiveReviewInfo.remark != null) {
    out.step4.opinion = String(archiveReviewInfo.remark);
  }
  if (!(out.step4.time > 0)) {
    out.step4.time =
      typeof doc.archiveTime === 'number'
        ? doc.archiveTime
        : typeof archiveReviewInfo.time === 'number'
        ? archiveReviewInfo.time
        : 0;
  }
  const drawingInfo =
    doc && doc.drawingInfo && typeof doc.drawingInfo === 'object'
      ? doc.drawingInfo
      : {};
  if (!out.step5.username && drawingInfo.operatorUsername != null) {
    out.step5.username = String(drawingInfo.operatorUsername);
  }
  if (!out.step5.name && drawingInfo.operatorName != null) {
    out.step5.name = String(drawingInfo.operatorName);
  }
  if (!out.step5.remark && drawingInfo.remark != null) {
    out.step5.remark = String(drawingInfo.remark);
  }
  if (!(out.step5.time > 0)) {
    out.step5.time = typeof drawingInfo.time === 'number' ? drawingInfo.time : 0;
  }
  const drawingReviewInfo =
    doc && doc.drawingReviewInfo && typeof doc.drawingReviewInfo === 'object'
      ? doc.drawingReviewInfo
      : {};
  if (!out.step6.username && drawingReviewInfo.operatorUsername != null) {
    out.step6.username = String(drawingReviewInfo.operatorUsername);
  }
  if (!out.step6.name && drawingReviewInfo.operatorName != null) {
    out.step6.name = String(drawingReviewInfo.operatorName);
  }
  if (!out.step6.opinion && drawingReviewInfo.remark != null) {
    out.step6.opinion = String(drawingReviewInfo.remark);
  }
  if (!(out.step6.time > 0)) {
    out.step6.time =
      typeof doc.archiveTime === 'number' && doc.archiveTime > 0
        ? doc.archiveTime
        : typeof drawingReviewInfo.time === 'number'
        ? drawingReviewInfo.time
        : 0;
  }
  return out;
}

function getStepTimeByStatus(doc, status) {
  const s = normalizeRelocationWorkflowStatus(status, doc);
  const step = normalizeStepData(doc && doc.step ? doc.step : null, doc);
  if (s === 'internal_review') return step.step1.time > 0 ? step.step1.time : step.step0.time;
  if (s === 'unicom_approval') return step.step2.time > 0 ? step.step2.time : step.step1.time;
  if (s === 'relocation_construction') return step.step2.time > 0 ? step.step2.time : 0;
  if (s === 'completion_review') return step.step3.time > 0 ? step.step3.time : 0;
  if (s === 'upload_drawing') return step.step4.time > 0 ? step.step4.time : 0;
  if (s === 'drawing_review') return step.step5.time > 0 ? step.step5.time : 0;
  if (s === 'archived') return step.step6.time > 0 ? step.step6.time : (step.step4.time > 0 ? step.step4.time : 0);
  return 0;
}

function getOrderRemovedFieldCleanup() {
  return {
    projectInfoId: dbCmd.remove(),
    content: dbCmd.remove(),
    auditTrail: dbCmd.remove(),
    debuggername: dbCmd.remove(),
    debuggerUsername: dbCmd.remove(),
    debugStatus: dbCmd.remove(),
    debugInfo: dbCmd.remove(),
    testTime: dbCmd.remove(),
    preparingEnterTime: dbCmd.remove(),
    notStartedEnterTime: dbCmd.remove(),
    startInfo: dbCmd.remove(),
    judgeInfo: dbCmd.remove(),
    internalReviewerName: dbCmd.remove(),
    internalReviewerUsername: dbCmd.remove(),
    unicomApproverName: dbCmd.remove(),
    unicomApproverUsername: dbCmd.remove(),
    completionReviewerName: dbCmd.remove(),
    completionReviewerUsername: dbCmd.remove(),
    internalReviewTime: dbCmd.remove(),
    unicomApprovalTime: dbCmd.remove(),
    relocationConstructionTime: dbCmd.remove(),
    completionReviewTime: dbCmd.remove()
  };
}

function buildProcessorByStatus(doc, status) {
  const s = normalizeRelocationWorkflowStatus(status, doc);
  const step = normalizeStepData(doc && doc.step ? doc.step : null, doc);
  if (s === 'internal_review') {
    return {
      username: step.step1.username || step.step0.username,
      name: step.step1.name || step.step0.name || step.step1.username || step.step0.username || '-',
      role: 'auditor'
    };
  }
  if (s === 'unicom_approval') {
    return {
      username: step.step2.username || step.step0.username,
      name: step.step2.name || step.step0.name || step.step2.username || step.step0.username || '-',
      role: 'recorder'
    };
  }
  if (s === 'relocation_construction') {
    return {
      username: doc && doc.workerUsername != null ? String(doc.workerUsername) : '',
      name:
        doc && doc.workerName != null
          ? String(doc.workerName)
          : doc && doc.workerUsername != null
          ? String(doc.workerUsername)
          : '-',
      role: 'worker'
    };
  }
  if (s === 'completion_review') {
    return {
      username: doc && doc.archiverUsername != null ? String(doc.archiverUsername) : '',
      name:
        doc && doc.archiverName != null
          ? String(doc.archiverName)
          : doc && doc.archiverUsername != null
          ? String(doc.archiverUsername)
          : '-',
      role: 'achive'
    };
  }
  if (s === 'upload_drawing') {
    return {
      username: doc && doc.workerUsername != null ? String(doc.workerUsername) : '',
      name:
        doc && doc.workerName != null
          ? String(doc.workerName)
          : doc && doc.workerUsername != null
          ? String(doc.workerUsername)
          : '-',
      role: 'worker'
    };
  }
  if (s === 'drawing_review') {
    return {
      username: doc && doc.archiverUsername != null ? String(doc.archiverUsername) : '',
      name:
        doc && doc.archiverName != null
          ? String(doc.archiverName)
          : doc && doc.archiverUsername != null
          ? String(doc.archiverUsername)
          : '-',
      role: 'achive'
    };
  }
  if (s === 'hazard_reported') {
    return {
      username: step.step0.username,
      name: step.step0.name || step.step0.username || '-',
      role: 'reporter'
    };
  }
  return {
    username: '',
    name: '-',
    role: getStatusHandlerRole(s)
  };
}

function normalizeRelocationWorkflowStatus(rawStatus, doc) {
  const status = rawStatus != null ? String(rawStatus) : '';
  if (!status) return 'hazard_reported';
  if (
    status === 'hazard_reported' ||
    status === 'internal_review' ||
    status === 'unicom_approval' ||
    status === 'relocation_construction' ||
    status === 'completion_review' ||
    status === 'upload_drawing' ||
    status === 'drawing_review' ||
    status === 'archived' ||
    status === 'cancelled' ||
    status === 'rejected' ||
    status === 'paused'
  ) {
    return status;
  }
  if (status === 'not_started' || status === 'pending') {
    const role = doc && doc.currentProcessorRole != null ? String(doc.currentProcessorRole) : '';
    const normalizedRole = normalizeRole(role);
    if (normalizedRole === 'recorder') return 'unicom_approval';
    return 'internal_review';
  }
  if (status === 'in_progress') return 'relocation_construction';
  if (status === 'preparing' || status === 'archive_review') return 'completion_review';
  if (status === 'debugging' || status === 'testing' || status === 'debugged' || status === 'judged') {
    return 'completion_review';
  }
  return status;
}

function isTimeoutOrder(doc, now) {
  const status = normalizeRelocationWorkflowStatus(doc && doc.status != null ? String(doc.status) : 'hazard_reported', doc);
  const nowTs = typeof now === 'number' ? now : Date.now();
  const limitMap = {
    internal_review: 3 * 24 * 60 * 60 * 1000,
    unicom_approval: 10 * 24 * 60 * 60 * 1000,
    relocation_construction: 15 * 24 * 60 * 60 * 1000,
    completion_review: 7 * 24 * 60 * 60 * 1000,
    upload_drawing: 10 * 24 * 60 * 60 * 1000
  };
  const limit = limitMap[status] || 0;
  if (!(limit > 0)) return false;
  const baseTime = getStatusBaseTime(doc, status);
  if (!(baseTime > 0)) return false;
  const diff = nowTs - baseTime;
  if (!(diff > 0)) return false;
  return diff > limit;
}

function isPreparingWillTimeoutSoon(doc, now) {
  const status = normalizeRelocationWorkflowStatus(doc && doc.status != null ? String(doc.status) : 'hazard_reported', doc);
  const nowTs = typeof now === 'number' ? now : Date.now();
  const limitMap = {
    internal_review: 3 * 24 * 60 * 60 * 1000,
    unicom_approval: 10 * 24 * 60 * 60 * 1000,
    relocation_construction: 15 * 24 * 60 * 60 * 1000,
    completion_review: 7 * 24 * 60 * 60 * 1000,
    upload_drawing: 10 * 24 * 60 * 60 * 1000
  };
  const limit = limitMap[status] || 0;
  if (!(limit > 0)) return false;
  const baseTime = getStatusBaseTime(doc, status);
  if (!(baseTime > 0)) return false;
  const diff = nowTs - baseTime;
  if (!(diff > 0)) return false;
  const warnLine = Math.floor(limit * 0.8);
  return diff >= warnLine && diff <= limit;
}

function getStatusBaseTime(doc, status) {
  const normalizedStatus = normalizeRelocationWorkflowStatus(status, doc);
  const raw = doc && typeof doc === 'object' ? doc : {};
  if (normalizedStatus === 'internal_review') {
    if (typeof raw.internalReviewTime === 'number' && raw.internalReviewTime > 0) {
      return raw.internalReviewTime;
    }
    if (typeof raw.createTime === 'number' && raw.createTime > 0) {
      return raw.createTime;
    }
    if (typeof raw.createdAt === 'number' && raw.createdAt > 0) {
      return raw.createdAt;
    }
  }
  if (normalizedStatus === 'unicom_approval') {
    if (typeof raw.unicomApprovalTime === 'number' && raw.unicomApprovalTime > 0) {
      return raw.unicomApprovalTime;
    }
    return getLatestTransitionTime(raw, 'unicom_approval');
  }
  if (normalizedStatus === 'relocation_construction') {
    if (typeof raw.relocationConstructionTime === 'number' && raw.relocationConstructionTime > 0) {
      return raw.relocationConstructionTime;
    }
    if (typeof raw.workTime === 'number' && raw.workTime > 0) {
      return raw.workTime;
    }
    return getLatestTransitionTime(raw, 'relocation_construction');
  }
  if (normalizedStatus === 'completion_review') {
    if (typeof raw.completionReviewTime === 'number' && raw.completionReviewTime > 0) {
      return raw.completionReviewTime;
    }
    if (typeof raw.preparingEnterTime === 'number' && raw.preparingEnterTime > 0) {
      return raw.preparingEnterTime;
    }
    return getLatestTransitionTime(raw, 'completion_review');
  }
  if (normalizedStatus === 'upload_drawing') {
    if (typeof raw.uploadDrawingTime === 'number' && raw.uploadDrawingTime > 0) {
      return raw.uploadDrawingTime;
    }
    return getLatestTransitionTime(raw, 'upload_drawing');
  }
  return 0;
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

function getStatusHandlerRole(status) {
  const s = status != null ? String(status) : '';
  if (s === 'internal_review') return 'auditor';
  if (s === 'unicom_approval') return 'recorder';
  if (s === 'relocation_construction') return 'worker';
  if (s === 'completion_review') return 'achive';
  if (s === 'upload_drawing') return 'worker';
  if (s === 'drawing_review') return 'achive';
  if (s === 'archived') return 'achive';
  if (s === 'hazard_reported') return 'reporter';
  return '';
}

function normalizeStoredAttachments(input, maxCount) {
  const source = Array.isArray(input) ? input : [];
  const limit = typeof maxCount === 'number' && maxCount > 0 ? maxCount : 32;
  const list = [];
  const seen = {};
  for (let i = 0; i < source.length && list.length < limit; i++) {
    const item = source[i] || {};
    const fileID = item.fileID != null ? String(item.fileID) : '';
    if (!fileID || seen[fileID]) continue;
    seen[fileID] = true;
    const filename = item.filename != null ? String(item.filename) : '';
    const cloudPath = item.cloudPath != null ? String(item.cloudPath) : '';
    const size = Number(item && item.size ? item.size : 0);
    list.push({
      fileID,
      filename,
      cloudPath,
      size: isNaN(size) ? 0 : size
    });
  }
  return list;
}

function resolveAdvancedProcessorByStatus(doc, status, fallbackUsername) {
  const target = status != null ? String(status) : '';
  const raw = doc && typeof doc === 'object' ? doc : {};
  const fallback = fallbackUsername != null ? String(fallbackUsername) : '';
  const creatorUsername = raw.creatorUsername != null ? String(raw.creatorUsername) : '';
  const creator = raw.creator != null ? String(raw.creator) : creatorUsername;
  const internalReviewerUsername = raw.internalReviewerUsername != null ? String(raw.internalReviewerUsername) : '';
  const internalReviewerName = raw.internalReviewerName != null ? String(raw.internalReviewerName) : '';
  const unicomApproverUsername = raw.unicomApproverUsername != null ? String(raw.unicomApproverUsername) : '';
  const unicomApproverName = raw.unicomApproverName != null ? String(raw.unicomApproverName) : '';
  const workerUsername = raw.workerUsername != null ? String(raw.workerUsername) : '';
  const workerName = raw.workerName != null ? String(raw.workerName) : '';
  const archiverUsername = raw.archiverUsername != null ? String(raw.archiverUsername) : '';
  const archiverName = raw.archiverName != null ? String(raw.archiverName) : '';
  const completionReviewerUsername = raw.completionReviewerUsername != null ? String(raw.completionReviewerUsername) : '';
  const completionReviewerName = raw.completionReviewerName != null ? String(raw.completionReviewerName) : '';
  const role = getStatusHandlerRole(target);
  if (target === 'hazard_reported') {
    return { username: creatorUsername || fallback, name: creator || creatorUsername || fallback || '-', role };
  }
  if (target === 'internal_review') {
    const username = internalReviewerUsername || creatorUsername || fallback;
    const name = internalReviewerName || internalReviewerUsername || creator || creatorUsername || fallback || '-';
    return { username, name, role };
  }
  if (target === 'unicom_approval') {
    const username = unicomApproverUsername || internalReviewerUsername || creatorUsername || fallback;
    const name =
      unicomApproverName ||
      unicomApproverUsername ||
      internalReviewerName ||
      internalReviewerUsername ||
      creator ||
      creatorUsername ||
      fallback ||
      '-';
    return { username, name, role };
  }
  if (target === 'relocation_construction') {
    const username = workerUsername || fallback;
    const name = workerName || workerUsername || fallback || '-';
    return { username, name, role };
  }
  if (target === 'completion_review') {
    const username = completionReviewerUsername || archiverUsername || workerUsername || fallback;
    const name =
      completionReviewerName ||
      completionReviewerUsername ||
      archiverName ||
      archiverUsername ||
      workerName ||
      workerUsername ||
      fallback ||
      '-';
    return { username, name, role };
  }
  if (target === 'upload_drawing') {
    const username = workerUsername || fallback;
    const name = workerName || workerUsername || fallback || '-';
    return { username, name, role };
  }
  if (target === 'drawing_review') {
    const username = archiverUsername || completionReviewerUsername || fallback;
    const name =
      archiverName ||
      archiverUsername ||
      completionReviewerName ||
      completionReviewerUsername ||
      fallback ||
      '-';
    return { username, name, role: 'achive' };
  }
  if (target === 'archived') {
    const username = archiverUsername || completionReviewerUsername || workerUsername || fallback;
    const name =
      archiverName ||
      completionReviewerName ||
      workerName ||
      archiverUsername ||
      completionReviewerUsername ||
      workerUsername ||
      fallback ||
      '-';
    return { username, name, role: 'achive' };
  }
  return { username: '', name: '-', role: '' };
}

function getLatestTransitionTime(doc, toStatus) {
  const target = toStatus != null ? String(toStatus) : '';
  if (!target) return 0;
  const stepTime = getStepTimeByStatus(doc, target);
  if (stepTime > 0) return stepTime;
  const trail = Array.isArray(doc && doc.auditTrail) ? doc.auditTrail : [];
  for (let i = trail.length - 1; i >= 0; i--) {
    const row = trail[i] || {};
    const rowTo = row.toStatus != null ? String(row.toStatus) : '';
    if (rowTo !== target) continue;
    const t = typeof row.time === 'number' ? row.time : 0;
    if (t > 0) return t;
  }
  return 0;
}

function resolveCurrentProcessor(
  doc,
  status,
  creatorUsername,
  creator,
  workerUsername,
  workerName,
  archiverUsername,
  archiverName,
  internalReviewerUsername,
  internalReviewerName,
  unicomApproverUsername,
  unicomApproverName,
  completionReviewerUsername,
  completionReviewerName
) {
  const explicitUsername = doc && doc.currentProcessorUsername != null ? String(doc.currentProcessorUsername) : '';
  const explicitName = doc && doc.currentProcessorName != null ? String(doc.currentProcessorName) : '';
  const explicitRole = doc && doc.currentProcessorRole != null ? String(doc.currentProcessorRole) : '';
  if (explicitUsername || explicitName || explicitRole) {
    return {
      username: explicitUsername,
      name: explicitName || explicitUsername || '-',
      role: explicitRole || getStatusHandlerRole(status)
    };
  }
  const s = normalizeRelocationWorkflowStatus(status, doc);
  if (s === 'hazard_reported') {
    return { username: creatorUsername, name: creator || creatorUsername || '-', role: 'reporter' };
  }
  if (s === 'internal_review') {
    return {
      username: internalReviewerUsername || creatorUsername,
      name: internalReviewerName || internalReviewerUsername || creator || creatorUsername || '-',
      role: 'auditor'
    };
  }
  if (s === 'unicom_approval') {
    return {
      username: unicomApproverUsername || internalReviewerUsername || creatorUsername,
      name:
        unicomApproverName ||
        unicomApproverUsername ||
        internalReviewerName ||
        internalReviewerUsername ||
        creator ||
        creatorUsername ||
        '-',
      role: 'recorder'
    };
  }
  if (s === 'relocation_construction') {
    return {
      username: workerUsername,
      name: workerName || workerUsername || '-',
      role: 'worker'
    };
  }
  if (s === 'completion_review') {
    return {
      username: completionReviewerUsername || archiverUsername || workerUsername,
      name:
        completionReviewerName ||
        completionReviewerUsername ||
        archiverName ||
        archiverUsername ||
        workerName ||
        workerUsername ||
        '-',
      role: 'achive'
    };
  }
  if (s === 'upload_drawing') {
    return {
      username: workerUsername,
      name: workerName || workerUsername || '-',
      role: 'worker'
    };
  }
  if (s === 'drawing_review') {
    return {
      username: archiverUsername || completionReviewerUsername || workerUsername,
      name:
        archiverName ||
        archiverUsername ||
        completionReviewerName ||
        completionReviewerUsername ||
        workerName ||
        workerUsername ||
        '-',
      role: 'achive'
    };
  }
  if (s === 'archived') {
    return {
      username: archiverUsername || workerUsername,
      name: archiverName || workerName || archiverUsername || workerUsername || '-',
      role: 'achive'
    };
  }
  return { username: '', name: '-', role: '' };
}

function normalizeRelocationOrderDoc(doc, detailMode) {
  const raw = doc && typeof doc === 'object' ? doc : {};
  const id = raw._id != null ? String(raw._id) : (raw.id != null ? String(raw.id) : '');
  const projectName = raw.projectName != null ? String(raw.projectName) : '';
  const projectType = raw.projectType != null ? String(raw.projectType) : '';
  const workArea = raw.workArea != null ? String(raw.workArea) : '';
  const content = raw.content != null ? String(raw.content) : '';
  const archiveName = raw.archiveName != null ? String(raw.archiveName) : (projectName ? projectName + '归档' : '');
  const creatorUsername = raw.creatorUsername != null ? String(raw.creatorUsername) : '';
  const creator = raw.creator != null ? String(raw.creator) : creatorUsername;
  const status = normalizeRelocationWorkflowStatus(raw.status != null ? String(raw.status) : 'hazard_reported', raw);
  const workerUsername = raw.workerUsername != null ? String(raw.workerUsername) : '';
  const workerName = raw.workerName != null ? String(raw.workerName) : '';
  const internalReviewerUsername = raw.internalReviewerUsername != null ? String(raw.internalReviewerUsername) : '';
  const internalReviewerName = raw.internalReviewerName != null ? String(raw.internalReviewerName) : '';
  const unicomApproverUsername = raw.unicomApproverUsername != null ? String(raw.unicomApproverUsername) : '';
  const unicomApproverName = raw.unicomApproverName != null ? String(raw.unicomApproverName) : '';
  const completionReviewerUsername = raw.completionReviewerUsername != null ? String(raw.completionReviewerUsername) : '';
  const completionReviewerName = raw.completionReviewerName != null ? String(raw.completionReviewerName) : '';
  const archiverUsername = raw.archiverUsername != null ? String(raw.archiverUsername) : '';
  const archiverName = raw.archiverName != null ? String(raw.archiverName) : '';
  const createTime = typeof raw.createTime === 'number' ? raw.createTime : (typeof raw.createdAt === 'number' ? raw.createdAt : Date.now());
  const step = normalizeStepData(raw.step || null, raw);
  const workTime = typeof raw.workTime === 'number' ? raw.workTime : (typeof raw.relocationConstructionTime === 'number' ? raw.relocationConstructionTime : 0);
  const archiveTime = typeof raw.archiveTime === 'number' ? raw.archiveTime : 0;
  const timeout = isTimeoutOrder(raw);
  const willTimeoutSoon = !timeout && isPreparingWillTimeoutSoon(raw);
  const internalReviewTime = step.step1.time > 0 ? step.step1.time : (getLatestTransitionTime(raw, 'internal_review') || createTime);
  const unicomApprovalTime = step.step2.time > 0 ? step.step2.time : getLatestTransitionTime(raw, 'unicom_approval');
  const relocationConstructionTime = step.step2.time > 0 ? step.step2.time : getLatestTransitionTime(raw, 'relocation_construction');
  const completionReviewTime = step.step3.time > 0 ? step.step3.time : getLatestTransitionTime(raw, 'completion_review');
  const processor = resolveCurrentProcessor(
    raw,
    status,
    creatorUsername,
    creator,
    workerUsername,
    workerName,
    archiverUsername,
    archiverName,
    internalReviewerUsername,
    internalReviewerName,
    unicomApproverUsername,
    unicomApproverName,
    completionReviewerUsername,
    completionReviewerName
  );
  const base = {
    id,
    status,
    projectType,
    workArea,
    projectName,
    archiveName,
    creator,
    creatorUsername,
    internalReviewerUsername,
    internalReviewerName,
    unicomApproverUsername,
    unicomApproverName,
    createTime,
    workerName,
    workerUsername,
    completionReviewerUsername,
    completionReviewerName,
    currentProcessorUsername: processor.username,
    currentProcessorName: processor.name,
    currentProcessorRole: processor.role,
    internalReviewTime,
    unicomApprovalTime,
    relocationConstructionTime,
    completionReviewTime,
    uploadDrawingTime: getLatestTransitionTime(raw, 'upload_drawing'),
    drawingReviewTime: getLatestTransitionTime(raw, 'drawing_review'),
    workTime,
    timeout,
    willTimeoutSoon,
    relocationMeta: raw && typeof raw.relocationMeta === 'object' && raw.relocationMeta ? raw.relocationMeta : null,
    finishInfo: raw.finishInfo || null,
    drawingInfo: raw.drawingInfo || null,
    drawingReviewInfo: raw.drawingReviewInfo || null,
    archiveTime,
    archiverUsername,
    archiverName,
    orderModule: raw.orderModule != null ? String(raw.orderModule) : ''
  };
  if (!detailMode) {
    return base;
  }
  return Object.assign({}, base, {
    projectId: raw.projectId || '',
    creatorCompany: raw.creatorCompany || '',
    attachments: Array.isArray(raw.attachments) ? raw.attachments : [],
    registerAttachments: Array.isArray(raw.registerAttachments) ? raw.registerAttachments : [],
    auditOpinion: raw.auditOpinion != null ? String(raw.auditOpinion) : '',
    archiveReviewInfo: raw.archiveReviewInfo || null,
    pauseCancelRequest: raw.pauseCancelRequest || null,
    pauseCancelHistory: normalizePauseCancelHistory(raw.pauseCancelHistory || []),
    skipWork: !!raw.skipWork,
    step
  });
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
  const departmentGuardActions = [
    'add',
    'list',
    'acceptanceList',
    'acceptanceBatchDelete',
    'syncAcceptanceFromOrders',
    'acceptanceAdd',
    'acceptanceGet',
    'acceptanceUpdate',
    'detail',
    'hazardAudit',
    'submitFinish',
    'submitDrawing',
    'archive',
    'rejectArchive',
    'reviewDrawing',
    'rejectDrawing',
    'applyPauseOrCancel',
    'approvePauseOrCancel',
    'rejectPauseOrCancel',
    'resumeWorkOrder',
    'batchDelete',
    'transferWorker',
    'cancelOrderByCreator',
    'advancedOperate',
    'getProjectTypeStats',
    'createMockTimeoutOrders',
    'backfillStepDrawingStages'
  ];
  try {
    if (departmentGuardActions.includes(action)) {
      const guard = await ensureEngineeringDepartmentAccess(data);
      if (!guard.ok) {
        return {
          code: 403,
          message: guard.message,
          data: null
        };
      }
    }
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
      case 'hazardAudit':
        return await submitHazardAudit(data);
      case 'submitFinish':
        return await submitFinish(data);
      case 'submitDrawing':
        return await submitDrawing(data);
      case 'archive':
        return await archiveOrder(data);
      case 'rejectArchive':
        return await rejectArchive(data);
      case 'reviewDrawing':
        return await reviewDrawing(data);
      case 'rejectDrawing':
        return await rejectDrawing(data);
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
      case 'transferWorker':
        return await transferWorker(data);
      case 'cancelOrderByCreator':
        return await cancelOrderByCreator(data);
      case 'advancedOperate':
        return await advancedOperate(data);
      case 'getProjectTypeStats':
        return await getProjectTypeStats(data);
      case 'createMockTimeoutOrders':
        return await createMockTimeoutOrders(data);
      case 'backfillStepDrawingStages':
        return await backfillStepDrawingStages(data);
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

async function backfillStepDrawingStages(data) {
  const operatorUsername = data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  const company = data && data.company != null ? String(data.company) : '';
  const dryRun = !!(data && data.dryRun);
  if (!operatorUsername) {
    return {
      code: 400,
      message: '缺少操作人信息',
      data: null
    };
  }
  const roles = await getUserRolesByUsername(operatorUsername);
  const canOperate = roles.includes('developer') || roles.includes('admin_2') || roles.includes('admin_3');
  if (!canOperate) {
    return {
      code: 403,
      message: '仅开发/管理员可以执行步骤回填',
      data: null
    };
  }
  const cmd = db.command;
  let query = collection;
  const andConds = [];
  if (company) {
    andConds.push({ creatorCompany: company });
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
  let scanned = 0;
  let updated = 0;
  const updatedIds = [];
  for (let i = 0; i < rows.length; i++) {
    const doc = rows[i] || {};
    const id = doc && doc._id != null ? String(doc._id) : '';
    if (!id) continue;
    scanned += 1;
    const step = doc && doc.step && typeof doc.step === 'object' ? doc.step : {};
    const needBackfill =
      !(step.step0 && typeof step.step0 === 'object') ||
      !(step.step1 && typeof step.step1 === 'object') ||
      !(step.step2 && typeof step.step2 === 'object') ||
      !(step.step3 && typeof step.step3 === 'object') ||
      !(step.step4 && typeof step.step4 === 'object') ||
      !(step.step5 && typeof step.step5 === 'object') ||
      !(step.step6 && typeof step.step6 === 'object') ||
      (step.step5 && step.step5.remark == null) ||
      (step.step6 && step.step6.opinion == null);
    if (!needBackfill) {
      continue;
    }
    const normalizedStep = normalizeStepData(step, doc);
    if (!dryRun) {
      await collection.doc(id).update({
        step: normalizedStep
      });
    }
    updated += 1;
    updatedIds.push(id);
  }
  return {
    code: 200,
    message: dryRun ? '回填预览完成' : '步骤回填完成',
    data: {
      scanned,
      updated,
      dryRun,
      updatedIds
    }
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
  if (!(roles.includes('developer') || roles.includes('admin_3') || roles.includes('manger'))) {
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
    internalReviewerName: '模拟内部审核人员',
    internalReviewerUsername: username,
    constructionWorkerName: '模拟施工人员',
    constructionWorkerUsername: username,
    creatorUsername: username,
    creatorCompany: company,
    skipWork: false,
    attachments: [],
    orderModule: 'relocation'
  };
  // 创建不同状态的模拟工单
  const states = ['hazard_reported', 'internal_review', 'unicom_approval', 'relocation_construction', 'completion_review', 'upload_drawing', 'drawing_review'];
  const results = [];

  for (const state of states) {
    const name = `【模拟】${state}_${now}`;
    // 根据状态设置不同的创建时间
    let createTime = now;
    if (state === 'internal_review') {
      createTime = now - 2.5 * 24 * 60 * 60 * 1000; // 2.5天前创建，接近3天的内部审核时间
    } else if (state === 'unicom_approval') {
      createTime = now - 8 * 24 * 60 * 60 * 1000; // 8天前创建，接近10天的联通审批时间
    } else if (state === 'relocation_construction') {
      createTime = now - 12 * 24 * 60 * 60 * 1000; // 12天前创建，接近15天的迁改施工时间
    } else if (state === 'completion_review') {
      createTime = now - 5.5 * 24 * 60 * 60 * 1000; // 5.5天前创建，接近7天的完工审核时间
    } else if (state === 'upload_drawing') {
      createTime = now - 1.5 * 24 * 60 * 60 * 1000;
    } else if (state === 'drawing_review') {
      createTime = now - 2.5 * 24 * 60 * 60 * 1000;
    }
    
    const res = await addOrder({
      ...base,
      projectName: name,
      createTime: createTime
    });
    if (!res || res.code !== 200 || !res.data || !res.data.id) {
      return res || {
        code: 500,
        message: `创建${state}模拟工单失败`,
        data: null
      };
    }
    results.push(res.data.id);
    
    // 更新工单状态
    const id = String(res.data.id);
    await collection.doc(id).update({
      status: state,
      updatedAt: now
    });
  }

  // 创建一个超时的内部审核工单
  const timeoutName = `【模拟】内部审核已超时_${now}`;
  const timeoutRes = await addOrder({
    ...base,
    projectName: timeoutName,
    createTime: now - 4 * 24 * 60 * 60 * 1000 // 4天前创建，超过3天的内部审核时间
  });
  if (!timeoutRes || timeoutRes.code !== 200 || !timeoutRes.data || !timeoutRes.data.id) {
    return timeoutRes || {
      code: 500,
      message: '创建超时模拟工单失败',
      data: null
    };
  }
  results.push(timeoutRes.data.id);
  
  const timeoutId = String(timeoutRes.data.id);
  await collection.doc(timeoutId).update({
    status: 'internal_review',
    updatedAt: now
  });

  return {
    code: 200,
    message: `已创建${results.length}个模拟工单`,
    data: {
      ids: results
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
  const internalReviewerName =
    data && data.internalReviewerName != null
      ? String(data.internalReviewerName)
      : data && data.workerName != null
      ? String(data.workerName)
      : '';
  const internalReviewerUsername =
    data && data.internalReviewerUsername != null
      ? String(data.internalReviewerUsername)
      : data && data.workerUsername != null
      ? String(data.workerUsername)
      : '';
  const workerName =
    data && data.constructionWorkerName != null ? String(data.constructionWorkerName) : '';
  const workerUsername =
    data && data.constructionWorkerUsername != null ? String(data.constructionWorkerUsername) : '';
  const skipWork = !!(data && data.skipWork);
  const skipDebug = !!(data && data.skipDebug);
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
  const creatorRoles = await getUserRolesByUsername(creator);
  const canCreate =
    creatorRoles.includes('manger') ||
    creatorRoles.includes('developer') ||
    creatorRoles.includes('admin_3') ||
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
  if (!internalReviewerName || !internalReviewerUsername) {
    return {
      code: 400,
      message: '缺少内部审核人员信息',
      data: null
    };
  }
  const duplicateConds = [];
  duplicateConds.push({ projectName: name });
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
  // 使用传入的createTime，否则使用当前时间
  const createTime = data && data.createTime != null ? data.createTime : now;
  const d = new Date(createTime);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const dateStr = y + '-' + m + day;
  const ymd = '' + y + m + day;
  const countRes = await collection.where({ createDate: dateStr }).count();
  const seq = (countRes && typeof countRes.total === 'number' ? countRes.total : 0) + 1;
  const seqStr = String(seq).padStart(3, '0');
  const projectId = 'MINI_' + ymd + '_' + seqStr;
  const archiveName = '';
  let status = orderModule === 'relocation' ? 'internal_review' : 'hazard_reported';
  let workTime = 0;
  let archiveTime = 0;
  let archiverUsername = '';
  let archiverName = '';
  if (skipWork) {
    status = 'archived';
    archiveTime = now;
    archiverUsername = creatorUsername;
    archiverName = creatorUsername;
  }
  const step = createDefaultStepData();
  step.step0 = {
    username: creatorUsername,
    name: creator,
    time: createTime
  };
  step.step1 = {
    username: internalReviewerUsername,
    name: internalReviewerName,
    opinion: '',
    time: 0
  };
  const doc = {
    projectId,
    projectName: name,
    projectType,
    workArea,
    orderModule,
    relocationMeta,
    auditOpinion: '',
    workerName,
    workerUsername,
    attachments,
    creatorUsername,
    creatorCompany,
    creator,
    archiveName,
    status,
    step,
    currentProcessorName: internalReviewerName,
    currentProcessorUsername: internalReviewerUsername,
    currentProcessorRole: 'auditor',
    createTime: createTime,
    workTime,
    timeout: false,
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
    const contentPrefix = '您有一条“' + name + '”的工单，请尽快审核';
    const notifiedUsers = new Set();
    const notifyOrderUser = async (username) => {
      const u = username != null ? String(username).trim() : '';
      if (!u || notifiedUsers.has(u)) {
        return;
      }
      notifiedUsers.add(u);
      await sendPushToUser(u, baseTitle, contentPrefix, {
        type: 'work-order',
        orderId: id,
        module: 'relocation',
        action: 'view'
      });
    };
    await notifyOrderUser(internalReviewerUsername);
  } catch (e) {}
  const out = normalizeRelocationOrderDoc(
    Object.assign({}, doc, {
      _id: id,
      projectId
    }),
    true
  );
  return {
    code: 200,
    message: '创建成功',
    data: out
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
  if (!username) {
    return {
      code: 401,
      message: '缺少用户信息',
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
  const roles = await getUserRolesByUsername(username);
  const normalizedRole = normalizeRole(role);
  const canViewAll =
    roles.includes('developer') ||
    roles.includes('admin_3') ||
    roles.includes('admin_2') ||
    roles.includes('recorder') ||
    roles.includes('judge') ||
    roles.includes('achive');
  const canUseDebugPool = canViewAll || roles.includes('debugger');
  const isReporter = roles.includes('reporter') || normalizedRole === 'reporter';
  if (!canViewAll) {
    if (isReporter) {
      andConds.push({ creatorUsername: username });
    } else if (viewScope === 'debug_pool' && canUseDebugPool) {
    } else {
      const mineConds = [
        { creatorUsername: username },
        { currentProcessorUsername: username },
        { workerUsername: username },
        { archiverUsername: username },
        { internalReviewerUsername: username },
        { unicomApproverUsername: username },
        { completionReviewerUsername: username },
        { 'step.step0.username': username },
        { 'step.step1.username': username },
        { 'step.step2.username': username },
        { 'step.step3.username': username },
        { 'step.step4.username': username },
        { 'step.step5.username': username },
        { 'step.step6.username': username }
      ];
      andConds.push(
        cmd.or(mineConds)
      );
    }
  }
  if (andConds.length > 0) {
    query = query.where(cmd.and(andConds));
  } else {
    query = query.where({});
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
  const list = rows.map((doc) => normalizeRelocationOrderDoc(doc, false));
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
    const isAdmin3 = roles.includes('admin_3');
    const isAdmin2 = roles.includes('admin_2');
    const isManger = roles.includes('manger');
    const isDebugger = roles.includes('debugger');
    const isWorker = roles.includes('worker');
    const isSpecialUser =
      username === 'JL-刘洋' || username === 'JL-夏德运';
    const canViewAll = isDeveloper || isAdmin3 || isAdmin2 || isManger || isDebugger || isSpecialUser;
    if (canViewAll) {
    } else if (isWorker) {
      andConds.push({ workerUsername: username });
    } else {
      andConds.push(
        cmd.or([
          { creatorUsername: username },
          { workerUsername: username }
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
    if (role === 'developer' || role === 'admin_2' || role === 'admin_3') {
    } else {
      andConds.push(
        cmd.or([
          { creatorUsername: username },
          { workerUsername: username },
          { currentProcessorUsername: username }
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
    const archiveReviewInfo = doc && doc.archiveReviewInfo ? doc.archiveReviewInfo : {};
    const attachmentsInput = Array.isArray(
      archiveReviewInfo && archiveReviewInfo.attachments ? archiveReviewInfo.attachments : null
    )
      ? archiveReviewInfo.attachments
      : [];
    const timeInput =
      archiveReviewInfo && typeof archiveReviewInfo.time === 'number' ? archiveReviewInfo.time : 0;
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
  const out = normalizeRelocationOrderDoc(doc, true);
  return {
    code: 200,
    message: '获取成功',
    data: Object.assign({}, out, { id })
  };
}

function getHazardNextStatus(status) {
  const map = {
    hazard_reported: 'internal_review',
    internal_review: 'unicom_approval',
    unicom_approval: 'relocation_construction',
    relocation_construction: 'completion_review',
    completion_review: 'upload_drawing',
    upload_drawing: 'drawing_review',
    drawing_review: 'archived'
  };
  return map[status] || '';
}

function getHazardPrevStatus(status) {
  const map = {
    internal_review: 'hazard_reported',
    unicom_approval: 'internal_review',
    relocation_construction: 'unicom_approval',
    completion_review: 'relocation_construction',
    upload_drawing: 'completion_review',
    drawing_review: 'upload_drawing',
    archived: 'drawing_review'
  };
  return map[status] || '';
}

async function submitHazardAudit(data) {
  const id = data && data.id != null ? String(data.id) : '';
  const operatorUsername = data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  const opinion = data && data.opinion != null ? String(data.opinion).trim() : '';
  const dingTalkApprovalNo = data && data.dingTalkApprovalNo != null ? String(data.dingTalkApprovalNo).trim() : '';
  const mode = data && data.mode != null ? String(data.mode) : 'submit';
  const isRegisterReturnMode = mode === 'register_return';
  const nextReceiverUsername =
    data && data.nextReceiverUsername != null ? String(data.nextReceiverUsername) : '';
  const nextReceiverName = data && data.nextReceiverName != null ? String(data.nextReceiverName) : '';
  const projectName = data && data.projectName != null ? String(data.projectName).trim() : '';
  const relocationMetaInput =
    data && typeof data.relocationMeta === 'object' && data.relocationMeta
      ? data.relocationMeta
      : null;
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
      message: '缺少操作人',
      data: null
    };
  }
  const roles = await getUserRolesByUsername(operatorUsername);
  const isDevLike = roles.includes('developer') || roles.includes('admin_3') || roles.includes('manger') || roles.includes('admin_2');
  const isRegisterMode = mode === 'register';
  if (isRegisterMode) {
    if (!(roles.includes('recorder') || isDevLike)) {
      return {
        code: 403,
        message: '仅记录人员或开发人员可执行登记审批',
        data: null
      };
    }
  } else if (isRegisterReturnMode) {
    if (!(roles.includes('recorder') || isDevLike)) {
      return {
        code: 403,
        message: '仅记录人员或开发人员可执行驳回操作',
        data: null
      };
    }
  } else if (!(roles.includes('auditor') || isDevLike)) {
    return {
      code: 403,
      message: '仅审核人员可执行该操作',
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
  const currentStatus = normalizeRelocationWorkflowStatus(doc && doc.status != null ? String(doc.status) : 'hazard_reported', doc);
  const currentWorkerUsername =
    doc && doc.currentProcessorUsername != null
      ? String(doc.currentProcessorUsername)
      : doc && doc.workerUsername != null
      ? String(doc.workerUsername)
      : '';
  if (
    currentWorkerUsername &&
    currentWorkerUsername !== operatorUsername &&
    !isDevLike
  ) {
    return {
      code: 403,
      message: '仅当前处理人可操作',
      data: null
    };
  }
  const now = Date.now();
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const dateStr = y + '-' + m + '-' + day;
  const step = normalizeStepData(doc && doc.step ? doc.step : null, doc);
  const operatorDisplayName = await getUserDisplayName(operatorUsername, operatorUsername);
  const updateData = {
    updatedAt: now,
    updateDate: dateStr
  };
  if (projectName) {
    updateData.projectName = projectName;
  }
  if (relocationMetaInput) {
    updateData.relocationMeta = {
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
    };
  }
  if (Array.isArray(attachmentsInput)) {
    const attachments = [];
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
    updateData.attachments = attachments;
    if (isRegisterMode) {
      const existingAttachments = Array.isArray(doc && doc.attachments) ? doc.attachments : [];
      const existingMap = {};
      existingAttachments.forEach((it) => {
        const fid = it && it.fileID != null ? String(it.fileID) : '';
        if (!fid) return;
        existingMap[fid] = true;
      });
      const registerAttachments = [];
      attachments.forEach((it) => {
        const fid = it && it.fileID != null ? String(it.fileID) : '';
        if (!fid || existingMap[fid]) return;
        registerAttachments.push({
          fileID: fid,
          filename: it && it.filename != null ? String(it.filename) : '',
          cloudPath: it && it.cloudPath != null ? String(it.cloudPath) : ''
        });
      });
      updateData.registerAttachments = registerAttachments;
    }
  }
  if (mode === 'return' || isRegisterReturnMode) {
    if (isRegisterReturnMode && currentStatus !== 'unicom_approval') {
      return {
        code: 400,
        message: '当前状态不支持登记审批驳回',
        data: null
      };
    }
    const prevStatus = getHazardPrevStatus(currentStatus);
    if (!prevStatus) {
      return {
        code: 400,
        message: '当前状态不支持退回',
        data: null
      };
    }
    const fallback = buildProcessorByStatus(doc, prevStatus);
    const fallbackUsername = fallback.username || (doc && doc.creatorUsername != null ? String(doc.creatorUsername) : '');
    const fallbackName = fallback.name || fallbackUsername;
    updateData.status = prevStatus;
    updateData.currentProcessorUsername = fallbackUsername;
    updateData.currentProcessorName = fallbackName || fallbackUsername || '-';
    updateData.currentProcessorRole = getStatusHandlerRole(prevStatus);
    updateData.auditOpinion = opinion;
    if (isRegisterReturnMode) {
      step.step2 = {
        username: operatorUsername,
        name: operatorDisplayName,
        opinion,
        dingTalkApprovalNo,
        time: now
      };
    }
  } else {
    let nextStatus = '';
    let requiredReceiverRoles = ['recorder'];
    let requiredReceiverLabel = '录入人员';
    if (isRegisterMode) {
      if (currentStatus !== 'unicom_approval') {
        return {
          code: 400,
          message: '当前状态不支持登记审批提交',
          data: null
        };
      }
      nextStatus = 'relocation_construction';
      requiredReceiverRoles = ['worker'];
      requiredReceiverLabel = '施工人员';
    } else {
      nextStatus = getHazardNextStatus(currentStatus);
    }
    if (!nextStatus) {
      return {
        code: 400,
        message: '当前状态不支持提交',
        data: null
      };
    }
    if (!nextReceiverUsername) {
      return {
        code: 400,
        message: '请选择提交人',
        data: null
      };
    }
    const nextUserRes = await usersCollection.where({ username: nextReceiverUsername, status: 'active' }).limit(1).get();
    const nextUser = nextUserRes && Array.isArray(nextUserRes.data) ? nextUserRes.data[0] : null;
    if (!nextUser) {
      return {
        code: 400,
        message: '提交人不存在',
        data: null
      };
    }
    const nextRoles = [];
    if (Array.isArray(nextUser.roles)) {
      nextUser.roles.forEach((it) => {
        const r = normalizeRole(it);
        if (r && nextRoles.indexOf(r) < 0) nextRoles.push(r);
      });
    }
    if (nextUser && nextUser.role != null) {
      const r = normalizeRole(nextUser.role);
      if (r && nextRoles.indexOf(r) < 0) nextRoles.push(r);
    }
    const roleOk = requiredReceiverRoles.some((role) => nextRoles.includes(role));
    if (!roleOk) {
      return {
        code: 400,
        message: '提交人必须是' + requiredReceiverLabel,
        data: null
      };
    }
    if (isRegisterMode) {
      const nextDepartments = normalizeDepartmentList(
        nextUser && nextUser.departments != null ? nextUser.departments : null,
        nextUser && nextUser.department != null ? String(nextUser.department) : ''
      );
      if (!nextDepartments.includes('维护部')) {
        return {
          code: 400,
          message: '施工人员必须属于维护部',
          data: null
        };
      }
    }
    updateData.status = nextStatus;
    if (nextStatus === 'unicom_approval') {
      step.step1 = {
        username: operatorUsername,
        name: operatorDisplayName,
        opinion,
        time: now
      };
    } else if (nextStatus === 'relocation_construction') {
      step.step2 = {
        username: operatorUsername,
        name: operatorDisplayName,
        opinion,
        dingTalkApprovalNo,
        time: now
      };
    }
    updateData.currentProcessorUsername = nextReceiverUsername;
    updateData.currentProcessorName =
      nextReceiverName || (nextUser && nextUser.name ? String(nextUser.name) : nextReceiverUsername);
    updateData.currentProcessorRole = getStatusHandlerRole(nextStatus);
    if (nextStatus === 'relocation_construction') {
      updateData.workerUsername = nextReceiverUsername;
      updateData.workerName =
        nextReceiverName || (nextUser && nextUser.name ? String(nextUser.name) : nextReceiverUsername);
    }
    updateData.auditOpinion = opinion;
  }
  updateData.step = step;
  await collection.doc(id).update(Object.assign({}, updateData, getOrderRemovedFieldCleanup()));
  try {
    if (
      mode !== 'return' &&
      !isRegisterMode &&
      currentStatus === 'internal_review' &&
      updateData.currentProcessorUsername
    ) {
      const receiverUsername = String(updateData.currentProcessorUsername).trim();
      if (receiverUsername) {
        const displayName = projectName || (doc && doc.projectName ? String(doc.projectName) : '');
        const title = '【内部审核通过】工单通知';
        const content = displayName
          ? '隐患工单“' + displayName + '”内部审核已通过，请及时处理。'
          : '有一条隐患工单内部审核已通过，请及时处理。';
        await sendPushToUser(receiverUsername, title, content, {
          type: 'work-order',
          orderId: id,
          module: 'relocation',
          action: 'view'
        });
      }
    } else if (mode !== 'return' && isRegisterMode && updateData.currentProcessorUsername) {
      const receiverUsername = String(updateData.currentProcessorUsername).trim();
      if (receiverUsername) {
        const displayName = projectName || (doc && doc.projectName ? String(doc.projectName) : '');
        const title = '【新工单】施工通知';
        const content = displayName
          ? '您有一条新的隐患工单“' + displayName + '”，请尽快处理。'
          : '您有一条新的隐患工单，请尽快处理。';
        await sendPushToUser(receiverUsername, title, content, {
          type: 'work-order',
          orderId: id,
          module: 'relocation',
          action: 'view'
        });
      }
    }
  } catch (e) {}
  return {
    code: 200,
    message: '操作成功',
    data: {
      id,
      status: updateData.status,
      workerUsername: updateData.workerUsername || (doc && doc.workerUsername ? String(doc.workerUsername) : ''),
      workerName: updateData.workerName || (doc && doc.workerName ? String(doc.workerName) : ''),
      currentProcessorUsername: updateData.currentProcessorUsername || '',
      currentProcessorName: updateData.currentProcessorName || '',
      auditOpinion: updateData.auditOpinion || ''
    }
  };
}

function validateFinishAttachmentName(name, fileType, cloudPath, fileID) {
  const n = String(name || '').toLowerCase();
  const t = String(fileType || '').toLowerCase();
  const p = String(cloudPath || '').toLowerCase();
  const fid = String(fileID || '').trim();
  const normalizePath = (v) => String(v || '').split('#')[0].split('?')[0];
  const n0 = normalizePath(n);
  const p0 = normalizePath(p);
  const nHasExt = /\.[a-z0-9]{2,6}$/i.test(n0);
  const pHasExt = /\.[a-z0-9]{2,6}$/i.test(p0);
  const allowed = [
    '.xls',
    '.xlsx',
    '.csv',
    '.doc',
    '.docx',
    '.pdf',
    '.zip',
    '.rar',
    '.7z',
    '.jpg',
    '.jpeg',
    '.png',
    '.bmp',
    '.gif',
    '.webp',
    '.heic',
    '.heif',
    '.dwg'
  ];
  for (let i = 0; i < allowed.length; i++) {
    const ext = allowed[i];
    if ((n0 && n0.endsWith(ext)) || (p0 && p0.endsWith(ext))) return true;
  }
  if (t.indexOf('image/') === 0 || t === 'image') return true;
  if (fid && !n && !p) return true;
  if (fid && !nHasExt && !pHasExt && !t) return true;
  return false;
}

async function submitFinish(data) {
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
  if (!(roles.includes('worker') || roles.includes('developer') || roles.includes('admin_3') || roles.includes('manger') || roles.includes('admin_2'))) {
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
  const status = normalizeRelocationWorkflowStatus(doc.status != null ? String(doc.status) : 'hazard_reported', doc);
  if (status !== 'relocation_construction') {
    return {
      code: 400,
      message: '仅迁改施工状态可以提交完工资料',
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
  const archiveDepartments = normalizeDepartmentList(
    archiveUser && archiveUser.departments != null ? archiveUser.departments : null,
    archiveUser && archiveUser.department != null ? String(archiveUser.department) : ''
  );
  if (!archiveDepartments.includes('维护部')) {
    return {
      code: 400,
      message: '审核人员必须属于维护部',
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
      const ftype = it.type != null ? String(it.type) : '';
      const size = Number(it && it.size ? it.size : 0);
      const category = it.category != null ? String(it.category) : '';
      if (!fid) continue;
      if (!validateFinishAttachmentName(fname, ftype, cpath, fid)) {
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
        type: ftype,
        size: isNaN(size) ? 0 : size,
        category
      });
    }
  }
  const now = Date.now();
  const step = normalizeStepData(doc && doc.step ? doc.step : null, doc);
  const archiveReviewerName = await getUserDisplayName(
    archiveUsername,
    archiveUser && archiveUser.name != null ? String(archiveUser.name) : archiveUsername
  );
  const operatorName =
    doc && doc.workerUsername != null && String(doc.workerUsername) === operatorUsername
      ? (doc.workerName != null ? String(doc.workerName) : operatorUsername)
      : operatorUsername;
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
    status: 'completion_review',
    archiverUsername: archiveUsername,
    archiverName: archiveReviewerName,
    archiveName: archiveNameInput,
    currentProcessorUsername: archiveUsername,
    currentProcessorName: archiveReviewerName,
    currentProcessorRole: 'achive',
    workTime: now,
    step: Object.assign({}, step, {
      step3: {
        username: operatorUsername,
        name: operatorName,
        remark,
        time: now
      }
    }),
    updatedAt: now,
    updateDate: dateStr,
    ...getOrderRemovedFieldCleanup()
  });
  return {
    code: 200,
    message: '完工资料已保存',
    data: {
      id,
      finishInfo,
      status: 'completion_review'
    }
  };
}

async function archiveOrder(data) {
  const id = data && data.id != null ? String(data.id) : '';
  const operatorUsername = data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  const remark = data && data.remark != null ? String(data.remark) : '';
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
  if (!(roles.includes('achive') || roles.includes('developer') || roles.includes('admin_3') || roles.includes('manger'))) {
    return {
      code: 403,
      message: '仅归档角色或经理、开发/管理员可以审核完工资料',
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
  const status = normalizeRelocationWorkflowStatus(doc.status != null ? String(doc.status) : 'hazard_reported', doc);
  if (status === 'archived') {
    return {
      code: 400,
      message: '工单已归档',
      data: null
    };
  }
  if (status !== 'completion_review') {
    return {
      code: 400,
      message: '仅完工审核状态可以提交审核结果',
      data: null
    };
  }
  const userRes = await usersCollection.where({ username: operatorUsername, status: 'active' }).get();
  const u = userRes.data && userRes.data[0];
  const archiverName = u && u.name ? String(u.name) : operatorUsername;
  const projectName = doc.projectName != null ? String(doc.projectName) : '';
  const archiveName =
    archiveNameInput ||
    (doc.archiveName != null ? String(doc.archiveName) : projectName ? projectName : '');
  const now = Date.now();
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const dateStr = y + '-' + m + '-' + day;
  const attachments = [];
  if (Array.isArray(attachmentsInput)) {
    for (let i = 0; i < attachmentsInput.length && attachments.length < 32; i++) {
      const it = attachmentsInput[i] || {};
      const fid = it.fileID != null ? String(it.fileID) : '';
      const fname = it.filename != null ? String(it.filename) : '';
      const cpath = it.cloudPath != null ? String(it.cloudPath) : '';
      const ftype = it.type != null ? String(it.type) : '';
      if (!fid) continue;
      if (!validateFinishAttachmentName(fname, ftype, cpath, fid)) {
        return {
          code: 400,
          message: '审核附件仅支持上传指定格式文件',
          data: null
        };
      }
      attachments.push({
        fileID: fid,
        filename: fname,
        cloudPath: cpath
      });
    }
  }
  const archiveReviewInfo = {
    remark,
    result: 'approved',
    attachments,
    operatorUsername,
    time: now
  };
  const step = normalizeStepData(doc && doc.step ? doc.step : null, doc);
  await collection.doc(id).update({
    status: 'upload_drawing',
    archiveName,
    archiveReviewInfo,
    step: Object.assign({}, step, {
      step4: {
        username: operatorUsername,
        name: archiverName,
        opinion: remark,
        time: now
      }
    }),
    currentProcessorUsername: doc && doc.workerUsername != null ? String(doc.workerUsername) : '',
    currentProcessorName:
      doc && doc.workerName != null
        ? String(doc.workerName)
        : doc && doc.workerUsername != null
        ? String(doc.workerUsername)
        : '',
    currentProcessorRole: 'worker',
    updatedAt: now,
    updateDate: dateStr,
    ...getOrderRemovedFieldCleanup()
  });
  return {
    code: 200,
    message: '完工审核通过，请上传图纸',
    data: {
      id,
      status: 'upload_drawing',
      archiveName,
      archiveReviewInfo
    }
  };
}

async function rejectArchive(data) {
  const id = data && data.id != null ? String(data.id) : '';
  const operatorUsername = data && data.operatorUsername != null ? String(data.operatorUsername) : '';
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
  const roles = await getUserRolesByUsername(operatorUsername);
  if (!(roles.includes('achive') || roles.includes('developer') || roles.includes('admin_3') || roles.includes('manger'))) {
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
  const status = normalizeRelocationWorkflowStatus(doc.status != null ? String(doc.status) : 'hazard_reported', doc);
  if (status !== 'completion_review') {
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
  const attachments = [];
  if (Array.isArray(attachmentsInput)) {
    for (let i = 0; i < attachmentsInput.length && attachments.length < 32; i++) {
      const it = attachmentsInput[i] || {};
      const fid = it.fileID != null ? String(it.fileID) : '';
      const fname = it.filename != null ? String(it.filename) : '';
      const cpath = it.cloudPath != null ? String(it.cloudPath) : '';
      const ftype = it.type != null ? String(it.type) : '';
      if (!fid) continue;
      if (!validateFinishAttachmentName(fname, ftype, cpath, fid)) {
        return {
          code: 400,
          message: '审核附件仅支持上传指定格式文件',
          data: null
        };
      }
      attachments.push({
        fileID: fid,
        filename: fname,
        cloudPath: cpath
      });
    }
  }
  const archiveReviewInfo = {
    remark,
    result: 'rejected',
    attachments,
    operatorUsername,
    time: now
  };
  const step = normalizeStepData(doc && doc.step ? doc.step : null, doc);
  const operatorName = await getUserDisplayName(operatorUsername, operatorUsername);
  await collection.doc(id).update({
    status: 'relocation_construction',
    archiveReviewInfo,
    step: Object.assign({}, step, {
      step4: {
        username: operatorUsername,
        name: operatorName,
        opinion: remark,
        time: now
      }
    }),
    currentProcessorUsername: doc && doc.workerUsername != null ? String(doc.workerUsername) : '',
    currentProcessorName:
      doc && doc.workerName != null
        ? String(doc.workerName)
        : doc && doc.workerUsername != null
        ? String(doc.workerUsername)
        : '',
    currentProcessorRole: 'worker',
    updatedAt: now,
    updateDate: dateStr,
    ...getOrderRemovedFieldCleanup()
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
      status: 'relocation_construction',
      archiveReviewInfo
    }
  };
}

async function submitDrawing(data) {
  const id = data && data.id != null ? String(data.id) : '';
  const operatorUsername = data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  const remark = data && data.remark != null ? String(data.remark) : '';
  const reviewerUsername = data && data.reviewerUsername != null ? String(data.reviewerUsername) : '';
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
  if (!(roles.includes('worker') || roles.includes('developer') || roles.includes('admin_3') || roles.includes('manger') || roles.includes('admin_2'))) {
    return {
      code: 403,
      message: '仅施工人员或经理、开发/管理员可以上传图纸',
      data: null
    };
  }
  if (!reviewerUsername) {
    return {
      code: 400,
      message: '请选择图纸审核人',
      data: null
    };
  }
  const reviewerRes = await usersCollection.where({ username: reviewerUsername, status: 'active' }).limit(1).get();
  const reviewer = reviewerRes && Array.isArray(reviewerRes.data) ? reviewerRes.data[0] : null;
  if (!reviewer) {
    return {
      code: 404,
      message: '图纸审核人不存在',
      data: null
    };
  }
  const reviewerRoles = await getUserRolesByUsername(reviewerUsername);
  if (!reviewerRoles.includes('achive')) {
    return {
      code: 400,
      message: '图纸审核人必须具备归档权限',
      data: null
    };
  }
  const reviewerDepartments = normalizeDepartmentList(
    reviewer && reviewer.departments != null ? reviewer.departments : null,
    reviewer && reviewer.department != null ? String(reviewer.department) : ''
  );
  if (!reviewerDepartments.includes('维护部')) {
    return {
      code: 400,
      message: '图纸审核人必须属于维护部',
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
  const status = normalizeRelocationWorkflowStatus(doc.status != null ? String(doc.status) : 'hazard_reported', doc);
  if (status !== 'upload_drawing') {
    return {
      code: 400,
      message: '仅上传图纸状态可以提交图纸资料',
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
      const ftype = it.type != null ? String(it.type) : '';
      const size = Number(it && it.size ? it.size : 0);
      const category = it.category != null ? String(it.category) : '';
      if (!fid) continue;
      if (!validateFinishAttachmentName(fname, ftype, cpath, fid)) {
        return {
          code: 400,
          message: '图纸资料仅支持上传指定格式文件',
          data: null
        };
      }
      attachments.push({
        fileID: fid,
        filename: fname,
        cloudPath: cpath,
        type: ftype,
        size: isNaN(size) ? 0 : size,
        category
      });
    }
  }
  const now = Date.now();
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const dateStr = y + '-' + m + '-' + day;
  const step = normalizeStepData(doc && doc.step ? doc.step : null, doc);
  const operatorName = await getUserDisplayName(
    operatorUsername,
    doc && doc.workerUsername != null && String(doc.workerUsername) === operatorUsername
      ? (doc.workerName != null ? String(doc.workerName) : operatorUsername)
      : operatorUsername
  );
  const reviewerName = await getUserDisplayName(
    reviewerUsername,
    reviewer && reviewer.name != null ? String(reviewer.name) : reviewerUsername
  );
  const drawingInfo = {
    remark,
    attachments,
    operatorUsername,
    operatorName,
    reviewerUsername,
    reviewerName,
    time: now
  };
  await collection.doc(id).update({
    status: 'drawing_review',
    drawingInfo,
    archiverUsername: reviewerUsername,
    archiverName: reviewerName,
    currentProcessorUsername: reviewerUsername,
    currentProcessorName: reviewerName,
    currentProcessorRole: 'achive',
    step: Object.assign({}, step, {
      step5: {
        username: operatorUsername,
        name: operatorName,
        remark,
        time: now
      }
    }),
    updatedAt: now,
    updateDate: dateStr,
    ...getOrderRemovedFieldCleanup()
  });
  return {
    code: 200,
    message: '图纸资料已提交审核',
    data: {
      id,
      status: 'drawing_review',
      drawingInfo
    }
  };
}

async function reviewDrawing(data) {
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
  if (!(roles.includes('achive') || roles.includes('developer') || roles.includes('admin_3') || roles.includes('manger'))) {
    return {
      code: 403,
      message: '仅归档角色或经理、开发/管理员可以审核图纸',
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
  const status = normalizeRelocationWorkflowStatus(doc.status != null ? String(doc.status) : 'hazard_reported', doc);
  if (status !== 'drawing_review') {
    return {
      code: 400,
      message: '仅图纸审核状态可以通过',
      data: null
    };
  }
  const now = Date.now();
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const dateStr = y + '-' + m + '-' + day;
  const operatorName = await getUserDisplayName(operatorUsername, operatorUsername);
  const drawingReviewInfo = {
    remark,
    result: 'approved',
    operatorUsername,
    operatorName,
    time: now
  };
  const step = normalizeStepData(doc && doc.step ? doc.step : null, doc);
  await collection.doc(id).update({
    status: 'archived',
    archiveTime: now,
    archiverUsername: operatorUsername,
    archiverName: operatorName,
    drawingReviewInfo,
    step: Object.assign({}, step, {
      step6: {
        username: operatorUsername,
        name: operatorName,
        opinion: remark,
        time: now
      }
    }),
    currentProcessorUsername: '',
    currentProcessorName: '',
    currentProcessorRole: '',
    updatedAt: now,
    updateDate: dateStr,
    ...getOrderRemovedFieldCleanup()
  });
  return {
    code: 200,
    message: '图纸审核通过，工单已归档',
    data: {
      id,
      status: 'archived',
      archiveTime: now,
      drawingReviewInfo
    }
  };
}

async function rejectDrawing(data) {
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
  if (!(roles.includes('achive') || roles.includes('developer') || roles.includes('admin_3') || roles.includes('manger'))) {
    return {
      code: 403,
      message: '仅归档角色或经理、开发/管理员可以驳回图纸',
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
  const status = normalizeRelocationWorkflowStatus(doc.status != null ? String(doc.status) : 'hazard_reported', doc);
  if (status !== 'drawing_review') {
    return {
      code: 400,
      message: '仅图纸审核状态可以驳回',
      data: null
    };
  }
  const now = Date.now();
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const dateStr = y + '-' + m + '-' + day;
  const operatorName = await getUserDisplayName(operatorUsername, operatorUsername);
  const drawingReviewInfo = {
    remark,
    result: 'rejected',
    operatorUsername,
    operatorName,
    time: now
  };
  const step = normalizeStepData(doc && doc.step ? doc.step : null, doc);
  await collection.doc(id).update({
    status: 'upload_drawing',
    drawingReviewInfo,
    step: Object.assign({}, step, {
      step6: {
        username: operatorUsername,
        name: operatorName,
        opinion: remark,
        time: now
      }
    }),
    currentProcessorUsername: doc && doc.workerUsername != null ? String(doc.workerUsername) : '',
    currentProcessorName:
      doc && doc.workerName != null
        ? String(doc.workerName)
        : doc && doc.workerUsername != null
        ? String(doc.workerUsername)
        : '',
    currentProcessorRole: 'worker',
    updatedAt: now,
    updateDate: dateStr,
    ...getOrderRemovedFieldCleanup()
  });
  return {
    code: 200,
    message: '图纸审核已驳回',
    data: {
      id,
      status: 'upload_drawing',
      drawingReviewInfo
    }
  };
}

async function applyPauseOrCancel(data) {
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
  if (!(roles.includes('worker') || roles.includes('developer') || roles.includes('admin_3'))) {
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
  const status = normalizeRelocationWorkflowStatus(doc.status != null ? String(doc.status) : 'hazard_reported', doc);
  if (status === 'archived' || status === 'cancelled') {
    return {
      code: 400,
      message: '当前状态不可申请暂停/取消',
      data: null
    };
  }
  const workerUsername = doc.workerUsername != null ? String(doc.workerUsername) : '';
  if (
    roles.includes('worker') &&
    workerUsername &&
    operatorUsername !== workerUsername &&
    !roles.includes('developer') &&
    !roles.includes('admin_3')
  ) {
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
  const isDeveloper = roles.includes('developer') || roles.includes('admin_3');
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
  const currentStatus = normalizeRelocationWorkflowStatus(doc.status != null ? String(doc.status) : 'hazard_reported', doc);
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
  const status = normalizeRelocationWorkflowStatus(doc.status != null ? String(doc.status) : 'hazard_reported', doc);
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
  const isDeveloper = roles.includes('developer') || roles.includes('admin_3');
  if (!creatorUsername || (creatorUsername !== operatorUsername && !isDeveloper)) {
    return {
      code: 403,
      message: '仅工单创建人或开发/管理员可以恢复工单',
      data: null
    };
  }
  const prevRaw = hasApprovedRequest && request && request.previousStatus != null ? String(request.previousStatus) : '';
  const prev = normalizeRelocationWorkflowStatus(prevRaw, doc);
  let nextStatus = prev || 'hazard_reported';
  if (allowRestoreCancelledWithoutRequest || nextStatus === 'paused' || nextStatus === 'cancelled') {
    nextStatus = 'hazard_reported';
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
  const isDeveloper = roles.includes('developer') || roles.includes('admin_3');
  if (!creatorUsername || (creatorUsername !== operatorUsername && !isDeveloper)) {
    return {
      code: 403,
      message: '仅工单创建人或开发/管理员可以转派施工人员',
      data: null
    };
  }
  const status = normalizeRelocationWorkflowStatus(doc.status != null ? String(doc.status) : 'hazard_reported', doc);
  const skipWork = !!doc.skipWork;
  if (skipWork) {
    return {
      code: 400,
      message: '当前工单无需施工，无需转派施工人员',
      data: null
    };
  }
  if (!(status === 'unicom_approval' || status === 'relocation_construction')) {
    return {
      code: 400,
      message: '仅联通审批或迁改施工阶段可以转派施工人员',
      data: null
    };
  }
  const now = Date.now();
  const updateData = {
    workerUsername,
    workerName,
    updatedAt: now
  };
  if (status === 'relocation_construction') {
    updateData.currentProcessorUsername = workerUsername;
    updateData.currentProcessorName = workerName || workerUsername;
    updateData.currentProcessorRole = 'worker';
  }
  await collection.doc(id).update(updateData);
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

async function advancedOperate(data) {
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
  const hasRollback = data && data.targetStatus != null;
  const hasRelocationMeta = data && data.relocationMeta && typeof data.relocationMeta === 'object';
  const hasHazardAttachments = Array.isArray(data && data.hazardAttachments ? data.hazardAttachments : null);
  const hasFinishRemark = data && data.finishRemark != null;
  const hasFinishAttachments = Array.isArray(data && data.finishAttachments ? data.finishAttachments : null);
  if (!(hasRollback || hasRelocationMeta || hasHazardAttachments || hasFinishRemark || hasFinishAttachments)) {
    return {
      code: 400,
      message: '缺少高级操作内容',
      data: null
    };
  }
  const roles = await getUserRolesByUsername(operatorUsername);
  const canOperate = roles.includes('developer') || roles.includes('admin_2') || roles.includes('admin_3');
  if (!canOperate) {
    return {
      code: 403,
      message: '仅开发人员可使用高级操作',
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
  const now = Date.now();
  const updateData = {
    updatedAt: now
  };
  const operationTexts = [];
  let nextStatus = normalizeRelocationWorkflowStatus(
    doc && doc.status != null ? String(doc.status) : 'hazard_reported',
    doc
  );
  if (hasRollback) {
    const targetRaw = data && data.targetStatus != null ? String(data.targetStatus) : '';
    const targetStatus = normalizeRelocationWorkflowStatus(targetRaw, doc);
    const allowedStatuses = [
      'hazard_reported',
      'internal_review',
      'unicom_approval',
      'relocation_construction',
      'completion_review',
      'upload_drawing',
      'drawing_review',
      'archived',
      'cancelled'
    ];
    if (!allowedStatuses.includes(targetStatus)) {
      return {
        code: 400,
        message: '目标阶段不支持回退',
        data: null
      };
    }
    nextStatus = targetStatus;
    updateData.status = targetStatus;
    const processor = resolveAdvancedProcessorByStatus(doc, targetStatus, operatorUsername);
    updateData.currentProcessorUsername = processor.username || '';
    updateData.currentProcessorName = processor.name || '-';
    updateData.currentProcessorRole = processor.role || '';
    if (targetStatus === 'archived') {
      if (!(doc && typeof doc.archiveTime === 'number' && doc.archiveTime > 0)) {
        updateData.archiveTime = now;
      }
      if (!(doc && doc.archiverUsername != null && String(doc.archiverUsername))) {
        updateData.archiverUsername = processor.username || operatorUsername;
      }
      if (!(doc && doc.archiverName != null && String(doc.archiverName))) {
        updateData.archiverName = processor.name || processor.username || operatorUsername;
      }
    } else if (targetStatus !== 'cancelled') {
      updateData.archiveTime = 0;
    }
    operationTexts.push('回退阶段:' + targetStatus);
  }
  if (hasRelocationMeta) {
    const relocationMetaInput = data && data.relocationMeta ? data.relocationMeta : {};
    updateData.relocationMeta = {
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
    };
    operationTexts.push('更新隐患概况');
  }
  if (hasHazardAttachments) {
    updateData.attachments = normalizeStoredAttachments(data.hazardAttachments, 32);
    operationTexts.push('更新隐患附件');
  }
  if (hasFinishRemark || hasFinishAttachments) {
    const sourceFinishInfo =
      doc && doc.finishInfo && typeof doc.finishInfo === 'object' && !Array.isArray(doc.finishInfo)
        ? doc.finishInfo
        : {};
    const finishInfo = Object.assign({}, sourceFinishInfo);
    if (hasFinishRemark) {
      finishInfo.remark = data && data.finishRemark != null ? String(data.finishRemark) : '';
    }
    if (hasFinishAttachments) {
      finishInfo.attachments = normalizeStoredAttachments(data.finishAttachments, 32);
    } else if (!Array.isArray(finishInfo.attachments)) {
      finishInfo.attachments = [];
    }
    if (!(typeof finishInfo.time === 'number' && finishInfo.time > 0)) {
      finishInfo.time = now;
    }
    if (!finishInfo.operatorUsername) {
      finishInfo.operatorUsername = operatorUsername;
    }
    updateData.finishInfo = finishInfo;
    operationTexts.push('更新施工记录');
  }
  const previousStatus = normalizeRelocationWorkflowStatus(
    doc && doc.status != null ? String(doc.status) : 'hazard_reported',
    doc
  );
  const auditTrail = Array.isArray(doc && doc.auditTrail) ? doc.auditTrail.slice(0) : [];
  auditTrail.push({
    action: 'advanced_operate',
    operatorUsername,
    fromStatus: previousStatus,
    toStatus: nextStatus,
    remark: operationTexts.join('；'),
    time: now
  });
  updateData.auditTrail = auditTrail.slice(-200);
  await collection.doc(id).update(updateData);
  if (hasRollback && nextStatus !== previousStatus) {
    await syncAcceptanceStatusByWorkOrderId(id, nextStatus, now);
  }
  return {
    code: 200,
    message: '高级操作成功',
    data: {
      id,
      status: hasRollback ? nextStatus : previousStatus
    }
  };
}

async function cancelOrderByCreator(data) {
  const id = data && data.id != null ? String(data.id) : '';
  const operatorUsername =
    data && data.operatorUsername != null ? String(data.operatorUsername) : '';
  const reasonInput = data && data.reason != null ? String(data.reason).trim() : '';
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
  const isDevLike =
    roles.includes('developer') || roles.includes('admin_3') || roles.includes('manger') || roles.includes('admin_2');
  const status = normalizeRelocationWorkflowStatus(doc.status != null ? String(doc.status) : 'hazard_reported', doc);
  const currentProcessorUsername =
    doc && doc.currentProcessorUsername != null ? String(doc.currentProcessorUsername) : '';
  const canCancelAsRecorder =
    roles.includes('recorder') &&
    status === 'unicom_approval' &&
    (!currentProcessorUsername || currentProcessorUsername === operatorUsername);
  if (!creatorUsername || (creatorUsername !== operatorUsername && !isDevLike && !canCancelAsRecorder)) {
    return {
      code: 403,
      message: '仅工单创建人、联通审批登记人员或开发/管理员可以撤销工单',
      data: null
    };
  }
  if (status === 'archived' || status === 'cancelled') {
    return {
      code: 400,
      message: '当前状态不可撤销工单',
      data: null
    };
  }
  let canCancel = false;
  if (status === 'hazard_reported' || status === 'internal_review' || status === 'unicom_approval') {
    canCancel = true;
  }
  if (!canCancel) {
    return {
      code: 400,
      message: '仅隐患上报、内部审核、联通审批阶段的工单可以撤销',
      data: null
    };
  }
  const now = Date.now();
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
  const cancelReason = reasonInput || (canCancelAsRecorder ? '登记人员取消工单' : '创建人撤销工单');
  const approvedRequest = {
    type: 'cancelled',
    reason: cancelReason,
    attachments,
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
  const isDeveloper = roles.includes('developer') || roles.includes('admin_3');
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
