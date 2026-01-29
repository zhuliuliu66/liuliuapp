<template>
  <view class="container">
    <view class="header"><text class="title">账号注册</text></view>
    <view class="card">
      <input class="input" v-model="form.username" placeholder="用户名" />
      <input class="input" v-model="form.name" placeholder="姓名" />
      <input class="input" v-model="form.company" placeholder="公司" />
      <input class="input" v-model="form.department" placeholder="部门" />
      <picker class="picker" :range="roles" :value="roleIndex" @change="onRoleChange"><view class="picker-text">{{ roles[roleIndex] }}</view></picker>
      <input class="input" v-model="form.password" type="password" placeholder="密码" />
      <button class="btn primary" @click="register">注册</button>
      <view class="row"><text class="link" @click="toLogin">已有账号？去登录</text></view>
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
      form: {
        username: '',
        name: '',
        company: '',
        department: '',
        role: 'worker',
        password: ''
      },
      roles: ['worker', 'approve', 'developer'],
      roleIndex: 0
    }
  },
  methods: {
    onRoleChange(e) {
      let raw = 0
      if (e && e.detail != null && e.detail.value != null) {
        raw = e.detail.value
      }
      let idx = 0
      if (typeof raw === 'number') {
        idx = raw
      } else if (typeof raw === 'string') {
        const parsed = parseInt(raw, 10)
        idx = isNaN(parsed) ? 0 : parsed
      }
      if (idx < 0 || idx >= this.roles.length) {
        idx = 0
      }
      this.roleIndex = idx
      this.form.role = this.roles[this.roleIndex]
    },
    async register() {
      const username = this.form.username != null ? `${this.form.username}` : ''
      const role = this.form.role != null ? `${this.form.role}` : ''
      const password = this.form.password != null ? `${this.form.password}` : ''
      if (username.length === 0 || role.length === 0 || password.length === 0) {
        uni.showToast({ title: '请填写必填项', icon: 'none' })
        return
      }
      try {
        const res = await uniCloud.callFunction({
          name: 'users',
          data: { action: 'add', data: this.form }
        })
        if (res && res.result && res.result.code === 200) {
          uni.showToast({ title: '注册成功', icon: 'success' })
          uni.navigateTo({ url: '/pages/account/login' })
        } else {
          const msg = res && res.result ? res.result.message : ''
          const text = msg != null && `${msg}`.length > 0 ? `${msg}` : '注册失败'
          uni.showToast({ title: text, icon: 'none' })
        }
      } catch (e) {
        uni.showToast({ title: '注册失败', icon: 'none' })
      }
    },
    toLogin() {
      uni.navigateTo({ url: '/pages/account/login' })
    }
  }
}
</script>

<style>
.container { padding: 16px; }
.header { margin-bottom: 12px; }
.title { font-size: 20px; font-weight: 700; }
.card { background:#fff; border:1px solid #eee; border-radius:8px; padding:12px; }
.input { border:1px solid #ddd; border-radius:6px; padding:10px; margin-bottom:8px; }
.picker { border:1px solid #ddd; border-radius:6px; padding:10px; margin-bottom:8px; }
.picker-text { color:#333; }
.btn { border:none; border-radius:6px; padding:10px 14px; background:#409eff; color:#fff; }
.row { margin-top:8px; }
.link { color:#409eff; }
</style>
