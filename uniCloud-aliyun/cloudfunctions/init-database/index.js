'use strict';

const db = uniCloud.database();

exports.main = async (event, context) => {
  const { action } = event || {};
  try {
    if (action === 'clearOrders') {
      return await clearAllOrders(event);
    }

    const results = [];
    
    // 初始化用户集合
    const usersResult = await initializeUsers();
    results.push(usersResult);

    const seedUsersResult = await seedMiniUsers();
    results.push(seedUsersResult);
    
    // 初始化物料品类库
    const materialCategoryResult = await initializeMaterialCategory();
    results.push(materialCategoryResult);
    
    // 初始化库存集合
    const inventoryResult = await initializeInventory();
    results.push(inventoryResult);
    
    return {
      code: 200,
      message: '数据库初始化完成',
      data: results
    };
  } catch (error) {
    console.error('数据库初始化失败:', error);
    return {
      code: 500,
      message: '数据库初始化失败',
      error: error.message
    };
  }
};

async function clearAllOrders(event) {
  const { company, department, docTypes, operator } = event || {};
  const normalizeRole = (role) => {
    const r = String(role || '').toLowerCase();
    if (r === 'approver' || r === 'approve') return 'approve';
    if (r === 'manager' || r === 'manger') return 'manger';
    if (r === 'developer' || r === 'admin' || r === 'develop') return 'developer';
    return r;
  };

  if (!operator) {
    return { code: 400, message: '操作人不能为空' };
  }

  const usersCol = db.collection('users');
  const ures = await usersCol.where({ username: operator, status: 'active' }).get();
  const u = ures.data && ures.data[0];
  if (!u) return { code: 404, message: '操作人不存在' };
  const role = normalizeRole(u.role);
  if (role !== 'developer') {
    return { code: 403, message: '仅开发人员可执行清空单据' };
  }

  const inboundCol = db.collection('inbound_orders');
  const outboundCol = db.collection('outbound_orders');
  const borrowCol = db.collection('borrow_orders');

  const cmd = db.command;
  const where = {};
  if (company) where.company = company;
  if (department) where.department = department;

  let typeList = [];
  if (Array.isArray(docTypes)) {
    typeList = docTypes;
  } else if (docTypes) {
    typeList = [docTypes];
  }
  const normalizedTypes = typeList
    .map((t) => String(t || '').toLowerCase())
    .filter((t) => t === 'inbound' || t === 'outbound' || t === 'borrow');
  const useAll = normalizedTypes.length === 0;

  const collections = [];
  if (useAll || normalizedTypes.includes('inbound')) {
    collections.push({ col: inboundCol, name: 'inbound_orders' });
  }
  if (useAll || normalizedTypes.includes('outbound')) {
    collections.push({ col: outboundCol, name: 'outbound_orders' });
  }
  if (useAll || normalizedTypes.includes('borrow')) {
    collections.push({ col: borrowCol, name: 'borrow_orders' });
  }

  const results = [];

  for (const item of collections) {
    let deleted = 0;
    // 分批删除，避免一次性删除过多
    // 每批最多 500 条
    while (true) {
      const res = await item.col.where(where).limit(500).get();
      const list = res.data || [];
      if (!list.length) break;
      const ids = list.map(d => d._id).filter(Boolean);
      if (!ids.length) break;
      await item.col.where({ _id: cmd.in(ids) }).remove();
      deleted += ids.length;
      if (list.length < 500) break;
    }
    results.push({ collection: item.name, deleted });
  }

  return {
    code: 200,
    message: '单据清空完成',
    data: results
  };
}

// 初始化用户集合
async function initializeUsers() {
  try {
    const usersCollection = db.collection('users');
    const countResult = await usersCollection.count();
    
    if (countResult.total === 0) {
      const initialUsers = [
        {
          username: 'admin',
          password: '123456',
          name: '系统管理员',
          role: 'admin',
          department: '信息技术部',
          phone: '13800138000',
          email: 'admin@company.com',
          status: 'active',
          create_time: Date.now(),
          update_time: Date.now()
        },
        {
          username: 'manager',
          password: '123456',
          name: '仓库经理',
          role: 'manager',
          department: '仓储部',
          phone: '13800138001',
          email: 'manager@company.com',
          status: 'active',
          create_time: Date.now(),
          update_time: Date.now()
        },
        {
          username: 'operator',
          password: '123456',
          name: '仓库操作员',
          role: 'operator',
          department: '仓储部',
          phone: '13800138002',
          email: 'operator@company.com',
          status: 'active',
          create_time: Date.now(),
          update_time: Date.now()
        }
      ];
      
      await usersCollection.add(initialUsers);
      
      return {
        collection: 'users',
        message: '用户数据初始化成功',
        insertedCount: initialUsers.length
      };
    } else {
      return {
        collection: 'users',
        message: '用户数据已存在，无需初始化',
        existingCount: countResult.total
      };
    }
  } catch (error) {
    console.error('用户数据初始化失败:', error);
    return {
      collection: 'users',
      message: '用户数据初始化失败: ' + error.message
    };
  }
}

async function seedMiniUsers() {
  try {
    const col = db.collection('users');
    const now = Date.now();
    const list = [
      { user_id: 'MINI_001', username: '朱六六', name: '朱六六', password: '081900', role: 'developer', company: '江苏倚天', department: '工程部门' },
      { user_id: 'MINI_002', username: '入库测试号', name: '入库测试号', password: '123456', role: 'in_house', company: '江苏倚天', department: '工程部门' },
      { user_id: 'MINI_003', username: '出库测试号', name: '出库测试号', password: '123456', role: 'out_house', company: '江苏倚天', department: '维护部门' },
      { user_id: 'MINI_004', username: '库管测试号', name: '库管测试号', password: '123456', role: 'approve', company: '江苏倚天', department: '工程部门' },
      { user_id: 'MINI_005', username: '经理测试号', name: '经理测试号', password: '123456', role: 'manger', company: '江苏倚天', department: '工程部门' },
      { user_id: 'MINI_006', username: '领料测试号', name: '领料测试号', password: '123456', role: 'worker', company: '江苏倚天', department: '工程部门' }
    ];
    let created = 0, updated = 0;
    for (const u of list) {
      const exist = await col.where({ user_id: u.user_id }).get();
      if (exist.data && exist.data.length) {
        const id = exist.data[0]._id;
        await col.doc(id).update({
          username: u.username,
          name: u.name || u.username,
          role: u.role,
          company: u.company || '',
          department: u.department || '',
          password: u.password || '',
          status: 'active',
          update_time: now
        });
        updated++;
      } else {
        await col.add({
          user_id: u.user_id,
          username: u.username,
          name: u.name || u.username,
          role: u.role,
          company: u.company || '',
          department: u.department || '',
          password: u.password || '',
          status: 'active',
          create_time: now,
          update_time: now
        });
        created++;
      }
    }
    return { collection: 'users', message: 'MINI账号生成完成', created, updated, total: list.length };
  } catch (e) {
    return { collection: 'users', message: 'MINI账号生成失败: ' + e.message };
  }
}

// 初始化物料品类库
async function initializeMaterialCategory() {
  try {
    const materialCategoryCollection = db.collection('material_category');
    const countResult = await materialCategoryCollection.count();
    
    if (countResult.total === 0) {
      const initialMaterials = [
        {
          code: 'TXGD001',
          name: '通信光缆',
          category: '通信设备',
          subcategory: '光缆',
          specification: 'GYTA53-12B1',
          unit: '米',
          brand: '华为',
          model: 'GYTA53-12B1',
          description: '室外用单模光缆，12芯',
          status: 'active',
          create_time: Date.now(),
          update_time: Date.now()
        },
        {
          code: 'DLDL001',
          name: '电力电缆',
          category: '电力设备',
          subcategory: '电缆',
          specification: 'YJV22-3×120+1×70',
          unit: '米',
          brand: '远东',
          model: 'YJV22-3×120+1×70',
          description: '铜芯交联聚乙烯绝缘聚氯乙烯护套钢带铠装电力电缆',
          status: 'active',
          create_time: Date.now(),
          update_time: Date.now()
        },
        {
          code: 'WLSB001',
          name: '网络设备',
          category: '网络设备',
          subcategory: '交换机',
          specification: '24口千兆',
          unit: '台',
          brand: '华为',
          model: 'S5720-28P-LI-AC',
          description: '24个10/100/1000Base-T以太网端口',
          status: 'active',
          create_time: Date.now(),
          update_time: Date.now()
        }
      ];
      
      await materialCategoryCollection.add(initialMaterials);
      
      return {
        collection: 'material_category',
        message: '物料品类数据初始化成功',
        insertedCount: initialMaterials.length
      };
    } else {
      return {
        collection: 'material_category',
        message: '物料品类数据已存在，无需初始化',
        existingCount: countResult.total
      };
    }
  } catch (error) {
    console.error('物料品类数据初始化失败:', error);
    return {
      collection: 'material_category',
      message: '物料品类数据初始化失败: ' + error.message
    };
  }
}

// 初始化库存集合
async function initializeInventory() {
  try {
    const inventoryCollection = db.collection('inventory');
    const countResult = await inventoryCollection.count();
    
    if (countResult.total === 0) {
      const initialInventory = [
        {
          material_code: 'TXGD001',
          warehouse: '主仓库',
          location: 'A区-01',
          quantity: 1000,
          available_quantity: 1000,
          production_date: Date.now() - 30 * 24 * 60 * 60 * 1000, // 30天前
          expiry_date: Date.now() + 365 * 24 * 60 * 60 * 1000, // 1年后
          last_inbound_time: Date.now() - 7 * 24 * 60 * 60 * 1000, // 7天前
          last_outbound_time: null,
          min_stock_level: 100,
          max_stock_level: 2000,
          status: 'normal',
          create_time: Date.now(),
          update_time: Date.now()
        },
        {
          material_code: 'DLDL001',
          warehouse: '主仓库',
          location: 'B区-01',
          quantity: 500,
          available_quantity: 500,
          production_date: Date.now() - 15 * 24 * 60 * 60 * 1000, // 15天前
          expiry_date: Date.now() + 730 * 24 * 60 * 60 * 1000, // 2年后
          last_inbound_time: Date.now() - 3 * 24 * 60 * 60 * 1000, // 3天前
          last_outbound_time: null,
          min_stock_level: 50,
          max_stock_level: 1000,
          status: 'normal',
          create_time: Date.now(),
          update_time: Date.now()
        },
        {
          material_code: 'WLSB001',
          warehouse: '主仓库',
          location: 'C区-01',
          quantity: 20,
          available_quantity: 20,
          production_date: Date.now() - 10 * 24 * 60 * 60 * 1000, // 10天前
          expiry_date: Date.now() + 1095 * 24 * 60 * 60 * 1000, // 3年后
          last_inbound_time: Date.now() - 2 * 24 * 60 * 60 * 1000, // 2天前
          last_outbound_time: Date.now() - 1 * 24 * 60 * 60 * 1000, // 1天前
          min_stock_level: 5,
          max_stock_level: 50,
          status: 'normal',
          create_time: Date.now(),
          update_time: Date.now()
        }
      ];
      
      await inventoryCollection.add(initialInventory);
      
      return {
        collection: 'inventory',
        message: '库存数据初始化成功',
        insertedCount: initialInventory.length
      };
    } else {
      return {
        collection: 'inventory',
        message: '库存数据已存在，无需初始化',
        existingCount: countResult.total
      };
    }
  } catch (error) {
    console.error('库存数据初始化失败:', error);
    return {
      collection: 'inventory',
      message: '库存数据初始化失败: ' + error.message
    };
  }
}
