<template>
  <view class="container">
    <view class="header">
      <text class="title">
        借料单（{{ String(detail.order_number ?? '').length > 0 ? detail.order_number : '-' }}）
      </text>
    </view>

    <view class="section basic-section">
      <text class="section-title">基本信息</text>
      <view v-if="detail && detail.converted" class="balance-stamp">已平料</view>
      <view class="meta info-rows">
        <view class="row one">
          <text class="pair">借料用途：{{ String(detail.purpose ?? '').length > 0 ? detail.purpose : '-' }}</text>
        </view>
        <view class="row two">
          <text class="pair">创建人员：{{ String(detail.creator ?? '').length > 0 ? detail.creator : '-' }}</text>
          <text class="pair">创建时间：{{ formatTime(detail.create_time) }}</text>
        </view>
        <view class="row two">
          <text class="pair">审批人员：{{ (detail.approver && String(detail.approver.name ?? '').length > 0) ? detail.approver.name : (String(detail.approver_name ?? '').length > 0 ? detail.approver_name : '-') }}</text>
          <text class="pair">审批时间：{{ formatTime(detail.approval_time) }}</text>
        </view>
        <view class="row two">
          <text class="pair">领料人员：{{ String(detail.recipient ?? '').length > 0 ? detail.recipient : '-' }}</text>
          <text class="pair">领料时间：{{ outboundTime }}</text>
        </view>
        <view class="row two">
          <text class="pair">
            物料状态：
            <text :class="['material-status-text', materialStatusClass()]">
              {{ materialStatus() }}
            </text>
          </text>
          <view class="pair">
            <text>审批状态：</text>
            <text :class="['status-value', statusClass()]">{{ statusLabel(detail.status) }}</text>
          </view>
        </view>
      </view>
    </view>

    <view v-if="detail && detail.converted">
      <view class="section">
        <text class="section-title">物料汇总清单</text>
        <scroll-view class="table-scroll" scroll-x="true">
          <view class="table table-borrow">
            <view class="thead">
              <text class="th idx">序号</text>
              <text class="th wh">仓库</text>
              <text class="th code">物料编码</text>
              <text class="th name">物料名称</text>
              <text class="th spec">规格型号</text>
              <text class="th unit">单位</text>
              <text class="th qty">数量</text>
              <text class="th remark">备注信息</text>
            </view>
            <view class="tbody">
              <view class="tr" v-for="(m, i) in (Array.isArray(detail.materials) ? detail.materials : [])" :key="String((m && (m.material_code ?? m.code)) ?? '') + '_' + i">
                <text class="td idx">{{ i + 1 }}</text>
                <text class="td wh">{{ String((m && m.warehouse) ?? '').length > 0 ? m.warehouse : '-' }}</text>
                <text class="td code">{{ String((m && (m.material_code ?? m.code)) ?? '').length > 0 ? (m.material_code ?? m.code) : '-' }}</text>
                <text class="td name">{{ String((m && (m.material_name ?? m.name)) ?? '').length > 0 ? (m.material_name ?? m.name) : '-' }}</text>
                <text class="td spec">{{ String((m && (m.specification ?? m.spec)) ?? '').length > 0 ? (m.specification ?? m.spec) : '-' }}</text>
                <text class="td unit">{{ String((m && m.unit) ?? '').length > 0 ? m.unit : '-' }}</text>
                <text class="td qty">{{ m.requested_quantity ?? 0 }}</text>
                <text class="td remark">{{ String((m && (m.remark ?? m.note)) ?? '').length > 0 ? (m.remark ?? m.note) : '-' }}</text>
              </view>
            </view>
          </view>
        </scroll-view>
      </view>

      <view class="section">
        <text class="section-title">物料分解清单</text>
        <scroll-view class="table-scroll" scroll-x="true">
          <view class="table table-borrow table-comp">
            <view class="thead">
              <text class="th idx">序号</text>
              <text class="th project">工程名称</text>
              <text class="th code">物料编码</text>
              <text class="th name">物料名称</text>
              <text class="th spec">规格型号</text>
              <text class="th unit">单位</text>
              <text class="th qty">数量</text>
              <text class="th remark">备注</text>
            </view>
            <view class="tbody">
              <view
                class="tr"
                v-for="(c, i) in (Array.isArray(detail.composition_details) ? detail.composition_details : [])"
                :key="String((c && c.materialCode) ?? '') + '_' + i"
              >
                <text class="td idx">{{ i + 1 }}</text>
                <text
                  class="td project"
                  :class="isProjectExpanded(i) ? 'expanded' : ''"
                  @click="toggleProjectExpand(i)"
                >
                  {{ String(c.projectName ?? '').length > 0 ? c.projectName : '-' }}
                </text>
                <text class="td code">{{ String(c.materialCode ?? '').length > 0 ? c.materialCode : '-' }}</text>
                <text class="td name">{{ String(c.materialName ?? '').length > 0 ? c.materialName : '-' }}</text>
                <text class="td spec">{{ String(c.specification ?? '').length > 0 ? c.specification : '-' }}</text>
                <text class="td unit">{{ String(c.unit ?? '').length > 0 ? c.unit : '-' }}</text>
                <text class="td qty">{{ c.quantity ?? 0 }}</text>
                <text class="td remark">{{ String(c.remark ?? '').length > 0 ? c.remark : '-' }}</text>
              </view>
            </view>
          </view>
        </scroll-view>
      </view>
    </view>
    <view v-else class="section">
      <text class="section-title">借料单清单</text>
      <scroll-view class="table-scroll" scroll-x="true">
        <view class="table table-borrow">
          <view class="thead">
            <text class="th idx">序号</text>
            <text class="th wh">仓库</text>
            <text class="th code">物料编码</text>
            <text class="th name">物料名称</text>
            <text class="th spec">规格型号</text>
            <text class="th unit">单位</text>
            <text class="th qty">数量</text>
            <text class="th remark">备注信息</text>
          </view>
          <view class="tbody">
            <view class="tr" v-for="(m, i) in (Array.isArray(detail.materials) ? detail.materials : [])" :key="String((m && (m.material_code ?? m.code)) ?? '') + '_' + i">
              <text class="td idx">{{ i + 1 }}</text>
              <text class="td wh">{{ String((m && m.warehouse) ?? '').length > 0 ? m.warehouse : '-' }}</text>
              <text class="td code">{{ String((m && (m.material_code ?? m.code)) ?? '').length > 0 ? (m.material_code ?? m.code) : '-' }}</text>
              <text class="td name">{{ String((m && (m.material_name ?? m.name)) ?? '').length > 0 ? (m.material_name ?? m.name) : '-' }}</text>
              <text class="td spec">{{ String((m && (m.specification ?? m.spec)) ?? '').length > 0 ? (m.specification ?? m.spec) : '-' }}</text>
              <text class="td unit">{{ String((m && m.unit) ?? '').length > 0 ? m.unit : '-' }}</text>
              <text class="td qty">{{ m.requested_quantity ?? 0 }}</text>
              <text class="td remark">{{ String((m && (m.remark ?? m.note)) ?? '').length > 0 ? (m.remark ?? m.note) : '-' }}</text>
            </view>
          </view>
        </view>
      </scroll-view>
    </view>

    <view class="actions one-row">
      <button class="btn back-btn" @click="goBack">返回</button>
      <button
        class="btn pdf-btn"
        v-if="detail && (detail.status==='approved' || detail.status==='completed')"
        @click="previewAndDownload"
      >
        导出PDF
      </button>
      <button
        class="btn excel-btn"
        @click="exportExcel"
        v-if="detail && (detail.status==='approved' || detail.status==='completed')"
      >
        导出Excel
      </button>
      <button class="btn primary" v-if="detail.status==='pending' && canApprove" @click="approve">审批通过</button>
      <button class="btn danger" v-if="detail.status==='pending' && canApprove" @click="reject">拒绝</button>
      <button
        class="btn success"
        v-if="detail.status==='approved' && !detail.written_off && isWarehouseAdmin"
        @click="confirmOutbound"
      >
        确认出库
      </button>
      <button
        class="btn cancel"
        v-if="detail.status==='approved' && !detail.written_off && isWarehouseAdmin"
        @click="cancelOutbound"
      >
        取消出库
      </button>
      <!-- #ifdef MP-WEIXIN -->
      <button class="btn primary" open-type="share">分享</button>
      <!-- #endif -->
      <!-- #ifdef APP-PLUS -->
      <button class="btn primary" @click="handleAppShareBorrow">分享</button>
      <!-- #endif -->
    </view>
    <bottom-nav />
  </view>
</template>

<script lang="ts">
import BottomNav from '../../../components/bottom-nav.vue'
export default {
  components: { BottomNav },
  data() {
    return { id: '', detail: {}, canApprove: false, currentRole: '', isWarehouseAdmin: false, isCreator: false, expandedProjectRows: [] }
  },
  onLoad(query) {
    this.id = query && query.id != null ? String(query.id) : ''
    this.loadDetail()
  },
  onShow() {
    // #ifdef H5
    if (typeof window !== 'undefined') {
      window.addEventListener('message', this.handlePreviewDownloadMessage);
    }
    // #endif
  },
  onUnload() {
    // #ifdef H5
    if (typeof window !== 'undefined') {
      window.removeEventListener('message', this.handlePreviewDownloadMessage);
    }
    // #endif
  },
  onShareAppMessage() {
    const d: any = this.detail || {}
    const id = this.id || d._id || ''
    const num = d && d.order_number ? String(d.order_number) : ''
    const title = num ? `借料单：${num}` : '借料单详情'
    return {
      title,
      path: '/pages/warehouse/outbound/borrow-order-detail?id=' + encodeURIComponent(id)
    }
  },
  computed: {
    warehouseDisplay() {
      const mats = (this.detail && Array.isArray(this.detail.materials)) ? this.detail.materials : []
      const ws = Array.from(new Set(mats.map(m => m && m.warehouse).filter(Boolean)))
      if (ws.length === 0) return '-'
      if (ws.length === 1) return ws[0]
      return `多仓库(${ws.length})`
    },
    canConvert() {
      const d = (this.detail !== null && this.detail !== undefined) ? this.detail : {}
      return !!(d.outbound_ready || d.inventory_deducted)
    },
    isOutbound() {
      const d = (this.detail !== null && this.detail !== undefined) ? this.detail : {}
      return !!(d.inventory_deducted || d.written_off)
    },
    outboundTime() {
      const d = (this.detail !== null && this.detail !== undefined) ? this.detail : {}
      if (this.isOutbound) return this.formatTime(d.update_time)
      return '-'
    }
  },
  methods: {
    toggleProjectExpand(idx) {
      const i = this.expandedProjectRows.indexOf(idx)
      if (i >= 0) {
        this.expandedProjectRows.splice(i, 1)
      } else {
        this.expandedProjectRows.push(idx)
      }
    },
    isProjectExpanded(idx) {
      return this.expandedProjectRows.indexOf(idx) >= 0
    },
    async loadDetail() {
      const idStr = this.id != null ? String(this.id) : ''
      if (idStr.length === 0) return
      try {
        const res = await uniCloud.callFunction({ name: 'borrow-order', data: { action: 'getById', data: { id: this.id } } })
        if (res && res.result && res.result.code === 200) {
          const rr: any = res.result
          const dataVal = rr && rr.data != null ? rr.data : null
          this.detail = dataVal != null ? dataVal : {}
        }
        this.evalApprovalPermission()
      } catch (e) {
        const msg = e && e.message ? e.message : '加载详情失败'
        uni.showToast({ title: msg, icon: 'none' })
      }
    },
    evalApprovalPermission() {
      const currentRaw = uni.getStorageSync('current_user')
      const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw : {}
      const roleRaw = current && current.role ? String(current.role) : ''
      const r0 = roleRaw.toLowerCase()
      const r = r0 === 'approver' || r0 === 'approve'
        ? 'approve'
        : (r0 === 'manager' || r0 === 'manger'
          ? 'manger'
          : (r0 === 'developer' || r0 === 'admin' || r0 === 'develop'
            ? 'developer'
            : r0))
      this.currentRole = r
      const sameCompany = String(current && current.company ? current.company : '') === String((this.detail && this.detail.company) ?? '')
      const username = String(current && current.username ? current.username : '')
      const isAssignee = username === String((this.detail && this.detail.approver) ?? '')
      const isWarehouseAdmin = username === String((this.detail && this.detail.warehouse_admin) ?? '')
      const isCreator = username === String((this.detail && this.detail.creator) ?? '')
      this.isWarehouseAdmin = sameCompany && isWarehouseAdmin
      this.canApprove = sameCompany && this.detail && this.detail.status === 'pending' && ['manger', 'developer'].includes(r) && isAssignee
      this.isCreator = sameCompany && isCreator
    },
    materialStatus() {
      const d = this.detail || {}
      const s = d.status != null ? String(d.status) : ''
      const writtenOff = !!d.written_off
      if (s === 'pending') return '待审批'
      if (s === 'approved' && !writtenOff) return '待出库'
      if (s === 'approved' && writtenOff) return '已出库'
      if (s === 'completed') return '已出库'
      if (s === 'rejected') return '已拒绝'
      if (s === 'canceled') return '已取消'
      return '未知状态'
    },
    materialStatusClass() {
      const d = this.detail || {}
      const s = d.status != null ? String(d.status) : ''
      const writtenOff = !!d.written_off
      if (s === 'pending') return 'status-pending'
      if (s === 'approved' && !writtenOff) return 'status-confirm'
      if ((s === 'approved' && writtenOff) || s === 'completed') return 'status-outbound'
      if (s === 'rejected') return 'status-rejected'
      if (s === 'canceled') return 'status-canceled'
      return ''
    },
    statusClass() {
      const d = this.detail || {}
      const s = d.status != null ? String(d.status) : ''
      if (s === 'pending') return 'status-pending'
      if (s === 'approved' || s === 'completed') return 'status-approved'
      if (s === 'rejected') return 'status-rejected'
      return ''
    },
    statusLabel(s) {
      if (this.currentRole === 'out_house') {
        if (s === 'approved') return '待确认'
        if (s === 'pending') return '待审批'
      }
      if (s === 'approved') return '审批通过'
      if (s === 'pending') return '待审批'
      if (s === 'rejected') return '已拒绝'
      if (s === 'completed') return '已完成'
      if (s === 'canceled') return '已取消'
      return s || '未知状态'
    },
    formatTime(ts) {
      if (ts === null || ts === undefined) return '-'
      const raw = (typeof ts === 'number' || typeof ts === 'string') ? ts : String(ts)
      const d = new Date(raw)
      if (isNaN(d.getTime())) return '-'
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
    },
    previewAndDownload() {
      const d = this.detail || {}
      if (d.status !== 'approved') {
        uni.showToast({ title: '仅审批通过的单据可导出', icon: 'none' })
        return
      }
      const id = d && d._id ? String(d._id) : ''
      if (!id) {
        uni.showToast({ title: '单据ID缺失', icon: 'none' })
        return
      }
      const mats = Array.isArray(d.materials) ? d.materials : []
      const approverName = (() => {
        const n = d && d.approver_name != null ? String(d.approver_name) : ''
        if (n.trim().length > 0) return n
        const a = d && d.approver
        if (a && a.name != null && String(a.name).trim().length > 0) return String(a.name).trim()
        return ''
      })()
      const order = {
        order_number: d.order_number,
        status: d.status,
        written_off: !!d.written_off,
        creator: d.creator,
        recipient: d.recipient,
        department: d.department,
        purpose: d.purpose,
        approver: d.approver,
        approver_name: approverName,
        remark: d && d.remark != null ? String(d.remark) : '',
        materials: mats.map((m: any) => {
          const mc = m && (m.material_code != null ? String(m.material_code) : (m.code != null ? String(m.code) : ''))
          const mn = m && (m.material_name != null ? String(m.material_name) : (m.name != null ? String(m.name) : ''))
          const sp = m && (m.specification != null ? String(m.specification) : (m.spec != null ? String(m.spec) : ''))
          const unit = m && m.unit != null ? String(m.unit) : ''
          const qtyNum = m && m.requested_quantity != null ? Number(m.requested_quantity) : 0
          const qty = isNaN(qtyNum) ? 0 : qtyNum
          const remark = m && m.remark != null ? String(m.remark) : ''
          return {
            material_code: mc,
            material_name: mn,
            specification: sp,
            warehouse: m && m.warehouse != null ? String(m.warehouse) : '',
            unit,
            requested_quantity: qty,
            remark
          }
        }),
        create_time: d.create_time,
        approval_time: d.approval_time,
        outbound_confirm_time: d && d.outbound_confirm_time != null ? d.outbound_confirm_time : d && d.update_time
      }
      // #ifdef H5
      this.downloadServerPdf(id, order)
      // #endif
      // #ifdef APP-PLUS
      this.downloadServerPdf(id, order)
      // #endif
      // #ifndef H5
      // #ifndef APP-PLUS
      uni.showToast({ title: '当前端暂不支持预览，请在H5或APP端使用', icon: 'none' })
      // #endif
      // #endif
    },
    async approve() {
      const currentRaw = uni.getStorageSync('current_user')
      const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw : {}
      const company = current && current.company ? String(current.company) : ''
      const username = current && current.username ? String(current.username) : ''
      if (company.length === 0 || username.length === 0) {
        uni.showToast({ title: '请先登录', icon: 'none' })
        return
      }
      if (String(company) !== String((this.detail && this.detail.company) ?? '')) {
        uni.showToast({ title: '公司不一致，无法审批', icon: 'none' })
        return
      }
      try {
        const res = await uniCloud.callFunction({ name: 'borrow-order', data: { action: 'approve', data: { id: this.id, approver: username } } })
        if (res && res.result && res.result.code === 200) {
          uni.showToast({ title: '审批通过', icon: 'success' })
          this.loadDetail()
        } else {
          const msg = res && res.result ? res.result.message : ''
          uni.showToast({ title: msg || '审批失败', icon: 'none' })
        }
      } catch (e) {
        const msg = e && e.message ? e.message : '审批失败'
        uni.showToast({ title: msg, icon: 'none' })
      }
    },
    async reject() {
      const currentRaw = uni.getStorageSync('current_user')
      const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw : {}
      const company = current && current.company ? String(current.company) : ''
      const username = current && current.username ? String(current.username) : ''
      if (company.length === 0 || username.length === 0) {
        uni.showToast({ title: '请先登录', icon: 'none' })
        return
      }
      if (String(company) !== String((this.detail && this.detail.company) ?? '')) {
        uni.showToast({ title: '公司不一致，无法审批', icon: 'none' })
        return
      }
      try {
        const res = await uniCloud.callFunction({ name: 'borrow-order', data: { action: 'reject', data: { id: this.id, approver: username } } })
        if (res && res.result && res.result.code === 200) {
          uni.showToast({ title: '已拒绝', icon: 'success' })
          this.loadDetail()
        } else {
          const msg = res && res.result && res.result.message ? res.result.message : '拒绝失败'
          uni.showToast({ title: msg, icon: 'none' })
        }
      } catch (e) {
        const msg = e && e.message ? e.message : '拒绝失败'
        uni.showToast({ title: msg, icon: 'none' })
      }
    },
    async downloadServerPdf(id, order) {
      try {
        const res = await uniCloud.callFunction({ name: 'borrow-order', data: { action: 'export_pdf', data: { id, order } } })
        const ok = res && res.result && res.result.code === 200
        if (!ok) {
          uni.showToast({ title: (res && res.result && res.result.message) ? res.result.message : '下载失败', icon: 'none' })
          return
        }
        let filename = '借料单.pdf'
        let base64 = ''
        let fileID = ''
        if (res && res.result != null) {
          const rr: any = res.result
          const dataVal = rr && rr.data != null ? rr.data : null
          if (dataVal != null) {
            const d: any = dataVal
            const f = d && d.filename != null ? String(d.filename) : ''
            const b = d && d.base64 != null ? String(d.base64) : ''
            const fid = d && d.fileID != null ? String(d.fileID) : ''
            if (f.length > 0) {
              filename = f
            }
            if (b.length > 0) {
              base64 = b
            }
            if (fid.length > 0) {
              fileID = fid
            }
          }
        }
        if (!base64) {
          uni.showToast({ title: '下载数据为空', icon: 'none' })
          return
        }
        // #ifdef H5
        const binary = atob(base64 || '')
        const len = binary.length
        const bytes = new Uint8Array(len)
        for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i)
        const blob = new Blob([bytes], { type: 'application/pdf' })
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = filename && String(filename).length > 0 ? filename : `借料单_${Date.now()}.pdf`
        document.body.appendChild(link)
        link.click()
        setTimeout(() => {
          URL.revokeObjectURL(link.href)
          link.remove()
        }, 200)
        // #endif
        // #ifdef APP-PLUS
        if (fileID) {
          uni.showToast({ title: '正在下载PDF...', icon: 'none' })
          try {
            const urlRes = await uniCloud.getTempFileURL({ fileList: [fileID] })
            let url = ''
            if (urlRes && urlRes.fileList && urlRes.fileList.length > 0) {
              const item = urlRes.fileList[0]
              url = item.tempFileURL || item.url || ''
            }
            if (!url) {
              uni.showToast({ title: '获取文件地址失败', icon: 'none' })
              return
            }
            uni.downloadFile({
              url,
              success: (dlRes) => {
                if (dlRes.statusCode === 200) {
                  uni.openDocument({
                    filePath: dlRes.tempFilePath,
                    showMenu: true,
                    fail: () => {
                      uni.showToast({ title: '打开PDF失败', icon: 'none' })
                    }
                  })
                } else {
                  uni.showToast({ title: '下载失败', icon: 'none' })
                }
              },
              fail: () => {
                uni.showToast({ title: '下载失败', icon: 'none' })
              }
            })
          } catch (e) {
            uni.showToast({ title: 'APP下载失败', icon: 'none' })
          }
        } else {
          uni.showToast({ title: 'APP未提供文件ID', icon: 'none' })
        }
        // #endif
        // #ifndef H5
        // #ifndef APP-PLUS
        uni.showToast({ title: '当前端暂不支持下载，请在H5或APP端使用', icon: 'none' })
        // #endif
        // #endif
      } catch (e) {
        const msg = e && e.message ? e.message : '下载失败'
        uni.showToast({ title: msg, icon: 'none' })
      }
    },
    exportExcel() {
      const d: any = this.detail || {}
      const st = d && d.status ? String(d.status) : ''
      if (st !== 'approved' && st !== 'completed') {
        uni.showToast({ title: '仅审批通过的单据可导出', icon: 'none' })
        return
      }
      const id = d && d._id ? String(d._id) : ''
      if (!id) {
        uni.showToast({ title: '单据ID缺失', icon: 'none' })
        return
      }
      uniCloud.callFunction({ name: 'borrow-order', data: { action: 'export_excel', data: { id } } })
        .then((res: any) => {
          if (res && res.result && res.result.code === 200) {
            let filename = '借料单.xlsx'
            let base64 = ''
            let fileID = ''
            const rr = res.result
            const dataVal = rr && rr.data != null ? rr.data : null
            if (dataVal != null) {
              const d2: any = dataVal
              if (d2.filename != null) filename = String(d2.filename)
              if (d2.base64 != null) base64 = String(d2.base64)
              if (d2.fileID != null) fileID = String(d2.fileID)
            }
            if (!base64) {
              uni.showToast({ title: '下载数据为空', icon: 'none' })
              return
            }
            // #ifdef H5
            const binary = atob(base64 || '')
            const len = binary.length
            const bytes = new Uint8Array(len)
            for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i)
            const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
            const link = document.createElement('a')
            link.href = URL.createObjectURL(blob)
            link.download = filename && filename.length > 0 ? filename : `借料单_${Date.now()}.xlsx`
            document.body.appendChild(link)
            link.click()
            setTimeout(() => { URL.revokeObjectURL(link.href); link.remove() }, 200)
            // #endif
            // #ifdef APP-PLUS
            if (fileID) {
              uni.showToast({ title: '正在下载Excel...', icon: 'none' })
              uniCloud.getTempFileURL({ fileList: [fileID] })
                .then((urlRes) => {
                  let url = ''
                  if (urlRes && urlRes.fileList && urlRes.fileList.length > 0) {
                    const item = urlRes.fileList[0]
                    url = item.tempFileURL || item.url || ''
                  }
                  if (!url) {
                    uni.showToast({ title: '获取文件地址失败', icon: 'none' })
                    return
                  }
                  uni.downloadFile({
                    url,
                    success: (dlRes) => {
                      if (dlRes.statusCode === 200) {
                        uni.openDocument({
                          filePath: dlRes.tempFilePath,
                          showMenu: true,
                          fail: () => {
                            uni.showToast({ title: '打开Excel失败', icon: 'none' })
                          }
                        })
                      } else {
                        uni.showToast({ title: '下载失败', icon: 'none' })
                      }
                    },
                    fail: () => {
                      uni.showToast({ title: '下载失败', icon: 'none' })
                    }
                  })
                })
                .catch(() => {
                  uni.showToast({ title: '获取文件地址失败', icon: 'none' })
                })
            } else {
              uni.showToast({ title: 'APP未提供文件ID', icon: 'none' })
            }
            // #endif
            // #ifndef H5
            // #ifndef APP-PLUS
            uni.showToast({ title: '当前端暂不支持下载，请在H5或APP端使用', icon: 'none' })
            // #endif
            // #endif
          } else {
            const msg = res && res.result && res.result.message ? res.result.message : '导出失败'
            uni.showToast({ title: msg, icon: 'none' })
          }
        })
        .catch((e: any) => {
          const msg = e && e.message ? e.message : '导出失败'
          uni.showToast({ title: msg, icon: 'none' })
        })
    },
    handlePreviewDownloadMessage(e) {
      const payload = e && e.data
      if (!payload || !payload.type) return
      if (payload.type === 'BORROW_DOWNLOAD_REQUEST') {
        const order = payload.order || {}
        this.downloadServerPdf(order)
      }
    },
    async confirmOutbound() {
      const currentRaw = uni.getStorageSync('current_user')
      const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw : {}
      const operator = current && current.username ? String(current.username) : ''
      if (!operator) {
        uni.showToast({ title: '请先登录', icon: 'none' })
        return
      }
      const sameCompany = String(current && current.company ? current.company : '') === String((this.detail && this.detail.company) ?? '')
      if (!sameCompany) {
        uni.showToast({ title: '公司不一致，无法确认出库', icon: 'none' })
        return
      }
      try {
        const res = await uniCloud.callFunction({
          name: 'borrow-order',
          data: { action: 'confirmOutbound', data: { id: this.id, operator } }
        })
        if (res && res.result && res.result.code === 200) {
          uni.showToast({ title: '确认出库成功', icon: 'success' })
          this.loadDetail()
        } else {
          const msg = res && res.result && res.result.message ? res.result.message : '确认出库失败'
          uni.showToast({ title: msg, icon: 'none' })
        }
      } catch (e) {
        const msg = e && e.message ? e.message : '确认出库失败'
        uni.showToast({ title: msg, icon: 'none' })
      }
    },
    async cancelOutbound() {
      const currentRaw = uni.getStorageSync('current_user')
      const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw : {}
      const operator = current && current.username ? String(current.username) : ''
      if (!operator) {
        uni.showToast({ title: '请先登录', icon: 'none' })
        return
      }
      const sameCompany = String(current && current.company ? current.company : '') === String((this.detail && this.detail.company) ?? '')
      if (!sameCompany) {
        uni.showToast({ title: '公司不一致，无法取消出库', icon: 'none' })
        return
      }
      uni.showModal({
        title: '确认取消出库',
        content: '取消后将撤销借料单的出库确认。是否继续？',
        success: async (res) => {
          if (!res.confirm) return
          try {
            const r2 = await uniCloud.callFunction({
              name: 'borrow-order',
              data: { action: 'cancelOutbound', data: { id: this.id, operator } }
            })
            if (r2 && r2.result && r2.result.code === 200) {
              uni.showToast({ title: r2.result.message || '已取消出库', icon: 'success' })
              this.loadDetail()
            } else {
              const msg = r2 && r2.result && r2.result.message ? r2.result.message : '取消出库失败'
              uni.showToast({ title: msg, icon: 'none' })
            }
          } catch (e) {
            const msg = e && e.message ? e.message : '取消出库失败'
            uni.showToast({ title: msg, icon: 'none' })
          }
        }
      })
    },
    goBack() {
      uni.navigateBack()
    },
    handleAppShareBorrow() {
      if (typeof uni === 'undefined' || !uni || typeof uni.share !== 'function') {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '当前端不支持分享',
            icon: 'none'
          })
        }
        return
      }
      const d: any = this.detail || {}
      const id = this.id || (d && (d._id || d.id)) || ''
      if (!id) {
        uni.showToast({
          title: '缺少借料单ID，无法分享',
          icon: 'none'
        })
        return
      }
      const num = d && d.order_number ? String(d.order_number) : ''
      const status = this.statusLabel(d.status)
      const parts: string[] = []
      if (num) parts.push(num)
      if (status) parts.push(status)
      const summary = parts.length ? '借料单：' + parts.join(' - ') : '借料单详情'
      const imageUrl = 'https://img-cdn-qiniu.dcloud.net.cn/uniapp/images/uni@2x.png'
      const base =
        'https://static-mp-7d898714-5e3c-4cee-bbb9-a73144e7f440.next.bspapp.com/uni-universallinks/__UNI__773152B/'
      const href = base + '?type=borrow&id=' + encodeURIComponent(id)
      uni.share({
        provider: 'weixin',
        scene: 'WXSceneSession',
        type: 0,
        href,
        imageUrl,
        title: summary,
        summary,
        success() {},
        fail(e: any) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            const msg = e && e.errMsg ? String(e.errMsg) : '分享失败'
            uni.showToast({
              title: msg,
              icon: 'none'
            })
          }
        }
      })
    }
  }
}
</script>

<style>
.container { padding: 12px; padding-bottom: 80px; }
.header { margin-bottom: 10px; text-align:center; }
.title { font-size: 20px; font-weight: 700; }
.meta { margin-bottom:10px; }
.meta.info-rows { display:flex; flex-direction:column; }
.meta.info-rows .pair { margin-bottom: 8px; }
.row { display:flex; flex-wrap: nowrap; }
.pair { margin-right: 12px; }
.row.one .pair { flex: 1 1 100%; }
.row.two .pair { flex: 1 1 50%; }
 .row.three .pair { flex: 1 1 33.333%; }
  .pair { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color:#333; }
  .meta .pair { font-size: 10px; }
  .section { background:#fff; padding:12px; border-radius:8px; margin-bottom:10px; }
.basic-section { margin-bottom:10px; position: relative; }
.section-title { font-weight:700; margin-bottom:8px; text-align:center; display:block; width:100%; }
.table-scroll { width: 100%; overflow: hidden; }
.table {
  min-width: 700px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  overflow: hidden;
}
.table-borrow .thead,
.table-borrow .tr {
  display:flex;
  align-items: stretch;
  padding:0;
  margin-bottom:0;
}
.table-borrow .thead .th,
.table-borrow .tr .td {
  padding: 7px 6px;
  box-sizing: border-box;
  margin-right: 0;
  border-right: 1px solid #e0e0e0;
}
.th, .td {
  font-size: 11px;
  color: #666;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.thead .th {
  font-size: 12px;
  font-weight: 700;
  color: #333;
}
.thead {
  background-color: #dadada;
  border-left: 1px solid #e0e0e0;
}
.tbody .tr {
  border-top: 1px solid #e0e0e0;
  border-left: 1px solid #e0e0e0;
  background-color: #fff;
}
.td.idx, .th.idx { text-align: center; }
.td.qty, .th.qty { text-align: right; }
.th.idx, .td.idx { width: 40px; min-width: 40px; flex-shrink: 0; }
.th.wh, .td.wh { width: 80px; min-width: 80px; flex-shrink: 0; }
.th.code, .td.code { width: 90px; min-width: 90px; flex-shrink: 0; }
.th.name, .td.name { width: 120px; min-width: 120px; flex-shrink: 0; }
.th.spec, .td.spec { width: 120px; min-width: 120px; flex-shrink: 0; }
.th.unit, .td.unit { width: 60px; min-width: 60px; flex-shrink: 0; }
.th.qty, .td.qty { width: 60px; min-width: 60px; flex-shrink: 0; }
.th.remark, .td.remark { width: 120px; min-width: 120px; flex-shrink: 0; }
.material-status-text { font-weight: 700; }
.status-value { font-size: 10px; color: #333; margin-left: 4px; }
.status-pending { color: #ff9500; }
.status-approved { color: #333333; }
.status-rejected { color: #ff3b30; text-decoration: line-through; }
.status-confirm { color: #00aa00; }
.status-outbound { color: #55aaff; }
.table-comp .td.project.expanded { white-space: normal; overflow: visible; text-overflow: clip; }
.table-comp .th.idx, .table-comp .td.idx { min-width: 40px; max-width: 40px; width: 40px; }
.table-comp .th.project, .table-comp .td.project { min-width: 110px; max-width: 110px; width: 110px; }
.table-comp .th.code, .table-comp .td.code { min-width: 70px; max-width: 70px; width: 70px; }
.table-comp .th.name, .table-comp .td.name { min-width: 70px; max-width: 70px; width: 70px; }
.table-comp .th.spec, .table-comp .td.spec { min-width: 90px; max-width: 0px; width: 90px; }
.table-comp .th.unit, .table-comp .td.unit { min-width: 40px; max-width: 40px; width: 40px; }
.table-comp .th.qty, .table-comp .td.qty { min-width: 60px; max-width: 60px; width: 60px; }
.table-comp .th.remark, .table-comp .td.remark { min-width: 40px; max-width: 40px; width: 40px; }
 .balance-stamp {
  position: absolute;
  top: 6px;
  right: 10px;
  padding: 6px 14px;
  border: 2px solid #52c41a;
  color: #52c41a;
  background-color: rgba(82, 196, 26, 0.06);
  font-size: 14px;
  font-weight: 900;
  border-radius: 6px;
  transform: rotate(-12deg);
  opacity: 0.95;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
  text-shadow: 0 1px 1px rgba(0, 0, 0, 0.12);
}
 .actions.one-row { display:flex; margin-top:15px; justify-content: center; align-items: center; }
 .actions.one-row .btn { margin-right: 10px; width:auto; flex: 1 1 0; }
 .btn { height:40px; padding:0 4px; margin:0; border-radius:6px; background:#eee; text-align:center; }
.btn.back-btn { background:#fffae8; color:#333; }
.btn.pdf-btn { background:#f56c6c; color:#fff; }
.btn.excel-btn { background:#55a130; color:#fff; }
.btn.primary { background:#55aaff; color:#fff; }
.btn.success { background:#67c23a; color:#fff; }
.btn.danger { background:#e20000; color:#fff; }
.hint { color: #999; font-size: 12px; text-align:center; margin-top:6px; }
</style>
