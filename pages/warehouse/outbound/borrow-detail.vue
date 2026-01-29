<template>
  <view class="container">
    <view class="header"><text class="page-title">借料单信息</text></view>

    <view class="preview-table-scroll">
      <view class="preview-table">
        <view class="preview-thead">
          <text class="th-idx">序号</text>
          <text class="th-code">物料编码</text>
          <text class="th-name">物料名称</text>
          <text class="th-spec">规格型号</text>
          <text class="th-unit">单位</text>
          <text class="th-qty">数量</text>
          <text class="th-remark">备注信息</text>
        </view>
        <scroll-view scroll-y="true" class="preview-tbody">
          <view class="preview-row" v-for="(m, idx) in materials" :key="idx">
            <text class="td-idx">{{ idx + 1 }}</text>
            <text class="td-code">{{ m.material_code }}</text>
            <text class="td-name">{{ m.material_name }}</text>
            <text class="td-spec">{{ m.specification }}</text>
            <text class="td-unit">{{ m.unit }}</text>
            <text class="td-qty">{{ m.requested_quantity }}</text>
            <text class="td-remark">{{ String(m.remark ?? '').length > 0 ? m.remark : '-' }}</text>
          </view>
        </scroll-view>
      </view>
  </view>

    <view class="actions">
      <button class="btn primary" @tap="exitPreview" @click="exitPreview">退出预览</button>
    </view>


    
    <bottom-nav />
  </view>
</template>

<script lang="ts">
import BottomNav from '../../../components/bottom-nav.vue'
type BorrowMaterial = { material_code: string; material_name: string; specification: string; unit: string; requested_quantity: number; remark?: string }

export default {
  components: { BottomNav },
  data() {
    return {
      materials: [] as BorrowMaterial[]
    }
  },
  onLoad(query: { payload?: string }) {
    if (query && query.payload) {
      try {
        const p = JSON.parse(decodeURIComponent(query.payload))
        this.materials = Array.isArray(p.materials) ? p.materials : []
      } catch (e) {
        // ignore
      }
    }
  },
  methods: {
    exitPreview() {
      try {
        uni.showToast({ title: '正在返回', icon: 'none', duration: 500 })
        uni.navigateBack({
          delta: 1,
          fail: () => {
            uni.navigateTo({ url: '/pages/warehouse/outbound/borrow-create' })
          }
        })
      } catch (e) {
        uni.navigateTo({ url: '/pages/warehouse/outbound/borrow-create' })
      }
    }
  }
}
</script>

<style>
  .container { padding: 12px; background: #f5f5f5; box-sizing: border-box; }
  .header { background: #fff; padding: 16px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); margin-bottom: 12px; }
  .page-title { font-size: 20px; font-weight: 700; text-align: center; }

  .preview-table-scroll { width: 100%; overflow: hidden; }
  .preview-table { width: 100%; min-width: 900rpx; border: 1px solid #ddd; border-radius: 6px; overflow: hidden; background: #fff; }
  .preview-thead, .preview-row { display: flex; align-items: center; }
  .preview-thead .th, .preview-row .td { margin-right: 4rpx; }
  .preview-thead { background: #f0f3fa; font-weight: 700; border-bottom: 1px solid #ddd; }
  .preview-tbody { max-height: 360px; overflow: hidden; }
  .preview-row { border-bottom: 1px solid #eee; }
 
  .th-idx, .td-idx,
  .th-code, .td-code,
  .th-name, .td-name,
  .th-spec, .td-spec,
  .th-unit, .td-unit,
  .th-qty, .td-qty { padding: 8px; white-space: nowrap; }
  .th-unit, .td-unit, .th-qty, .td-qty { text-align: center; }
  .th-qty, .td-qty { }
  .th-unit, .td-unit, .th-qty, .td-qty { padding-left: 4rpx; padding-right: 4rpx; }
  .th-remark, .td-remark { padding: 8px; white-space: nowrap; }
  .th-idx, .td-idx { width: 80rpx; min-width: 80rpx; flex-shrink: 0; }
  .th-code, .td-code { width: 140rpx; min-width: 140rpx; flex-shrink: 0; }
  .th-name, .td-name { width: 160rpx; min-width: 160rpx; flex-shrink: 0; }
  .th-spec, .td-spec { width: 160rpx; min-width: 160rpx; flex-shrink: 0; }
  .th-unit, .td-unit { width: 90rpx; min-width: 90rpx; flex-shrink: 0; }
  .th-qty, .td-qty { width: 90rpx; min-width: 90rpx; flex-shrink: 0; }
  .th-remark, .td-remark { width: 160rpx; min-width: 160rpx; flex-shrink: 0; }

  .actions { margin-top: 16px; display: flex; justify-content: flex-end; position: relative; z-index: 10; }
  .btn { border: none; border-radius: 6px; padding: 10px 16px; }
  .btn.primary { background: #007AFF; color: #fff; }

  
</style>
