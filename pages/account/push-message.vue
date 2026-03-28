<template>
  <view class="container">
    <view class="header">
      <text class="title">推送消息</text>
    </view>
    <view class="card">
      <view class="form-item">
        <text class="label">推送标题</text>
        <input class="input" v-model="form.title" placeholder="请输入推送标题" />
      </view>
      <view class="form-item">
        <text class="label">推送内容</text>
        <textarea class="textarea" v-model="form.content" placeholder="请输入推送内容" />
      </view>
      <view class="form-item">
        <text class="label">链接地址(可选)</text>
        <input class="input" v-model="form.link" placeholder="例如 https://example.com/download" />
      </view>
      <view class="form-item">
        <text class="label">接收人</text>
        <view class="receiver-toolbar">
          <input class="input" v-model="keyword" placeholder="按姓名/账号/角色搜索" @input="filterUsers" @confirm="filterUsers" />
          <picker
            class="role-picker-wrap"
            mode="selector"
            :range="roleFilterOptions"
            range-key="label"
            :value="roleFilterIndex"
            @change="onRoleFilterChange"
          >
            <view class="role-picker">{{ currentRoleFilterLabel }}</view>
          </picker>
          <picker
            class="dept-picker-wrap"
            mode="selector"
            :range="deptFilterOptions"
            range-key="label"
            :value="deptFilterIndex"
            @change="onDeptFilterChange"
          >
            <view class="dept-picker">{{ currentDeptFilterLabel }}</view>
          </picker>
          <button class="btn" @click="toggleSelectAll">
            {{ allVisibleSelected ? '取消全选' : '全选当前列表' }}
          </button>
        </view>
        <scroll-view class="receiver-list" scroll-y="true">
          <view
            v-for="u in filteredUsers"
            :key="u._id"
            class="receiver-item"
            @click="toggleUser(u)"
          >
            <view class="checkbox" :class="{ checked: isSelected(u._id) }">
              <view class="checkbox-inner" />
            </view>
            <view class="receiver-info">
              <text class="receiver-name">{{ displayUserName(u) }}</text>
              <text class="receiver-meta">账号：{{ u.username }} | 部门：{{ u.department || '-' }} | 角色：{{ displayUserRoles(u) }}</text>
            </view>
          </view>
          <view v-if="!loading && filteredUsers.length === 0" class="empty">
            <text>暂无可选接收人</text>
          </view>
          <view v-if="loading" class="loading">
            <text>正在加载用户列表...</text>
          </view>
        </scroll-view>
        <view class="selected-summary">
          <text>已选择 {{ selectedIds.length }} 人</text>
        </view>
      </view>
      <view class="actions">
        <button class="btn primary" :disabled="sending" @click="submit">
          {{ sending ? '发送中...' : '发送推送消息' }}
        </button>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      form: {
        title: '',
        content: '',
        link: ''
      },
      users: [],
      filteredUsers: [],
      selectedIds: [],
      keyword: '',
      roleFilterIndex: 0,
      deptFilterIndex: 0,
      loading: false,
      sending: false
    }
  },
  onShow() {
    this.ensureDeveloper()
    this.loadUsers()
  },
  computed: {
    roleFilterOptions() {
      const list = [
        { label: '全部角色', value: '' },
        { label: '开发/管理员', value: 'developer' },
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
      ]
      const has = {}
      list.forEach(item => {
        has[item.value] = true
      })
      this.users.forEach(u => {
        const roles = this.collectUserRoles(u)
        roles.forEach(role => {
          if (!role || has[role]) return
          list.push({ label: role, value: role })
          has[role] = true
        })
      })
      return list
    },
    currentRoleFilterLabel() {
      const option = this.roleFilterOptions[this.roleFilterIndex]
      return option && option.label ? option.label : '全部角色'
    },
    deptFilterOptions() {
      const list = [{ label: '全部部门', value: '' }]
      const has = { '': true }
      this.users.forEach(u => {
        const depts = this.collectUserDepartments(u)
        depts.forEach(dept => {
          if (!dept || has[dept]) return
          list.push({ label: dept, value: dept })
          has[dept] = true
        })
      })
      return list
    },
    currentDeptFilterLabel() {
      const option = this.deptFilterOptions[this.deptFilterIndex]
      return option && option.label ? option.label : '全部部门'
    },
    allVisibleSelected() {
      if (!this.filteredUsers.length) return false
      const ids = this.filteredUsers.map(u => u._id).filter(id => !!id)
      if (!ids.length) return false
      return ids.every(id => this.selectedIds.includes(id))
    }
  },
  methods: {
    ensureDeveloper() {
      const raw = uni.getStorageSync('current_user')
      const cur = raw != null ? raw : {}
      const rolesRaw = Array.isArray(cur.roles) ? cur.roles : []
      const list = []
      const addRole = (val) => {
        const r0 = (val || '').toLowerCase()
        let r = r0 === 'approver' || r0 === 'approve'
          ? 'approve'
          : (r0 === 'manager' || r0 === 'manger'
            ? 'manger'
            : (r0 === 'developer' || r0 === 'admin' || r0 === 'develop'
              ? 'developer'
              : r0))
        if (r && !list.includes(r)) {
          list.push(r)
        }
      }
      rolesRaw.forEach(v => addRole(v))
      if (cur.role) {
        addRole(cur.role)
      }
      const isDeveloper = list.includes('developer')
      if (!isDeveloper) {
        uni.showToast({ title: '无权限访问推送消息', icon: 'none' })
        setTimeout(() => {
          if (typeof uni !== 'undefined' && uni && typeof uni.navigateBack === 'function') {
            uni.navigateBack()
          }
        }, 800)
      }
    },
    async loadUsers() {
      if (this.loading) return
      this.loading = true
      try {
        const curRaw = uni.getStorageSync('current_user')
        const cur = curRaw != null ? curRaw : {}
        const company = cur && cur.company ? String(cur.company) : ''
        const payload = {
          pageNum: 1,
          pageSize: 500,
          status: 'active'
        }
        if (company) {
          payload.company = company
        }
        const res = await uniCloud.callFunction({
          name: 'users',
          data: { action: 'list', data: payload }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && rr.data && Array.isArray(rr.data.list)) {
          this.users = rr.data.list
          if (this.roleFilterIndex > this.roleFilterOptions.length - 1) {
            this.roleFilterIndex = 0
          }
          if (this.deptFilterIndex > this.deptFilterOptions.length - 1) {
            this.deptFilterIndex = 0
          }
          this.filterUsers()
        } else {
          const msg = rr && rr.message ? String(rr.message) : '加载用户失败'
          uni.showToast({ title: msg, icon: 'none' })
        }
      } catch (e) {
        uni.showToast({ title: '加载用户失败', icon: 'none' })
      } finally {
        this.loading = false
      }
    },
    onRoleFilterChange(e) {
      let idx = 0
      const raw = e && e.detail ? e.detail.value : 0
      if (typeof raw === 'number') {
        idx = raw
      } else {
        const parsed = Number(raw)
        if (!isNaN(parsed)) {
          idx = parsed
        }
      }
      const max = this.roleFilterOptions.length - 1
      if (idx < 0) idx = 0
      if (idx > max) idx = max
      this.roleFilterIndex = idx
      this.filterUsers()
    },
    onDeptFilterChange(e) {
      let idx = 0
      const raw = e && e.detail ? e.detail.value : 0
      if (typeof raw === 'number') {
        idx = raw
      } else {
        const parsed = Number(raw)
        if (!isNaN(parsed)) {
          idx = parsed
        }
      }
      const max = this.deptFilterOptions.length - 1
      if (idx < 0) idx = 0
      if (idx > max) idx = max
      this.deptFilterIndex = idx
      this.filterUsers()
    },
    filterUsers() {
      const kw = typeof this.keyword === 'string' ? this.keyword.trim().toLowerCase() : ''
      const roleOption = this.roleFilterOptions[this.roleFilterIndex]
      const roleValue = roleOption && roleOption.value ? String(roleOption.value) : ''
      const deptOption = this.deptFilterOptions[this.deptFilterIndex]
      const deptValue = deptOption && deptOption.value ? String(deptOption.value) : ''
      this.filteredUsers = this.users.filter(u => {
        if (!u) return false
        const name = u.name ? String(u.name).toLowerCase() : ''
        const username = u.username ? String(u.username).toLowerCase() : ''
        const depts = this.collectUserDepartments(u)
        const deptText = depts.join(' ')
        const roles = this.collectUserRoles(u)
        const roleText = roles.map(r => this.displayRole(r).toLowerCase()).join(' ')
        const roleRaw = roles.join(' ')
        const keywordMatched = !kw || name.includes(kw) || username.includes(kw) || deptText.includes(kw) || roleRaw.includes(kw) || roleText.includes(kw)
        const roleMatched = !roleValue || roles.includes(roleValue)
        const deptMatched = !deptValue || depts.includes(deptValue)
        return keywordMatched && roleMatched && deptMatched
      })
    },
    normalizeRole(val) {
      const r0 = val != null ? String(val).trim().toLowerCase() : ''
      if (!r0) return ''
      if (r0 === 'approver' || r0 === 'approve') return 'approve'
      if (r0 === 'manager' || r0 === 'manger') return 'manger'
      if (r0 === 'developer' || r0 === 'admin' || r0 === 'develop') return 'developer'
      if (r0 === 'report' || r0 === 'reporter') return 'reporter'
      if (r0 === 'audit' || r0 === 'auditor') return 'auditor'
      if (r0 === 'record' || r0 === 'recorder') return 'recorder'
      if (r0 === 'achive' || r0 === 'archive') return 'achive'
      return r0
    },
    collectUserRoles(u) {
      const list = []
      const add = (v) => {
        const r = this.normalizeRole(v)
        if (r && !list.includes(r)) {
          list.push(r)
        }
      }
      if (u && Array.isArray(u.roles)) {
        u.roles.forEach(v => add(v))
      }
      if (u && u.role != null) {
        add(u.role)
      }
      return list
    },
    collectUserDepartments(u) {
      const list = []
      const add = (v) => {
        const dept = v != null ? String(v).trim() : ''
        if (dept && !list.includes(dept)) {
          list.push(dept)
        }
      }
      if (u && u.department != null) {
        add(u.department)
      }
      if (u && Array.isArray(u.departments)) {
        u.departments.forEach(v => add(v))
      }
      return list
    },
    toggleUser(u) {
      if (!u || !u._id) return
      const id = u._id
      const idx = this.selectedIds.indexOf(id)
      if (idx >= 0) {
        this.selectedIds.splice(idx, 1)
      } else {
        this.selectedIds.push(id)
      }
    },
    isSelected(id) {
      if (!id) return false
      return this.selectedIds.includes(id)
    },
    toggleSelectAll() {
      if (!this.filteredUsers.length) return
      const ids = this.filteredUsers.map(u => u._id).filter(id => !!id)
      if (!ids.length) return
      if (this.allVisibleSelected) {
        this.selectedIds = this.selectedIds.filter(id => !ids.includes(id))
      } else {
        const set = new Set(this.selectedIds)
        ids.forEach(id => set.add(id))
        this.selectedIds = Array.from(set)
      }
    },
    displayUserName(u) {
      if (!u) return ''
      const name = u.name != null ? String(u.name).trim() : ''
      const username = u.username != null ? String(u.username).trim() : ''
      if (name) return name
      return username
    },
    displayRole(role) {
      const r = typeof role === 'string' ? role : ''
      if (r === 'developer') return '开发/管理员'
      if (r === 'admin_2') return '二级管理员'
      if (r === 'approve' || r === 'approver') return '审批'
      if (r === 'manger' || r === 'manager') return '经理'
      if (r === 'reporter') return '上报人员'
      if (r === 'auditor') return '审核人员'
      if (r === 'recorder') return '记录人员'
      if (r === 'in_house') return '入库'
      if (r === 'out_house') return '出库'
      if (r === 'worker') return '领料'
      if (r === 'debugger') return '调试'
      if (r === 'judge') return '稽核'
      if (r === 'achive' || r === 'archive') return '归档'
      return r || '-'
    },
    displayUserRoles(u) {
      const roles = this.collectUserRoles(u)
      if (!roles.length) return '-'
      return roles.map(role => this.displayRole(role)).join('、')
    },
    getUtf8ByteLength(text) {
      const str = text != null ? String(text) : ''
      try {
        if (typeof TextEncoder !== 'undefined') {
          return new TextEncoder().encode(str).length
        }
      } catch (e) {}
      try {
        return unescape(encodeURIComponent(str)).length
      } catch (e) {
        return str.length
      }
    },
    async submit() {
      const title = this.form.title != null ? String(this.form.title).trim() : ''
      const content = this.form.content != null ? String(this.form.content).trim() : ''
      const link = this.form.link != null ? String(this.form.link).trim() : ''
      const titleBytes = this.getUtf8ByteLength(title)
      const contentBytes = this.getUtf8ByteLength(content)
      if (!title) {
        uni.showToast({ title: '请输入推送标题', icon: 'none' })
        return
      }
      if (!content) {
        uni.showToast({ title: '请输入推送内容', icon: 'none' })
        return
      }
      if (titleBytes >= 60) {
        uni.showToast({ title: '标题长度需小于60字节', icon: 'none' })
        return
      }
      if (contentBytes >= 500) {
        uni.showToast({ title: '内容长度需小于500字节', icon: 'none' })
        return
      }
      if (!this.selectedIds.length) {
        uni.showToast({ title: '请选择至少一位接收人', icon: 'none' })
        return
      }
      if (this.sending) return
      this.sending = true
      try {
        const res = await uniCloud.callFunction({
          name: 'users',
          data: {
            action: 'sendPushMessage',
            data: {
              title,
              content,
              link,
              recipientIds: this.selectedIds
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200) {
          uni.showToast({ title: '发送成功', icon: 'success' })
        } else {
          const msg = rr && rr.message ? String(rr.message) : '发送失败'
          uni.showToast({ title: msg, icon: 'none' })
        }
      } catch (e) {
        uni.showToast({ title: '发送失败', icon: 'none' })
      } finally {
        this.sending = false
      }
    }
  }
}
</script>

<style>
.container {
  padding: 12px;
}
.header {
  margin-bottom: 12px;
}
.title {
  font-size: 20px;
  font-weight: bold;
}
.card {
  background-color: #ffffff;
  border-radius: 8px;
  padding: 12px;
}
.form-item {
  margin-bottom: 12px;
}
.label {
  font-size: 14px;
  margin-bottom: 4px;
  display: block;
}
.input {
  border: 1px solid #ddd;
  border-radius: 4px;
  padding: 6px 8px;
  font-size: 14px;
}
.textarea {
  border: 1px solid #ddd;
  border-radius: 4px;
  padding: 6px 8px;
  font-size: 14px;
  min-height: 80px;
}
.receiver-toolbar {
  flex-direction: row;
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  flex-wrap: wrap;
  row-gap: 8px;
}
.receiver-toolbar .input {
  flex: 1;
  margin-right: 8px;
  min-width: 140px;
}
.role-picker-wrap {
  margin-right: 8px;
}
.dept-picker-wrap {
  margin-right: 8px;
}
.role-picker {
  border: 1px solid #ddd;
  border-radius: 4px;
  padding: 6px 8px;
  font-size: 12px;
  color: #555555;
  background-color: #ffffff;
}
.dept-picker {
  border: 1px solid #ddd;
  border-radius: 4px;
  padding: 6px 8px;
  font-size: 12px;
  color: #555555;
  background-color: #ffffff;
}
.btn {
  padding: 6px 12px;
  font-size: 14px;
  border-radius: 4px;
  background-color: #f0f0f0;
}
.btn.primary {
  background-color: #007aff;
  color: #ffffff;
}
.receiver-list {
  max-height: 260px;
  border: 1px solid #eee;
  border-radius: 4px;
}
.receiver-item {
  flex-direction: row;
  display: flex;
  align-items: center;
  padding: 8px;
  border-bottom-width: 1px;
  border-bottom-color: #f2f2f2;
  border-bottom-style: solid;
}
.receiver-item:last-child {
  border-bottom-width: 0;
}
.checkbox {
  width: 18px;
  height: 18px;
  border-radius: 3px;
  border-width: 1px;
  border-style: solid;
  border-color: #ccc;
  margin-right: 8px;
  align-items: center;
  justify-content: center;
  display: flex;
}
.checkbox-inner {
  width: 12px;
  height: 12px;
  border-radius: 2px;
}
.checkbox.checked {
  border-color: #007aff;
  background-color: #007aff;
}
.checkbox.checked .checkbox-inner {
  background-color: #ffffff;
}
.receiver-info {
  flex: 1;
}
.receiver-name {
  font-size: 14px;
  font-weight: 500;
}
.receiver-meta {
  font-size: 12px;
  color: #888888;
  margin-top: 2px;
}
.empty,
.loading {
  padding: 12px;
  align-items: center;
  justify-content: center;
  display: flex;
}
.selected-summary {
  margin-top: 6px;
  font-size: 12px;
  color: #666666;
}
.actions {
  margin-top: 12px;
  align-items: flex-end;
}
</style>
