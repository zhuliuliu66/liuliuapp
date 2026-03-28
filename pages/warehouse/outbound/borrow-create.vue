<template>
  <view class="container">
    <view class="header">
      <text class="page-title">创建借料单</text>
    </view>

    <view class="purpose-row">
      <text class="purpose-label">*借料用途</text>
      <input class="purpose-input" v-model="purpose" placeholder="请输入借料用途（必填）" />
    </view>

    <view class="table-wrapper">
      <scroll-view class="table-scroll" scroll-x="true">
      <view class="table-head">
        <view class="th col-proj">工程名称</view>
        <view class="th col-code">物料编码</view>
        <view class="th col-name">物料名称</view>
        <view class="th col-spec">规格型号</view>
        <view class="th col-unit">单位</view>
        <view class="th col-qty">数量</view>
        <view class="th col-wh">仓库</view>
        <view class="th col-remark">备注</view>
        <view class="th col-op">操作</view>
      </view>
      <view class="table-body">
        <view class="tr" v-for="(row, idx) in tableData" :key="idx">
          <view class="td col-proj">
            <input class="cell-input readonly" disabled value="（冻结）" />
          </view>
          <view class="td col-code material-dropdown-cell">
            <view class="material-dropdown" @tap.stop="toggleMaterialDropdown(idx)">
              <view class="dropdown-display">
                <text class="dropdown-text">{{ String(row.materialCode || '').length > 0 ? row.materialCode : '选择物料编码' }}</text>
                <text class="dropdown-arrow" :class="{ 'dropdown-arrow-up': row.showMaterialDropdown }">▼</text>
              </view>
            </view>
          </view>
          <view class="td col-name">
            <input class="cell-input readonly" :value="row.materialName" disabled placeholder="自动填充" />
          </view>
          <view class="td col-spec">
            <input class="cell-input readonly" :value="row.specification" disabled placeholder="自动填充" />
          </view>
          <view class="td col-unit">
            <input class="cell-input readonly" :value="row.unit" disabled placeholder="自动填充" />
          </view>
          <view class="td col-qty">
            <input class="cell-input" type="number" v-model.number="row.quantity" placeholder="数量" />
          </view>
          <view class="td col-wh">
            <picker class="table-picker"
              :value="getWarehouseIndexForRange(row.warehouse)"
              :range="warehouseRange"
              range-key="label"
              @change="onWarehouseChange($event, idx)">
              <view class="picker-text">{{ String(getWarehouseLabel(row.warehouse)).length > 0 ? getWarehouseLabel(row.warehouse) : '选择仓库' }}</view>
            </picker>
          </view>
          <view class="td col-remark">
            <input class="cell-input" v-model="row.remark" placeholder="备注信息（可选）" />
          </view>
          <view class="td col-op ops">
            <button class="mini-btn danger" @click="removeRow(idx)">删除</button>
          </view>
        </view>
      </view>
      </scroll-view>
    </view>

    <view
      v-if="currentDropdownIndex !== -1"
      class="material-dropdown-global-overlay"
      @tap="closeGlobalDropdown"
    >
      <view class="material-dropdown-global-panel" @tap.stop>
        <view class="dropdown-search">
          <input
            class="dropdown-search-input"
            v-model="tableData[currentDropdownIndex].materialSearchKeyword"
            placeholder="搜索物料编码或名称..."
            @input="onMaterialSearch($event, currentDropdownIndex)"
          />
        </view>
        <scroll-view class="dropdown-options-list" scroll-y="true">
          <view
            v-for="material in getFilteredMaterials(tableData[currentDropdownIndex].materialSearchKeyword)"
            :key="material['code']"
            class="dropdown-option"
            @tap="selectMaterialFromDropdown(material, currentDropdownIndex)"
          >
            <view class="material-code">{{ material['code'] }}</view>
            <view class="material-name">{{ material['name'] }}</view>
            <view class="material-spec">{{ material['specification'] || material['spec'] }}</view>
          </view>
          <view
            v-if="getFilteredMaterials(tableData[currentDropdownIndex].materialSearchKeyword).length === 0"
            class="no-data"
          >
            暂无匹配的物料数据
          </view>
        </scroll-view>
      </view>
    </view>

    <view class="tip-block">
      <text>*借料单无需选择工程，工程名称栏已冻结为固定值。</text>
    </view>

    <view class="direct-actions">
      <view class="direct-row">
        <text class="direct-label">选择领料人员</text>
        <picker :value="workerSelectedIndex >= 0 ? workerSelectedIndex : 0" :range="workers" range-key="displayName" @change="onWorkerPickerChange">
          <view class="picker-display" :class="{ 'picker-display-disabled': isCurrentWorkerBlocked() }">
            {{ workerSelectedIndex >= 0 ? (workers[workerSelectedIndex] && workers[workerSelectedIndex].displayName) : '请选择领料人员' }}
          </view>
        </picker>
      </view>
      <view class="direct-row">
        <text class="direct-label">选择审批人员</text>
        <picker :value="approverModal.selectedIndex >= 0 ? approverModal.selectedIndex : 0" :range="approverModal.list" range-key="name" @change="onApproverPickerChange">
          <view class="picker-display">{{ approverModal.selectedIndex >= 0 ? (approverModal.list[approverModal.selectedIndex] && approverModal.list[approverModal.selectedIndex].name) : '请选择审批人员' }}</view>
        </picker>
      </view>
      <view class="direct-row">
        <text class="direct-label">选择库管人员</text>
        <picker :value="warehouseAdminSelectedIndex >= 0 ? warehouseAdminSelectedIndex : 0" :range="warehouseAdmins" range-key="name" @change="onWarehouseAdminPickerChange">
          <view class="picker-display">{{ warehouseAdminSelectedIndex >= 0 ? (warehouseAdmins[warehouseAdminSelectedIndex] && warehouseAdmins[warehouseAdminSelectedIndex].name) : '请选择库管人员' }}</view>
        </picker>
      </view>
      <view class="direct-row">
        <text class="direct-label">选择借料仓库</text>
        <picker :value="bulkWarehouseIndex >= 0 ? (bulkWarehouseIndex + 1) : 0" :range="warehouseRange" range-key="label" @change="onBulkWarehouseChange">
          <view class="picker-display">{{ String(bulkWarehouseLabel).trim().length > 0 ? bulkWarehouseLabel : '请选择借料仓库' }}</view>
        </picker>
        <view class="apply-wrapper" @mouseenter="showBulkTip = true" @mouseleave="showBulkTip = false">
          <button class="apply-btn" @click="applyBulkWarehouse">填充仓库</button>
          <view class="bulk-tip" v-show="showBulkTip"><text>批量填充只是填充单据内仓库值为空的单元格</text></view>
        </view>
      </view>
    </view>
    <view class="button-card">
      <view class="bottom-buttons">
        <button class="bottom-btn import-btn" @click="addRow">增加行</button>
        <button class="bottom-btn ghost" @click="clearEmpty">清理空行</button>
        <button class="bottom-btn submit-btn" @click="submitDirect">提交审核</button>
        <button class="bottom-btn preview-btn" @click="mergeAndPreview">合并及预览</button>
      </view>
    </view>
    <bottom-nav />
  </view>
</template>

<script lang="ts">
import BottomNav from '../../../components/bottom-nav.vue'
type BorrowTableRow = {
  materialCode: string
  materialName: string
  specification: string
  unit: string
  warehouse: string
  warehouseAuto: boolean
  quantity: number | null
  remark: string
  showMaterialDropdown: boolean
  materialSearchKeyword: string
}

type SelectOption = {
  value: string
  label: string
}

type UserOption = {
  username: string
  name?: string
  role?: string
  roles?: string[]
  displayName?: string
  pendingBorrowBalanceCount?: number
  cableAbnormalCount?: number
  blocked?: boolean
}

type ApproverModalState = {
  list: UserOption[]
  selectedIndex: number
  recipient: string
}

type PickerChangeDetail = { value: number | string }
type PickerChangeEvent = { detail: PickerChangeDetail }
  
export default {
  components: { BottomNav },
  data() {
    return { 
      tableData: [this.emptyRow()] as BorrowTableRow[], 
      warehouseOptions: [] as SelectOption[], 
      warehouseRange: [] as SelectOption[], 
      bulkWarehouseIndex: -1, 
      bulkWarehouseLabel: '', 
      bulkWarehouseApplied: false, 
      showBulkTip: false, 
      approverModal: { list: [] as UserOption[], selectedIndex: -1, recipient: '' } as ApproverModalState, 
      workers: [] as UserOption[], 
      workerSelectedIndex: -1, 
      warehouseAdmins: [] as UserOption[], 
      warehouseAdminSelectedIndex: -1,
      purpose: '',
      currentRole: '',
      materialSearchResults: [] as any[],
      searchTimeout: 0 as any,
      currentDropdownIndex: -1
    }
  },
  mounted(): void {
    this.fetchWarehouseOptions()
    this.loadApprovers()
    this.loadWorkers()
    this.loadWarehouseAdmins()
  },
  onShow(): void {
    const curRaw = uni.getStorageSync('current_user')
    const cur = (curRaw !== null && curRaw !== undefined) ? curRaw as any : {}
    const normalizeRole = (role: any): string => {
      const base = (role !== null && role !== undefined) ? String(role) : ''
      const r = base.toLowerCase()
      if (r === 'approver' || r === 'approve') return 'approve'
      if (r === 'manager' || r === 'manger') return 'manger'
      if (r === 'developer' || r === 'admin' || r === 'develop') return 'developer'
      return r
    }
    const r = normalizeRole(cur.role)
    this.currentRole = r
    if (!['out_house', 'manger', 'developer'].includes(r)) {
      uni.showToast({ title: '无权限创建借料单', icon: 'none' })
      setTimeout(() => { uni.navigateBack() }, 500)
    }
  },
  methods: {
    emptyRow(): BorrowTableRow { return { materialCode: '', materialName: '', specification: '', unit: '', warehouse: '', warehouseAuto: false, quantity: null, remark: '', showMaterialDropdown: false, materialSearchKeyword: '' } },
    addRow(): void { this.tableData.push(this.emptyRow()) },
    removeRow(idx: number): void { this.tableData.splice(idx, 1); if (this.tableData.length === 0) this.tableData.push(this.emptyRow()) },
    clearEmpty(): void {
      const f = this.tableData.filter(r => {
        const code = String(r.materialCode ?? '').trim()
        const quantityNumber = Number(r.quantity)
        const hasCode = code.length > 0
        const hasQuantity = !isNaN(quantityNumber) && quantityNumber !== 0
        return hasCode || hasQuantity
      }) as BorrowTableRow[]
      this.tableData = f.length > 0 ? f : [this.emptyRow()]
    },
    toggleMaterialDropdown(index: number): void {
      const current = this.currentDropdownIndex
      if (current === index) {
        this.tableData[index].showMaterialDropdown = false
        this.currentDropdownIndex = -1
        return
      }
      for (let i = 0; i < this.tableData.length; i++) {
        this.tableData[i].showMaterialDropdown = i === index
      }
      this.currentDropdownIndex = index
      this.tableData[index].materialSearchKeyword = ''
      this.loadAllMaterials(index)
    },
    closeGlobalDropdown(): void {
      const idx = this.currentDropdownIndex
      if (idx !== -1 && idx >= 0 && idx < this.tableData.length) {
        this.tableData[idx].showMaterialDropdown = false
      }
      this.currentDropdownIndex = -1
    },
    onMaterialSearch(e: any, index: number): void {
      let raw = ''
      if (e && e.detail && e.detail.value != null) {
        raw = e.detail.value
      }
      const keyword = raw != null ? String(raw) : ''
      this.tableData[index].materialSearchKeyword = keyword
      if (this.searchTimeout !== 0) {
        clearTimeout(this.searchTimeout)
      }
      this.searchTimeout = setTimeout(() => {
        if (keyword.trim().length > 0) {
          this.searchMaterials(keyword, index)
        } else {
          this.loadAllMaterials(index)
        }
      }, 300)
    },
    selectMaterialFromDropdown(material: any, index: number): void {
      const code = material && material.code != null ? material.code : ''
      const name = material && material.name != null ? material.name : ''
      const spec1 = material && material.spec != null ? material.spec : ''
      const spec2 = material && material.specification != null ? material.specification : ''
      const unit = material && material.unit != null ? material.unit : ''
      const codeStr = code != null ? String(code) : ''
      const nameStr = name != null ? String(name) : ''
      let specVal = ''
      if (spec1 && String(spec1).length > 0) {
        specVal = String(spec1)
      } else if (spec2 && String(spec2).length > 0) {
        specVal = String(spec2)
      }
      const unitStr = unit != null ? String(unit) : ''
      this.tableData[index].materialCode = codeStr
      this.tableData[index].materialName = nameStr
      this.tableData[index].specification = specVal
      this.tableData[index].unit = unitStr
      this.tableData[index].showMaterialDropdown = false
      this.currentDropdownIndex = -1
      uni.showToast({ title: '已选择: ' + codeStr, icon: 'success', duration: 1000 })
    },
    async loadAllMaterials(index: number): Promise<void> {
      try {
        const result = await uniCloud.callFunction({
          name: 'material-category',
          data: {
            action: 'list',
            pageNum: 1,
            pageSize: 50
          }
        })
        let ok = false
        let list: any[] = []
        const resObj = result && result.result ? result.result : null
        if (resObj != null) {
          const codeAny = (resObj as any).code
          let codeNum = 0
          if (typeof codeAny === 'number') {
            codeNum = codeAny
          } else if (typeof codeAny === 'string') {
            const p = parseInt(codeAny, 10)
            codeNum = isNaN(p) ? 0 : p
          }
          if (codeNum === 200) {
            const dataRaw = (resObj as any).data
            if (dataRaw != null) {
              const d: any = dataRaw
              const listAny = d.list
              if (listAny != null && Array.isArray(listAny)) {
                list = listAny as any[]
                ok = true
              }
            }
          }
        }
        this.materialSearchResults = ok ? list : []
      } catch (e: any) {
        console.error('加载物料数据失败:', e)
        this.materialSearchResults = []
      }
    },
    async searchMaterials(keyword: string, index: number): Promise<void> {
      try {
        const result = await uniCloud.callFunction({
          name: 'material-category',
          data: {
            action: 'search',
            keyword,
            pageNum: 1,
            pageSize: 50
          }
        })
        let ok = false
        let list: any[] = []
        const resObj = result && result.result ? result.result : null
        if (resObj != null) {
          const codeAny = (resObj as any).code
          let codeNum = 0
          if (typeof codeAny === 'number') {
            codeNum = codeAny
          } else if (typeof codeAny === 'string') {
            const p = parseInt(codeAny, 10)
            codeNum = isNaN(p) ? 0 : p
          }
          if (codeNum === 200) {
            const dataRaw = (resObj as any).data
            if (Array.isArray(dataRaw)) {
              list = dataRaw as any[]
              ok = true
            } else if (dataRaw != null) {
              const d: any = dataRaw
              const listAny = d.list
              if (listAny != null && Array.isArray(listAny)) {
                list = listAny as any[]
                ok = true
              }
            }
          }
        }
        this.materialSearchResults = ok ? list : []
      } catch (e: any) {
        console.error('搜索物料数据失败:', e)
        this.materialSearchResults = []
      }
    },
    getFilteredMaterials(keyword: string): any[] {
      if (!keyword || String(keyword).trim().length === 0) {
        return this.materialSearchResults
      }
      const kw = String(keyword).toLowerCase().trim()
      return this.materialSearchResults.filter((item: any) => {
        const code = String(item.code || '').toLowerCase()
        const name = String(item.name || '').toLowerCase()
        const spec = String((item.specification || item.spec || '') || '').toLowerCase()
        return code.includes(kw) || name.includes(kw) || spec.includes(kw)
      })
    },
    fetchWarehouseOptions: async function(): Promise<void> {
      try {
        const currentRaw = uni.getStorageSync('current_user')
        const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw as any : {}
        const company = current.company ?? ''
        const params = company ? { action: 'warehouses', company } : { action: 'warehouses' }
        const res = await uniCloud.callFunction({ name: 'inventory', data: params })
        const listRaw = (res.result && res.result.code === 200 && res.result.data && Array.isArray(res.result.data.warehouses)) ? res.result.data.warehouses : []
        const options: SelectOption[] = (listRaw as any[]).map((w: any): SelectOption => {
          if (typeof w === 'string') {
            return { value: w, label: w }
          }
          const label = w.label ?? w.name ?? `${w}`
          const value = w.value ?? w.id ?? label
          return { value: String(value), label: String(label) }
        })
        this.warehouseOptions = options
        this.warehouseRange = [{ value: '', label: '请选择仓库' }, ...this.warehouseOptions]
        this.bulkWarehouseIndex = -1
        this.bulkWarehouseLabel = ''
      } catch (e: any) {
        console.error('加载仓库列表失败', e)
      }
    },
    getWarehouseIndexForRange(val: string): number {
      const v = String(val != null ? val : '')
      if (v.length === 0) return 0
      const idx = this.warehouseOptions.findIndex(o => String(o.value) === v)
      return idx >= 0 ? (idx + 1) : 0
    },
    getWarehouseLabel(val: string): string {
      const v = String(val != null ? val : '')
      if (v.length === 0) return ''
      const found = this.warehouseOptions.find(o => String(o.value) === v)
      return found ? (found.label && String(found.label).length > 0 ? found.label : found.value) : ''
    },
    onWarehouseChange(e: PickerChangeEvent, idx: number): void {
      let raw: number | string = 0
      if (e && e.detail && e.detail.value != null) {
        raw = e.detail.value
      }
      let i = 0
      if (typeof raw === 'number') {
        i = raw
      } else {
        const parsed = Number(raw)
        if (!isNaN(parsed)) {
          i = parsed
        }
      }
      if (i <= 0) {
        this.tableData[idx].warehouse = ''
        this.tableData[idx].warehouseAuto = false
        return
      }
      const realIdx = i - 1
      const opt = this.warehouseOptions[realIdx]
      const v = opt ? opt.value : ''
      this.tableData[idx].warehouse = v
      this.tableData[idx].warehouseAuto = false
    },
    onBulkWarehouseChange(e: PickerChangeEvent): void {
      let raw: number | string = 0
      if (e && e.detail && e.detail.value != null) {
        raw = e.detail.value
      }
      let idx = 0
      if (typeof raw === 'number') {
        idx = raw
      } else {
        const parsed = Number(raw)
        if (!isNaN(parsed)) {
          idx = parsed
        }
      }
      if (idx === 0) { this.bulkWarehouseIndex = -1; this.bulkWarehouseLabel = ''; this.bulkWarehouseApplied = false; return }
      const realIdx = idx - 1
      this.bulkWarehouseIndex = realIdx
      this.bulkWarehouseLabel = (this.warehouseOptions[realIdx] && this.warehouseOptions[realIdx].label != null) ? this.warehouseOptions[realIdx].label : ''
      this.bulkWarehouseApplied = false
    },
    applyBulkWarehouse(): void {
      const idx = this.bulkWarehouseIndex
      if (idx < 0 || idx >= this.warehouseOptions.length) { uni.showToast({ title: '请选择仓库', icon: 'none' }); return }
      const selected = this.warehouseOptions[idx]
      let changed = false
      const mapped = this.tableData.map(r => {
        const codeStr = String(r.materialCode ?? '').trim()
        const valid = codeStr.length > 0 && Number(r.quantity) > 0
        const whStr = String(r.warehouse ?? '').trim()
        const emptyWh = whStr.length === 0
        const canOverride = r.warehouseAuto === true
        if (valid && (emptyWh || canOverride)) { changed = true; return { ...r, warehouse: selected.value, warehouseAuto: true } }
        return r
      }) as BorrowTableRow[]
      this.tableData = mapped
      this.bulkWarehouseApplied = changed
      uni.showToast({ title: '已应用到空行', icon: 'none' })
    },
    getResultDataArray(res: any): any[] {
      const d = res?.result?.data
      if (Array.isArray(d)) {
        return d as any[]
      }
      if (d && Array.isArray((d as any).list)) {
        return (d as any).list as any[]
      }
      return []
    },
    getResultMessage(res: any, fallback: string): string {
      let msg = fallback
      const m = res?.result?.message
      if (m != null) {
        const ms = String(m)
        if (ms.length > 0) {
          msg = ms
        }
      }
      return msg
    },
    isCurrentWorkerBlocked(): boolean {
      const idx = this.workerSelectedIndex
      const list = Array.isArray(this.workers) ? this.workers : []
      if (idx < 0 || idx >= list.length) {
        return false
      }
      const u = list[idx] as any
      return !!(u && u.blocked)
    },
    loadApprovers: async function(): Promise<void> {
      try {
        const currentRaw = uni.getStorageSync('current_user')
        const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw as any : {}
        const company = current.company ?? ''
        const mangerRes = await uniCloud.callFunction({ name: 'users', data: { action: 'getByRole', data: { role: 'manger', company } } })
        const listB = (mangerRes.result && mangerRes.result.code === 200) ? this.getResultDataArray(mangerRes) : []
        this.approverModal.list = listB
        this.approverModal.selectedIndex = -1
      } catch (e: any) {
        console.error('获取审批人失败', e)
        uni.showToast({ title: '获取审批人失败', icon: 'none' })
      }
    },
    loadWorkers: async function(): Promise<void> {
      try {
        const currentRaw = uni.getStorageSync('current_user')
        const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw as any : {}
        const company = current.company ?? ''
        const workerRes = await uniCloud.callFunction({
          name: 'users',
          data: { action: 'getByRole', data: { role: 'worker', company } }
        })
        const workerList = (workerRes.result && workerRes.result.code === 200) ? this.getResultDataArray(workerRes) : []
        let debuggerList: any[] = []
        try {
          const debuggerRes = await uniCloud.callFunction({
            name: 'users',
            data: { action: 'getByRole', data: { role: 'debugger', company } }
          })
          debuggerList = (debuggerRes.result && debuggerRes.result.code === 200) ? this.getResultDataArray(debuggerRes) : []
        } catch (e: any) {
          debuggerList = []
        }
        const merged = new Map<string, any>()
        const pushOne = (u: any) => {
          if (!u) return
          const uname = u.username != null ? String(u.username) : ''
          const nameStr = u.name != null ? String(u.name) : ''
          const key = uname.trim().length > 0 ? uname.trim() : nameStr.trim()
          if (!key) return
          if (!merged.has(key)) {
            merged.set(key, u)
          }
        }
        ;(Array.isArray(workerList) ? workerList : []).forEach(pushOne)
        ;(Array.isArray(debuggerList) ? debuggerList : []).forEach(pushOne)
        const mapped = Array.from(merged.values()).map((u: any): UserOption => {
          const nameStr = u && u.name != null ? String(u.name) : ''
          const userStr = u && u.username != null ? String(u.username) : ''
          const base = nameStr.trim().length > 0 ? nameStr.trim() : userStr.trim()
          return { ...u, displayName: base }
        })
        this.workers = mapped
        this.workerSelectedIndex = -1
        await (this as any).refreshWorkerBorrowLimits()
        await (this as any).refreshWorkerCableAbnormalStatus()
      } catch (e: any) {
        uni.showToast({ title: '获取领料人员失败', icon: 'none' })
      }
    },
    async refreshWorkerBorrowLimits(): Promise<void> {
      try {
        const workers = Array.isArray(this.workers) ? this.workers : []
        if (workers.length === 0) {
          return
        }
        const currentRaw = uni.getStorageSync('current_user')
        const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw as any : {}
        const company = current.company ?? ''
        const recipients = workers.map((u: any) => {
          const nameStr = u && u.name != null ? String(u.name) : ''
          const userStr = u && u.username != null ? String(u.username) : ''
          const uname = userStr.trim()
          const fallback = nameStr.trim()
          const key = uname.length > 0 ? uname : fallback
          return key
        }).filter((s: string) => String(s).trim().length > 0)
        if (recipients.length === 0) {
          return
        }
        const res = await uniCloud.callFunction({ name: 'borrow-order', data: { action: 'countUnbalancedForRecipients', data: { recipients, company } } })
        const counts = res && res.result && res.result.code === 200 && res.result.data && res.result.data.counts ? res.result.data.counts as any : {}
        const roleStr = String((this as any).currentRole || '').trim()
        const isDeveloper = roleStr === 'developer'
        const normalizeRole = (role: any): string => {
          const base = role != null ? String(role) : ''
          const r = base.toLowerCase()
          if (r === 'developer' || r === 'admin' || r === 'develop') return 'developer'
          if (r === 'debugger') return 'debugger'
          if (r === 'worker') return 'worker'
          return r
        }
        const getUserRoles = (user: any): string[] => {
          const list: string[] = []
          const rolesRaw = user && Array.isArray(user.roles) ? user.roles : []
          rolesRaw.forEach((val: any) => {
            const nr = normalizeRole(val)
            if (nr && !list.includes(nr)) {
              list.push(nr)
            }
          })
          if (user && user.role != null) {
            const nr = normalizeRole(user.role)
            if (nr && !list.includes(nr)) {
              list.push(nr)
            }
          }
          return list
        }
        const limitNumber = 3
        this.workers = workers.map((u: any): UserOption => {
          const nameStr = u && u.name != null ? String(u.name) : ''
          const userStr = u && u.username != null ? String(u.username) : ''
          const uname = userStr.trim()
          const fallback = nameStr.trim()
          const key = uname.length > 0 ? uname : fallback
          const labelBase = fallback.length > 0 ? fallback : key
          const rawCount = key && counts && counts[key] != null ? counts[key] : 0
          const n = Number(rawCount)
          const count = isNaN(n) ? 0 : n
          const rolesList = getUserRoles(u)
          const isRecipientDebugger = rolesList.includes('debugger')
          const blocked = !isDeveloper && !isRecipientDebugger && count > limitNumber
          const displayName = count > 0 ? `${labelBase}（未平料 ${count}）` : labelBase
          return { ...(u as any), displayName, pendingBorrowBalanceCount: count, blocked }
        })
      } catch (e: any) {
      }
    },
    async refreshWorkerCableAbnormalStatus(): Promise<void> {
      try {
        const workers = Array.isArray(this.workers) ? this.workers : []
        if (workers.length === 0) {
          return
        }
        const currentRaw = uni.getStorageSync('current_user')
        const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw as any : {}
        const company = current.company ?? ''
        const roleStr = String((this as any).currentRole || '').trim()
        const isDeveloper = roleStr === 'developer'
        const updated: UserOption[] = []
        for (let i = 0; i < workers.length; i++) {
          const u = workers[i] as any
          const nameStr = u && u.name != null ? String(u.name) : ''
          const userStr = u && u.username != null ? String(u.username) : ''
          const uname = userStr.trim()
          const fallback = nameStr.trim()
          const key = uname.length > 0 ? uname : fallback
          const labelBase = fallback.length > 0 ? fallback : key
          if (!key) {
            updated.push(u)
            continue
          }
          let abnormalCount = 0
          try {
            const res = await uniCloud.callFunction({
              name: 'outbound-order',
              data: {
                action: 'check_recipient_cable_rules',
                data: { recipient: key, company }
              }
            })
            if (res && res.result && res.result.code === 200 && res.result.data) {
              const payload = res.result.data as any
              const raw = payload && payload.abnormalCount != null ? payload.abnormalCount : 0
              const n = Number(raw)
              if (!isNaN(n)) {
                abnormalCount = n
              }
            }
          } catch (e: any) {
          }
          const overLimit = !isDeveloper && abnormalCount >= 3
          const prevBlocked = !!(u as any).blocked
          const blocked = prevBlocked || overLimit
          let displayName = labelBase
          if (blocked) {
            const tags: string[] = []
            const pendingRaw = (u as any).pendingBorrowBalanceCount
            const pending = typeof pendingRaw === 'number' ? pendingRaw : Number(pendingRaw || 0)
            if (!isNaN(pending) && pending > 3) {
              tags.push(`未平料 ${pending}`)
            }
            if (abnormalCount >= 3) {
              tags.push(`库存异常 ${abnormalCount}`)
            }
            if (tags.length > 0) {
              displayName = `${base}（${tags.join('，')}）`
            }
          }
          updated.push({ ...(u as any), displayName, cableAbnormalCount: abnormalCount, blocked })
        }
        this.workers = updated
      } catch (e: any) {
      }
    },
    onWorkerPickerChange(e: PickerChangeEvent): void {
      let raw: number | string = 0
      if (e && e.detail && e.detail.value != null) {
        raw = e.detail.value
      }
      let idx = 0
      if (typeof raw === 'number') {
        idx = raw
      } else {
        const parsed = Number(raw)
        if (!isNaN(parsed)) {
          idx = parsed
        }
      }
      const list = Array.isArray(this.workers) ? this.workers : []
      if (idx >= 0 && idx < list.length) {
        const u = list[idx] as any
        const roleStr = String((this as any).currentRole || '').trim()
        const isDeveloper = roleStr === 'developer'
        if (u && u.blocked && !isDeveloper) {
          uni.showToast({ title: '该领料人员存在超过3张未平料借料单，无法继续选择', icon: 'none' })
          return
        }
      }
      this.workerSelectedIndex = idx
      const u = this.workers && this.workers[idx]
      const nameStr = u && u.name ? String(u.name) : ''
      const userStr = u && u.username ? String(u.username) : ''
      const uname = userStr != null ? userStr.trim() : ''
      const fallback = nameStr != null ? nameStr.trim() : ''
      const recipient = uname.length > 0 ? uname : fallback
      this.approverModal.recipient = u && recipient.length > 0 ? recipient : ''
    },
    onApproverPickerChange(e: PickerChangeEvent): void {
      let raw: number | string = 0
      if (e && e.detail && e.detail.value != null) {
        raw = e.detail.value
      }
      let idx = 0
      if (typeof raw === 'number') {
        idx = raw
      } else {
        const parsed = Number(raw)
        if (!isNaN(parsed)) {
          idx = parsed
        }
      }
      this.approverModal.selectedIndex = idx
    },
    async loadWarehouseAdmins(): Promise<void> {
      try {
        const currentRaw = uni.getStorageSync('current_user')
        const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw as any : {}
        const company = current.company ?? ''
        const res = await uniCloud.callFunction({ name: 'users', data: { action: 'getByRole', data: { role: 'approve', company } } })
        this.warehouseAdmins = (res.result && res.result.code === 200) ? this.getResultDataArray(res) : []
        this.warehouseAdminSelectedIndex = -1
      } catch (e: any) {
        uni.showToast({ title: '获取仓库管理员失败', icon: 'none' })
      }
    },
    onWarehouseAdminPickerChange(e: PickerChangeEvent): void {
      let raw: number | string = 0
      if (e && e.detail && e.detail.value != null) {
        raw = e.detail.value
      }
      let idx = 0
      if (typeof raw === 'number') {
        idx = raw
      } else {
        const parsed = Number(raw)
        if (!isNaN(parsed)) {
          idx = parsed
        }
      }
      this.warehouseAdminSelectedIndex = idx
    },
    submitDirect: async function(): Promise<void> {
      if ((this as any).isCurrentWorkerBlocked && (this as any).isCurrentWorkerBlocked()) {
        uni.showToast({ title: '该领料人员存在超过3张未平料借料单，禁止继续借料', icon: 'none' })
        return
      }
      const rows = this.tableData.filter(r => {
        const codeStr = String(r.materialCode ?? '').trim()
        const qty = Number(r.quantity)
        return codeStr.length > 0 && !isNaN(qty) && qty > 0
      })
      if (rows.length === 0) { uni.showToast({ title: '请先填写物料编码与数量', icon: 'none' }); return }
      const emptyWh = rows.filter(r => {
        const s = String(r.warehouse ?? '').trim()
        return s.length === 0
      })
      if (emptyWh.length > 0) {
        if (this.bulkWarehouseIndex >= 0 && !this.bulkWarehouseApplied) { uni.showToast({ title: '请选择仓库后点击“填充仓库”', icon: 'none' }); return }
        uni.showToast({ title: '请为所有行选择仓库', icon: 'none' }); return
      }
      if (this.approverModal.selectedIndex < 0) { uni.showToast({ title: '请选择审批人员', icon: 'none' }); return }
      if (this.warehouseAdminSelectedIndex < 0) { uni.showToast({ title: '请选择库管人员', icon: 'none' }); return }
      const mergedMap = new Map<string, any>()
      rows.forEach(r => {
        const code = String(r.materialCode ?? '').trim()
        const wh = String(r.warehouse ?? '').trim()
        const nq = Number(r.quantity)
        const qty = isNaN(nq) ? 0 : nq
        const key = `${code}|${wh}`
        const prev = mergedMap.get(key) || {
          materialCode: code,
          materialName: r.materialName ?? '',
          specification: r.specification ?? '',
          unit: r.unit ?? '',
          warehouse: wh,
          quantity: 0,
          remark: r.remark ?? ''
        }
        prev.quantity += qty
        if (!prev.materialName || String(prev.materialName).trim().length === 0) {
          prev.materialName = r.materialName ?? ''
        }
        if (!prev.specification || String(prev.specification).trim().length === 0) {
          prev.specification = r.specification ?? ''
        }
        if (!prev.unit || String(prev.unit).trim().length === 0) {
          prev.unit = r.unit ?? ''
        }
        if (!prev.remark || String(prev.remark).trim().length === 0) {
          prev.remark = r.remark ?? ''
        }
        mergedMap.set(key, prev)
      })
      const materials = Array.from(mergedMap.values()).map(it => {
        const nq2 = Number(it.quantity)
        return {
          material_code: it.materialCode,
          material_name: it.materialName,
          specification: it.specification,
          unit: it.unit,
          requested_quantity: isNaN(nq2) ? 0 : nq2,
          warehouse: it.warehouse,
          remark: it.remark ?? ''
        }
      })
      if (this.approverModal.selectedIndex < 0) { uni.showToast({ title: '请选择审批人员', icon: 'none' }); return }
      {
        const rec = String(this.approverModal.recipient ?? '').trim()
        if (rec.length === 0) { uni.showToast({ title: '请选择领料人员', icon: 'none' }); return }
      }
      {
        const p = String(this.purpose != null ? this.purpose : '').trim()
        if (p.length === 0) { uni.showToast({ title: '请填写借料用途', icon: 'none' }); return }
      }
      const approver = this.approverModal.list[this.approverModal.selectedIndex]
      const currentRaw = uni.getStorageSync('current_user')
      const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw as any : {}
      const company = current.company ?? ''
      { const cs = company != null ? String(company) : ''; if (cs.length === 0) { uni.showToast({ title: '公司信息缺失，请登录', icon: 'none' }); return } }
      const recipientStr = String(this.approverModal.recipient ?? '').trim()
      const roleStr = String((this as any).currentRole || '').trim()
      const isDeveloper = roleStr === 'developer'
      try {
        const checkRes = await uniCloud.callFunction({
          name: 'outbound-order',
          data: {
            action: 'check_recipient_cable_rules',
            data: {
              recipient: recipientStr,
              company,
              materials
            }
          }
        })
        if (checkRes && checkRes.result && checkRes.result.code === 200 && checkRes.result.data) {
          const payloadCheck: any = checkRes.result.data
          const abnormalRaw = payloadCheck && payloadCheck.abnormalCount != null ? payloadCheck.abnormalCount : 0
          const abnormalCount = Number(abnormalRaw)
          const invalidItems = Array.isArray(payloadCheck.invalidItems) ? payloadCheck.invalidItems : []
          if (!isDeveloper && abnormalCount >= 3) {
            uni.showToast({ title: '该领料人员在物料消耗信息库中存在3条及以上库存异常记录，禁止继续借料', icon: 'none' })
            return
          }
          if (invalidItems.length > 0) {
            const desc = invalidItems.map(it => {
              const wh = it && it.warehouse != null ? String(it.warehouse).trim() : ''
              const code = it && it.material_code != null ? String(it.material_code).trim() : ''
              const label = it && it.stockStatusLabel != null ? String(it.stockStatusLabel).trim() : ''
              return `${wh}-${code}(${label || '未知状态'})`
            }).join('；')
            uni.showModal({
              title: '物料库存状况不满足要求',
              content: `仅允许库存状况为“库存告急”的光缆类物料(GL001-GL005)借料，以下物料不满足条件：${desc}`,
              showCancel: false
            })
            return
          }
        }
      } catch (e: any) {
      }
      const creator = current.username ?? 'admin'
      uni.showLoading({ title: '提交中...', icon: 'none' })
      try {
        const wh = this.warehouseAdmins[this.warehouseAdminSelectedIndex]
        const whName = wh && wh.name != null ? String(wh.name).trim() : ''
        const whUsername = wh && wh.username != null ? String(wh.username).trim() : ''
        const warehouseAdminName = whName.length > 0 ? whName : (whUsername.length > 0 ? whUsername : '')
        const purpose = String(this.purpose != null ? this.purpose : '').trim()
        const res = await uniCloud.callFunction({ name: 'borrow-order', data: { action: 'create', data: { materials, recipient: this.approverModal.recipient, department: '', purpose, remark: '', approver: approver.username, approver_name: approver.name, warehouse_admin: wh && wh.username, warehouse_admin_name: warehouseAdminName, creator, company } } })
        if (res.result && res.result.code === 200) {
          uni.hideLoading()
          uni.showToast({ title: '借料单已提交待审批', icon: 'success' })
          let id = ''
          if (res && res.result != null) {
            const r: any = res.result
            const idVal = r.id != null ? r.id : (r.data && r.data.id != null ? r.data.id : null)
            if (idVal != null) {
              id = String(idVal)
            }
          }
          if (id) { uni.navigateTo({ url: `/pages/warehouse/outbound/borrow-order-detail?id=${id}` }) } else { uni.navigateTo({ url: '/pages/warehouse/outbound/borrow-list' }) }
        } else {
          const msg = this.getResultMessage(res, '创建失败')
          throw new Error(msg)
        }
      } catch (e: any) {
        uni.hideLoading()
        uni.showToast({ title: ((e as any)?.message ?? '创建失败'), icon: 'none' })
      }
    },
    mergeAndPreview(): void {
      const rows = this.tableData.filter(r => {
        const codeStr = String(r.materialCode ?? '').trim()
        const qty = Number(r.quantity)
        return codeStr.length > 0 && !isNaN(qty) && qty > 0
      })
      if (rows.length === 0) { uni.showToast({ title: '请先填写物料编码与数量', icon: 'none' }); return }
      const mergedMap = new Map<string, any>()
      rows.forEach(r => {
        const code = String(r.materialCode ?? '').trim()
        const wh = String(r.warehouse ?? '').trim()
        const nq = Number(r.quantity)
        const qty = isNaN(nq) ? 0 : nq
        const key = `${code}|${wh}`
        const prev = mergedMap.get(key) || {
          materialCode: code,
          materialName: r.materialName ?? '',
          specification: r.specification ?? '',
          unit: r.unit ?? '',
          warehouse: wh,
          quantity: 0,
          remark: r.remark ?? ''
        }
        prev.quantity += qty
        if (!prev.materialName || String(prev.materialName).trim().length === 0) {
          prev.materialName = r.materialName ?? ''
        }
        if (!prev.specification || String(prev.specification).trim().length === 0) {
          prev.specification = r.specification ?? ''
        }
        if (!prev.unit || String(prev.unit).trim().length === 0) {
          prev.unit = r.unit ?? ''
        }
        if (!prev.remark || String(prev.remark).trim().length === 0) {
          prev.remark = r.remark ?? ''
        }
        mergedMap.set(key, prev)
      })
      const materials = Array.from(mergedMap.values()).map(it => {
        const nq2 = Number(it.quantity)
        return {
          material_code: it.materialCode,
          material_name: it.materialName,
          specification: it.specification,
          unit: it.unit,
          requested_quantity: isNaN(nq2) ? 0 : nq2,
          warehouse: it.warehouse,
          remark: it.remark ?? ''
        }
      })
      const payload = { materials }
      uni.navigateTo({ url: `/pages/warehouse/outbound/borrow-detail?payload=${encodeURIComponent(JSON.stringify(payload))}` })
    }
  }
}
</script>

<style>
.container { padding: 12px; }
.header { margin-bottom: 12px; }
.page-title { font-size: 18px; font-weight: 700; }
.tip-block { margin-top: 6px; margin-bottom: 10px; padding: 0; border: none; background: transparent; font-size: 10px; color: #ff0000; }
.purpose-row { margin-bottom: 10px; padding: 8px 12px; background:#fff; border-radius:8px; border:1px solid #e5e7eb; display:flex; align-items:center; }
.purpose-label { font-size: 12px; color:#e3342f; margin-right:8px; white-space:nowrap; }
.purpose-input { flex:1; border:1px solid #e5e7eb; border-radius:4px; padding:4px 8px; font-size:12px; background:#f9fafb; }
.table-wrapper { background: #fff; border-radius: 8px; border: 1px solid #e9ecef; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1); }
.table-scroll { width: 100%; }
.table-head, .tr { display: flex; flex-direction: row; flex-wrap: nowrap; align-items: stretch; }
.table-head { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-bottom: 0; height: 30px; }
.th { font-size: 12px; color: #ffffff; font-weight: 700; text-align: center; display:flex; align-items:center; justify-content:center; flex-shrink:0; padding: 0 2px; border-right: 1px solid #e5e7eb; box-sizing: border-box; }
.tr { min-height: 28px; height: auto; border-bottom: 1px solid #e5e7eb; }
.tr:first-child { border-top: 1px solid #e5e7eb; }
.td { padding: 0 3px; display:flex; align-items:center; justify-content:center; flex-shrink:0; font-size: 10px; border-right: 1px solid #e5e7eb; box-sizing: border-box; }
.th.col-proj, .td.col-proj { width: 70px; min-width: 70px; }
.th.col-code, .td.col-code { width: 70px; min-width: 70px; }
.th.col-name, .td.col-name { width: 70px; min-width: 70px; }
.th.col-spec, .td.col-spec { width: 70px; min-width: 70px; }
.th.col-unit, .td.col-unit { width: 50px; min-width: 50px; }
.th.col-qty, .td.col-qty { width: 50px; min-width: 50px; }
.th.col-wh, .td.col-wh { width: 65px; min-width: 65px; }
.th.col-remark, .td.col-remark { width: 65px; min-width: 65px; }
.th.col-op, .td.col-op { width: 65px; min-width: 65px; }
.cell-input { width: 100%; border: 1px solid #e5e7eb; border-radius: 2px; padding: 0 2px; height: 24px; line-height: 24px; font-size: 10px; text-align: center; background: #fff; box-sizing: border-box; }
.table-picker { width: 100%; }
.table-body { max-height: none; overflow: visible; }
 .table-head, .table-body { width: auto; min-width: 575px; }
.readonly { background: #f9fafb; color: #6b7280; }
.ops { display: flex; }
.ops .mini-btn { margin-right: 3px; }
.mini-btn { border: none; border-radius: 3px; width: 50px; height: 20px; line-height: 20px; padding: 0; background: #e5e7eb; color: #111827; font-size: 10px; }
.mini-btn.danger { background: #f87171; color: #fff; }
.toolbar { display: flex; align-items: center; margin-top: 12px; }
.toolbar .btn { margin-right: 10px; }
.spacer { flex: 1; }
.btn { background: #007bff; color: #fff; border: none; padding: 5px 14px; border-radius: 6px; }
.btn.ghost { background: #e5e7eb; color: #111827; }
.btn.primary { background: #2563eb; }
  .direct-actions { background: #f8f9fa; border: 1px solid #e9ecef; border-radius: 8px; padding: 10px; margin: 10px auto 16px; max-width: 400px; width: 100%; }
  .direct-row { display:flex; flex-direction: row; align-items:center; margin-bottom:8px; }
  .direct-label, .picker-display, .picker-text, .apply-btn { margin-right: 8px; }
  .direct-label { color:#495057; min-width:70px; white-space: nowrap; }
  .picker-display { border:1px solid #ced4da; border-radius:6px; padding:8px 10px; font-size:12px; min-width: 120px; background-color:#fff; }
.picker-display-disabled { color:#9ca3af; background-color:#f3f4f6; }
  .picker-text { border:1px solid #ddd; border-radius:2px; padding:0; width:100%; max-width:100%; height:18px; line-height:18px; color:#333; background:#fafafa; font-size: 10px; text-align: center; box-sizing:border-box; }
  .apply-wrapper { position: relative; display: flex; }
  .apply-btn { background: #17a2b8; color: #fff; border: none; padding: 3px 5px; border-radius: 6px; font-size: 12px; }
  .bulk-tip { position: absolute; bottom: 100%; left: 50%; transform: translate(-50%, -8px); background: rgba(51,51,51,0.95); color: #fff; padding: 6px 10px; border-radius: 6px; font-size: 10px; max-width: 280px; line-height: 1.5; opacity: 0; pointer-events: none; transition: opacity 0.2s ease, transform 0.2s ease; z-index: 10; box-shadow: 0 2px 8px rgba(0,0,0,0.2); }
  .button-card { background: #f8f9fa; border: 1px solid #e9ecef; border-radius: 8px; padding: 10px; margin: 10px auto 16px; max-width: 400px; width: 100%; }
  .bottom-buttons { display: flex; flex-direction: row; justify-content: center; align-items: center; margin-top: 30px; flex-wrap: nowrap; padding: 10px; }
  .bottom-buttons .bottom-btn { margin-right: 12px; margin-bottom: 0; }

  .bottom-btn {
    width: 70px;
    height: 30px;
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    line-height: 30px;
    padding: 0;
    border-radius: 3px;
    font-size: 10px;
    font-weight: bold;
    letter-spacing: 2px;
  }
  .bottom-btn.import-btn { background-color:#e6a23c; color:#fff; }
  .bottom-btn.ghost { background-color:#e5e7eb; color:#111827; }
  .bottom-btn.submit-btn { background-color:#55aaff; color:#fff; }
  .bottom-btn.preview-btn { background-color:#55a130; color:#fff; }
  .bottom-btn:active {
    transform: scale(0.95);
    transition: transform 0.1s;
  }
.material-dropdown-cell { position: relative; }
.material-dropdown { width: 100%; height: 24px; border: 1px solid #e5e7eb; border-radius: 2px; padding: 0 4px; background-color: #fff; display: flex; align-items: center; justify-content: space-between; box-sizing: border-box; }
.dropdown-display { display: flex; align-items: center; justify-content: space-between; width: 100%; }
.dropdown-text { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 10px; }
.dropdown-arrow { font-size: 10px; color: #9ca3af; transition: transform 0.3s; margin-left: 4px; }
.dropdown-arrow-up { transform: rotate(180deg); }
.dropdown-search { padding: 10px; border-bottom: 1px solid #ebeef5; }
.dropdown-search-input { width: 100%; height: 32px; border: 1px solid #dcdfe6; border-radius: 4px; padding: 0 8px; font-size: 14px; box-sizing: border-box; }
.dropdown-options-list { max-height: 260px; }
.dropdown-option { padding: 10px; border-bottom: 1px solid #f0f0f0; }
.dropdown-option:last-child { border-bottom: none; }
.material-dropdown-global-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background-color: rgba(0, 0, 0, 0.3); z-index: 9999; display: flex; align-items: flex-end; justify-content: center; }
.material-dropdown-global-panel { width: 100%; max-height: 70%; background-color: #fff; border-top-left-radius: 8px; border-top-right-radius: 8px; }
.material-code { font-weight: bold; color: #303133; margin-bottom: 4px; }
.material-name { color: #606266; font-size: 14px; margin-bottom: 4px; }
.material-spec { color: #909399; font-size: 12px; }
.no-data { padding: 20px; text-align: center; color: #909399; }
</style>
