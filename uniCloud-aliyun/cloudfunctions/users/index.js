'use strict';

const db = uniCloud.database();
const collection = db.collection('users');
const messageCollection = db.collection('messages');
let uniPush = null;
const PUSH_TITLE_MAX_BYTES = 59;
const PUSH_CONTENT_MAX_BYTES = 499;
try {
  if (typeof uniCloud !== 'undefined' && uniCloud && typeof uniCloud.getPushManager === 'function') {
    uniPush = uniCloud.getPushManager({
      appId: '__UNI__773152B'
    });
  } else {
    console.error('users uniPush getPushManager not available');
  }
} catch (e) {
  uniPush = null;
  console.error('users uniPush init error', e);
}

function getUtf8ByteLength(value) {
  const text = value != null ? String(value) : '';
  return Buffer.byteLength(text, 'utf8');
}

function isHttpUrl(value) {
  const text = value != null ? String(value).trim() : '';
  if (!text) return false;
  return /^https?:\/\/\S+$/i.test(text);
}

exports.main = async (event, context) => {
  const { action, data } = event;
  try {
    switch (action) {
      case 'list':
        return await getUserList(data);
      case 'detail':
        return await getUserDetail(data);
      case 'add':
        return await addUser(data);
      case 'update':
        return await updateUser(data);
      case 'delete':
        return await deleteUser(data);
      case 'updateStatus':
        return await updateUserStatus(data);
      case 'getByRole':
        return await getUsersByRole(data);
      case 'login':
        return await login(data);
      case 'changePassword':
        return await changePassword(data);
      case 'seedMiniAccounts':
        return await seedMiniAccounts(data);
      case 'normalizeDepartment':
        return await normalizeDepartment(data);
      case 'getConsumptionSettings':
        return await getConsumptionSettings(data);
      case 'saveConsumptionSettings':
        return await saveConsumptionSettings(data);
      case 'updatePushClientId':
        return await updatePushClientId(data);
      case 'sendPushMessage':
        return await sendPushMessage(data);
      case 'listMessages':
        return await listMessages(data);
      case 'markMessageRead':
        return await markMessageRead(data);
      case 'deleteMessages':
        return await deleteMessages(data);
      case 'getUnreadMessageCount':
        return await getUnreadMessageCount(data);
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
};

// 获取用户列表
function normalizeRole(role) {
  const r = String(role || '').trim().toLowerCase();
  if (r === 'approver' || r === 'approve') return 'approve';
  if (r === 'manager' || r === 'manger') return 'manger';
  if (r === 'developer' || r === 'develop' || r === 'admin') return 'developer';
  if (r === 'report' || r === 'reporter') return 'reporter';
  if (r === 'audit' || r === 'auditor') return 'auditor';
  if (r === 'record' || r === 'recorder') return 'recorder';
  if (r === 'admin_3') return 'admin_3';
  if (r === 'admin_2') return 'admin_2';
  if (r === 'in_house') return 'in_house';
  if (r === 'out_house') return 'out_house';
  if (r === 'worker') return 'worker';
  if (r === 'debugger') return 'debugger';
  if (r === 'judge') return 'judge';
  if (r === 'achive' || r === 'archive') return 'achive';
  return r;
}

function collectNormalizedRoles(user) {
  const roles = [];
  if (user && Array.isArray(user.roles)) {
    user.roles.forEach((it) => {
      const nr = normalizeRole(it);
      if (nr && !roles.includes(nr)) {
        roles.push(nr);
      }
    });
  }
  if (user && user.role != null) {
    const nr = normalizeRole(user.role);
    if (nr && !roles.includes(nr)) {
      roles.push(nr);
    }
  }
  return roles;
}

async function getUserList(data) {
  const { pageSize = 10, pageNum = 1, role, status, keyword, company } = data || {};
  
  let query = collection;
  const cmd = db.command;
  const andConds = [];
  if (role) {
    const nr = normalizeRole(role);
    let values = [];
    if (nr === 'developer') {
      values = ['developer', 'admin'];
    } else if (nr === 'approve') {
      values = ['approve', 'approver'];
    } else if (nr === 'worker') {
      values = ['worker'];
    } else if (nr) {
      values = [nr];
    }
    if (values.length) {
      andConds.push(
        cmd.or([
          { role: cmd.in(values) },
          { roles: cmd.in(values) }
        ])
      );
    }
  }
  if (status) {
    andConds.push({ status });
  }
  if (company) {
    andConds.push({ company });
  }
  if (keyword) {
    andConds.push(
      cmd.or([
        { username: new RegExp(keyword, 'i') },
        { name: new RegExp(keyword, 'i') },
        { department: new RegExp(keyword, 'i') }
      ])
    );
  }
  if (andConds.length > 0) {
    query = query.where(cmd.and(andConds));
  }
  
  // 获取总数
  const countResult = await query.count();
  const total = countResult.total;
  
  // 分页查询
  const result = await query
    .skip((pageNum - 1) * pageSize)
    .limit(pageSize)
    .orderBy('create_time', 'desc')
    .get();
  
  return {
    code: 200,
    message: '查询成功',
    data: {
      list: result.data,
      total: total,
      pageNum: pageNum,
      pageSize: pageSize,
      totalPages: Math.ceil(total / pageSize)
    }
  };
}

// 获取用户详情
async function getUserDetail(data) {
  const { _id, username } = data;
  
  if (!_id && !username) {
    return {
      code: 400,
      message: '缺少用户ID或用户名参数',
      data: null
    };
  }
  
  let query;
  if (_id) {
    query = collection.doc(_id);
  } else {
    query = collection.where({ username: username });
  }
  
  const result = await query.get();
  
  if (result.data.length === 0) {
    return {
      code: 404,
      message: '用户不存在',
      data: null
    };
  }
  
  return {
    code: 200,
    message: '查询成功',
    data: result.data[0]
  };
}

// 添加用户
async function addUser(data) {
  const { user_id, username, name, role, company, department, departments, phone, email, password, roles } = data || {};
  
  // 验证必要字段
  if (!username || !role) {
    return {
      code: 400,
      message: '用户名和角色为必填项',
      data: null
    };
  }
  
  // 检查用户名是否已存在
  const existResult = await collection.where({ username: username }).get();
  if (existResult.data.length > 0) {
    return {
      code: 400,
      message: '用户名已存在',
      data: null
    };
  }
  
  let uid = user_id;
  if (!uid) {
    uid = await getNextMiniUserId();
  }
  const rolesRaw = Array.isArray(roles) ? roles : [];
  const roleList = rolesRaw
    .map(r => normalizeRole(r))
    .filter(r => r && typeof r === 'string');
  const singleRole = normalizeRole(role);
  if (singleRole && !roleList.includes(singleRole)) {
    roleList.unshift(singleRole);
  }
  const uniqueRoles = [];
  roleList.forEach(r => {
    if (!uniqueRoles.includes(r)) {
      uniqueRoles.push(r);
    }
  });
  const nr = uniqueRoles.length > 0 ? uniqueRoles[0] : singleRole;
  const now = Date.now();
  const deptStr = department ? String(department).trim() : '';
  let deptList = Array.isArray(departments) ? departments.filter(d => typeof d === 'string' && d.trim().length > 0) : [];
  if (!deptList.length && deptStr) {
    deptList = [deptStr];
  }
  const userData = {
    user_id: uid,
    username: username,
    name: name || username,
    role: nr,
    roles: uniqueRoles.length > 0 ? uniqueRoles : (nr ? [nr] : []),
    company: company || '',
    department: deptList.length > 0 ? deptList[0] : '',
    departments: deptList,
    phone: phone || '',
    email: email || '',
    password: password || '',
    status: 'active',
    create_time: now,
    update_time: now
  };
  
  const result = await collection.add(userData);
  
  return {
    code: 200,
    message: '用户添加成功',
    data: { id: result.id }
  };
}

// 更新用户
async function updateUser(data) {
  const { _id, ...updateData } = data;
  
  if (!_id) {
    return {
      code: 400,
      message: '缺少用户ID参数',
      data: null
    };
  }
  
  // 如果更新用户名，检查是否重复
  if (updateData.username) {
    const existResult = await collection.where({ 
      username: updateData.username,
      _id: db.command.neq(_id)
    }).get();
    
    if (existResult.data.length > 0) {
      return {
        code: 400,
        message: '用户名已存在',
        data: null
      };
    }
  }
  
  const hasDept = Object.prototype.hasOwnProperty.call(updateData, 'department');
  const hasDeptList = Object.prototype.hasOwnProperty.call(updateData, 'departments');
  const hasRoleSingle = Object.prototype.hasOwnProperty.call(updateData, 'role');
  const hasRolesList = Object.prototype.hasOwnProperty.call(updateData, 'roles');
  const finalData = { ...updateData };
  if (hasDeptList) {
    const list = Array.isArray(updateData.departments)
      ? updateData.departments.filter(d => typeof d === 'string' && d.trim().length > 0)
      : [];
    finalData.departments = list;
    if (list.length > 0 && !hasDept) {
      finalData.department = list[0];
    }
  } else if (hasDept) {
    const d = updateData.department ? String(updateData.department).trim() : '';
    finalData.department = d;
    finalData.departments = d ? [d] : [];
  }
  if (hasRoleSingle || hasRolesList) {
    const baseList = hasRolesList && Array.isArray(updateData.roles)
      ? updateData.roles
      : [];
    const normList = baseList
      .map(r => normalizeRole(r))
      .filter(r => r && typeof r === 'string');
    const single = hasRoleSingle ? normalizeRole(updateData.role) : '';
    if (single && !normList.includes(single)) {
      normList.unshift(single);
    }
    const uniqueRoles = [];
    normList.forEach(r => {
      if (!uniqueRoles.includes(r)) {
        uniqueRoles.push(r);
      }
    });
    const primary = uniqueRoles.length > 0 ? uniqueRoles[0] : single;
    if (primary) {
      finalData.role = primary;
    }
    finalData.roles = uniqueRoles;
  }
  
  finalData.update_time = Date.now();
  
  const result = await collection.doc(_id).update(finalData);
  
  return {
    code: 200,
    message: '用户更新成功',
    data: { updated: result.updated }
  };
}

// 删除用户
async function deleteUser(data) {
  const { _id } = data;
  
  if (!_id) {
    return {
      code: 400,
      message: '缺少用户ID参数',
      data: null
    };
  }
  
  const result = await collection.doc(_id).remove();
  
  return {
    code: 200,
    message: '用户删除成功',
    data: { deleted: result.deleted }
  };
}

// 更新用户状态
async function updateUserStatus(data) {
  const { _id, status } = data;
  
  if (!_id || !status) {
    return {
      code: 400,
      message: '缺少用户ID或状态参数',
      data: null
    };
  }
  
  const result = await collection.doc(_id).update({
    status: status,
    update_time: Date.now()
  });
  
  return {
    code: 200,
    message: '用户状态更新成功',
    data: { updated: result.updated }
  };
}

// 根据角色获取用户
async function getUsersByRole(data) {
  const { role, company, department } = data || {};
  
  if (!role) {
    return {
      code: 400,
      message: '缺少角色参数',
      data: null
    };
  }
  const nr = normalizeRole(role);
  const result = await collection
    .where({ status: 'active' })
    .field({
      username: true,
      name: true,
      company: true,
      department: true,
      departments: true,
      phone: true,
      email: true,
      role: true,
      roles: true
    })
    .get();
  const targetCompany = company != null ? String(company).trim() : '';
  const targetDepartment = department != null ? String(department).trim() : '';
  const list = (Array.isArray(result.data) ? result.data : []).filter((u) => {
    if (targetCompany) {
      const uc = u && u.company != null ? String(u.company).trim() : '';
      if (uc !== targetCompany) return false;
    }
    const roleList = collectNormalizedRoles(u);
    if (nr && !roleList.includes(nr)) return false;
    if (!nr && roleList.length === 0) return false;
    if (targetDepartment) {
      const deptList = [];
      const appendDepartment = (value) => {
        if (value == null) return;
        const text = String(value).trim();
        if (!text) return;
        text
          .split(/[，,、/;\s]+/)
          .map((it) => it.trim())
          .filter((it) => !!it)
          .forEach((it) => {
            if (!deptList.includes(it)) {
              deptList.push(it);
            }
          });
      };
      if (u && Array.isArray(u.departments)) {
        u.departments.forEach((it) => appendDepartment(it));
      } else {
        appendDepartment(u && u.departments != null ? u.departments : null);
      }
      appendDepartment(u && u.department != null ? u.department : null);
      if (!deptList.includes(targetDepartment)) return false;
    }
    return true;
  });
  
  return {
    code: 200,
    message: '查询成功',
    data: list
  };
}

async function login(data) {
  const { username, password } = data || {};
  if (!username || !password) {
    return { code: 400, message: '用户名或密码不能为空' };
  }
  const res = await collection.where({ username, status: 'active' }).get();
  const user = res.data && res.data[0];
  if (!user) {
    const cnt = await collection.count();
    if ((cnt && cnt.total === 0) || cnt.total === 0) {
      await seedMiniAccounts();
      const re = await collection.where({ username, status: 'active' }).get();
      const u2 = re.data && re.data[0];
      if (!u2) return { code: 404, message: '用户不存在' };
      if (String(u2.password || '') !== String(password)) {
        return { code: 401, message: '密码错误' };
      }
      const { _id, user_id, name, role, roles, company, department, departments, phone, email } = u2;
      const deptList = Array.isArray(departments) ? departments.filter(d => typeof d === 'string' && d.trim().length > 0) : [];
      const primaryDept = (department && String(department).trim().length > 0) ? String(department).trim() : (deptList[0] || '');
      const rolesListRaw = Array.isArray(roles) ? roles : [];
      const rolesList = rolesListRaw
        .map(r => (r != null ? String(r).trim() : ''))
        .filter(r => r.length > 0);
      if (role && !rolesList.includes(role)) {
        rolesList.unshift(role);
      }
      return {
        code: 200,
        message: '登录成功',
        data: { _id, user_id, username, name, role, roles: rolesList, company, department: primaryDept, departments: deptList, phone, email }
      };
    }
    return { code: 404, message: '用户不存在' };
  }
  if (String(user.password || '') !== String(password)) {
    return { code: 401, message: '密码错误' };
  }
  const { _id, user_id, name, role, roles, company, department, departments, phone, email } = user;
  const deptList = Array.isArray(departments) ? departments.filter(d => typeof d === 'string' && d.trim().length > 0) : [];
  const primaryDept = (department && String(department).trim().length > 0) ? String(department).trim() : (deptList[0] || '');
  const rolesListRaw = Array.isArray(roles) ? roles : [];
  const rolesList = rolesListRaw
    .map(r => (r != null ? String(r).trim() : ''))
    .filter(r => r.length > 0);
  if (role && !rolesList.includes(role)) {
    rolesList.unshift(role);
  }
  return {
    code: 200,
    message: '登录成功',
    data: { _id, user_id, username, name, role, roles: rolesList, company, department: primaryDept, departments: deptList, phone, email }
  };
}

async function changePassword(data) {
  const { username, oldPassword, newPassword } = data || {};
  if (!username || !oldPassword || !newPassword) {
    return { code: 400, message: '用户名、原密码、新密码均不能为空' };
  }
  const res = await collection.where({ username, status: 'active' }).get();
  const user = res.data && res.data[0];
  if (!user) return { code: 404, message: '用户不存在' };
  if (String(user.password || '') !== String(oldPassword)) {
    return { code: 401, message: '原密码不正确' };
  }
  const upd = await collection.doc(user._id).update({ password: String(newPassword), update_time: Date.now() });
  return { code: 200, message: '密码修改成功', data: { updated: upd.updated } };
}

async function updatePushClientId(data) {
  const payload = data || {};
  const username = payload && payload.username != null ? String(payload.username).trim() : '';
  const cid = payload && payload.pushClientId != null ? String(payload.pushClientId).trim() : '';
  const platform = payload && payload.platform != null ? String(payload.platform).trim() : '';
  if (!username) {
    return {
      code: 400,
      message: '缺少用户名参数',
      data: null
    };
  }
  const res = await collection.where({ username, status: 'active' }).limit(1).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '用户不存在',
      data: null
    };
  }
  const user = res.data[0];
  const id = user && user._id;
  if (!id) {
    return {
      code: 500,
      message: '用户数据异常',
      data: null
    };
  }
  const updateData = {
    update_time: Date.now(),
    pushClientId: cid
  };
  if (platform) {
    updateData.pushPlatform = platform;
  }
  const upd = await collection.doc(id).update(updateData);
  return {
    code: 200,
    message: '推送标识更新成功',
    data: { updated: upd.updated }
  };
}

async function sendPushMessage(data) {
  const payload = data || {};
  const titleRaw = payload && payload.title != null ? String(payload.title).trim() : '';
  const contentRaw = payload && payload.content != null ? String(payload.content).trim() : '';
  const linkRaw = payload && payload.link != null ? String(payload.link).trim() : '';
  const idsRaw = payload && payload.recipientIds;
  if (!titleRaw) {
    return {
      code: 400,
      message: '缺少推送标题',
      data: null
    };
  }
  if (!contentRaw) {
    return {
      code: 400,
      message: '缺少推送内容',
      data: null
    };
  }
  if (getUtf8ByteLength(titleRaw) > PUSH_TITLE_MAX_BYTES) {
    return {
      code: 400,
      message: '标题长度需小于60字节',
      data: null
    };
  }
  if (getUtf8ByteLength(contentRaw) > PUSH_CONTENT_MAX_BYTES) {
    return {
      code: 400,
      message: '内容长度需小于500字节',
      data: null
    };
  }
  const recipientIds = Array.isArray(idsRaw) ? idsRaw.filter(id => !!id) : [];
  if (!recipientIds.length) {
    return {
      code: 400,
      message: '请选择接收人',
      data: null
    };
  }
  if (!uniPush) {
    console.error('sendPushMessage skip: uniPush not initialized');
    return {
      code: 500,
      message: '推送服务未初始化，请联系管理员',
      data: null
    };
  }
  const cmd = db.command;
  const res = await collection.where({
    _id: cmd.in(recipientIds),
    status: 'active'
  }).get();
  const users = Array.isArray(res.data) ? res.data : [];
  if (!users.length) {
    return {
      code: 404,
      message: '未找到有效接收人',
      data: null
    };
  }
  let sent = 0;
  let skipped = 0;
  let failed = 0;
  const fallbackLink = !linkRaw && isHttpUrl(contentRaw) ? contentRaw : '';
  const finalLink = linkRaw || fallbackLink;
  const notificationContent = finalLink ? '点击查看详情' : contentRaw;
  const bodyPayload = {};
  if (finalLink) {
    bodyPayload.type = 'url';
    bodyPayload.url = finalLink;
  } else {
    bodyPayload.type = 'custom';
  }
  for (const u of users) {
    try {
      if (!u) {
        skipped++;
        continue;
      }
      const cid = u && u.pushClientId != null ? String(u.pushClientId).trim() : '';
      if (!cid) {
        skipped++;
        continue;
      }
      const now = Date.now();
      try {
        await messageCollection.add({
          username: u && u.username ? String(u.username) : '',
          name: u && u.name ? String(u.name) : '',
          title: titleRaw,
          content: contentRaw,
          type: finalLink ? 'custom_url' : 'custom',
          source: 'users.sendPushMessage',
          link: finalLink,
          payload: bodyPayload,
          status: 'unread',
          create_time: now
        });
      } catch (e) {
      }
      const body = {
        push_clientid: cid,
        force_notification: true,
        title: titleRaw,
        content: notificationContent,
        payload: bodyPayload
      };
      await uniPush.sendMessage(body);
      sent++;
    } catch (e) {
      console.error('sendPushMessage uniPush error for user', {
        id: u && u._id,
        username: u && u.username,
        error: String(e && e.message ? e.message : e)
      });
      failed++;
    }
  }
  return {
    code: 200,
    message: '发送完成',
    data: {
      total: users.length,
      sent,
      skipped,
      failed
    }
  };
}

async function listMessages(data) {
  const payload = data || {};
  const username = payload && payload.username != null ? String(payload.username).trim() : '';
  const pageNumRaw = payload && payload.pageNum != null ? payload.pageNum : 1;
  const pageSizeRaw = payload && payload.pageSize != null ? payload.pageSize : 50;
  const status = payload && payload.status != null ? String(payload.status).trim() : '';
  const pageNum = Number(pageNumRaw) > 0 ? Number(pageNumRaw) : 1;
  const pageSize = Number(pageSizeRaw) > 0 ? Number(pageSizeRaw) : 50;
  if (!username) {
    return {
      code: 400,
      message: '缺少用户名参数',
      data: null
    };
  }
  let query = messageCollection.where({ username });
  if (status === 'read' || status === 'unread') {
    query = messageCollection.where({ username, status });
  }
  const countRes = await query.count();
  const total = countRes && typeof countRes.total === 'number' ? countRes.total : 0;
  const res = await query
    .orderBy('create_time', 'desc')
    .skip((pageNum - 1) * pageSize)
    .limit(pageSize)
    .get();
  const list = Array.isArray(res.data) ? res.data : [];
  return {
    code: 200,
    message: '获取消息列表成功',
    data: {
      list,
      total,
      pageNum,
      pageSize
    }
  };
}

async function getUnreadMessageCount(data) {
  const payload = data || {};
  const username = payload && payload.username != null ? String(payload.username).trim() : '';
  if (!username) {
    return {
      code: 200,
      message: 'ok',
      data: {
        count: 0
      }
    };
  }
  const res = await messageCollection.where({
    username,
    status: 'unread'
  }).count();
  const count = res && typeof res.total === 'number' ? res.total : 0;
  return {
    code: 200,
    message: 'ok',
    data: {
      count
    }
  };
}

async function markMessageRead(data) {
  const payload = data || {};
  const id = payload && payload.id != null ? String(payload.id).trim() : '';
  const username = payload && payload.username != null ? String(payload.username).trim() : '';
  if (!id || !username) {
    return {
      code: 400,
      message: '缺少必要参数',
      data: null
    };
  }
  const res = await messageCollection.where({ _id: id, username }).limit(1).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '消息不存在',
      data: null
    };
  }
  const upd = await messageCollection.doc(id).update({
    status: 'read'
  });
  return {
    code: 200,
    message: '标记已读成功',
    data: {
      updated: upd && typeof upd.updated === 'number' ? upd.updated : 0
    }
  };
}

async function deleteMessages(data) {
  const payload = data || {};
  const username = payload && payload.username != null ? String(payload.username).trim() : '';
  const idsRaw = payload && payload.ids;
  const ids = Array.isArray(idsRaw) ? idsRaw.filter(id => !!id).map(id => String(id).trim()).filter(id => id.length > 0) : [];
  if (!username || !ids.length) {
    return {
      code: 400,
      message: '缺少必要参数',
      data: null
    };
  }
  const cmd = db.command;
  const res = await messageCollection.where({
    _id: cmd.in(ids),
    username
  }).remove();
  const deleted = res && typeof res.deleted === 'number' ? res.deleted : 0;
  return {
    code: 200,
    message: '删除成功',
    data: {
      deleted
    }
  };
}

async function getNextMiniUserId() {
  const res = await collection.where({ user_id: new RegExp('^MINI_\\d{3}$') }).orderBy('user_id', 'desc').limit(1).get();
  const last = res.data && res.data[0];
  if (!last) return 'MINI_001';
  const num = parseInt(String(last.user_id).slice(5), 10);
  const next = isNaN(num) ? 1 : (num + 1);
  return 'MINI_' + String(next).padStart(3, '0');
}

async function seedMiniAccounts() {
  const now = Date.now();
  const list = [
    { user_id: 'MINI_001', username: '朱六六', name: '朱六六', password: '081900', role: 'developer', company: '江苏倚天', department: '工程部' },
    { user_id: 'MINI_002', username: '入库测试号', name: '入库测试号', password: '123456', role: 'in_house', company: '江苏倚天', department: '工程部' },
    { user_id: 'MINI_003', username: '出库测试号', name: '出库测试号', password: '123456', role: 'out_house', company: '江苏倚天', department: '工程部' },
    { user_id: 'MINI_004', username: '库管测试号', name: '库管测试号', password: '123456', role: 'approve', company: '江苏倚天', department: '工程部' },
    { user_id: 'MINI_005', username: '经理测试号', name: '经理测试号', password: '123456', role: 'manger', company: '江苏倚天', department: '工程部' },
    { user_id: 'MINI_006', username: '领料测试号', name: '领料测试号', password: '123456', role: 'worker', company: '江苏倚天', department: '工程部' }
  ];
  let created = 0, updated = 0;
  for (const u of list) {
    const nr = normalizeRole(u.role);
    const exist = await collection.where({ user_id: u.user_id }).get();
    if (exist.data && exist.data.length) {
      const id = exist.data[0]._id;
      await collection.doc(id).update({
        username: u.username,
        name: u.name || u.username,
        role: nr,
        roles: [nr],
        company: u.company || '',
        department: u.department || '',
        departments: u.department ? [u.department] : [],
        password: u.password || '',
        status: 'active',
        update_time: now
      });
      updated++;
    } else {
      await collection.add({
        user_id: u.user_id,
        username: u.username,
        name: u.name || u.username,
        role: nr,
        roles: [nr],
        company: u.company || '',
        department: u.department || '',
        departments: u.department ? [u.department] : [],
        password: u.password || '',
        status: 'active',
        create_time: now,
        update_time: now
      });
      created++;
    }
  }
  return { code: 200, message: '账号生成完成', data: { created, updated, total: list.length } };
}

async function normalizeDepartment(data) {
  const target = data && data.target ? String(data.target).trim() : '工程部';
  const dept = target || '工程部';
  const cmd = db.command;
  const res = await collection.where({ department: cmd.neq(dept) }).update({
    department: dept,
    departments: [dept],
    update_time: Date.now()
  });
  const updated = res && typeof res.updated === 'number' ? res.updated : 0;
  return {
    code: 200,
    message: '部门字段已统一为 ' + dept,
    data: { updated }
  };
}

async function getConsumptionSettings(data) {
  const payload = data || {};
  const username = payload && payload.username != null ? String(payload.username).trim() : '';
  if (!username) {
    return {
      code: 400,
      message: '缺少用户名参数',
      data: null
    };
  }
  const res = await collection.where({ username, status: 'active' }).limit(1).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '用户不存在',
      data: null
    };
  }
  const user = res.data[0] || {};
  const baseRaw = user.consumption_ongoing_base;
  let ongoingBase = null;
  if (baseRaw !== null && baseRaw !== undefined && baseRaw !== '') {
    const num = typeof baseRaw === 'number' ? baseRaw : Number(baseRaw);
    if (!isNaN(num) && num >= 0) {
      ongoingBase = num;
    }
  }
  const overridesRaw = user.consumption_line_ongoing_overrides;
  let lineOverrides = {};
  if (overridesRaw && typeof overridesRaw === 'object') {
    lineOverrides = overridesRaw;
  }
  const projectsRaw = user.consumption_ongoing_projects;
  let ongoingProjects = {};
  if (projectsRaw && typeof projectsRaw === 'object') {
    ongoingProjects = projectsRaw;
  }
  lineOverrides = await mergeOngoingOverridesWithProjects(lineOverrides, ongoingProjects);
  return {
    code: 200,
    message: '获取预估在建配置成功',
    data: {
      ongoingBase,
      lineOverrides,
      ongoingProjects
    }
  };
}

async function saveConsumptionSettings(data) {
  const payload = data || {};
  const username = payload && payload.username != null ? String(payload.username).trim() : '';
  if (!username) {
    return {
      code: 400,
      message: '缺少用户名参数',
      data: null
    };
  }
  const res = await collection.where({ username, status: 'active' }).limit(1).get();
  if (!res.data || res.data.length === 0) {
    return {
      code: 404,
      message: '用户不存在',
      data: null
    };
  }
  const user = res.data[0];
  const id = user && user._id;
  if (!id) {
    return {
      code: 500,
      message: '用户数据异常',
      data: null
    };
  }
  const updateData = {
    update_time: Date.now()
  };
  if (Object.prototype.hasOwnProperty.call(payload, 'ongoingBase')) {
    const raw = payload.ongoingBase;
    let num = null;
    if (raw !== null && raw !== undefined && raw !== '') {
      num = typeof raw === 'number' ? raw : Number(raw);
      if (isNaN(num) || num < 0) {
        return {
          code: 400,
          message: '预估在建数量必须为非负数字',
          data: null
        };
      }
    }
    updateData.consumption_ongoing_base = num !== null ? num : 0;
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'lineOverrides')) {
    const overrides = payload.lineOverrides;
    if (overrides && typeof overrides === 'object') {
      updateData.consumption_line_ongoing_overrides = overrides;
    } else {
      updateData.consumption_line_ongoing_overrides = {};
    }
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'ongoingProjects')) {
    const projects = payload.ongoingProjects;
    if (projects && typeof projects === 'object') {
      updateData.consumption_ongoing_projects = projects;
    } else {
      updateData.consumption_ongoing_projects = {};
    }
  }
  const upd = await collection.doc(id).update(updateData);
  const updated = upd && typeof upd.updated === 'number' ? upd.updated : 0;
  return {
    code: 200,
    message: '预估在建配置已保存',
    data: { updated }
  };
}

async function mergeOngoingOverridesWithProjects(lineOverrides, ongoingProjects) {
  const result = (lineOverrides && typeof lineOverrides === 'object') ? { ...lineOverrides } : {};
  if (!ongoingProjects || typeof ongoingProjects !== 'object') {
    return result;
  }
  const keys = Object.keys(ongoingProjects);
  if (!keys.length) {
    return result;
  }
  const cmd = db.command;
  for (const key of keys) {
    const ids = ongoingProjects[key];
    if (!Array.isArray(ids) || !ids.length) {
      continue;
    }
    const targets = [];
    ids.forEach(id => {
      if (typeof id !== 'string') {
        return;
      }
      const parts = id.split('|');
      if (!parts || parts.length < 4) {
        return;
      }
      const pn = String(parts[0] || '').trim();
      const code = String(parts[1] || '').trim();
      const sp = String(parts[2] || '').trim();
      const unit = String(parts[3] || '').trim();
      if (!pn || !code) {
        return;
      }
      targets.push({
        projectName: pn,
        materialCode: code,
        specification: sp,
        unit
      });
    });
    if (!targets.length) {
      continue;
    }
    let rows = [];
    try {
      const orConditions = targets.map(t => ({
        projectName: t.projectName,
        materialCode: t.materialCode,
        specification: t.specification,
        unit: t.unit,
        quantity: cmd.gt(0)
      }));
      const res = await db.collection('project_materials').where(cmd.or(orConditions)).get();
      rows = Array.isArray(res.data) ? res.data : [];
    } catch (e) {
      continue;
    }
    let sum = 0;
    rows.forEach(row => {
      let completedRaw = null;
      if (row.completedQuantity !== undefined && row.completedQuantity !== null && row.completedQuantity !== '') {
        completedRaw = row.completedQuantity;
      } else if (row.completed_quantity !== undefined && row.completed_quantity !== null && row.completed_quantity !== '') {
        completedRaw = row.completed_quantity;
      }
      if (completedRaw !== null) {
        const completedNum = Number(completedRaw);
        if (!isNaN(completedNum) && completedNum > 0) {
          return;
        }
      }
      const qRaw = row.quantity != null ? row.quantity : 0;
      const qNum = Number(qRaw);
      if (!isNaN(qNum) && qNum > 0) {
        sum += qNum;
      }
    });
    result[key] = sum;
  }
  return result;
}
