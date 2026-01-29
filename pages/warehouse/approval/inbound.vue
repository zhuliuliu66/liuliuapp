<template>
  <view class="container">
    <view class="header">
      <text class="title">入库审批</text>
    </view>
    <view class="tabs">
      <button :class="tab==='pendingMine' ? 'tab active' : 'tab'" @click="switchTab('pendingMine')">待审批</button>
      <button :class="tab==='pendingOthers' ? 'tab active' : 'tab'" @click="switchTab('pendingOthers')">审批中</button>
      <button :class="tab==='approved' ? 'tab active' : 'tab'" @click="switchTab('approved')">已入库</button>
    </view>
    <view class="list">
      <view v-if="tab==='pendingMine'">
        <view v-for="item in pendingMine" :key="item._id" class="row" @click="openInboundDetail(item)">
          <text class="pair">单号：{{ item.order_number }}</text>
          <text class="pair">创建人：{{ item.creator }}</text>
          <text class="pair">审批人：{{ item.approver }}</text>
          <text class="pair">
            状态：
            <text :class="['status-text', getStatusClass(item.status)]">
              {{ statusText(item.status) }}
            </text>
          </text>
        </view>
        <view v-if="pendingMine.length===0" class="empty">暂无待你审批的入库单</view>
      </view>
      <view v-else-if="tab==='pendingOthers'">
        <view v-for="item in pendingOthers" :key="item._id" class="row" @click="openInboundDetail(item)">
          <text class="pair">单号：{{ item.order_number }}</text>
          <text class="pair">创建人：{{ item.creator }}</text>
          <text class="pair">审批人：{{ item.approver }}</text>
          <text class="pair">
            状态：
            <text :class="['status-text', getStatusClass(item.status)]">
              {{ statusText(item.status) }}
            </text>
          </text>
        </view>
        <view v-if="pendingOthers.length===0" class="empty">暂无审批中的入库单</view>
      </view>
      <view v-else>
        <view v-for="item in approved" :key="item._id" class="row" @click="openInboundDetail(item)">
          <text class="pair">单号：{{ item.order_number }}</text>
          <text class="pair">创建人：{{ item.creator }}</text>
          <text class="pair">审批完成时间：{{ formatTime(item.approval_time) }}</text>
          <text class="pair">
            状态：
            <text :class="['status-text', getStatusClass(item.status)]">
              {{ statusText(item.status) }}
            </text>
          </text>
        </view>
        <view v-if="approved.length===0" class="empty">暂无已入库单据</view>
      </view>
    </view>
    <bottom-nav />
  </view>
</template>

<script>
import BottomNav from '../../../components/bottom-nav.vue'
// 强制更新
export default {
  components: { BottomNav },
  data() {
    return {
      tab: 'pendingMine',
      currentUser: {},
      company: '',
      pendingMine: [],
      pendingOthers: [],
      approved: []
    }
  },
  onLoad(options) {
    const t = options['tab']
    if (t != null && ['pendingMine','pendingOthers','approved'].includes(`${t}`)) { this.tab = `${t}` }
  },
  onShow() {
    const raw = uni.getStorageSync('current_user')
    if (raw != null) {
      this.currentUser = raw
      // 使用普通对象访问属性
      this.company = raw.company || ''
    } else {
      this.currentUser = {}
      this.company = ''
    }
    this.loadPendingMine()
    this.loadPendingOthers()
    this.loadApproved()
  },
  methods: {
    switchTab(t) { this.tab = t },
    statusText(s) {
       if (s==='pending') return '待审批';
       if (s==='approved') return '已通过';
       if (s==='rejected') return '已拒绝';
       return (s != null && `${s}`.length > 0) ? `${s}` : '-'
    },
    getStatusClass(s) {
       if (s === 'pending') return 'status-pending';
       if (s === 'approved') return 'status-approved';
       if (s === 'rejected') return 'status-rejected';
       return '';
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
      try {
        const res = await uniCloud.callFunction({ name: 'inbound-order', data: { action: 'list', data: { page: 1, pageSize: 100, status: 'pending', company: this.company } } })
        const rr = res.result
        if (rr == null || rr.code !== 200) { this.pendingMine = []; return }
        let listData = []
        const dataRaw = rr.data
        if (dataRaw != null && dataRaw.list != null && Array.isArray(dataRaw.list)) {
          listData = dataRaw.list
        }
        this.pendingMine = listData.filter((x) => {
          const approver = x.approver || ''
          const myUser = this.currentUser.username || ''
          return approver === myUser
        })
      } catch (e) { this.pendingMine = [] }
    },
    async loadPendingOthers() {
      try {
        const res = await uniCloud.callFunction({ name: 'inbound-order', data: { action: 'list', data: { page: 1, pageSize: 100, status: 'pending', company: this.company } } })
        const rr = res.result
        if (rr == null || rr.code !== 200) { this.pendingOthers = []; return }
        let listData = []
        const dataRaw = rr.data
        if (dataRaw != null && dataRaw.list != null && Array.isArray(dataRaw.list)) {
          listData = dataRaw.list
        }
        this.pendingOthers = listData.filter((x) => {
          const approver = x.approver || ''
          const myUser = this.currentUser.username || ''
          return approver !== myUser
        })
      } catch (e) { this.pendingOthers = [] }
    },
    async loadApproved() {
      try {
        const res = await uniCloud.callFunction({ name: 'inbound-order', data: { action: 'list', data: { page: 1, pageSize: 100, status: 'approved', company: this.company } } })
        const rr = res.result
        if (rr == null || rr.code !== 200) { this.approved = []; return }
        let listData = []
        const dataRaw = rr.data
        if (dataRaw != null && dataRaw.list != null && Array.isArray(dataRaw.list)) {
          listData = dataRaw.list
        }
        const dept = this.currentUser.department || ''
        const uname = this.currentUser && this.currentUser.username ? String(this.currentUser.username).trim() : ''
        let list = listData.filter((x) => {
          const d = x.department || ''
          return d === dept
        })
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
        this.approved = list
      } catch (e) { this.approved = [] }
    },
    openInboundDetail(item) {
      const id = item._id || ''
      if (id.length > 0) {
         uni.navigateTo({ url: `/pages/warehouse/inbound/detail?id=${id}` })
      }
    }
  }
}
</script>

<style>
.container { padding: 12px; }
.header { margin-bottom: 10px; }
.title { font-size: 20px; font-weight: 700; }
.tabs { display:flex; margin:10px 0; }
.tab { margin-right: 8px; }
 
.tab { padding:6px 10px; border-radius:6px; background:#eee; }
.tab.active { background:#409eff; color:#fff; }
.list { display:flex; flex-direction:column; }
.row { margin-bottom: 8px; }
 
.row { background:#fff; border-radius:8px; padding:10px; display:flex; flex-direction:column; }
.pair { margin-bottom: 4px; }
 
.pair { color:#333; font-size: 14px; }
.empty { color:#999; text-align:center; margin-top:12px; }

/* 添加点击效果 */
.row:active {
  transform: scale(0.98);
  transition: transform 0.1s;
}

.status-text {
  font-weight: 700;
}

.status-pending {
  color: #ff9500;
}

.status-approved {
  color: #333333;
}

.status-rejected {
  color: #ff3b30;
  text-decoration: line-through;
}
</style>
