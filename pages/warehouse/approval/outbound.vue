<template>
  <view class="container">
    <view class="header">
      <text class="title">出库审批</text>
    </view>
    <view class="tabs">
      <button :class="tab==='pendingMine' ? 'tab active' : 'tab'" @click="switchTab('pendingMine')">待审批</button>
      <button :class="tab==='pendingOthers' ? 'tab active' : 'tab'" @click="switchTab('pendingOthers')">审批中</button>
      <button :class="tab==='approved' ? 'tab active' : 'tab'" @click="switchTab('approved')">待出库</button>
      <button :class="tab==='completed' ? 'tab active' : 'tab'" @click="switchTab('completed')">已出库</button>
    </view>
    <view class="list">
      <view v-if="tab==='pendingMine'">
        <view v-for="item in pendingMine" :key="item._id" class="row" @click="openOutboundDetail(item)">
          <text class="pair">单号：{{ item.order_number }}</text>
          <text class="pair">创建人：{{ item.creator }}</text>
          <text class="pair">审批人：{{ item.approver }}</text>
          <text class="pair">状态：{{ statusText(item.status) }}</text>
        </view>
        <view v-if="pendingMine.length===0" class="empty">暂无待你审批的出库单</view>
      </view>
      <view v-else-if="tab==='pendingOthers'">
        <view v-for="item in pendingOthers" :key="item._id" class="row" @click="openOutboundDetail(item)">
          <text class="pair">单号：{{ item.order_number }}</text>
          <text class="pair">创建人：{{ item.creator }}</text>
          <text class="pair">审批人：{{ item.approver }}</text>
          <text class="pair">状态：{{ statusText(item.status) }}</text>
        </view>
        <view v-if="pendingOthers.length===0" class="empty">暂无审批中的出库单</view>
      </view>
      <view v-else-if="tab==='approved'">
        <view v-for="item in approved" :key="item._id" class="row" @click="openOutboundDetail(item)">
          <text class="pair">单号：{{ item.order_number }}</text>
          <text class="pair">领用人：{{ item.recipient }}</text>
          <text class="pair">审批时间：{{ formatTime(item.approval_time) }}</text>
          <text class="pair">状态：{{ statusText(item.status) }}</text>
        </view>
        <view v-if="approved.length===0" class="empty">暂无待出库单据</view>
      </view>
      <view v-else>
        <view v-for="item in completed" :key="item._id" class="row" @click="openOutboundDetail(item)">
          <text class="pair">单号：{{ item.order_number }}</text>
          <text class="pair">领用人：{{ item.recipient }}</text>
          <text class="pair">出库完成时间：{{ formatTime(item.actual_date) }}</text>
          <text class="pair">状态：{{ statusText(item.status) }}</text>
        </view>
        <view v-if="completed.length===0" class="empty">暂无已出库单据</view>
      </view>
    </view>
    <bottom-nav />
  </view>
</template>

<script>
import BottomNav from '../../../components/bottom-nav.vue'
export default {
  components: { BottomNav },
  data() {
    return {
      tab: 'pendingMine',
      currentUser: {},
      company: '',
      currentRole: '',
      pendingMine: [],
      pendingOthers: [],
      approved: [],
      completed: []
    }
  },
  onLoad(options) {
    let t = ''
    if (options['tab'] != null) {
      t = `${options['tab']}`
    }
    if (['pendingMine','pendingOthers','approved','completed'].includes(t)) { this.tab = t }
  },
  onShow() {
    const curRaw = uni.getStorageSync('current_user')
    let cur = {}
    if (curRaw != null) { cur = curRaw }
    this.currentUser = cur
    // 使用普通对象访问属性
    this.company = cur.company || ''
    const r0 = (cur.role || '').toLowerCase()
    const r = r0 === 'approver' || r0 === 'approve'
      ? 'approve'
      : (r0 === 'manager' || r0 === 'manger'
        ? 'manger'
        : (r0 === 'developer' || r0 === 'admin' || r0 === 'develop'
          ? 'developer'
          : r0))
    this.currentRole = r
    this.loadPendingMine()
    this.loadPendingOthers()
    this.loadApproved()
    this.loadCompleted()
  },
  methods: {
    switchTab(t) { this.tab = t },
    statusText(s) {
       if (s==='pending') return '待审批';
       if (s==='approved') return '已通过';
       if (s==='rejected') return '已拒绝';
       if (s==='completed') return '已出库';
       return (s != null && `${s}`.length > 0) ? `${s}` : '-'
    },
    formatTime(ts) {
      if (ts == null || ts === 0) return '-';
      const d = new Date(String(ts));
      const y = d.getFullYear();
      const m = `${d.getMonth()+1}`.padStart(2,'0');
      const day = `${d.getDate()}`.padStart(2,'0');
      const hh = `${d.getHours()}`.padStart(2,'0');
      const mm = `${d.getMinutes()}`.padStart(2,'0');
      return `${y}-${m}-${day} ${hh}:${mm}`
    },
    async loadPendingMine() {
      if (this.currentRole === 'out_house' || this.currentRole === 'approve') {
        this.pendingMine = []
        return
      }
      try {
        const [outRes, borRes] = await Promise.all([
          uniCloud.callFunction({ name: 'outbound-order', data: { action: 'list', data: { page: 1, pageSize: 100, status: 'pending', company: this.company } } }),
          uniCloud.callFunction({ name: 'borrow-order', data: { action: 'list', data: { page: 1, pageSize: 100, company: this.company } } })
        ])
        let outList = []
        if (outRes.result != null && outRes.result.code === 200) {
          const data1 = outRes.result.data
          if (data1 != null && data1.list != null && Array.isArray(data1.list)) {
            outList = data1.list
          }
        }
        let borAll = []
        if (borRes.result != null && borRes.result.code === 200) {
          const data2 = borRes.result.data
          if (data2 != null && data2.list != null && Array.isArray(data2.list)) {
            borAll = data2.list
          }
        }
        const borList = borAll.filter((item) => {
           const st = item.status || ''
           return st === 'pending'
        }).map((it) => {
           const ni = JSON.parse(JSON.stringify(it))
           ni._docType = 'borrow'
           return ni
        })
        const outMapped = outList.map((it) => {
           const ni = JSON.parse(JSON.stringify(it))
           ni._docType = 'outbound'
           return ni
        })
        const merged = []
        merged.push(...outMapped)
        merged.push(...borList)

        const myName = this.currentUser.username || ''
        this.pendingMine = merged.filter((x) => {
           const ap = x.approver || ''
           return ap === myName
        })
      } catch (e) { this.pendingMine = [] }
    },
    async loadPendingOthers() {
      if (this.currentRole === 'out_house' || this.currentRole === 'approve') {
        this.pendingOthers = []
        return
      }
      try {
        const [outRes, borRes] = await Promise.all([
          uniCloud.callFunction({ name: 'outbound-order', data: { action: 'list', data: { page: 1, pageSize: 100, status: 'pending', company: this.company } } }),
          uniCloud.callFunction({ name: 'borrow-order', data: { action: 'list', data: { page: 1, pageSize: 100, company: this.company } } })
        ])
        let outList = []
        if (outRes.result != null && outRes.result.code === 200) {
          const data1 = outRes.result.data
          if (data1 != null && data1.list != null && Array.isArray(data1.list)) {
            outList = data1.list
          }
        }
        let borAll = []
        if (borRes.result != null && borRes.result.code === 200) {
          const data2 = borRes.result.data
          if (data2 != null && data2.list != null && Array.isArray(data2.list)) {
            borAll = data2.list
          }
        }
        const borList = borAll.filter((item) => {
           const st = item.status || ''
           return st === 'pending'
        }).map((it) => {
           const ni = JSON.parse(JSON.stringify(it))
           ni._docType = 'borrow'
           return ni
        })
        const outMapped = outList.map((it) => {
           const ni = JSON.parse(JSON.stringify(it))
           ni._docType = 'outbound'
           return ni
        })
        const merged = []
        merged.push(...outMapped)
        merged.push(...borList)

        const myName = this.currentUser.username || ''
        this.pendingOthers = merged.filter((x) => {
           const ap = x.approver || ''
           return ap !== myName
        })
      } catch (e) { this.pendingOthers = [] }
    },
    async loadApproved() {
      try {
        const [outRes, borRes] = await Promise.all([
          uniCloud.callFunction({ name: 'outbound-order', data: { action: 'list', data: { page: 1, pageSize: 100, status: 'approved', company: this.company } } }),
          uniCloud.callFunction({ name: 'borrow-order', data: { action: 'list', data: { page: 1, pageSize: 100, company: this.company } } })
        ])
        let outList = []
        if (outRes.result != null && outRes.result.code === 200) {
          const data1 = outRes.result.data
          if (data1 != null && data1.list != null && Array.isArray(data1.list)) {
            outList = data1.list
          }
        }
        let borAll = []
        if (borRes.result != null && borRes.result.code === 200) {
          const data2 = borRes.result.data
          if (data2 != null && data2.list != null && Array.isArray(data2.list)) {
            borAll = data2.list
          }
        }
        const borApproved = borAll.filter((item) => {
           const st = item.status || ''
           return st === 'approved'
        }).map((it) => {
           const ni = JSON.parse(JSON.stringify(it))
           ni._docType = 'borrow'
           return ni
        })
        const outMapped = outList.map((it) => {
           const ni = JSON.parse(JSON.stringify(it))
           ni._docType = 'outbound'
           return ni
        })
        const merged = []
        merged.push(...outMapped)
        merged.push(...borApproved)
        const uname = this.currentUser && this.currentUser.username ? String(this.currentUser.username).trim() : ''
        let list = merged
        if (uname.length > 0) {
          const roleRaw = this.currentUser.role ? String(this.currentUser.role) : ''
          const r0 = roleRaw.toLowerCase()
          const r = r0 === 'approver' || r0 === 'approve'
            ? 'approve'
            : (r0 === 'manager' || r0 === 'manger'
              ? 'manger'
              : (r0 === 'developer' || r0 === 'admin' || r0 === 'develop'
                ? 'developer'
                : r0))
          if (r !== 'developer') {
            list = merged.filter((x) => {
              const creator = x && x.creator != null ? String(x.creator).trim() : ''
              const recipient = x && x.recipient != null ? String(x.recipient).trim() : ''
              const approver = x && x.approver != null ? String(x.approver).trim() : ''
              const wa = x && x.warehouse_admin != null ? String(x.warehouse_admin).trim() : ''
              return (
                (creator && creator === uname) ||
                (recipient && recipient === uname) ||
                (approver && approver === uname) ||
                (wa && wa === uname)
              )
            })
          }
        }
        this.approved = list
      } catch (e) { this.approved = [] }
    },
    async loadCompleted() {
      try {
        const res = await uniCloud.callFunction({ name: 'outbound-order', data: { action: 'list', data: { page: 1, pageSize: 100, status: 'completed', company: this.company } } })
        let list = []
        if (res.result != null && res.result.code === 200) {
          const data = res.result.data
          if (data != null && data.list != null && Array.isArray(data.list)) {
            list = data.list
          }
        }
        const uname = this.currentUser && this.currentUser.username ? String(this.currentUser.username).trim() : ''
        if (uname.length > 0) {
          const roleRaw = this.currentUser.role ? String(this.currentUser.role) : ''
          const r0 = roleRaw.toLowerCase()
          const r = r0 === 'approver' || r0 === 'approve'
            ? 'approve'
            : (r0 === 'manager' || r0 === 'manger'
              ? 'manger'
              : (r0 === 'developer' || r0 === 'admin' || r0 === 'develop'
                ? 'developer'
                : r0))
          if (r !== 'developer') {
            list = list.filter((x) => {
              const creator = x && x.creator != null ? String(x.creator).trim() : ''
              const recipient = x && x.recipient != null ? String(x.recipient).trim() : ''
              const approver = x && x.approver != null ? String(x.approver).trim() : ''
              const wa = x && x.warehouse_admin != null ? String(x.warehouse_admin).trim() : ''
              return (
                (creator && creator === uname) ||
                (recipient && recipient === uname) ||
                (approver && approver === uname) ||
                (wa && wa === uname)
              )
            })
          }
        }
        this.completed = list
      } catch (e) { this.completed = [] }
    },
    openOutboundDetail(item) {
      const id = item._id || ''
      if (id.length === 0) { return }
      const docType = item._docType || ''
      if (docType === 'borrow') {
        uni.navigateTo({ url: `/pages/warehouse/outbound/borrow-order-detail?id=${id}` })
      } else {
        uni.navigateTo({ url: `/pages/warehouse/outbound/detail?id=${id}` })
      }
    }
  }
}
</script>

<style>
.container { padding: 12px; }
.header { margin-bottom: 10px; }
.title { font-size: 20px; font-weight: 700; }
.tabs { display:flex; margin:10px 0; flex-wrap:wrap; }
.tabs .tab { margin-right:8px; }
 
.tab { padding:6px 10px; border-radius:6px; background:#eee; }
.tab.active { background:#409eff; color:#fff; }
.list { display:flex; flex-direction:column; }
.list .row { margin-bottom:8px; }
 
.row { background:#fff; border-radius:8px; padding:10px; display:flex; flex-direction:column; }
.row .pair { margin-bottom:4px; }
 
.pair { color:#333; font-size: 14px; }
.empty { color:#999; text-align:center; margin-top:12px; }

/* 添加点击效果 */
.row:active {
  transform: scale(0.98);
  transition: transform 0.1s;
}
</style>
