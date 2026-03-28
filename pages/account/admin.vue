<template>
  <view class="container">
    <view class="header">
      <text class="title">账号管理</text>
    </view>

    <view class="toolbar">
      <view class="toolbar-left">
        <input class="search-input" v-model="keyword" placeholder="按用户名/姓名/部门搜索" @confirm="reload" />
        <picker class="filter-picker" :range="roleOptions" range-key="label" :value="roleIndex" @change="onRoleChange">
          <view class="filter-picker-text">{{ currentRoleLabel }}</view>
        </picker>
        <picker class="filter-picker" :range="statusOptions" range-key="label" :value="statusIndex" @change="onStatusChange">
          <view class="filter-picker-text">{{ currentStatusLabel }}</view>
        </picker>
      </view>
      <view class="toolbar-right">
        <button class="btn" @click="normalizeDept">统一部门为工程部</button>
        <button class="btn primary" @click="openCreate">新建账户</button>
      </view>
    </view>

    <scroll-view class="table-scroll" scroll-y="true" scroll-x="true">
      <view class="table">
        <view class="table-header">
          <text class="th th-username">账号</text>
          <text class="th th-name">姓名</text>
          <text class="th th-company">公司</text>
          <text class="th th-dept">部门</text>
          <text class="th th-role">角色</text>
          <text class="th th-status">状态</text>
          <text class="th th-actions">操作</text>
        </view>
        <view v-if="list.length === 0" class="empty-row">
          <text class="empty-text">暂无账号数据</text>
        </view>
        <view v-for="u in list" :key="u._id" class="table-row">
          <text class="td th-username">{{ u.username }}</text>
          <text class="td th-name">{{ u.name || u.username }}</text>
          <text class="td th-company">{{ u.company || '-' }}</text>
          <text class="td th-dept">{{ u.department || '-' }}</text>
          <view class="td th-role role-cell">
            <text class="role-text">{{ displayRole(u.role, u.roles) }}</text>
            <text
              v-if="u.role === 'worker' && u.hasTooManyUnbalancedBorrow"
              class="worker-warning-icon"
            >
              ⚠
            </text>
          </view>
          <view class="td th-status">
            <text :class="['status-tag', u.status === 'active' ? 'status-active' : 'status-disabled']">
              {{ u.status === 'active' ? '正常' : '已冻结' }}
            </text>
          </view>
          <view class="td th-actions actions-cell">
            <button class="small-btn" @click="openEdit(u)">编辑</button>
            <button class="small-btn" @click="toggleFreeze(u)">{{ u.status === 'active' ? '冻结' : '解冻' }}</button>
            <button class="small-btn" @click="resetPassword(u)">重置密码</button>
            <button class="small-btn danger" @click="removeUser(u)">删除</button>
          </view>
        </view>
      </view>
    </scroll-view>

    <view class="pagination" v-if="totalPages > 1">
      <button class="page-btn" :disabled="pageNum === 1" @click="prevPage">上一页</button>
      <text class="page-info">第 {{ pageNum }}/{{ totalPages }} 页，共 {{ total }} 条</text>
      <button class="page-btn" :disabled="pageNum === totalPages" @click="nextPage">下一页</button>
    </view>
    <view class="refresh-bar">
      <button class="refresh-btn" :loading="loading" @click="reload">刷新</button>
    </view>

    <view v-if="formVisible" class="modal-overlay" @click="closeForm">
      <view class="modal" @click.stop>
        <text class="modal-title">{{ editingId ? '编辑账号' : '新建账号' }}</text>
        <view class="modal-body">
          <input class="input" v-model="form.username" placeholder="登录账号" :disabled="!!editingId" />
          <input class="input" v-model="form.name" placeholder="姓名" />
          <picker class="picker-field" :range="companyOptions" range-key="label" :value="formCompanyIndex" @change="onFormCompanyChange">
            <view class="picker-field-text">{{ formCompanyLabel }}</view>
          </picker>
          <picker class="picker-field" :range="deptOptions" range-key="label" :value="formDeptIndex" @change="onFormDeptChange">
            <view class="picker-field-text">{{ formDeptLabel }}</view>
          </picker>
          <view class="multi-dept-row">
            <text class="multi-dept-label">所属部门（可多选）</text>
            <view class="multi-dept-tags">
              <label
                v-for="opt in deptOptions"
                :key="opt.value"
                class="dept-tag"
                @click.stop="toggleDeptOption(opt.value)"
              >
                <view class="dept-tag-inner">
                  <text
                    :class="[
                      'dept-check',
                      Array.isArray(form.departments) && form.departments.includes(opt.value) ? 'dept-check-selected' : ''
                    ]"
                  >
                    {{ Array.isArray(form.departments) && form.departments.includes(opt.value) ? '✓' : '' }}
                  </text>
                  <text
                    :class="[
                      'dept-tag-text',
                      Array.isArray(form.departments) && form.departments.includes(opt.value) ? 'dept-tag-selected' : ''
                    ]"
                  >
                    {{ opt.label }}
                  </text>
                </view>
              </label>
            </view>
          </view>
          <view class="multi-role-row">
            <text class="multi-role-label">角色（可多选）</text>
            <view class="multi-role-tags">
              <label
                v-for="opt in roleMultiOptions"
                :key="opt.value"
                class="role-tag"
                @click.stop="toggleRoleOption(opt.value)"
              >
                <view class="role-tag-inner">
                  <text
                    :class="[
                      'role-check',
                      Array.isArray(form.roles) && form.roles.includes(opt.value) ? 'role-check-selected' : ''
                    ]"
                  >
                    {{ Array.isArray(form.roles) && form.roles.includes(opt.value) ? '✓' : '' }}
                  </text>
                  <text
                    :class="[
                      'role-tag-text',
                      Array.isArray(form.roles) && form.roles.includes(opt.value) ? 'role-tag-selected' : ''
                    ]"
                  >
                    {{ opt.label }}
                  </text>
                </view>
              </label>
            </view>
          </view>
          <input v-if="!editingId" class="input" v-model="form.password" type="password" placeholder="初始密码（可为空）" />
          <input class="input" v-model="form.phone" placeholder="电话（可选）" />
          <input class="input" v-model="form.email" placeholder="邮箱（可选）" />
        </view>
        <view class="modal-actions">
          <button class="btn" @click="closeForm">取消</button>
          <button class="btn primary" @click="submitForm">保存</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      user: {},
      list: [],
      loading: false,
      pageNum: 1,
      pageSize: 20,
      total: 0,
      keyword: '',
      roleOptions: [
        { label: '全部角色', value: '' },
        { label: '开发/管理员', value: 'developer' },
        { label: '三级管理员', value: 'admin_3' },
        { label: '二级管理员', value: 'admin_2' },
        { label: '审批', value: 'approve' },
        { label: '经理', value: 'manger' },
        { label: '上报人员', value: 'reporter' },
        { label: '审核人员', value: 'auditor' },
        { label: '记录人员', value: 'recorder' },
        { label: '入库', value: 'in_house' },
        { label: '出库', value: 'out_house' },
        { label: '领料', value: 'worker' },
        { label: '调试', value: 'debugger' },
        { label: '稽核', value: 'judge' },
        { label: '归档', value: 'achive' }
      ],
      deptOptions: [
        { label: '工程部', value: '工程部' },
        { label: '维护部', value: '维护部' },
        { label: '设备部', value: '设备部' }
      ],
      companyOptions: [
        { label: '江苏倚天', value: '江苏倚天' }
      ],
      roleIndex: 0,
      statusOptions: [
        { label: '全部状态', value: '' },
        { label: '正常', value: 'active' },
        { label: '已冻结', value: 'disabled' }
      ],
      statusIndex: 0,
      formVisible: false,
      editingId: '',
      form: {
        username: '',
        name: '',
        company: '',
        department: '',
        departments: [],
        roles: [],
        role: '',
        password: '',
        phone: '',
        email: ''
      }
    };
  },
  computed: {
    totalPages() {
      return this.total > 0 ? Math.ceil(this.total / this.pageSize) : 1;
    },
    currentRole() {
      const idx = this.roleIndex;
      const opts = this.roleOptions;
      return idx >= 0 && idx < opts.length ? opts[idx].value : '';
    },
    currentRoleLabel() {
      const idx = this.roleIndex;
      const opts = this.roleOptions;
      return idx >= 0 && idx < opts.length ? opts[idx].label : '';
    },
    currentStatus() {
      const idx = this.statusIndex;
      const opts = this.statusOptions;
      return idx >= 0 && idx < opts.length ? opts[idx].value : '';
    },
    currentStatusLabel() {
      const idx = this.statusIndex;
      const opts = this.statusOptions;
      return idx >= 0 && idx < opts.length ? opts[idx].label : '';
    },
    roleMultiOptions() {
      return this.roleOptions.filter(it => it && it.value);
    },
    formRoleIndex() {
      const val = this.form.role || '';
      const idx = this.roleOptions.findIndex(it => it.value === val);
      return idx >= 0 ? idx : 0;
    },
    formRoleLabel() {
      const idx = this.formRoleIndex;
      const opts = this.roleOptions;
      return idx >= 0 && idx < opts.length ? opts[idx].label : '';
    },
    formCompanyIndex() {
      const val = this.form.company || '';
      const idx = this.companyOptions.findIndex(it => it.value === val);
      return idx >= 0 ? idx : 0;
    },
    formCompanyLabel() {
      const idx = this.formCompanyIndex;
      const opts = this.companyOptions;
      return idx >= 0 && idx < opts.length ? opts[idx].label : '';
    },
    formDeptIndex() {
      const val = this.form.department || '';
      const idx = this.deptOptions.findIndex(it => it.value === val);
      return idx >= 0 ? idx : 0;
    },
    formDeptLabel() {
      const idx = this.formDeptIndex;
      const opts = this.deptOptions;
      return idx >= 0 && idx < opts.length ? opts[idx].label : '';
    }
  },
  onShow() {
    this.ensureDeveloper();
    this.loadCurrentUser();
    this.reload();
  },
  methods: {
    ensureDeveloper() {
      const raw = uni.getStorageSync('current_user');
      const cur = raw != null ? raw : {};
      const role = typeof cur.role === 'string' ? cur.role.toLowerCase() : '';
      if (!(role === 'developer' || role === 'admin')) {
        uni.showToast({ title: '无权限访问账号管理', icon: 'none' });
        setTimeout(() => {
          if (typeof uni !== 'undefined' && uni && typeof uni.navigateBack === 'function') {
            uni.navigateBack();
          }
        }, 800);
      }
    },
    loadCurrentUser() {
      const raw = uni.getStorageSync('current_user');
      this.user = raw != null ? raw : {};
    },
    displayRole(role, roles) {
      const mapOne = (val) => {
        const r = typeof val === 'string' ? val : '';
        if (r === 'developer') return '开发/管理员';
        if (r === 'admin_3') return '三级管理员';
        if (r === 'admin_2') return '二级管理员';
        if (r === 'approve' || r === 'approver') return '审批';
        if (r === 'manger' || r === 'manager') return '经理';
        if (r === 'reporter' || r === 'report') return '上报人员';
        if (r === 'auditor' || r === 'audit') return '审核人员';
        if (r === 'recorder' || r === 'record') return '记录人员';
        if (r === 'in_house') return '入库';
        if (r === 'out_house') return '出库';
        if (r === 'worker') return '领料';
        if (r === 'debugger') return '调试';
        if (r === 'judge') return '稽核';
        if (r === 'achive') return '归档';
        return r || '';
      };
      const labels = [];
      if (Array.isArray(roles)) {
        roles.forEach(r => {
          const lbl = mapOne(r);
          if (lbl && !labels.includes(lbl)) {
            labels.push(lbl);
          }
        });
      }
      if ((!labels.length) && role) {
        const lbl = mapOne(role);
        if (lbl && !labels.includes(lbl)) {
          labels.push(lbl);
        }
      }
      return labels.length ? labels.join('/') : '-';
    },
    onRoleChange(e) {
      const raw = e && e.detail && e.detail.value != null ? e.detail.value : 0;
      const idx = typeof raw === 'number' ? raw : Number(raw);
      this.roleIndex = idx;
      this.pageNum = 1;
      this.reload();
    },
    onStatusChange(e) {
      const raw = e && e.detail && e.detail.value != null ? e.detail.value : 0;
      const idx = typeof raw === 'number' ? raw : Number(raw);
      this.statusIndex = idx;
      this.pageNum = 1;
      this.reload();
    },
    async reload() {
      await this.loadUsers();
    },
    async loadUsers() {
      if (this.loading) return;
      this.loading = true;
      try {
        const payload = {
          pageNum: this.pageNum,
          pageSize: this.pageSize
        };
        const kw = typeof this.keyword === 'string' ? this.keyword.trim() : '';
        if (kw.length > 0) payload.keyword = kw;
        if (this.currentRole) payload.role = this.currentRole;
        if (this.currentStatus) payload.status = this.currentStatus;
        if (this.user && this.user.company) payload.company = this.user.company;
        const res = await uniCloud.callFunction({
          name: 'users',
          data: { action: 'list', data: payload }
        });
        const rr = res && res.result ? res.result : null;
        if (rr && rr.code === 200 && rr.data) {
          const d = rr.data;
          const rawList = Array.isArray(d.list) ? d.list : [];
          this.list = rawList;
          this.total = d.total || 0;
          this.pageNum = d.pageNum || this.pageNum;
          this.pageSize = d.pageSize || this.pageSize;
          await this.refreshWorkerUnbalancedFlags();
        } else {
          const msg = rr && rr.message ? String(rr.message) : '加载失败';
          uni.showToast({ title: msg, icon: 'none' });
        }
      } catch (e) {
        uni.showToast({ title: '加载失败', icon: 'none' });
      } finally {
        this.loading = false;
      }
    },
    async refreshWorkerUnbalancedFlags() {
      const users = Array.isArray(this.list) ? this.list : [];
      if (users.length === 0) return;
      const workers = users.filter(u => {
        if (!u) return false;
        if (u.role === 'worker') return true;
        if (Array.isArray(u.roles) && u.roles.includes('worker')) return true;
        return false;
      });
      if (workers.length === 0) {
        this.list = users.map(u => ({ ...u, unbalancedBorrowCount: 0, hasTooManyUnbalancedBorrow: false }));
        return;
      }
      let company = '';
      if (this.user && this.user.company) {
        company = String(this.user.company);
      } else {
        const raw = uni.getStorageSync('current_user');
        const cur = raw != null ? raw : {};
        if (cur && cur.company) {
          company = String(cur.company);
        }
      }
      const recipients = workers
        .map(u => {
          const nameStr = u && u.name != null ? String(u.name) : '';
          const userStr = u && u.username != null ? String(u.username) : '';
          const base = nameStr.trim().length > 0 ? nameStr.trim() : userStr.trim();
          return base;
        })
        .filter(s => String(s).trim().length > 0);
      if (recipients.length === 0) {
        this.list = users.map(u => ({ ...u, unbalancedBorrowCount: 0, hasTooManyUnbalancedBorrow: false }));
        return;
      }
      try {
        const res = await uniCloud.callFunction({
          name: 'borrow-order',
          data: { action: 'countUnbalancedForRecipients', data: { recipients, company } }
        });
        const rr = res && res.result ? res.result : null;
        const counts = rr && rr.code === 200 && rr.data && rr.data.counts ? rr.data.counts : {};
        const limit = 3;
        this.list = users.map(u => {
          if (!u) return u;
          const nameStr = u && u.name != null ? String(u.name) : '';
          const userStr = u && u.username != null ? String(u.username) : '';
          const base = nameStr.trim().length > 0 ? nameStr.trim() : userStr.trim();
          const key = base;
          const rawCount = key && counts && counts[key] != null ? counts[key] : 0;
          const n = Number(rawCount);
          const count = isNaN(n) ? 0 : n;
          const tooMany = count > limit;
          return { ...u, unbalancedBorrowCount: count, hasTooManyUnbalancedBorrow: tooMany };
        });
      } catch (e) {
        this.list = users.map(u => ({ ...u, unbalancedBorrowCount: 0, hasTooManyUnbalancedBorrow: false }));
      }
    },
    prevPage() {
      if (this.pageNum <= 1) return;
      this.pageNum -= 1;
      this.reload();
    },
    nextPage() {
      if (this.pageNum >= this.totalPages) return;
      this.pageNum += 1;
      this.reload();
    },
    openCreate() {
      this.editingId = '';
      const baseDept = '工程部';
      this.form = {
        username: '',
        name: '',
        company: this.user && this.user.company ? this.user.company : '江苏倚天',
        department: baseDept,
        departments: [baseDept],
        roles: [],
        role: '',
        password: '',
        phone: '',
        email: ''
      };
      this.formVisible = true;
    },
    openEdit(u) {
      this.editingId = u._id;
      const deptList = Array.isArray(u.departments) ? u.departments.filter(d => typeof d === 'string' && d.trim().length > 0) : [];
      const primaryDept = u.department && String(u.department).trim().length > 0 ? String(u.department).trim() : (deptList[0] || '工程部');
      if (primaryDept && !deptList.includes(primaryDept)) {
        deptList.unshift(primaryDept);
      }
      const roleListRaw = Array.isArray(u.roles) ? u.roles : [];
      const roleList = roleListRaw
        .map(r => (r != null ? String(r).trim() : ''))
        .filter(r => r.length > 0);
      const singleRole = u.role != null ? String(u.role).trim() : '';
      if (singleRole && !roleList.includes(singleRole)) {
        roleList.unshift(singleRole);
      }
      this.form = {
        username: u.username || '',
        name: u.name || '',
        company: u.company || '江苏倚天',
        department: primaryDept,
        departments: deptList,
        roles: roleList,
        role: roleList.length > 0 ? roleList[0] : '',
        password: '',
        phone: u.phone || '',
        email: u.email || ''
      };
      this.formVisible = true;
    },
    closeForm() {
      this.formVisible = false;
    },
    onFormRoleChange(e) {
      const raw = e && e.detail && e.detail.value != null ? e.detail.value : 0;
      const idx = typeof raw === 'number' ? raw : Number(raw);
      const opt = this.roleOptions[idx];
      this.form.role = opt ? opt.value : '';
    },
    onFormCompanyChange(e) {
      const raw = e && e.detail && e.detail.value != null ? e.detail.value : 0;
      const idx = typeof raw === 'number' ? raw : Number(raw);
      const opt = this.companyOptions[idx];
      this.form.company = opt ? opt.value : '';
    },
    onFormDeptChange(e) {
      const raw = e && e.detail && e.detail.value != null ? e.detail.value : 0;
      const idx = typeof raw === 'number' ? raw : Number(raw);
      const opt = this.deptOptions[idx];
      const val = opt ? opt.value : '';
      this.form.department = val;
      if (val) {
        const list = Array.isArray(this.form.departments) ? this.form.departments.slice() : [];
        if (!list.includes(val)) {
          list.unshift(val);
        }
        this.form.departments = list;
      }
    },
    toggleDeptOption(value) {
      const v = value != null ? String(value).trim() : '';
      if (!v) return;
      const list = Array.isArray(this.form.departments) ? this.form.departments.slice() : [];
      const idx = list.indexOf(v);
      if (idx >= 0) {
        list.splice(idx, 1);
      } else {
        list.push(v);
      }
      if (list.length === 0) {
        this.form.department = '';
      } else if (!this.form.department || !list.includes(this.form.department)) {
        this.form.department = list[0];
      }
      this.form.departments = list;
    },
    toggleRoleOption(value) {
      const v = value != null ? String(value).trim() : '';
      if (!v) return;
      const list = Array.isArray(this.form.roles) ? this.form.roles.slice() : [];
      const idx = list.indexOf(v);
      if (idx >= 0) {
        list.splice(idx, 1);
      } else {
        list.push(v);
      }
      const ordered = [];
      const priority = ['developer', 'admin_2', 'approve', 'manger', 'in_house', 'out_house', 'worker', 'debugger', 'judge', 'achive'];
      priority.forEach(r => {
        if (list.includes(r) && !ordered.includes(r)) {
          ordered.push(r);
        }
      });
      list.forEach(r => {
        if (!ordered.includes(r)) {
          ordered.push(r);
        }
      });
      this.form.roles = ordered;
      this.form.role = ordered.length > 0 ? ordered[0] : '';
    },
    async submitForm() {
      const username = this.form.username != null ? String(this.form.username).trim() : '';
      const roles = Array.isArray(this.form.roles)
        ? this.form.roles.map(r => (r != null ? String(r).trim() : '')).filter(r => r.length > 0)
        : [];
      if (!username || roles.length === 0) {
        uni.showToast({ title: '请填写账号和角色', icon: 'none' });
        return;
      }
      const deptList = Array.isArray(this.form.departments) ? this.form.departments.filter(d => typeof d === 'string' && d.trim().length > 0) : [];
      const payload = {
        username: username,
        name: this.form.name != null ? String(this.form.name).trim() : '',
        company: this.form.company != null ? String(this.form.company).trim() : '',
        department: this.form.department != null ? String(this.form.department).trim() : '',
        departments: deptList,
        roles: roles,
        role: (() => {
          const priority = ['developer', 'admin_3', 'admin_2', 'approve', 'manger', 'in_house', 'out_house', 'worker', 'debugger', 'judge', 'achive'];
          for (let i = 0; i < priority.length; i++) {
            const r = priority[i];
            if (roles.includes(r)) {
              return r;
            }
          }
          return roles[0] || '';
        })(),
        phone: this.form.phone != null ? String(this.form.phone).trim() : '',
        email: this.form.email != null ? String(this.form.email).trim() : ''
      };
      if (!this.editingId) {
        const pwd = this.form.password != null ? String(this.form.password) : '';
        if (pwd.length > 0) payload.password = pwd;
      }
      try {
        if (this.editingId) {
          const data = { _id: this.editingId, ...payload };
          const res = await uniCloud.callFunction({
            name: 'users',
            data: { action: 'update', data }
          });
          const rr = res && res.result ? res.result : null;
          if (rr && rr.code === 200) {
            uni.showToast({ title: '更新成功', icon: 'success' });
            this.formVisible = false;
            this.reload();
          } else {
            const msg = rr && rr.message ? String(rr.message) : '更新失败';
            uni.showToast({ title: msg, icon: 'none' });
          }
        } else {
          const res = await uniCloud.callFunction({
            name: 'users',
            data: { action: 'add', data: payload }
          });
          const rr = res && res.result ? res.result : null;
          if (rr && rr.code === 200) {
            uni.showToast({ title: '创建成功', icon: 'success' });
            this.formVisible = false;
            this.pageNum = 1;
            this.reload();
          } else {
            const msg = rr && rr.message ? String(rr.message) : '创建失败';
            uni.showToast({ title: msg, icon: 'none' });
          }
        }
      } catch (e) {
        uni.showToast({ title: '保存失败', icon: 'none' });
      }
    },
    async toggleFreeze(u) {
      const id = u && u._id;
      if (!id) return;
      const nextStatus = u.status === 'active' ? 'disabled' : 'active';
      try {
        const res = await uniCloud.callFunction({
          name: 'users',
          data: { action: 'updateStatus', data: { _id: id, status: nextStatus } }
        });
        const rr = res && res.result ? res.result : null;
        if (rr && rr.code === 200) {
          uni.showToast({ title: nextStatus === 'active' ? '已解冻' : '已冻结', icon: 'success' });
          this.reload();
        } else {
          const msg = rr && rr.message ? String(rr.message) : '操作失败';
          uni.showToast({ title: msg, icon: 'none' });
        }
      } catch (e) {
        uni.showToast({ title: '操作失败', icon: 'none' });
      }
    },
    async normalizeDept() {
      try {
        const res = await uniCloud.callFunction({
          name: 'users',
          data: { action: 'normalizeDepartment', data: {} }
        });
        const rr = res && res.result ? res.result : null;
        if (rr && rr.code === 200) {
          const num = rr.data && typeof rr.data.updated === 'number' ? rr.data.updated : 0;
          const msg = num > 0 ? `已统一 ${num} 个账号的部门为工程部` : '部门已是最新，无需变更';
          uni.showToast({ title: msg, icon: 'none' });
          if (num > 0) {
            this.pageNum = 1;
            this.reload();
          }
        } else {
          const msg = rr && rr.message ? String(rr.message) : '操作失败';
          uni.showToast({ title: msg, icon: 'none' });
        }
      } catch (e) {
        uni.showToast({ title: '操作失败', icon: 'none' });
      }
    },
    async resetPassword(u) {
      const id = u && u._id;
      if (!id) return;
      const username = u && u.username ? String(u.username) : '';
      const defaultPwd = '123456';
      try {
        const res = await uniCloud.callFunction({
          name: 'users',
          data: { action: 'update', data: { _id: id, password: defaultPwd } }
        });
        const rr = res && res.result ? res.result : null;
        if (rr && rr.code === 200) {
          const msg = username.length > 0 ? `已重置为 ${defaultPwd}` : '重置成功';
          uni.showToast({ title: msg, icon: 'none' });
        } else {
          const msg = rr && rr.message ? String(rr.message) : '重置失败';
          uni.showToast({ title: msg, icon: 'none' });
        }
      } catch (e) {
        uni.showToast({ title: '重置失败', icon: 'none' });
      }
    },
    async removeUser(u) {
      const id = u && u._id;
      if (!id) return;
      const that = this;
      uni.showModal({
        title: '确认删除',
        content: '确定要删除该账号吗？',
        success(res) {
          if (res && res.confirm) {
            that.doRemove(id);
          }
        }
      });
    },
    async doRemove(id) {
      try {
        const res = await uniCloud.callFunction({
          name: 'users',
          data: { action: 'delete', data: { _id: id } }
        });
        const rr = res && res.result ? res.result : null;
        if (rr && rr.code === 200) {
          uni.showToast({ title: '删除成功', icon: 'success' });
          this.pageNum = 1;
          this.reload();
        } else {
          const msg = rr && rr.message ? String(rr.message) : '删除失败';
          uni.showToast({ title: msg, icon: 'none' });
        }
      } catch (e) {
        uni.showToast({ title: '删除失败', icon: 'none' });
      }
    }
  }
};
</script>

<style>
.container { padding: 12px; background:#f5f7fa; box-sizing:border-box; min-height:100vh; }
.header { margin-bottom: 8px; }
.title { font-size: 20px; font-weight: 700; }
.toolbar { margin-bottom:8px; display:flex; flex-direction:row; justify-content:space-between; align-items:center; }
.toolbar-left { display:flex; flex-direction:row; align-items:center; flex:1; }
.toolbar-right { display:flex; flex-direction:row; align-items:center; }
.search-input { flex:1; border:1px solid #ddd; border-radius:6px; padding:6px 8px; margin-right:6px; font-size:12px; background:#fff; }
.filter-picker { margin-right:6px; }
.filter-picker-text { padding:6px 8px; border:1px solid #ddd; border-radius:6px; background:#fff; font-size:12px; color:#333; }
.btn { border:none; border-radius:6px; padding:6px 10px; background:#e0e0e0; color:#333; font-size:12px; }
.btn.primary { background:#409eff; color:#fff; }

.table-scroll { max-height: calc(100vh - 190px); width:100%; }
.table { background:#fff; border-radius:8px; border:1px solid #eee; min-width:720px; }
.table-header { flex-direction:row; display:flex; padding:8px; border-bottom:1px solid #eee; background:#f5f7fa; }
.th { font-size:12px; color:#333; font-weight:600; }
.th-username { width:80px; }
.th-name { width:80px; }
.th-company { width:90px; }
.th-dept { width:90px; }
.th-role { width:70px; }
.th-status { width:60px; }
.th-actions { width:180px; flex-shrink:0; text-align:center; }
.table-row { flex-direction:row; display:flex; padding:8px; border-top:1px solid #f0f0f0; align-items:center; }
.td { font-size:12px; color:#333; }
.role-cell { display:flex; flex-direction:row; align-items:center; }
.role-text { font-size:12px; color:#333; }
.worker-warning-icon { margin-left:4px; font-size:12px; color:#f56c6c; }
.actions-cell { width:180px; flex-shrink:0; display:flex; flex-direction:row; flex-wrap:nowrap; justify-content:flex-end; }
.small-btn { margin-left:4px; padding:4px 5px; font-size:11px; border-radius:4px; border:1px solid #dcdfe6; background:#fff; color:#333; }
.small-btn.danger { border-color:#f56c6c; color:#f56c6c; }
.status-tag { padding:2px 6px; border-radius:10px; font-size:11px; }
.status-active { background:#e1f3d8; color:#67c23a; }
.status-disabled { background:#fef0f0; color:#f56c6c; }
.empty-row { padding:16px; justify-content:center; align-items:center; display:flex; }
.empty-text { font-size:13px; color:#999; }

.refresh-bar { padding:16rpx 0 24rpx; display:flex; justify-content:center; background-color:#ffffff; }
.refresh-btn { padding:8rpx 32rpx; font-size:26rpx; border-radius:8rpx; border:2rpx solid #4a90e2; color:#4a90e2; background-color:#ffffff; }

.pagination { margin-top:8px; display:flex; flex-direction:row; justify-content:center; align-items:center; }
.page-btn { border:1px solid #ddd; border-radius:4px; padding:4px 8px; margin:0 6px; font-size:12px; background:#fff; }
.page-info { font-size:12px; color:#666; }

.modal-overlay { position:fixed; left:0; right:0; top:0; bottom:0; background:rgba(0,0,0,0.3); display:flex; justify-content:center; align-items:center; z-index:999; }
.modal { width:86%; background:#fff; border-radius:10px; padding:12px; box-sizing:border-box; }
.modal-title { font-size:16px; font-weight:700; margin-bottom:8px; }
.modal-body { max-height:60vh; overflow-y:auto; }
.input { border:1px solid #ddd; border-radius:6px; padding:8px 10px; margin-bottom:8px; font-size:13px; }
.picker-field { margin-bottom:8px; }
.picker-field-text { border:1px solid #ddd; border-radius:6px; padding:8px 10px; font-size:13px; background:#fff; }
.modal-actions { margin-top:8px; display:flex; flex-direction:row; justify-content:flex-end; }
.multi-dept-row { margin-bottom:8px; }
.multi-dept-label { font-size:13px; color:#333; margin-bottom:4px; display:block; }
.multi-dept-tags { display:flex; flex-direction:row; flex-wrap:wrap; }
.dept-tag { margin-right:6px; margin-bottom:6px; }
.dept-tag-inner { display:flex; flex-direction:row; align-items:center; padding:4px 8px; border-radius:16px; border:1px solid #ddd; background:#fff; }
.dept-check { width:14px; text-align:center; margin-right:4px; font-size:12px; color:transparent; }
.dept-check-selected { color:#409eff; }
.dept-tag-text { font-size:12px; color:#333; }
.dept-tag-selected { color:#409eff; font-weight:500; }
.multi-role-row { margin-bottom:8px; }
.multi-role-label { font-size:13px; color:#333; margin-bottom:4px; display:block; }
.multi-role-tags { display:flex; flex-direction:row; flex-wrap:wrap; }
.role-tag { margin-right:6px; margin-bottom:6px; }
.role-tag-inner { display:flex; flex-direction:row; align-items:center; padding:4px 8px; border-radius:16px; border:1px solid #ddd; background:#fff; }
.role-check { width:14px; text-align:center; margin-right:4px; font-size:12px; color:transparent; }
.role-check-selected { color:#409eff; }
.role-tag-text { font-size:12px; color:#333; }
.role-tag-selected { color:#409eff; font-weight:500; }
</style>
