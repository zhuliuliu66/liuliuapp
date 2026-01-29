'use strict';

const db = uniCloud.database();
const collection = db.collection('material_category');

exports.main = async (event, context) => {
	const { action, data, keyword, limit } = event;
	
	// 兼容两种数据格式：
	// 1. 新格式：{ action: 'search', keyword: 'xxx', limit: 10 }
	// 2. 旧格式：{ action: 'search', data: { keyword: 'xxx', limit: 10 } }
	const searchData = data || { keyword: keyword || '', limit: limit || 10 };
	
	try {
		// 验证数据库连接
		console.log('云函数开始执行:', {
			action: action,
			dataKeys: data ? Object.keys(data) : 'no data',
			searchDataKeys: searchData ? Object.keys(searchData) : 'no searchData',
			keyword: keyword,
			limit: limit,
			timestamp: new Date().toISOString()
		});
		
		// 测试数据库连接
		try {
			await db.collection('material_category').limit(1).get();
			console.log('数据库连接正常');
		} catch (dbError) {
			console.error('数据库连接失败:', dbError);
			return {
				code: 500,
				message: '数据库连接失败: ' + dbError.message
			};
		}
		switch (action) {
			case 'list':
				return await listMaterials(event);
			case 'search':
				return await searchMaterialByCode(searchData);
			case 'add':
				return await addMaterial(data);
			case 'update':
				return await updateMaterial(data);
			case 'delete':
				return await deleteMaterial(data);
			case 'batchAdd':
				return await batchAddMaterials(data);
			case 'batchDelete':
				return await batchDeleteMaterials(data);
			default:
				return {
					code: 400,
					message: '不支持的操作类型'
				};
		}
	} catch (error) {
		console.error('云函数执行错误:', {
			action: action,
			data: data,
			error: error.message,
			stack: error.stack,
			timestamp: new Date().toISOString()
		});
		return {
			code: 500,
			message: '服务器内部错误: ' + error.message,
			error: error.message,
			stack: error.stack
		};
	}
};

// 获取物料列表
async function listMaterials(event) {
	const { pageSize = 20, pageNum = 1, keyword = '' } = event;
	
	let query = collection;
	
	// 如果有关键词，进行模糊搜索
	if (keyword) {
		query = query.where(db.command.or([
			{ code: new RegExp(keyword, 'i') },
			{ name: new RegExp(keyword, 'i') },
			{ spec: new RegExp(keyword, 'i') }
		]));
	}
	
	// 分页查询
	const result = await query
		.orderBy('create_time', 'desc')
		.skip((pageNum - 1) * pageSize)
		.limit(pageSize)
		.get();
	
	// 获取总数
	const countResult = await query.count();
	
	return {
		code: 200,
		message: '获取成功',
		data: {
			list: result.data,
			total: countResult.total,
			pageNum,
			pageSize
		}
	};
}

// 根据物料编码模糊查询
async function searchMaterialByCode(data) {
	try {
		// 确保 data 不为空，并提供默认值
		const safeData = data || {};
		const { keyword = '', limit = 10 } = safeData;
		
		console.log('searchMaterialByCode 接收参数:', {
			originalData: data,
			safeData: safeData,
			keyword: keyword,
			limit: limit
		});
		
		if (!keyword.trim()) {
			return {
				code: 200,
				message: '查询成功',
				data: []
			};
		}
		
		// 使用正则表达式进行多字段模糊匹配
		const keywordRegex = new RegExp(keyword.trim(), 'i');
		const query = collection.where(db.command.or([
			{ code: keywordRegex },
			{ name: keywordRegex },
			{ spec: keywordRegex }
		]));
		
		const result = await query
			.orderBy('code', 'asc')
			.limit(limit)
			.get();
		
		console.log('物料搜索结果:', {
			keyword: keyword,
			count: result.data.length,
			results: result.data.map(item => ({ 
				code: item.code, 
				name: item.name, 
				spec: item.spec,
				unit: item.unit 
			}))
		});
		
		return {
			code: 200,
			message: '查询成功',
			data: result.data
		};
	} catch (error) {
		console.error('物料搜索失败:', error);
		return {
			code: 500,
			message: '查询失败: ' + error.message
		};
	}
}

// 添加物料
async function addMaterial(data) {
	const { code, name, spec, unit } = data;
	
	// 验证必填字段
	if (!code || !name || !unit) {
		return {
			code: 400,
			message: '物料编码、名称和单位不能为空'
		};
	}
	
	// 检查编码是否已存在
	const existResult = await collection.where({ code }).get();
	if (existResult.data.length > 0) {
		return {
			code: 400,
			message: '物料编码已存在'
		};
	}
	
	const now = Date.now();
	const result = await collection.add({
		code,
		name,
		spec: spec || '',
		unit,
		create_time: now,
		update_time: now
	});
	
	return {
		code: 0,
		message: '添加成功',
		data: { id: result.id }
	};
}

// 更新物料
async function updateMaterial(data) {
	const { id, code, name, spec, unit } = data;
	
	if (!id) {
		return {
			code: 400,
			message: '物料ID不能为空'
		};
	}
	
	// 如果更新编码，检查是否重复
	if (code) {
		const existResult = await collection.where({
			code,
			_id: db.command.neq(id)
		}).get();
		
		if (existResult.data.length > 0) {
			return {
				code: 400,
				message: '物料编码已存在'
			};
		}
	}
	
	const updateData = {
		update_time: Date.now()
	};
	
	if (code) updateData.code = code;
	if (name) updateData.name = name;
	if (spec !== undefined) updateData.spec = spec;
	if (unit) updateData.unit = unit;
	
	const result = await collection.doc(id).update(updateData);
	
	return {
		code: 0,
		message: '更新成功',
		data: { updated: result.updated }
	};
}

// 删除物料
async function deleteMaterial(data) {
	const { id } = data;
	
	if (!id) {
		return {
			code: 400,
			message: '物料ID不能为空'
		};
	}
	
	const result = await collection.doc(id).remove();
	
	return {
		code: 0,
		message: '删除成功',
		data: { deleted: result.deleted }
	};
}

// 批量添加物料
async function batchAddMaterials(data) {
    try {
        const safeData = data || {};
        console.log('batchAddMaterials 开始执行:', { data: safeData });
        
        const { materials } = safeData;
		
		if (!Array.isArray(materials) || materials.length === 0) {
			console.log('数据验证失败: 物料数据为空');
			return {
				code: 400,
				message: '物料数据不能为空'
			};
		}
		
		console.log('准备验证数据格式，物料数量:', materials.length);
		
		// 验证数据格式
		for (let i = 0; i < materials.length; i++) {
			const material = materials[i];
			if (!material.code || !material.name || !material.unit) {
				console.log(`数据验证失败: 第${i + 1}行数据不完整`, material);
				return {
					code: 400,
					message: `第${i + 1}行数据不完整：缺少编码、名称或单位`
				};
			}
		}
		
		console.log('数据格式验证通过，开始检查编码重复');
		
		// 检查编码重复
		const codes = materials.map(m => m.code);
		console.log('待检查的编码:', codes);
		
		const existResult = await collection.where({
			code: db.command.in(codes)
		}).get();
		
		console.log('编码重复检查结果:', existResult);
		
		if (existResult.data.length > 0) {
			const existCodes = existResult.data.map(item => item.code);
			console.log('发现重复编码:', existCodes);
			return {
				code: 400,
				message: `以下编码已存在：${existCodes.join(', ')}`
			};
		}
		
		console.log('编码重复检查通过，开始批量插入');
		
		// 批量插入
		const now = Date.now();
		const insertData = materials.map(material => ({
			...material,
			spec: material.spec || '',
			create_time: now,
			update_time: now
		}));
		
		console.log('准备插入的数据:', insertData);
		
        const result = await collection.add(insertData);
		
		console.log('批量插入成功:', result);
		
		return {
			code: 0,
			message: '批量添加成功',
			data: { 
				inserted: result.inserted,
				ids: result.ids 
			}
		};
    } catch (error) {
        console.error('batchAddMaterials 执行错误:', {
            error: error.message,
            stack: error.stack,
            data: data
        });
        throw error; // 重新抛出错误，让上层处理
    }
}

// 批量删除物料
async function batchDeleteMaterials(data) {
    const safeData = data || {};
    const { ids } = safeData;
    
    if (!Array.isArray(ids) || ids.length === 0) {
        return {
            code: 400,
            message: '删除ID列表不能为空'
        };
    }
    
    const result = await collection.where({
        _id: db.command.in(ids)
    }).remove();
    
    return {
        code: 0,
        message: '批量删除成功',
        data: { deleted: result.deleted }
    };
}