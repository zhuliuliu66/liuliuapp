'use strict';

const db = uniCloud.database();
const dbCmd = db.command;
const collection = db.collection('project_info');
const workOrdersCollection = db.collection('work_orders');

exports.main = async (event, context) => {
  const action = event && event.action ? String(event.action) : '';
  const data = event && event.data ? event.data : {};
  try {
    switch (action) {
      case 'uploadAttachment':
        return await uploadAttachment(data);
      case 'add':
        return await addProject(data);
      case 'update':
        return await updateProject(data);
      case 'list':
        return await listProjects(data);
      case 'search':
        return await searchProjects(data);
      case 'batchDelete':
        return await batchDeleteProjects(data);
      case 'getById':
        return await getProjectById(data);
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

async function uploadAttachment(data) {
  const filenameRaw = data && data.filename != null ? String(data.filename) : '';
  const fileBase64 = data && typeof data.fileBase64 === 'string' ? data.fileBase64 : '';
  if (!filenameRaw || !fileBase64) {
    return {
      code: 400,
      message: '文件名或文件内容缺失',
      data: null
    };
  }
  const filename = filenameRaw.trim();
  const lower = filename.toLowerCase();
  const allowedExt = ['.xls', '.xlsx', '.csv', '.doc', '.docx', '.pdf', '.zip', '.rar', '.7z'];
  const matched = allowedExt.find(ext => lower.endsWith(ext));
  if (!matched) {
    return {
      code: 400,
      message: '不支持的文件类型',
      data: null
    };
  }
  const buffer = Buffer.from(fileBase64, 'base64');
  const now = Date.now();
  const random = Math.floor(Math.random() * 1000000);
  const safeName = filename.replace(/[^a-zA-Z0-9.\-_]/g, '_');
  const cloudPath = 'project_attachments/' + now + '_' + random + '_' + safeName;
  let fileID = '';
  try {
    const uploadRes = await uniCloud.uploadFile({
      cloudPath,
      fileContent: buffer
    });
    if (uploadRes && uploadRes.fileID) {
      fileID = String(uploadRes.fileID);
    }
  } catch (e) {
    return {
      code: 500,
      message: '文件上传失败',
      data: null
    };
  }
  if (!fileID) {
    return {
      code: 500,
      message: '文件上传失败',
      data: null
    };
  }
  const result = {
    fileID,
    cloudPath,
    filename
  };
  return {
    code: 200,
    message: '上传成功',
    data: result
  };
}

async function addProject(data) {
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
  const company = data && data.company != null ? String(data.company) : '';
  const singleAttachment = data && data.attachment ? data.attachment : {};
  const inputAttachments = Array.isArray(data && data.attachments ? data.attachments : null)
    ? data.attachments
    : null;
  const attachments = [];
  if (Array.isArray(inputAttachments)) {
    for (let i = 0; i < inputAttachments.length && attachments.length < 4; i++) {
      const it = inputAttachments[i] || {};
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
  if (!attachments.length) {
    const fid = singleAttachment && singleAttachment.fileID ? String(singleAttachment.fileID) : '';
    const fname = singleAttachment && singleAttachment.filename ? String(singleAttachment.filename) : '';
    const cpath = singleAttachment && singleAttachment.cloudPath ? String(singleAttachment.cloudPath) : '';
    if (fid) {
      attachments.push({
        fileID: fid,
        filename: fname,
        cloudPath: cpath
      });
    }
  }
  const firstAttachment = attachments.length > 0 ? attachments[0] : { fileID: '', filename: '', cloudPath: '' };
  const uploaderUsername = data && data.uploaderUsername != null ? String(data.uploaderUsername) : '';
  const uploaderCompany = data && data.uploaderCompany != null ? String(data.uploaderCompany) : '';
  const now = Date.now();
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const dateStr = y + '-' + m + '-' + day;
  const doc = {
    projectName: name,
    projectType,
    workArea,
    company,
    attachment: {
      fileID: firstAttachment.fileID,
      filename: firstAttachment.filename,
      cloudPath: firstAttachment.cloudPath
    },
    attachments,
    uploaderUsername,
    uploaderCompany,
    createdAt: now,
    updatedAt: now,
    createDate: dateStr,
    updateDate: dateStr
  };
  const res = await collection.add(doc);
  const id = res && (res.id || res._id) ? String(res.id || res._id) : '';
  const clientData = mapDocToClient({ _id: id, ...doc });
  return {
    code: 200,
    message: '创建成功',
    data: clientData
  };
}

async function updateProject(data) {
  const id = data && data.id != null ? String(data.id) : '';
  if (!id) {
    return {
      code: 400,
      message: '工程ID不能为空',
      data: null
    };
  }
  const updateData = {};
  let oldName = '';
  let oldCompany = '';
  if (id) {
    const beforeRes = await collection.doc(id).get();
    const rows = Array.isArray(beforeRes.data) ? beforeRes.data : [];
    if (rows.length > 0) {
      const doc = rows[0] || {};
      if (doc.projectName != null) {
        oldName = String(doc.projectName);
      }
      if (doc.company != null) {
        oldCompany = String(doc.company);
      }
    }
  }
  if (data && data.projectName != null) {
    const nameRaw = String(data.projectName);
    const name = nameRaw.trim();
    if (!name) {
      return {
        code: 400,
        message: '工程名称不能为空',
        data: null
      };
    }
    updateData.projectName = name;
  }
  const inputAttachments = Array.isArray(data && data.attachments ? data.attachments : null)
    ? data.attachments
    : null;
  if (Array.isArray(inputAttachments)) {
    const attachments = [];
    for (let i = 0; i < inputAttachments.length && attachments.length < 4; i++) {
      const it = inputAttachments[i] || {};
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
    const firstAttachment = attachments.length > 0 ? attachments[0] : { fileID: '', filename: '', cloudPath: '' };
    updateData.attachments = attachments;
    updateData.attachment = {
      fileID: firstAttachment.fileID,
      filename: firstAttachment.filename,
      cloudPath: firstAttachment.cloudPath
    };
  }
  if (Object.keys(updateData).length === 0) {
    return {
      code: 400,
      message: '没有可更新的字段',
      data: null
    };
  }
  const now = Date.now();
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const dateStr = y + '-' + m + '-' + day;
  updateData.updatedAt = now;
  updateData.updateDate = dateStr;
  await collection.doc(id).update(updateData);
  const res = await collection.doc(id).get();
  const rows = Array.isArray(res.data) ? res.data : [];
  const doc = rows.length > 0 ? rows[0] : null;
  const clientData = doc ? mapDocToClient(doc) : null;
  if (clientData && clientData.name && oldName && oldName !== clientData.name) {
    const materialsCollection = db.collection('project_materials');
    const whereConds = [];
    whereConds.push({ projectName: oldName });
    if (oldCompany) {
      whereConds.push({ company: oldCompany });
    }
    const where = whereConds.length > 1 ? dbCmd.and(whereConds) : whereConds[0];
    try {
      await materialsCollection.where(where).update({
        projectName: clientData.name,
        projectId: clientData.id
      });
    } catch (e) {}
  }
  return {
    code: 200,
    message: '更新成功',
    data: clientData
  };
}

async function listProjects(data) {
  const company = data && data.company != null ? String(data.company) : '';
  const page = data && typeof data.page === 'number' ? data.page : 1;
  const pageSize = data && typeof data.pageSize === 'number' ? data.pageSize : 50;
  const size = pageSize > 0 && pageSize <= 200 ? pageSize : 50;
  const skip = page > 1 ? (page - 1) * size : 0;
  let query = collection;
  if (company) {
    query = query.where({ company });
  }
  const res = await query.orderBy('createdAt', 'desc').skip(skip).limit(size).get();
  const rows = Array.isArray(res.data) ? res.data : [];
  const list = rows.map(doc => mapDocToClient(doc));
  if (!list.length) {
    return {
      code: 200,
      message: '查询成功',
      data: []
    };
  }
  const enhanced = await enrichProjectsWithOrderInfo(list, company);
  return {
    code: 200,
    message: '查询成功',
    data: enhanced
  };
}

async function searchProjects(data) {
  const keywordRaw = data && data.keyword != null ? String(data.keyword) : '';
  const keyword = keywordRaw.trim();
  const company = data && data.company != null ? String(data.company) : '';
  const limit = data && typeof data.limit === 'number' ? data.limit : 20;
  const page = data && typeof data.page === 'number' ? data.page : 1;
  const size = limit > 0 && limit <= 200 ? limit : 20;
  const skip = page > 1 ? (page - 1) * size : 0;
  if (!keyword) {
    return {
      code: 200,
      message: '查询成功',
      data: []
    };
  }
  const keywordRegex = new RegExp(keyword, 'i');
  const where = {};
  if (company) {
    where.company = company;
  }
  const res = await collection
    .where(Object.assign({}, where, { projectName: keywordRegex }))
    .orderBy('createdAt', 'desc')
    .skip(skip)
    .limit(size)
    .get();
  const rows = Array.isArray(res.data) ? res.data : [];
  const list = rows.map(doc => mapDocToClient(doc));
  if (!list.length) {
    return {
      code: 200,
      message: '查询成功',
      data: [],
      hasMore: false
    };
  }
  const enhanced = await enrichProjectsWithOrderInfo(list, company);
  return {
    code: 200,
    message: '查询成功',
    data: enhanced,
    hasMore: rows.length >= size
  };
}

function getOrderSortTime(doc) {
  if (!doc) return 0;
  const t1 = Number(doc.createTime != null ? doc.createTime : 0);
  if (!Number.isNaN(t1) && t1 > 0) return t1;
  const t2 = Number(doc.createdAt != null ? doc.createdAt : 0);
  if (!Number.isNaN(t2) && t2 > 0) return t2;
  const t3 = Number(doc.updatedAt != null ? doc.updatedAt : 0);
  if (!Number.isNaN(t3) && t3 > 0) return t3;
  return 0;
}

function normalizeProjectName(value) {
  if (value == null) return '';
  return String(value).replace(/\s+/g, '').trim().toLowerCase();
}

async function enrichProjectsWithOrderInfo(list, company) {
  const ids = [];
  const names = [];
  const companyText = company != null ? String(company).trim() : '';
  list.forEach(item => {
    if (item && item.id) {
      const id = String(item.id).trim();
      if (id) {
        ids.push(id);
      }
    }
    if (item && item.name) {
      const name = String(item.name).trim();
      if (name) {
        names.push(name);
      }
    }
  });
  const uniqueIds = Array.from(new Set(ids));
  const uniqueNames = Array.from(new Set(names));
  const orderByProjectId = {};
  const orderByProjectName = {};
  const orderByNormalizedName = {};
  const allOrders = [];
  if (uniqueIds.length) {
    const idOrders = await fetchOrderRows({ projectInfoId: dbCmd.in(uniqueIds) });
    allOrders.push(...idOrders);
    const legacyIdOrders = await fetchOrderRows({ projectId: dbCmd.in(uniqueIds) });
    allOrders.push(...legacyIdOrders);
  }
  if (uniqueNames.length) {
    if (companyText) {
      const nameOrdersByCompany = await fetchOrderRows({
        projectName: dbCmd.in(uniqueNames),
        creatorCompany: companyText
      });
      allOrders.push(...nameOrdersByCompany);
    }
    const nameOrders = await fetchOrderRows({ projectName: dbCmd.in(uniqueNames) });
    allOrders.push(...nameOrders);
  }
  allOrders.forEach(doc => {
    const pid = doc && doc.projectInfoId != null ? String(doc.projectInfoId).trim() : '';
    const legacyPid = doc && doc.projectId != null ? String(doc.projectId).trim() : '';
    const pname = doc && doc.projectName != null ? String(doc.projectName).trim() : '';
    const normalizedName = normalizeProjectName(pname);
    if (pid) {
      const existingById = orderByProjectId[pid];
      orderByProjectId[pid] = pickBetterOrder(existingById, doc, companyText);
    }
    if (legacyPid) {
      const existingByLegacyId = orderByProjectId[legacyPid];
      orderByProjectId[legacyPid] = pickBetterOrder(existingByLegacyId, doc, companyText);
    }
    if (pname) {
      const existingByName = orderByProjectName[pname];
      orderByProjectName[pname] = pickBetterOrder(existingByName, doc, companyText);
    }
    if (normalizedName) {
      const existingByNormalizedName = orderByNormalizedName[normalizedName];
      orderByNormalizedName[normalizedName] = pickBetterOrder(
        existingByNormalizedName,
        doc,
        companyText
      );
    }
  });
  return list.map(item => {
    const id = item && item.id ? String(item.id).trim() : '';
    const nameVal = item && item.name ? String(item.name).trim() : '';
    const normalizedNameVal = normalizeProjectName(nameVal);
    const orderDoc =
      (id && orderByProjectId[id]) ||
      (nameVal && orderByProjectName[nameVal]) ||
      (normalizedNameVal && orderByNormalizedName[normalizedNameVal]) ||
      null;
    const used = !!orderDoc;
    const orderStatus = orderDoc && orderDoc.status != null ? String(orderDoc.status).trim().toLowerCase() : '';
    const isCancelled = orderStatus === 'cancelled';
    const dispatchTime = orderDoc
      ? Number(orderDoc.createTime != null ? orderDoc.createTime : orderDoc.createdAt != null ? orderDoc.createdAt : 0)
      : 0;
    const safeDispatchTime = !Number.isNaN(dispatchTime) && dispatchTime > 0 ? dispatchTime : 0;
    return Object.assign({}, item, {
      hasOrder: !!used,
      orderStatus,
      isCancelled,
      dispatcherName: orderDoc && orderDoc.creator != null ? String(orderDoc.creator) : '',
      dispatcherUsername: orderDoc && orderDoc.creatorUsername != null ? String(orderDoc.creatorUsername) : '',
      dispatchTime: safeDispatchTime,
      workerName: orderDoc && orderDoc.workerName != null ? String(orderDoc.workerName) : '',
      workerUsername: orderDoc && orderDoc.workerUsername != null ? String(orderDoc.workerUsername) : '',
      debuggername: orderDoc && orderDoc.debuggername != null ? String(orderDoc.debuggername) : '',
      debuggerUsername: orderDoc && orderDoc.debuggerUsername != null ? String(orderDoc.debuggerUsername) : ''
    });
  });
}

function getOrderCompanyMatchLevel(doc, company) {
  if (!company) return 0;
  const target = String(company).trim();
  if (!target) return 0;
  const cc = doc && doc.creatorCompany != null ? String(doc.creatorCompany).trim() : '';
  if (!cc) return 1;
  if (cc === target) return 2;
  return 0;
}

function getOrderInfoScore(doc) {
  if (!doc) return 0;
  let score = 0;
  if (doc.creator != null && String(doc.creator).trim()) score += 1;
  if (doc.creatorUsername != null && String(doc.creatorUsername).trim()) score += 1;
  if (doc.workerName != null && String(doc.workerName).trim()) score += 1;
  if (doc.workerUsername != null && String(doc.workerUsername).trim()) score += 1;
  if (doc.debuggername != null && String(doc.debuggername).trim()) score += 1;
  if (doc.debuggerUsername != null && String(doc.debuggerUsername).trim()) score += 1;
  return score;
}

function pickBetterOrder(currentDoc, nextDoc, company) {
  if (!currentDoc) return nextDoc;
  if (!nextDoc) return currentDoc;
  const curCompanyLevel = getOrderCompanyMatchLevel(currentDoc, company);
  const nextCompanyLevel = getOrderCompanyMatchLevel(nextDoc, company);
  const curInfoScore = getOrderInfoScore(currentDoc);
  const nextInfoScore = getOrderInfoScore(nextDoc);
  if (nextCompanyLevel > curCompanyLevel) {
    if (nextInfoScore <= 0 && curInfoScore > 0) return currentDoc;
    return nextDoc;
  }
  if (nextCompanyLevel < curCompanyLevel) {
    if (curInfoScore <= 0 && nextInfoScore > 0) return nextDoc;
    return currentDoc;
  }
  if (nextInfoScore > curInfoScore) return nextDoc;
  if (nextInfoScore < curInfoScore) return currentDoc;
  const curTime = getOrderSortTime(currentDoc);
  const nextTime = getOrderSortTime(nextDoc);
  return nextTime >= curTime ? nextDoc : currentDoc;
}

async function fetchOrderRows(whereOrders) {
  const fieldSelector = {
    projectInfoId: 1,
    projectId: 1,
    projectName: 1,
    creator: 1,
    creatorUsername: 1,
    creatorCompany: 1,
    createTime: 1,
    createdAt: 1,
    updatedAt: 1,
    status: 1,
    workerName: 1,
    workerUsername: 1,
    debuggername: 1,
    debuggerUsername: 1
  };
  const pageSize = 500;
  const rows = [];
  let skip = 0;
  for (let i = 0; i < 20; i++) {
    const res = await workOrdersCollection
      .where(whereOrders)
      .field(fieldSelector)
      .orderBy('createTime', 'desc')
      .skip(skip)
      .limit(pageSize)
      .get();
    const data = Array.isArray(res.data) ? res.data : [];
    if (!data.length) {
      break;
    }
    rows.push(...data);
    if (data.length < pageSize) {
      break;
    }
    skip += data.length;
  }
  return rows;
}

async function getProjectById(data) {
  const id = data && data.id != null ? String(data.id) : '';
  if (!id) {
    return {
      code: 400,
      message: '工程ID不能为空',
      data: null
    };
  }
  const res = await collection.doc(id).get();
  const rows = Array.isArray(res.data) ? res.data : [];
  if (!rows.length) {
    return {
      code: 404,
      message: '工程不存在',
      data: null
    };
  }
  const doc = rows[0];
  const clientData = mapDocToClient(doc);
  return {
    code: 200,
    message: '获取成功',
    data: clientData
  };
}

function mapDocToClient(doc) {
  if (!doc) return {};
  const id = doc._id != null ? String(doc._id) : doc.id != null ? String(doc.id) : '';
  const rawAttachments = Array.isArray(doc.attachments) ? doc.attachments : [];
  let attachments = [];
  for (let i = 0; i < rawAttachments.length; i++) {
    const it = rawAttachments[i] || {};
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
  if (!attachments.length && doc.attachment) {
    const it = doc.attachment;
    const fid = it.fileID != null ? String(it.fileID) : '';
    const fname = it.filename != null ? String(it.filename) : '';
    const cpath = it.cloudPath != null ? String(it.cloudPath) : '';
    if (fid) {
      attachments.push({
        fileID: fid,
        filename: fname,
        cloudPath: cpath
      });
    }
  }
  const first = attachments.length > 0 ? attachments[0] : null;
  const attachmentName = first && first.filename ? String(first.filename) : '';
  const createDate = doc.createDate != null ? String(doc.createDate) : '';
  const updateDate = doc.updateDate != null ? String(doc.updateDate) : '';
  return {
    id,
    name: doc.projectName != null ? String(doc.projectName) : '',
    projectType: doc.projectType != null ? String(doc.projectType) : '',
    workArea: doc.workArea != null ? String(doc.workArea) : '',
    company: doc.company != null ? String(doc.company) : '',
    attachment: attachmentName,
    createTime: createDate,
    updateTime: updateDate,
    fileID: first && first.fileID ? String(first.fileID) : '',
    cloudPath: first && first.cloudPath ? String(first.cloudPath) : '',
    attachments
  };
}

async function batchDeleteProjects(data) {
  const idsInput = data && data.ids != null ? data.ids : [];
  const company = data && data.company != null ? String(data.company) : '';
  const ids = Array.isArray(idsInput)
    ? idsInput
        .map(v => (v != null ? String(v) : ''))
        .filter(v => !!v)
    : [];
  if (!ids.length) {
    return {
      code: 400,
      message: '缺少要删除的工程ID列表',
      data: null
    };
  }
  const andConds = [
    {
      _id: dbCmd.in(ids)
    }
  ];
  if (company) {
    andConds.push({ company });
  }
  const res = await collection.where(dbCmd.and(andConds)).get();
  const list = Array.isArray(res.data) ? res.data : [];
  if (!list.length) {
    return {
      code: 404,
      message: '未找到可删除的工程信息',
      data: {
        requested: ids.length,
        deleted: 0
      }
    };
  }
  const projectKeys = list.map(doc => {
    const name = doc && doc.projectName != null ? String(doc.projectName) : '';
    const comp = doc && doc.company != null ? String(doc.company) : '';
    return { name, company: comp };
  }).filter(k => k.name);
  const deleteIds = list
    .map(doc => (doc && (doc._id || doc.id) ? String(doc._id || doc.id) : ''))
    .filter(v => !!v);
  let deleted = 0;
  for (let i = 0; i < deleteIds.length; i++) {
    const id = deleteIds[i];
    await collection.doc(id).remove();
    deleted++;
  }
  if (projectKeys.length) {
    try {
      const materialsCollection = db.collection('project_materials');
      const orConds = [];
      projectKeys.forEach(k => {
        if (!k || !k.name) return;
        if (k.company) {
          orConds.push({ projectName: k.name, company: k.company });
        } else {
          orConds.push({ projectName: k.name });
        }
      });
      if (orConds.length) {
        const where = orConds.length === 1 ? orConds[0] : dbCmd.or(orConds);
        await materialsCollection.where(where).remove();
      }
    } catch (e) {}
  }
  return {
    code: 200,
    message: '批量删除成功',
    data: {
      requested: ids.length,
      deleted
    }
  };
}
