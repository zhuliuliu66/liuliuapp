import App from './App'

// #ifndef VUE3
import Vue from 'vue'
import './uni.promisify.adaptor'
Vue.config.productionTip = false
Vue.mixin({
  onShow() {
    try {
      const info = typeof uni !== 'undefined' && uni && typeof uni.getSystemInfoSync === 'function'
        ? uni.getSystemInfoSync()
        : {}
      const platform = info && info.platform != null ? String(info.platform).toLowerCase() : ''
      if ((platform === 'android' || platform === 'ios') && typeof uni.hideTabBar === 'function') {
        uni.hideTabBar({ animation: false })
        setTimeout(() => {
          uni.hideTabBar({ animation: false })
        }, 80)
      }
    } catch (e) {}
  }
})
App.mpType = 'app'
const app = new Vue({
  ...App
})
app.$mount()
// #endif

// #ifdef VUE3
import { createSSRApp } from 'vue'
export function createApp() {
  const app = createSSRApp(App)
  return {
    app
  }
}
// #endif
