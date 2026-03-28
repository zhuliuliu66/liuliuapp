<template>
  <view class="container">
    <view class="header"><text class="title">账号登录</text></view>
    <view class="card">
      <input class="input" v-model="form.username" placeholder="用户名" />
      <input class="input" v-model="form.password" type="password" placeholder="密码" />
      <button class="btn primary" @click="login">登录</button>
      <view class="row">
        <text class="link" @click="toRegister">没有账号？去注册</text>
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
    return { form: { username: '', password: '' } }
  },
  methods: {
    async login() {
      const username = this.form.username != null ? `${this.form.username}` : ''
      const password = this.form.password != null ? `${this.form.password}` : ''
      if (username.length === 0 || password.length === 0) {
        uni.showToast({ title: '请输入用户名和密码', icon: 'none' })
        return
      }
      try {
        const res = await uniCloud.callFunction({ name: 'users', data: { action: 'login', data: { username, password } } })
        if (res && res.result && res.result.code === 200) {
          const rawUser = res.result.data
          const u = rawUser != null ? rawUser : {}
          uni.setStorageSync('current_user', u)
          try {
            const cidRaw = uni.getStorageSync('push_client_id')
            const cid = cidRaw != null ? `${cidRaw}`.trim() : ''
            const uname = u && u.username != null ? `${u.username}`.trim() : ''
            if (cid && uname && typeof uniCloud !== 'undefined' && uniCloud && typeof uniCloud.callFunction === 'function') {
              uniCloud.callFunction({
                name: 'users',
                data: {
                  action: 'updatePushClientId',
                  data: {
                    username: uname,
                    pushClientId: cid,
                    platform: 'android'
                  }
                }
              })
            }
          } catch (e2) {}
          uni.showToast({
            title: '登录成功',
            icon: 'success',
            duration: 1500
          })
          setTimeout(() => {
            if (typeof uni !== 'undefined' && uni && typeof uni.reLaunch === 'function') {
              uni.reLaunch({ url: '/pages/account/index' })
            } else if (typeof uni !== 'undefined' && uni && typeof uni.switchTab === 'function') {
              uni.switchTab({ url: '/pages/account/index' })
            }
          }, 1500)
        } else {
          const msg = res && res.result ? res.result.message : ''
          const text = msg != null && `${msg}`.length > 0 ? `${msg}` : '登录失败'
          uni.showToast({ title: text, icon: 'none' })
        }
      } catch (e) {
        uni.showToast({ title: '登录失败', icon: 'none' })
      }
    },
    toRegister() {
      uni.showToast({ title: '当前不支持注册功能', icon: 'none' })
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
.btn { border:none; border-radius:6px; padding:10px 14px; background:#409eff; color:#fff; }
.row { margin-top:8px; }
.link { color:#409eff; }
</style>
