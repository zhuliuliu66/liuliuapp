'use strict';

const db = uniCloud.database();
const collection = db.collection('users');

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
  const r = String(role || '').toLowerCase();
  if (r === 'approver' || r === 'approve') return 'approve';
  if (r === 'manager' || r === 'manger') return 'manger';
  if (r === 'developer' || r === 'develop' || r === 'admin') return 'developer';
  if (r === 'in_house') return 'in_house';
  if (r === 'out_house') return 'out_house';
  if (r === 'worker') return 'worker';
  return r;
}

async function getUserList(data) {
  const { pageSize = 10, pageNum = 1, role, status, keyword, company } = data || {};
  
  let query = collection;
  
  // 添加筛选条件
  const where = {};
  if (role) {
    const nr = normalizeRole(role);
    if (nr === 'developer') {
      where.role = db.command.in(['developer', 'admin']);
    } else if (nr === 'approve') {
      where.role = db.command.in(['approve', 'approver']);
    } else {
      where.role = nr;
    }
  }
  if (status) {
    where.status = status;
  }
  if (company) {
    where.company = company;
  }
  if (keyword) {
    where.$or = [
      { username: new RegExp(keyword, 'i') },
      { name: new RegExp(keyword, 'i') },
      { department: new RegExp(keyword, 'i') }
    ];
  }
  
  if (Object.keys(where).length > 0) {
    query = query.where(where);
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
  const { user_id, username, name, role, company, department, departments, phone, email, password } = data || {};
  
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
  const nr = normalizeRole(role);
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
  const { role, company } = data || {};
  
  if (!role) {
    return {
      code: 400,
      message: '缺少角色参数',
      data: null
    };
  }
  const nr = normalizeRole(role);
  const where = { status: 'active' };
  if (company) where.company = company;
  if (nr === 'developer') {
    where.role = db.command.in(['developer', 'admin']);
  } else if (nr === 'approve') {
    where.role = db.command.in(['approve', 'approver']);
  } else {
    where.role = nr;
  }
  const result = await collection
    .where(where)
    .field({
      username: true,
      name: true,
      department: true,
      phone: true,
      email: true
    })
    .get();
  
  return {
    code: 200,
    message: '查询成功',
    data: result.data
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
      const { _id, user_id, name, role, company, department, departments, phone, email } = u2;
      const deptList = Array.isArray(departments) ? departments.filter(d => typeof d === 'string' && d.trim().length > 0) : [];
      const primaryDept = (department && String(department).trim().length > 0) ? String(department).trim() : (deptList[0] || '');
      return {
        code: 200,
        message: '登录成功',
        data: { _id, user_id, username, name, role, company, department: primaryDept, departments: deptList, phone, email }
      };
    }
    return { code: 404, message: '用户不存在' };
  }
  if (String(user.password || '') !== String(password)) {
    return { code: 401, message: '密码错误' };
  }
  const { _id, user_id, name, role, company, department, departments, phone, email } = user;
  const deptList = Array.isArray(departments) ? departments.filter(d => typeof d === 'string' && d.trim().length > 0) : [];
  const primaryDept = (department && String(department).trim().length > 0) ? String(department).trim() : (deptList[0] || '');
  return {
    code: 200,
    message: '登录成功',
    data: { _id, user_id, username, name, role, company, department: primaryDept, departments: deptList, phone, email }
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
