<template>
  <view class="container">
    <view class="header"><text class="title">个人中心</text></view>

    <view v-if="!loggedIn" class="card">
      <text class="desc">当前未登录</text>
      <view class="row">
        <button class="btn primary" @click="toLogin">登录</button>
        <button class="btn" @click="toRegister">注册</button>
      </view>
    </view>

    <view v-else>
      <view class="profile-card">
        <view class="avatar avatar-default"><text class="avatar-initial">{{ avatarInitial }}</text></view>
        <view class="profile-info">
          <text class="name">{{ displayName }}</text>
          <text class="meta">公司：{{ displayCompany }}</text>
          <text class="meta">部门：{{ displayDepartment }}</text>
          <text
            v-if="canSwitchDepartment"
            class="meta dept-switch"
            @click="openDeptSwitcher"
          >切换部门</text>
          <text class="meta">角色：{{ displayRole }}</text>
        </view>
      </view>

      <view class="actions-card">
        <view class="actions-grid" v-if="isDeveloper()">
          <button class="action" @click="goOAApproval">OA审批</button>
          <button class="action" @click="openDataCenter">数据管理</button>
          <button class="action" @click="openAccountAdmin">账号管理</button>
          <button class="action" @click="togglePwdForm">修改密码</button>
          <button class="action danger" @click="logout">退出登录</button>
        </view>
        <view class="actions-grid" v-else>
          <button class="action" @click="goOAApproval">OA审批</button>
          <button class="action" @click="togglePwdForm">修改密码</button>
          <button class="action danger" @click="logout">退出登录</button>
        </view>
      </view>

      <view v-if="showPwdForm" class="card">
        <text class="subtitle">修改密码</text>
        <input class="input" v-model="form.oldPassword" type="password" placeholder="原密码" />
        <input class="input" v-model="form.newPassword" type="password" placeholder="新密码" />
        <button class="btn primary" @click="changePassword">提交修改</button>
      </view>

      <view v-if="dataCenter.visible" class="modal-overlay" @click="closeDataCenter">
        <view class="modal" @click.stop>
          <text class="modal-title">数据管理</text>
          <view class="modal-list">
            <view class="modal-item" v-for="it in dataCenter.items" :key="it.path" @click="goDataItem(it)">
              <text class="modal-text">{{ it.label }}</text>
            </view>
          </view>
          <view class="modal-actions">
            <button class="btn" @click="closeDataCenter">关闭</button>
          </view>
        </view>
      </view>
    </view>
    <bottom-nav />
  </view>
</template>

<script>
import BottomNav from '../../components/bottom-nav.vue'
export default {
  components: { BottomNav },
  data() {
    return {
      user: {},
      loggedIn: false,
      form: { oldPassword: '', newPassword: '' },
      showPwdForm: false,
      dataCenter: {
        visible: false,
        items: [
          { label: '出库单', path: '/pages/warehouse/outbound/index' },
          { label: '借料单', path: '/pages/warehouse/outbound/borrow-list' },
          { label: '入库单', path: '/pages/warehouse/inbound/list' }
        ]
      }
    }
  },
  onShow() {
    this.loadUser()
  },
  computed: {
    avatarInitial() {
      const u = this.user || {}
      const name = typeof u.name === 'string' ? u.name : ''
      const username = typeof u.username === 'string' ? u.username : ''
      const base = name.length > 0 ? name : (username.length > 0 ? username : '')
      const n = base.trim()
      if (n.length === 0) return '用'
      const ch = n.charAt(0)
      return ch.toUpperCase()
    },
    displayName() {
      const u = this.user || {}
      const name = typeof u.name === 'string' ? u.name : ''
      const username = typeof u.username === 'string' ? u.username : ''
      const base = name.length > 0 ? name : (username.length > 0 ? username : '-')
      return base
    },
    displayCompany() {
      const u = this.user || {}
      const c = typeof u.company === 'string' ? u.company : ''
      return c.length > 0 ? c : '-'
    },
    displayDepartment() {
      const u = this.user || {}
      const d = typeof u.department === 'string' ? u.department : ''
      return d.length > 0 ? d : '-'
    },
    displayRole() {
      const u = this.user || {}
      const r = typeof u.role === 'string' ? u.role : ''
      return r.length > 0 ? r : '-'
    },
    canSwitchDepartment() {
      const u = this.user || {}
      const list = Array.isArray(u.departments)
        ? u.departments.filter(d => typeof d === 'string' && d.trim().length > 0)
        : []
      const primary = typeof u.department === 'string' ? u.department.trim() : ''
      if (primary && !list.includes(primary)) {
        list.unshift(primary)
      }
      return list.length > 1
    }
  },
  methods: {
    loadUser() {
      const raw = uni.getStorageSync('current_user')
      const cur = raw != null ? raw : {}
      this.user = cur
      const username = typeof cur.username === 'string' ? cur.username : ''
      this.loggedIn = username.length > 0
    },
    toLogin() {
      uni.navigateTo({ url: '/pages/account/login' })
    },
    toRegister() {
      uni.navigateTo({ url: '/pages/account/register' })
    },
    logout() {
      uni.removeStorageSync('current_user')
      this.loadUser()
      uni.showToast({ title: '已退出登录', icon: 'none' })
    },
    isDeveloper() {
      const u = this.user || {}
      const baseRole = typeof u.role === 'string' ? u.role : ''
      const r = baseRole.toLowerCase()
      return r === 'developer' || r === 'admin'
    },
    goOAApproval() {
      uni.navigateTo({ url: '/pages/warehouse/approval/index' })
    },
    openDataCenter() {
      this.dataCenter.visible = true
    },
    closeDataCenter() {
      this.dataCenter.visible = false
    },
    goDataItem(it) {
      this.dataCenter.visible = false
      if (it == null) return
      const path = typeof it.path === 'string' ? it.path : ''
      if (path.length === 0) return
      uni.navigateTo({ url: path })
    },
    openAccountAdmin() {
      uni.navigateTo({ url: '/pages/account/admin' })
    },
    togglePwdForm() {
      this.showPwdForm = !this.showPwdForm
    },
    openDeptSwitcher() {
      const u = this.user || {}
      const list = Array.isArray(u.departments)
        ? u.departments.filter(d => typeof d === 'string' && d.trim().length > 0)
        : []
      const primary = typeof u.department === 'string' ? u.department.trim() : ''
      if (primary && !list.includes(primary)) {
        list.unshift(primary)
      }
      if (!list.length) {
        uni.showToast({ title: '暂无可切换的部门', icon: 'none' })
        return
      }
      uni.showActionSheet({
        itemList: list,
        success: (res) => {
          const idx = typeof res.tapIndex === 'number' ? res.tapIndex : -1
          if (idx < 0 || idx >= list.length) return
          const nextDept = list[idx]
          if (!nextDept) return
          this.applyDepartment(nextDept)
        }
      })
    },
    applyDepartment(dept) {
      const d = dept != null ? String(dept).trim() : ''
      if (!d) return
      const u = this.user || {}
      const baseList = Array.isArray(u.departments) ? u.departments : []
      const list = baseList.filter(it => typeof it === 'string' && it.trim().length > 0)
      if (!list.includes(d)) {
        list.push(d)
      }
      const nu = { ...u, department: d, departments: list }
      this.user = nu
      uni.setStorageSync('current_user', nu)
      uni.showToast({ title: '已切换部门为 ' + d, icon: 'none' })
    },
    async changePassword() {
      const oldRaw = this.form.oldPassword
      const newRaw = this.form.newPassword
      const oldPwd = oldRaw != null ? `${oldRaw}` : ''
      const newPwd = newRaw != null ? `${newRaw}` : ''
      if (oldPwd.length === 0 || newPwd.length === 0) {
        uni.showToast({ title: '请输入原密码和新密码', icon: 'none' })
        return
      }
      try {
        const res = await uniCloud.callFunction({
          name: 'users',
          data: {
            action: 'changePassword',
            data: { username: this.user.username, oldPassword: oldPwd, newPassword: newPwd }
          }
        })
        if (res?.result?.code === 200) {
          uni.showToast({ title: '修改成功', icon: 'success' })
          this.form.oldPassword = ''
          this.form.newPassword = ''
        } else {
          const msg = res?.result?.message
          const text = msg != null ? `${msg}` : '修改失败'
          uni.showToast({ title: text, icon: 'none' })
        }
      } catch (e) {
        uni.showToast({ title: '修改失败', icon: 'none' })
      }
    }
  }
}
</script>

<style>
.container { padding: 16px; background:#f5f7fa; box-sizing:border-box; }
.header { margin-bottom: 12px; }
.title { font-size: 20px; font-weight: 700; }
.card { background:#fff; border:1px solid #eee; border-radius:8px; padding:12px; margin-bottom:12px; }
.row { display:flex; }
.profile-card { display:flex; flex-direction:row; flex-wrap:nowrap; align-items:center; background:#fff; border:1px solid #eee; border-radius:12px; padding:16px; box-shadow: 0 2px 8px rgba(0,0,0,0.06); }
.avatar { width:88px; height:88px; border-radius:999px; border:1px solid #ddd; flex-shrink:0; }
.avatar-default { background: linear-gradient(135deg, #eef2f7 0%, #dfe7f3 100%); display:flex; align-items:center; justify-content:center; }
.avatar-initial { font-size:28px; color:#3a5a99; font-weight:700; }
.profile-info { flex:1; display:flex; flex-direction:column; }
.profile-info .name { margin-bottom:8px; }
.name { font-size:22px; font-weight:700; }
.meta { color:#333; font-size:16px; }
.dept-switch { color:#409eff; margin-top:4px; }
.actions-card { margin-top:12px; background:#fff; border:1px solid #eee; border-radius:12px; padding:12px; }
.actions-grid { display:flex; flex-wrap:wrap; }
.action { background:#f5f5f5; border:none; border-radius:8px; padding:12px; font-size:14px; flex: 1 0 30%; margin-right:10px; margin-bottom:10px; }
.action.danger { background:#f56c6c; color:#fff; }
.subtitle { font-size: 16px; font-weight: 700; margin-bottom: 8px; }
.input { border:1px solid #ddd; border-radius:6px; padding:10px; margin-bottom:8px; }
.btn { border:none; border-radius:6px; padding:10px 14px; background:#eee; }
.btn.primary { background:#409eff; color:#fff; }
.btn.danger { background:#f56c6c; color:#fff; }
.modal-overlay { position:fixed; left:0; top:0; width:100%; height:100%; background:rgba(0,0,0,0.35); display:flex; align-items:center; justify-content:center; z-index:9999; }
.modal { background:#fff; width:90%; max-width:600px; border-radius:8px; box-shadow:0 8px 24px rgba(0,0,0,0.2); padding:16px; }
.modal-title { font-size:16px; font-weight:700; margin-bottom:8px; }
.modal-list { display:flex; flex-direction:column; }
.modal-item { margin-bottom:8px; }
.modal-item { padding:10px; border:1px dashed #eee; border-radius:6px; }
.modal-text { font-size:14px; }
.modal-actions { margin-top:12px; display:flex; justify-content:flex-end; }
.row .btn { margin-right:10px; }
.profile-info { margin-left:44px; }
</style>
