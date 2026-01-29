<template>
  <view class="container">
    <view class="header"><text class="page-title">借料单列表</text></view>

    <view class="search-row">
      <input class="input" v-model="keyword" placeholder="输入关键字搜索借料单..." @confirm="loadList" />
      <button class="btn" @click="loadList">搜索</button>
    </view>

    <view class="list-block">
      <view class="list-item" v-for="item in list" :key="item._id" @click="openDetail(item)">
        <view class="item-top">
          <text class="order-no">{{ item.order_number }}</text>
          <text class="status" :class="item.status">{{ statusLabel(item.status) }}</text>
        </view>
        <view class="item-meta">
          <text>用途：{{ item.purpose && String(item.purpose).length > 0 ? item.purpose : '-' }}</text>
          <text>借用人：{{ item.recipient && String(item.recipient).length > 0 ? item.recipient : '-' }}</text>
          <text>部门：{{ item.department && String(item.department).length > 0 ? item.department : '-' }}</text>
        </view>
      </view>
      <view v-if="list.length === 0" class="empty">暂无借料单</view>
    </view>
    <bottom-nav />
  </view>
</template>

<script lang="ts">
import BottomNav from '../../../components/bottom-nav.vue'
type BorrowOrderItem = { _id: string; order_number?: string; status?: string; purpose?: string; recipient?: string; department?: string }
type BorrowListResult = { list?: BorrowOrderItem[]; total?: number }
 
export default {
  components: { BottomNav },
  data() {
    return { keyword: '', list: [] as BorrowOrderItem[], page: 1, pageSize: 20, total: 0, currentRole: '' as string }
  },
  onShow() { this.loadList() },
  methods: {
    async loadList(): Promise<void> {
      try {
        const currentRaw = uni.getStorageSync('current_user')
        let company = ''
        if (currentRaw != null && typeof currentRaw === 'object') {
          const current = currentRaw as { company?: string | null; role?: string | null }
          if (current.company != null && `${current.company}`.length > 0) {
            company = String(current.company)
          }
          const r0 = (current.role != null ? String(current.role) : '').toLowerCase()
          const nr = r0 === 'approver' || r0 === 'approve'
            ? 'approve'
            : (r0 === 'manager' || r0 === 'manger'
              ? 'manger'
              : (r0 === 'developer' || r0 === 'admin' || r0 === 'develop'
                ? 'developer'
                : r0))
          this.currentRole = nr
        }
        const res = await uniCloud.callFunction({ name: 'borrow-order', data: { action: 'list', data: { page: this.page, pageSize: this.pageSize, keyword: this.keyword, company } } })
        if (res?.result?.code === 200) {
          const dRaw = res.result.data as BorrowListResult | null
          let listData: BorrowOrderItem[] = []
          let total = 0
          if (dRaw != null) {
            if (Array.isArray(dRaw.list)) {
              listData = dRaw.list
            }
            if (typeof dRaw.total === 'number') {
              total = dRaw.total
            }
          }
          this.list = listData
          this.total = total
        }
      } catch (e) {
        uni.showToast({ title: '加载列表失败', icon: 'none' })
      }
    },
    statusLabel(s: string | null | undefined): string {
      const v = s != null ? String(s) : ''
      if (this.currentRole === 'out_house') {
        if (v === 'approved') return '待确认'
        if (v === 'pending') return '待审批'
      }
      if (v === 'approved') return '审批通过'
      if (v === 'pending') return '待审批'
      return v
    },
    openDetail(item: BorrowOrderItem) {
      uni.navigateTo({ url: `/pages/warehouse/outbound/borrow-order-detail?id=${item._id}` })
    }
  }
}
</script>

<style>
.container { padding: 12px; background: #f5f5f5; }
.header { background: #fff; padding: 16px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); margin-bottom: 12px; }
.page-title { font-size: 20px; font-weight: 700; text-align: center; }
.search-row { display: flex; margin-bottom: 12px; }
 
.input { flex: 1; border: 1px solid #ddd; border-radius: 6px; padding: 8px; }
.btn { border: none; border-radius: 6px; padding: 10px 16px; background: #3498db; color: #fff; }
.list-block { background: #fff; border: 1px solid #eee; border-radius: 8px; padding: 8px; }
.list-item { padding: 10px; border-bottom: 1px solid #f0f0f0; }
 
.item-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.order-no { font-weight: 700; }
.status { font-size: 12px; padding: 2px 6px; border-radius: 12px; background: #eee; color: #333; }
.status.pending { background: #fff3cd; color: #856404; }
.status.approved { background: #d4edda; color: #155724; }
.item-meta { display: flex; color: #666; font-size: 13px; }
 
.empty { padding: 16px; text-align: center; color: #999; }
</style>
