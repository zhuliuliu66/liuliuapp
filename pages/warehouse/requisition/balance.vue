<template>
  <view class="container">
    <view class="header">
      <text class="page-title" style="text-align: center; width: 100%;">材料平衡</text>
    </view>

    <view class="material-table-container">
      <scroll-view class="material-table-scroll" scroll-x="true" @scroll="onTableScroll">
        <view class="material-table-detail">
          <view class="table-content">
            <view class="table-header">
              <view class="header-cell col-project">工程名称</view>
              <view class="header-cell col-code">物料编码</view>
              <view class="header-cell col-name">物料名称</view>
              <view class="header-cell col-spec">规格型号</view>
              <view class="header-cell col-unit">单位</view>
              <view class="header-cell col-warehouse">仓库</view>
              <view class="header-cell col-borrow-qty">借料数量</view>
              <view class="header-cell col-balance-qty">平料数量</view>
              <view class="header-cell col-diff">差值</view>
              <view class="header-cell col-ratio">差值比</view>
              <view class="header-cell col-pass">是否通过</view>
              <view class="header-cell col-remark">备注</view>
              <view class="header-cell col-actions">操作</view>
            </view>
            <scroll-view class="table-body" scroll-y="true">
              <view
                v-for="(row, index) in tableData"
                :key="index"
                class="table-row"
              >
                <view class="table-cell project-search-cell col-project" @tap.stop="handleProjectCellTap(index, row.projectName)">
                  <view
                    class="project-display"
                    :class="{ 'placeholder-text': String(row.projectName != null ? row.projectName : '').trim().length === 0 }"
                  >
                    {{ String(row.projectName != null ? row.projectName : '').trim().length > 0 ? row.projectName : '选择工程' }}
                  </view>
                </view>

                <view class="table-cell-narrow material-search-cell col-code">
                  <view
                    class="project-display readonly-cell"
                    :class="{ 'auto-placeholder-text': String(row.materialCode != null ? row.materialCode : '').trim().length === 0 }"
                  >
                    {{ String(row.materialCode != null ? row.materialCode : '').trim().length > 0 ? row.materialCode : '自动匹配' }}
                  </view>
                </view>

                <view class="table-cell col-name">
                  <view
                    class="project-display readonly-cell"
                    :class="{ 'auto-placeholder-text': String(row.materialName != null ? row.materialName : '').trim().length === 0 }"
                  >
                    {{ String(row.materialName != null ? row.materialName : '').trim().length > 0 ? row.materialName : '自动匹配' }}
                  </view>
                </view>
                <view class="table-cell col-spec">
                  <view
                    class="project-display readonly-cell"
                    :class="{ 'auto-placeholder-text': String(row.specification != null ? row.specification : '').trim().length === 0 }"
                  >
                    {{ String(row.specification != null ? row.specification : '').trim().length > 0 ? row.specification : '自动匹配' }}
                  </view>
                </view>
                <view class="table-cell col-unit">
                  <view
                    class="project-display readonly-cell"
                    :class="{ 'auto-placeholder-text': String(row.unit != null ? row.unit : '').trim().length === 0 }"
                  >
                    {{ String(row.unit != null ? row.unit : '').trim().length > 0 ? row.unit : '自动匹配' }}
                  </view>
                </view>
                <view class="table-cell col-warehouse">
                  <view
                    class="picker-text"
                    :class="{ 'auto-placeholder-text': String(row.warehouse != null ? row.warehouse : '').trim().length === 0 }"
                  >
                    {{ String(row.warehouse != null ? row.warehouse : '').trim().length > 0 ? row.warehouse : '自动匹配' }}
                  </view>
                </view>
                <view class="table-cell col-borrow-qty">
                  <view
                    class="project-display readonly-cell"
                    :class="{ 'auto-placeholder-text': !hasBorrowQuantity(row) }"
                  >
                    {{ formatBorrowQuantity(row) }}
                  </view>
                </view>
                <view class="table-cell col-balance-qty">
                  <view
                    class="project-display readonly-cell"
                    :class="{ 'auto-placeholder-text': !hasBalanceQuantity(row) }"
                  >
                    {{ formatBalanceQuantity(row) }}
                  </view>
                </view>
                <view class="table-cell col-diff">
                  <view class="project-display readonly-cell">
                    {{ formatDiff(row) }}
                  </view>
                </view>
                <view class="table-cell col-ratio">
                  <view
                    class="project-display readonly-cell"
                    :style="{ color: row.pass === false ? '#ff4d4f' : '#333', fontWeight: row.pass === false ? 'bold' : 'normal' }"
                  >
                    {{ formatRatio(row) }}
                  </view>
                </view>
                <view class="table-cell col-pass">
                  <view
                    class="project-display readonly-cell"
                    :style="{ color: row.pass === true ? '#52c41a' : (row.pass === false ? '#ff4d4f' : '#333'), fontWeight: row.pass != null ? 'bold' : 'normal' }"
                  >
                    {{ formatPass(row) }}
                  </view>
                </view>
                <view class="table-cell col-remark">
                  <input
                    class="table-input"
                    :id="`remark_${index}`"
                    :name="`remark_${index}`"
                    v-model="row.remark"
                    placeholder="备注"
                  />
                </view>
                <view class="table-cell col-actions">
                  <button
                    v-if="tableData.length > 1"
                    class="delete-btn"
                    @click="deleteRow(index)"
                  >删除</button>
                </view>
              </view>
            </scroll-view>
            
            <view class="table-tip">
              <text class="tip-text">屏幕宽度有限，向左拖动可查看更多信息。</text>
            </view>
          </view>
        </view>
      </scroll-view>
    </view>

    <view class="bottom-buttons">
      <button class="bottom-btn add-row-btn" @click="importData">增加行</button>
      <button class="bottom-btn import-btn" @click="validateData">数据校验</button>
      <button class="bottom-btn submit-btn" :disabled="!canSubmit" @click="submitAudit">提交</button>
      <button class="bottom-btn go-back-btn" @click="goBack">返回</button>
    </view>

    <view v-if="previewModal.visible" class="preview-modal-overlay" @click="closePreview">
      <view class="preview-modal" @click.stop>
        <view class="preview-header">
          <text class="preview-title">平料预览（ID：{{ previewModal.id }}）</text>
        </view>
        <view class="preview-subtitle">
          <text>工程名称：{{ previewModal.projectTitle }}</text>
        </view>
        <scroll-view class="preview-table-scroll" scroll-x="true">
          <view class="preview-table">
            <view class="preview-thead">
              <text class="th-idx">序号</text>
              <text class="th-code">物料编码</text>
              <text class="th-name">物料名称</text>
              <text class="th-spec">规格型号</text>
              <text class="th-unit">单位</text>
              <text class="th-wh">仓库</text>
              <text class="th-qty">数量</text>
            </view>
            <view class="preview-tbody">
              <view class="preview-row" v-for="(item, i) in previewModal.items" :key="item.materialCode + '_' + i">
                <text class="td-idx">{{ i + 1 }}</text>
                <text class="td-code">{{ item.materialCode }}</text>
                <text class="td-name">{{ item.materialName }}</text>
                <text class="td-spec">{{ item.specification }}</text>
                <text class="td-unit">{{ item.unit }}</text>
                <text class="td-wh">{{ item.warehouse }}</text>
                <text class="td-qty">{{ item.quantity }}</text>
              </view>
            </view>
          </view>
        </scroll-view>
        <view class="preview-actions"><button class="preview-btn" @click="closePreview">关闭</button></view>
      </view>
    </view>
    <view v-if="projectModal.visible" class="preview-modal-overlay" @click="closeProjectModal">
      <view class="preview-modal project-modal" @click.stop>
        <view class="preview-header">
          <text class="preview-title">选择工程</text>
        </view>
        <view class="project-modal-summary">
          <text class="project-summary-text">
            当前物料：{{ getModalMaterialLabel() }}
          </text>
        </view>
        <scroll-view class="project-table-scroll" scroll-y="true">
          <view class="project-table">
            <view class="project-table-header">
              <view class="project-th col-check">选框</view>
              <view class="project-th col-project">工程名称</view>
              <view class="project-th col-code">物料编码</view>
              <view class="project-th col-name">物料名称</view>
              <view class="project-th col-spec">规格型号</view>
              <view class="project-th col-unit">单位</view>
              <view class="project-th col-completed">竣工数量</view>
            </view>
            <view
              v-for="item in projectModal.items"
              :key="item._id"
              class="project-table-row"
              :class="{
                'project-selected': isProjectItemSelected(item),
                'project-row-disabled': isProjectItemDisabled(item)
              }"
              @click="toggleProjectItemSelection(item)"
            >
              <view class="project-td col-check">
                <view
                  class="project-checkbox"
                  :class="{
                    'project-checkbox-checked': isProjectItemSelected(item),
                    'project-checkbox-disabled': isProjectItemDisabled(item)
                  }"
                ></view>
              </view>
              <view class="project-td col-project">
                <text class="project-name-text">{{ item.projectName }}</text>
              </view>
              <view class="project-td col-code">
                <text class="project-material-text">{{ item.materialCode }}</text>
              </view>
              <view class="project-td col-name">
                <text class="project-material-text">{{ item.materialName }}</text>
              </view>
              <view class="project-td col-spec">
                <text class="project-material-text">{{ item.specification }}</text>
              </view>
              <view class="project-td col-unit">
                <text class="project-material-text">{{ item.unit }}</text>
              </view>
              <view class="project-td col-completed">
                <text class="project-material-text">
                  {{ formatCompletedQuantity(item.completedQuantity) }}
                </text>
              </view>
            </view>
            <view
              v-if="!projectModal.loading && projectModal.items.length === 0"
              class="project-empty"
            >
              暂无匹配工程
            </view>
            <view
              v-if="projectModal.loading"
              class="project-empty"
            >
              加载中...
            </view>
          </view>
        </scroll-view>
        <view class="project-modal-footer">
          <text class="project-total-text">
            已选竣工数量合计：{{ formatCompletedQuantity(projectModal.totalCompleted) }}
          </text>
        </view>
        <view class="preview-actions">
          <button class="preview-btn cancel-btn" style="background:#ccc;color:#333" @click="closeProjectModal">取消</button>
          <button
            class="preview-btn"
            :disabled="projectModal.totalCompleted <= 0"
            @click="confirmProjectSelection"
          >
            确定
          </button>
        </view>
      </view>
    </view>
    <view v-if="importTipModal.visible" class="preview-modal-overlay" @click="closeImportTip">
      <view class="preview-modal" @click.stop>
        <view class="preview-header">
          <text class="preview-title">提示</text>
        </view>
        <scroll-view style="max-height:260px" scroll-y="true">
          <view
            v-for="(line, idx) in importTipModal.lines"
            :key="idx"
            class="import-tip-line"
          >
            <text :class="['import-tip-text', line && line.success ? 'import-tip-success' : '']">
              {{ line && line.text != null ? line.text : '' }}
            </text>
          </view>
        </scroll-view>
        <view class="preview-actions">
          <button class="preview-btn" @click="closeImportTip">知道了</button>
        </view>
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
      borrowId: '',
      borrowDetail: null,
      projectSearchMinLen: 2,
      projectSearchDebounceTimer: null,
      projectPagination: { page: 1, pageSize: 20, hasMore: false, keyword: '', matchMode: 'prefix' },
      projectOptions: [],
      usedProjects: [],
      usedProjectMap: {},
      materialDatabase: [
        { code: 'MT001', name: '钢筋', specification: 'HRB400 12mm', unit: '吨' },
        { code: 'MT002', name: '水泥', specification: 'P.O 42.5', unit: '吨' },
        { code: 'MT003', name: '模板', specification: '普通', unit: '块' }
      ],
      warehouseOptions: [],
      warehouseRange: [],
      tableData: [
        {
          projectName: '',
          materialCode: '',
          materialName: '',
          specification: '',
          unit: '',
          warehouse: '',
          warehouseAuto: false,
          quantity: 0,
          borrowQuantity: 0,
          diff: 0,
          ratio: 0,
          pass: null,
          projectDetails: [],
          remark: '',
          showMaterialOptions: false
        }
      ],
      activeProjectIndex: 0,
      globalProjectDropdown: { visible: false, style: '' },
      projectModal: { visible: false, targetIndex: -1, items: [], selectedIds: [], totalCompleted: 0, loading: false },
      previewModal: { visible: false, id: '', projectTitle: '', items: [] },
      approverModal: { visible: false, list: [], selectedIndex: -1, recipient: '' },
      workers: [],
      workerSelectedIndex: -1,
      showBulkTip: false,
      bulkWarehouseIndex: -1,
      bulkWarehouseLabel: '',
      bulkWarehouseApplied: false,
      importTipModal: { visible: false, lines: [] },
      canSubmit: false
    }
  },
  onLoad(query) {
    const idVal = query && query.id != null ? String(query.id) : ''
    this.borrowId = idVal
    this.loadBorrowDetail()
    this.loadApprovers(false)
    this.loadUsedProjects()
  },
  methods: {
    async loadBorrowDetail() {
      const idVal = this.borrowId
      if (!idVal) return
      try {
        const res = await uniCloud.callFunction({
          name: 'borrow-order',
          data: { action: 'getById', data: { id: idVal } }
        })
        if (res && res.result && res.result.code === 200) {
          const detail = res.result.data != null ? res.result.data : null
          this.borrowDetail = detail
          const rcpt = detail && detail.recipient != null ? String(detail.recipient) : ''
          this.approverModal.recipient = rcpt
          this.autoFillFromBorrowMaterials()
          this.syncAllRowWarehouses()
        }
      } catch (e) {
        uni.showToast({ title: '加载借料单失败', icon: 'none' })
      }
    },
    autoFillFromBorrowMaterials() {
      const detail = this.borrowDetail
      const list = detail && Array.isArray(detail.materials) ? detail.materials : []
      if (!list.length) return
      if (!Array.isArray(this.tableData) || this.tableData.length !== 1 || !this.isEmptyRow(this.tableData[0])) return
      const cableCodes = ['GL001', 'GL002', 'GL003', 'GL004', 'GL005']
      const rows = []
      list.forEach(m => {
        const mc1 = m && m.material_code != null ? String(m.material_code).trim() : ''
        const mc2 = m && m.code != null ? String(m.code).trim() : ''
        const mc3 = m && m.materialCode != null ? String(m.materialCode).trim() : ''
        const materialCode = mc1 || mc2 || mc3
        if (!materialCode || !cableCodes.includes(materialCode)) return
        const qtyRaw = m && m.requested_quantity != null ? m.requested_quantity : 0
        const qtyNum = Number(qtyRaw)
        const quantity = isNaN(qtyNum) ? 0 : qtyNum
        if (quantity <= 0) return
        const mn1 = m && m.material_name != null ? String(m.material_name).trim() : ''
        const mn2 = m && m.name != null ? String(m.name).trim() : ''
        const mn3 = m && m.materialName != null ? String(m.materialName).trim() : ''
        const materialName = mn1 || mn2 || mn3
        const sp1 = m && m.specification != null ? String(m.specification).trim() : ''
        const sp2 = m && m.spec != null ? String(m.spec).trim() : ''
        const sp3 = m && m.specificationName != null ? String(m.specificationName).trim() : ''
        const specification = sp1 || sp2 || sp3
        const unit = m && m.unit != null ? String(m.unit).trim() : ''
        const warehouse = m && m.warehouse != null ? String(m.warehouse).trim() : ''
        const remark = m && (m.remark != null || m.note != null)
          ? String(m.remark != null ? m.remark : m.note).trim()
          : ''
        rows.push({
          projectName: '',
          materialCode,
          materialName,
          specification,
          unit,
          warehouse,
          warehouseAuto: true,
          quantity: 0,
          borrowQuantity: quantity,
          diff: 0,
          ratio: 0,
          pass: null,
          projectDetails: [],
          remark,
          showMaterialOptions: false
        })
      })
      if (!rows.length) return
      this.tableData = rows
    },
    async loadUsedProjects() {
      try {
        const curRaw = uni.getStorageSync('current_user')
        const current = curRaw != null ? curRaw : {}
        const company = current && current.company != null ? String(current.company).trim() : ''
        const res = await uniCloud.callFunction({
          name: 'borrow-order',
          data: { action: 'listUsedProjects', data: { company } }
        })
        if (res && res.result && res.result.code === 200) {
          const list = Array.isArray(res.result.data) ? res.result.data : []
          this.usedProjects = []
          this.usedProjectMap = {}
          list.forEach(item => {
            const name = item && item.projectName != null ? String(item.projectName).trim() : ''
            if (!name) return
            const key = name.toLowerCase()
            const orders = Array.isArray(item.orderNumbers) ? item.orderNumbers.map(o => String(o).trim()).filter(o => o.length > 0) : []
            const ids = Array.isArray(item.orderIds) ? item.orderIds.map(o => String(o).trim()).filter(o => o.length > 0) : []
            const existing = this.usedProjectMap[key]
            if (existing) {
              const merged = existing.orderNumbers.slice()
              orders.forEach(no => {
                if (!merged.includes(no)) merged.push(no)
              })
              const mergedIds = Array.isArray(existing.orderIds) ? existing.orderIds.slice() : []
              ids.forEach(id => {
                if (!mergedIds.includes(id)) mergedIds.push(id)
              })
              this.usedProjectMap[key] = { projectName: existing.projectName, orderNumbers: merged, orderIds: mergedIds }
            } else {
              this.usedProjectMap[key] = { projectName: name, orderNumbers: orders, orderIds: ids }
            }
          })
          this.usedProjects = Object.keys(this.usedProjectMap).map(k => this.usedProjectMap[k])
        } else {
          this.usedProjects = []
          this.usedProjectMap = {}
        }
      } catch (e) {
        this.usedProjects = []
        this.usedProjectMap = {}
      }
    },
    getWarehouseLabel(value) { const option = this.warehouseOptions.find(option => option.value === value); return option ? option.label : '' },
    getWarehouseIndexForRange(value) { const idx = this.warehouseOptions.findIndex(option => option.value === value); return idx >= 0 ? idx + 1 : 0 },
    onWarehouseChange(raw, index) {
      let rawVal = 0
      if (raw != null) {
        rawVal = raw
      }
      const selectedIndex = Number(rawVal)
      if (selectedIndex === 0) { this.tableData[index].warehouse = ''; return }
      const realIdx = selectedIndex - 1
      if (realIdx < 0 || realIdx >= this.warehouseOptions.length) { uni.showToast({ title: '仓库选项无效', icon: 'none' }); return }
      this.tableData[index].warehouse = this.warehouseOptions[realIdx].value
      this.tableData[index].warehouseAuto = false
      this.canSubmit = false
    },
    async fetchWarehouseOptions() {
      try {
        const curRaw = uni.getStorageSync('current_user')
        const current = curRaw != null ? curRaw : {}
        const company = current && current.company != null ? String(current.company) : ''
        const base = { action: 'list', page: 1, pageSize: 1000, getAllData: true }
        const firstParams = company ? { ...base, company } : base
        const res = await uniCloud.callFunction({ name: 'inventory', data: firstParams })
        let list = (res.result && res.result.code === 200 && res.result.data && res.result.data.list) ? res.result.data.list : []
        if (list.length === 0) {
          const res2 = await uniCloud.callFunction({ name: 'inventory', data: base })
          list = (res2.result && res2.result.code === 200 && res2.result.data && res2.result.data.list) ? res2.result.data.list : []
        }
        const uniqWarehouses = Array.from(new Set(list.map(item => item.warehouse).filter(w => !!w)))
        this.warehouseOptions = uniqWarehouses.map(w => ({ value: w, label: w }))
        this.warehouseRange = [{ value: '', label: '请选择仓库' }, ...this.warehouseOptions]
        this.bulkWarehouseIndex = -1
        this.bulkWarehouseLabel = ''
      } catch (e) {
        console.error('加载仓库列表失败', e)
      }
    },
    onProjectNameInput(e, index) {
      const v0 = e && e.detail && e.detail.value != null ? e.detail.value : ''
      const value = String(v0).trim()
      this.tableData[index].projectName = value
      this.activeProjectIndex = index
      this.canSubmit = false
      if (value.length >= this.projectSearchMinLen) {
        if (this.projectSearchDebounceTimer) clearTimeout(this.projectSearchDebounceTimer)
        this.projectSearchDebounceTimer = setTimeout(() => {
          this.projectPagination.page = 1
          this.projectPagination.pageSize = 20
          this.projectPagination.keyword = value
          this.projectPagination.matchMode = value.length >= 4 ? 'fuzzy' : 'prefix'
          this.loadProjectsFromCloud(value, 1, this.projectPagination.pageSize, this.projectPagination.matchMode)
          this.updateProjectDropdownPosition(index)
        }, 300)
      } else {
        this.globalProjectDropdown.visible = false
      }
    },
    showProjectOptions(index) {
      this.activeProjectIndex = index
      const value = String((this.tableData[index] && this.tableData[index].projectName != null ? this.tableData[index].projectName : '')).trim()
      if (value.length >= this.projectSearchMinLen) {
        this.updateProjectDropdownPosition(index)
      } else {
        this.globalProjectDropdown.visible = false
      }
    },
    hideProjectOptions() {
      setTimeout(() => {
        this.globalProjectDropdown.visible = false
        this.activeProjectIndex = -1
      }, 200)
    },
    async loadProjectsFromCloud(keyword, page = 1, pageSize = 20, matchMode = 'prefix') {
      try {
        const result = await uniCloud.callFunction({ name: 'project-materials', data: { action: 'getProjectList', keyword: (keyword != null ? keyword : ''), page, pageSize, matchMode } })
        if (result.result && result.result.success) {
          const incoming = (Array.isArray(result.result.data) ? result.result.data : []).map(project => ({ value: project.projectName, label: project.projectName, materialCount: project.materialCount }))
          if (page === 1) { this.projectOptions = incoming } else { this.mergeProjectOptions(incoming) }
          this.projectPagination.hasMore = !!result.result.hasMore
          this.projectPagination.page = page; this.projectPagination.pageSize = pageSize; this.projectPagination.keyword = (keyword != null ? keyword : ''); this.projectPagination.matchMode = matchMode
        }
      } catch (error) { console.warn('加载工程列表失败', error) }
    },
    getFilteredProjects(searchText) {
      const q = String(searchText != null ? searchText : '').trim()
      if (q.length < this.projectSearchMinLen) {
        return []
      }
      const low = q.toLowerCase()
      return this.projectOptions.filter(project => {
        const v = project && project.value != null ? String(project.value) : ''
        const l = project && project.label != null ? String(project.label) : v
        return v.toLowerCase().includes(low) || l.toLowerCase().includes(low)
      })
    },
    getProjectDisplayName(project) {
      if (!project) return ''
      const v = project.value != null ? String(project.value) : ''
      const l = project.label != null ? String(project.label) : ''
      if (v.trim().length > 0) return v.trim()
      if (l.trim().length > 0) return l.trim()
      return ''
    },
    getUsedProjectDetailByName(name) {
      const key = String(name != null ? name : '').trim().toLowerCase()
      if (!key) return null
      const map = this.usedProjectMap || {}
      return map[key] || null
    },
    isProjectUsed(project) {
      const name = this.getProjectDisplayName(project)
      const detail = this.getUsedProjectDetailByName(name)
      return !!detail
    },
    getUsedOrderNumbers(project) {
      const name = this.getProjectDisplayName(project)
      const detail = this.getUsedProjectDetailByName(name)
      if (!detail || !Array.isArray(detail.orderNumbers)) return []
      return detail.orderNumbers
    },
    getUsedOrderIds(project) {
      const name = this.getProjectDisplayName(project)
      const detail = this.getUsedProjectDetailByName(name)
      if (!detail || !Array.isArray(detail.orderIds)) return []
      return detail.orderIds
    },
    async openProjectModal(index) {
      const idx = typeof index === 'number' ? index : 0
      if (idx < 0 || idx >= this.tableData.length) return
      const row = this.tableData[idx] || {}
      const code = String(row && row.materialCode != null ? row.materialCode : '').trim()
      if (!code) {
        uni.showToast({ title: '请先填写物料编码', icon: 'none' })
        return
      }
      this.projectModal.visible = true
      this.projectModal.targetIndex = idx
      this.projectModal.items = []
      this.projectModal.selectedIds = []
      this.projectModal.totalCompleted = 0
      this.projectModal.loading = true
      try {
        const curRaw = uni.getStorageSync('current_user')
        const current = curRaw != null ? curRaw : {}
        const workerName = current && current.name != null ? String(current.name).trim() : ''
        const workerUsername = current && current.username != null ? String(current.username).trim() : ''
        const company = current && current.company != null ? String(current.company).trim() : ''
        const res = await uniCloud.callFunction({
          name: 'project-materials',
          data: {
            action: 'getByWorkerAndCode',
            workerName,
            workerUsername,
            materialCode: code,
            company
          }
        })
        const rawList = res && res.result && res.result.success === true && Array.isArray(res.result.data)
          ? res.result.data
          : []
        const filtered = rawList.filter(item => {
          const qRaw = item && item.completedQuantity != null ? item.completedQuantity : 0
          const qNum = Number(qRaw)
          return !isNaN(qNum) && qNum > 0
        })
        const list = filtered.map(item => {
          const pn = item && item.projectName != null ? String(item.projectName).trim() : ''
          const detail = this.getUsedProjectDetailByName(pn)
          const used = !!detail
          return Object.assign({}, item, { _used: used })
        }).sort((a, b) => {
          const ua = a && a._used ? 1 : 0
          const ub = b && b._used ? 1 : 0
          if (ua !== ub) return ua - ub
          const na = String(a && a.projectName != null ? a.projectName : '').localeCompare(String(b && b.projectName != null ? b.projectName : ''))
          if (na !== 0) return na
          return String(a && a.materialCode != null ? a.materialCode : '').localeCompare(String(b && b.materialCode != null ? b.materialCode : ''))
        })
        this.projectModal.items = list
      } catch (e) {
        this.projectModal.items = []
        uni.showToast({ title: '加载工程物料失败', icon: 'none' })
      } finally {
        this.projectModal.loading = false
      }
    },
    closeProjectModal() {
      this.projectModal.visible = false
      this.projectModal.targetIndex = -1
      this.projectModal.items = []
      this.projectModal.selectedIds = []
      this.projectModal.totalCompleted = 0
      this.projectModal.loading = false
    },
    async confirmProjectSelection() {
      const idx = typeof (this.projectModal && this.projectModal.targetIndex) === 'number' ? this.projectModal.targetIndex : -1
      if (idx < 0 || idx >= this.tableData.length) {
        this.closeProjectModal()
        return
      }
      const items = Array.isArray(this.projectModal.items) ? this.projectModal.items : []
      const selectedIds = Array.isArray(this.projectModal.selectedIds) ? this.projectModal.selectedIds : []
      if (!selectedIds.length || !items.length) {
        this.closeProjectModal()
        return
      }
      let total = 0
      const nameSet = new Set()
      const detailMap = new Map()
      selectedIds.forEach(id => {
        const it = items.find(x => this.getProjectItemId(x) === id)
        if (!it) return
        const qRaw = it && it.completedQuantity != null ? it.completedQuantity : 0
        const qNum = Number(qRaw)
        if (isNaN(qNum) || qNum <= 0) {
          return
        }
        const pn = it && it.projectName != null ? String(it.projectName).trim() : ''
        if (!pn) {
          return
        }
        total += qNum
        nameSet.add(pn)
        const key = pn.toLowerCase()
        const existing = detailMap.get(key)
        if (existing) {
          existing.quantity += qNum
        } else {
          detailMap.set(key, { projectName: pn, quantity: qNum })
        }
      })
      const row = this.tableData[idx] || {}
      const namesLabel = Array.from(nameSet).join('+')
      this.tableData[idx].projectName = namesLabel
      this.tableData[idx].quantity = total
      this.tableData[idx].diff = 0
      this.tableData[idx].ratio = 0
      this.tableData[idx].pass = null
      this.tableData[idx].projectDetails = Array.from(detailMap.values())
      this.canSubmit = false
      this.closeProjectModal()
    },
    handleProjectOptionClick(project) {
      const name = this.getProjectDisplayName(project)
      const detail = this.getUsedProjectDetailByName(name)
      if (detail && Array.isArray(detail.orderNumbers) && detail.orderNumbers.length > 0) {
        const msg = `该工程已在以下借料单完成平料：${detail.orderNumbers.join('、')}`
        uni.showToast({ title: msg, icon: 'none', duration: 3000 })
        return
      }
      this.confirmProjectSelection(project)
    },
    handleProjectUsedClick(project) {
      const name = this.getProjectDisplayName(project)
      const detail = this.getUsedProjectDetailByName(name)
      if (!detail) return
      const ids = Array.isArray(detail.orderIds) ? detail.orderIds : []
      if (ids.length > 0) {
        const targetId = ids[0]
        if (targetId && String(targetId).length > 0) {
          uni.navigateTo({ url: `/pages/warehouse/outbound/borrow-order-detail?id=${targetId}` })
          return
        }
      }
      if (Array.isArray(detail.orderNumbers) && detail.orderNumbers.length > 0) {
        const msg = `该工程已在以下借料单完成平料：${detail.orderNumbers.join('、')}`
        uni.showToast({ title: msg, icon: 'none', duration: 3000 })
      }
    },
    loadMoreProjectsInModal() {
      const kw = String(this.projectModal && this.projectModal.keyword != null ? this.projectModal.keyword : '').trim()
      if (kw.length < this.projectSearchMinLen) return
      if (!this.projectPagination.hasMore) return
      const nextPage = (((typeof this.projectPagination.page === 'number' && this.projectPagination.page > 0) ? this.projectPagination.page : 1) + 1)
      const pageSize = ((typeof this.projectPagination.pageSize === 'number' && this.projectPagination.pageSize > 0) ? this.projectPagination.pageSize : 20)
      const matchMode = kw.length >= this.projectSearchMinLen * 2 ? 'fuzzy' : 'prefix'
      this.loadProjectsFromCloud(kw, nextPage, pageSize, matchMode)
    },
    handleProjectCellTap(index) {
      this.openProjectModal(index)
    },
    selectProject(project, index) {
      let name = ''
      if (project) {
        const v = project.value != null ? String(project.value) : ''
        const l = project.label != null ? String(project.label) : ''
        name = v.length > 0 ? v : l
      }
      this.tableData[index].projectName = name
      this.globalProjectDropdown.visible = false
      this.importProjectMaterials(name, index)
    },
    mergeProjectOptions(items) { const seen = new Set(this.projectOptions.map(p => p.value)); items.forEach(it => { if (!seen.has(it.value)) { this.projectOptions.push(it); seen.add(it.value) } }) },
    loadMoreProjects() { const idx = this.activeProjectIndex; const kw = String((this.tableData[idx] && this.tableData[idx].projectName != null ? this.tableData[idx].projectName : '')).trim(); if (kw.length === 0 || kw.length < this.projectSearchMinLen) return; if (!this.projectPagination.hasMore) return; const nextPage = (((typeof this.projectPagination.page === 'number' && this.projectPagination.page > 0) ? this.projectPagination.page : 1) + 1); const pageSize = ((typeof this.projectPagination.pageSize === 'number' && this.projectPagination.pageSize > 0) ? this.projectPagination.pageSize : 20); const matchMode = kw.length >= this.projectSearchMinLen * 2 ? 'fuzzy' : 'prefix'; this.loadProjectsFromCloud(kw, nextPage, pageSize, matchMode) },
    updateProjectDropdownPosition(index) {
      try {
        const query = uni.createSelectorQuery().in(this)
        query.select(`#projectName_${index}`).boundingClientRect((rect) => {
          if (rect == null) { this.globalProjectDropdown.visible = true; this.globalProjectDropdown.style = `top: 200px; left: 40px; width: 360px;`; return }
          const currentValue = String((this.tableData[index] && this.tableData[index].projectName != null ? this.tableData[index].projectName : '')).trim(); if (currentValue.length < this.projectSearchMinLen) { this.globalProjectDropdown.visible = false; return }
          const offset = 55; const top = rect.bottom + offset; const left = rect.left; const width = rect.width + 80; this.globalProjectDropdown.visible = true; this.globalProjectDropdown.style = `top: ${top}px; left: ${left}px; width: ${width}px; max-width: 90%`
        }).exec()
      } catch (err) { this.globalProjectDropdown.visible = true; this.globalProjectDropdown.style = `top: 250px; left: 40px; width: 410px;` }
    },
    onTableScroll(e) { if (this.globalProjectDropdown.visible && this.activeProjectIndex >= 0) { this.updateProjectDropdownPosition(this.activeProjectIndex) } },
    async importProjectMaterials(projectName, startIndex) {
      uni.showLoading({ title: '正在导入物料...' })
      try {
        const result = await uniCloud.callFunction({ name: 'project-materials', data: { action: 'getByProject', projectName } })
        const allMaterials = (result.result && result.result.success) ? (Array.isArray(result.result.data) ? result.result.data : []) : []
        const cableCodes = ['GL001', 'GL002', 'GL003', 'GL004', 'GL005']
        const materials = allMaterials.filter(m => {
          const c1 = m && m.materialCode != null ? String(m.materialCode).trim() : ''
          const c2 = m && m.code != null ? String(m.code).trim() : ''
          const codeVal = c1 || c2
          return codeVal && cableCodes.includes(codeVal)
        })
        if (materials && materials.length > 0) {
          if (startIndex === 0 && this.isEmptyRow(this.tableData[0])) { this.tableData.splice(0, 1); startIndex = 0 }
          const curRaw = uni.getStorageSync('current_user')
          const current = curRaw != null ? curRaw : {}
          const name1 = current && current.name != null ? String(current.name).trim() : ''
          const name2 = current && current.username != null ? String(current.username).trim() : ''
          const importUser = name1.length > 0 ? name1 : (name2.length > 0 ? name2 : '未知用户')
          const resultItems = []
          let importedCount = 0
          materials.forEach((material) => {
            const c1 = material && material.materialCode != null ? String(material.materialCode).trim() : ''
            const c2 = material && material.code != null ? String(material.code).trim() : ''
            const codeVal = c1 || c2
            const completedRaw = material && material.completedQuantity != null && material.completedQuantity !== '' ? Number(material.completedQuantity) : 0
            const completed = isNaN(completedRaw) ? 0 : completedRaw
            const codeLabel = codeVal
            const nameLabel = material && material.materialName ? String(material.materialName) : ''
            const specLabel = material && material.specification ? String(material.specification) : ''
            const parts = []
            if (codeLabel) parts.push(codeLabel)
            if (nameLabel) parts.push(nameLabel)
            if (specLabel) parts.push(specLabel)
            const label = parts.join('-')
            if (!completed || completed <= 0) {
              if (label) {
                resultItems.push({ code: codeVal, label, completed, status: 'noCompleted' })
              }
              return
            }
            const tempRow = {
              projectName,
              materialCode: material.materialCode,
              materialName: material.materialName,
              specification: material.specification,
              unit: material.unit
            }
            const wh = this.getBorrowWarehouseForRow(tempRow)
            if (!wh || wh.length === 0) {
              if (label) {
                resultItems.push({ code: codeVal, label, completed, status: 'noMatch' })
              }
              return
            }
            const rowIndex = startIndex + importedCount
            if (rowIndex >= this.tableData.length) { this.tableData.push({ projectName: '', materialCode: '', materialName: '', specification: '', unit: '', warehouse: '', warehouseAuto: false, quantity: 0, remark: '', showMaterialOptions: false }) }
            this.tableData[rowIndex].projectName = projectName
            this.tableData[rowIndex].materialCode = material.materialCode
            this.tableData[rowIndex].materialName = material.materialName
            this.tableData[rowIndex].specification = material.specification
            this.tableData[rowIndex].unit = material.unit
            this.tableData[rowIndex].quantity = completed
            this.tableData[rowIndex].remark = material && material.remark != null ? String(material.remark) : ''
            this.tableData[rowIndex].warehouse = wh
            this.tableData[rowIndex].warehouseAuto = true
            importedCount++
            if (label) {
              resultItems.push({ code: codeVal, label, completed, status: 'success' })
            }
          })
          if (importedCount > 0) {
            uni.showToast({ title: `成功导入${importedCount}条光缆`, icon: 'success' })
          } else {
            uni.showToast({ title: '没有可导入的物料', icon: 'none' })
          }
          if (resultItems.length > 0) {
            resultItems.sort((a, b) => {
              const ia = cableCodes.indexOf(a.code)
              const ib = cableCodes.indexOf(b.code)
              const ra = ia === -1 ? cableCodes.length : ia
              const rb = ib === -1 ? cableCodes.length : ib
              return ra - rb
            })
            const lines = resultItems.map(item => {
              if (item.status === 'success') {
                return { text: `${item.label},竣工数量${item.completed}，导入成功`, success: true }
              }
              if (item.status === 'noCompleted') {
                return { text: `${item.label} 物料无竣工数量，已跳过`, success: false }
              }
              if (item.status === 'noMatch') {
                return { text: `${item.label} 物料当前借料单不包含此物料，已跳过`, success: false }
              }
              return { text: item.label, success: false }
            })
            this.importTipModal.lines = lines
            this.importTipModal.visible = true
          }
          if (importedCount > 0) {
            this.canSubmit = false
          }
        } else { uni.showToast({ title: '该工程暂无光缆物料', icon: 'none' }) }
      } catch (error) { console.error('导入物料失败:', error); uni.showToast({ title: ((error && error.message != null && String(error.message).length > 0) ? String(error.message) : '导入物料失败'), icon: 'none' }) } finally { uni.hideLoading() }
    },
    isEmptyRow(row) {
      const projectStr = row && row.projectName != null ? String(row.projectName).trim() : ''
      const codeStr = row && row.materialCode != null ? String(row.materialCode).trim() : ''
      const nameStr = row && row.materialName != null ? String(row.materialName).trim() : ''
      const specStr = row && row.specification != null ? String(row.specification).trim() : ''
      const unitStr = row && row.unit != null ? String(row.unit).trim() : ''
      const qtyRaw = row && row.quantity != null ? String(row.quantity).toString().trim() : ''
      const qtyStr = qtyRaw === '0' ? '' : qtyRaw
      const remarkStr = row && row.remark != null ? String(row.remark).trim() : ''
      return projectStr.length === 0 && codeStr.length === 0 && nameStr.length === 0 &&
        specStr.length === 0 && unitStr.length === 0 && qtyStr.length === 0 && remarkStr.length === 0
    },
    onMaterialCodeInput(e, index) {
      const v0 = e && e.detail && e.detail.value != null ? e.detail.value : ''
      const value = String(v0)
      this.tableData[index].materialCode = value
      const wh = this.getBorrowWarehouseForRow(this.tableData[index])
      if (wh.length > 0) {
        this.tableData[index].warehouse = wh
        this.tableData[index].warehouseAuto = true
      }
      this.canSubmit = false
    },
    showMaterialOptions(index) { this.tableData[index].showMaterialOptions = true },
    hideMaterialOptions(index) { setTimeout(() => { this.tableData[index].showMaterialOptions = false }, 200) },
    getFilteredMaterials(searchText) { const s = String(searchText != null ? searchText : ''); if (s.length === 0) return this.materialDatabase; const low = s.toLowerCase(); return this.materialDatabase.filter(material => material.code.toLowerCase().includes(low) || material.name.toLowerCase().includes(low)) },
    selectMaterial(material, index) {
      this.tableData[index].materialCode = material.code
      this.tableData[index].materialName = material.name
      this.tableData[index].specification = material.specification
      this.tableData[index].unit = material.unit
      const wh = this.getBorrowWarehouseForRow(this.tableData[index])
      if (wh.length > 0) {
        this.tableData[index].warehouse = wh
        this.tableData[index].warehouseAuto = true
      }
      this.tableData[index].showMaterialOptions = false
      this.canSubmit = false
    },
    getBorrowWarehouseForRow(row) {
      const detail = this.borrowDetail
      const list = detail && Array.isArray(detail.materials) ? detail.materials : []
      if (!list.length) return ''
      const code = String(row && row.materialCode != null ? row.materialCode : '').trim()
      const name = String(row && row.materialName != null ? row.materialName : '').trim()
      const spec = String(row && row.specification != null ? row.specification : '').trim()
      const unit = String(row && row.unit != null ? row.unit : '').trim()
      if (code.length > 0) {
        for (let i = 0; i < list.length; i++) {
          const m = list[i] || {}
          const mc1 = m.material_code != null ? String(m.material_code) : ''
          const mc2 = m.code != null ? String(m.code) : ''
          const materialCode = mc1.length > 0 ? mc1 : (mc2.length > 0 ? mc2 : '')
          if (materialCode === code) {
            const w = m.warehouse != null ? String(m.warehouse) : ''
            if (w.length > 0) return w
          }
        }
      }
      if (name.length > 0 || spec.length > 0 || unit.length > 0) {
        for (let i = 0; i < list.length; i++) {
          const m = list[i] || {}
          const mn1 = m.material_name != null ? String(m.material_name) : ''
          const mn2 = m.name != null ? String(m.name) : ''
          const materialName = mn1.length > 0 ? mn1 : mn2
          const sp1 = m.specification != null ? String(m.specification) : ''
          const sp2 = m.spec != null ? String(m.spec) : ''
          const specification = sp1.length > 0 ? sp1 : sp2
          const u = m.unit != null ? String(m.unit) : ''
          if (
            (name.length === 0 || materialName === name) &&
            (spec.length === 0 || specification === spec) &&
            (unit.length === 0 || u === unit)
          ) {
            const w = m.warehouse != null ? String(m.warehouse) : ''
            if (w.length > 0) return w
          }
        }
      }
      return ''
    },
    syncAllRowWarehouses() {
      this.tableData = this.tableData.map(row => {
        const wh = this.getBorrowWarehouseForRow(row)
        if (wh.length > 0) {
          return { ...row, warehouse: wh, warehouseAuto: true }
        }
        return row
      })
    },
    hasBorrowQuantity(row) {
      const v = row && row.borrowQuantity != null ? row.borrowQuantity : 0
      const n = Number(v)
      return !isNaN(n) && n !== 0
    },
    hasBalanceQuantity(row) {
      const v = row && row.quantity != null ? row.quantity : 0
      const n = Number(v)
      return !isNaN(n) && n !== 0
    },
    formatBorrowQuantity(row) {
      const v = row && row.borrowQuantity != null ? row.borrowQuantity : 0
      const n = Number(v)
      if (isNaN(n) || n === 0) return '自动匹配'
      return n
    },
    formatBalanceQuantity(row) {
      const v = row && row.quantity != null ? row.quantity : 0
      const n = Number(v)
      if (isNaN(n) || n === 0) return ''
      return n
    },
    formatDiff(row) {
      if (row == null || row.pass == null) return ''
      const v = row && row.diff != null ? row.diff : 0
      const n = Number(v)
      if (isNaN(n)) return ''
      return n
    },
    formatRatio(row) {
      if (row == null || row.pass == null) return ''
      const v = row && row.ratio != null ? row.ratio : 0
      const n = Number(v)
      if (isNaN(n)) return ''
      return `${(n * 100).toFixed(2)}%`
    },
    formatPass(row) {
      const p = row && row.pass
      if (p === true) return '是'
      if (p === false) return '否'
      return ''
    },
    getProjectItemId(item) {
      if (!item) return ''
      const id1 = item._id != null ? String(item._id) : ''
      if (id1.length > 0) return id1
      const pn = item.projectName != null ? String(item.projectName).trim() : ''
      const mc = item.materialCode != null ? String(item.materialCode).trim() : ''
      const sp = item.specification != null ? String(item.specification).trim() : ''
      const unit = item.unit != null ? String(item.unit).trim() : ''
      return `${pn}|${mc}|${sp}|${unit}`
    },
    isProjectItemSelected(item) {
      const id = this.getProjectItemId(item)
      const ids = Array.isArray(this.projectModal.selectedIds) ? this.projectModal.selectedIds : []
      return id.length > 0 && ids.indexOf(id) >= 0
    },
    isProjectItemDisabled(item) {
      if (!item) return false
      const pn = item.projectName != null ? String(item.projectName).trim() : ''
      if (!pn) return false
      const detail = this.getUsedProjectDetailByName(pn)
      return !!detail
    },
    toggleProjectItemSelection(item) {
      const id = this.getProjectItemId(item)
      if (!id) return
      if (this.isProjectItemDisabled(item)) {
        const pn = item && item.projectName != null ? String(item.projectName).trim() : ''
        const detail = this.getUsedProjectDetailByName(pn)
        const orders = detail && Array.isArray(detail.orderNumbers) ? detail.orderNumbers : []
        if (orders.length > 0) {
          uni.showToast({ title: `该工程已在以下借料单完成平料：${orders.join('、')}`, icon: 'none', duration: 3000 })
        } else {
          uni.showToast({ title: '该工程已完成平料，无法再次选择', icon: 'none' })
        }
        return
      }
      let ids = Array.isArray(this.projectModal.selectedIds) ? this.projectModal.selectedIds.slice() : []
      const idx = ids.indexOf(id)
      if (idx >= 0) {
        ids.splice(idx, 1)
      } else {
        ids.push(id)
      }
      this.projectModal.selectedIds = ids
      const items = Array.isArray(this.projectModal.items) ? this.projectModal.items : []
      let total = 0
      ids.forEach(x => {
        const it = items.find(y => this.getProjectItemId(y) === x)
        if (!it) return
        const v = it && it.completedQuantity != null ? it.completedQuantity : 0
        const n = Number(v)
        if (!isNaN(n) && n > 0) {
          total += n
        }
      })
      this.projectModal.totalCompleted = total
    },
    formatCompletedQuantity(value) {
      const v = value != null ? value : 0
      const n = Number(v)
      if (isNaN(n)) return 0
      return n
    },
    getModalMaterialLabel() {
      const idx = typeof (this.projectModal && this.projectModal.targetIndex) === 'number' ? this.projectModal.targetIndex : -1
      if (idx < 0 || idx >= this.tableData.length) return ''
      const row = this.tableData[idx] || {}
      const code = row && row.materialCode != null ? String(row.materialCode).trim() : ''
      const name = row && row.materialName != null ? String(row.materialName).trim() : ''
      const spec = row && row.specification != null ? String(row.specification).trim() : ''
      const parts = []
      if (code.length > 0) parts.push(code)
      if (name.length > 0) parts.push(name)
      if (spec.length > 0) parts.push(spec)
      return parts.join(' ')
    },
    importData() {
      this.tableData.push({
        projectName: '',
        materialCode: '',
        materialName: '',
        specification: '',
        unit: '',
        warehouse: '',
        warehouseAuto: false,
        quantity: 0,
        borrowQuantity: 0,
        diff: 0,
        ratio: 0,
        pass: null,
        remark: '',
        showMaterialOptions: false
      })
      this.canSubmit = false
    },
    deleteRow(index) {
      if (this.tableData.length > 1) {
        this.tableData.splice(index, 1)
        uni.showToast({ title: '已删除行', icon: 'success' })
      } else {
        uni.showToast({ title: '至少保留一行', icon: 'none' })
      }
      this.canSubmit = false
    },
    validateData() {
      const rows = this.tableData.filter(r => (String(r && r.materialCode != null ? r.materialCode : '').trim().length > 0) && Number(r.quantity) > 0)
      if (rows.length === 0) { uni.showToast({ title: '请先导入或填写物料', icon: 'none' }); return }
      const borrowList = (this.borrowDetail && Array.isArray(this.borrowDetail.materials)) ? this.borrowDetail.materials : []
      if (!borrowList.length) { uni.showToast({ title: '借料单中无物料可校验', icon: 'none' }); return }
      const balanceMap = new Map()
      rows.forEach(r => {
        const code = String(r && r.materialCode != null ? r.materialCode : '').trim()
        if (!code) return
        const qn = Number(r.quantity)
        const qty = isNaN(qn) ? 0 : qn
        const existing = balanceMap.get(code)
        const prev = existing != null ? existing : {
          material_code: code,
          material_name: (r && r.materialName != null ? String(r.materialName) : ''),
          specification: (r && r.specification != null ? String(r.specification) : ''),
          unit: (r && r.unit != null ? String(r.unit) : ''),
          quantity: 0
        }
        prev.quantity += qty
        if (prev.material_name == null || String(prev.material_name).length === 0) prev.material_name = (r && r.materialName != null ? String(r.materialName) : '')
        if (prev.specification == null || String(prev.specification).length === 0) prev.specification = (r && r.specification != null ? String(r.specification) : '')
        if (prev.unit == null || String(prev.unit).length === 0) prev.unit = (r && r.unit != null ? String(r.unit) : '')
        balanceMap.set(code, prev)
      })
      const borrowMap = new Map()
      borrowList.forEach(m => {
        const mc1 = m && m.material_code != null ? String(m.material_code) : ''
        const mc2 = m && m.code != null ? String(m.code) : ''
        const material_code = mc1.length > 0 ? mc1 : (mc2.length > 0 ? mc2 : '')
        if (!material_code) return
        const mn1 = m && m.material_name != null ? String(m.material_name) : ''
        const mn2 = m && m.name != null ? String(m.name) : ''
        const material_name = mn1.length > 0 ? mn1 : (mn2.length > 0 ? mn2 : '')
        const sp1 = m && m.specification != null ? String(m.specification) : ''
        const sp2 = m && m.spec != null ? String(m.spec) : ''
        const specification = sp1.length > 0 ? sp1 : (sp2.length > 0 ? sp2 : '')
        const unit = m && m.unit != null ? String(m.unit) : ''
        const rq = Number(m.requested_quantity)
        const quantity = isNaN(rq) ? 0 : rq
        const existing = borrowMap.get(material_code)
        const prev = existing != null ? existing : { material_code, material_name, specification, unit, quantity: 0 }
        prev.quantity += quantity
        if (prev.material_name == null || String(prev.material_name).length === 0) prev.material_name = material_name
        if (prev.specification == null || String(prev.specification).length === 0) prev.specification = specification
        if (prev.unit == null || String(prev.unit).length === 0) prev.unit = unit
        borrowMap.set(material_code, prev)
      })
      const codes = new Set([...borrowMap.keys(), ...balanceMap.keys()])
      const resultItems = []
      codes.forEach(code => {
        const orig = borrowMap.get(code) || {}
        const imp = balanceMap.get(code) || {}
        const borrowQty = orig.quantity != null ? orig.quantity : 0
        const balanceQty = imp.quantity != null ? imp.quantity : 0
        const diff = borrowQty - balanceQty
        const material_name = (orig.material_name != null && String(orig.material_name).length > 0)
          ? String(orig.material_name)
          : (imp.material_name != null ? String(imp.material_name) : '')
        const specification = (orig.specification != null && String(orig.specification).length > 0)
          ? String(orig.specification)
          : (imp.specification != null ? String(imp.specification) : '')
        const unit = (orig.unit != null && String(orig.unit).length > 0)
          ? String(orig.unit)
          : (imp.unit != null ? String(imp.unit) : '')
        let pass = false
        let ratio = 0
        if (borrowQty === 0) {
          pass = diff === 0
        } else {
          ratio = Math.abs(diff) / borrowQty
          if (borrowQty < 1000) {
            pass = ratio < 0.15
          } else if (borrowQty < 3000) {
            pass = ratio < 0.08
          } else if (borrowQty < 9000) {
            pass = ratio < 0.05
          } else {
            pass = ratio < 0.04
          }
        }
        resultItems.push({
          material_code: code,
          material_name,
          specification,
          unit,
          borrowQty,
          balanceQty,
          diff,
          ratio,
          pass
        })
      })
      if (resultItems.length === 0) {
        uni.showToast({ title: '无可校验数据', icon: 'none' })
        return
      }
      const cableCodes = ['GL001', 'GL002', 'GL003', 'GL004', 'GL005']
      resultItems.sort((a, b) => {
        const ia = cableCodes.indexOf(a.material_code)
        const ib = cableCodes.indexOf(b.material_code)
        const ra = ia === -1 ? cableCodes.length : ia
        const rb = ib === -1 ? cableCodes.length : ib
        if (ra === rb) {
          return String(a.material_code).localeCompare(String(b.material_code))
        }
        return ra - rb
      })
      const allPass = resultItems.every(item => item.pass)
      const map = new Map()
      resultItems.forEach(it => {
        map.set(String(it.material_code), it)
      })
      this.tableData = this.tableData.map(row => {
        const code = String(row && row.materialCode != null ? row.materialCode : '').trim()
        const res = map.get(code)
        if (!res) {
          return Object.assign({}, row, { diff: 0, ratio: 0, pass: null })
        }
        return Object.assign({}, row, {
          borrowQuantity: res.borrowQty,
          diff: res.diff,
          ratio: res.ratio,
          pass: res.pass
        })
      })
      this.canSubmit = allPass
      if (allPass) {
        uni.showToast({ title: '校验通过', icon: 'success' })
      } else {
        uni.showToast({ title: '校验不通过', icon: 'none' })
      }
    },
    async mergeAndPreview() {
      const rows = this.tableData.filter(r => (String(r && r.materialCode != null ? r.materialCode : '').trim().length > 0) && Number(r.quantity) > 0)
      if (rows.length === 0) { uni.showToast({ title: '请先填写物料编码和数量', icon: 'none' }); return }
      const mergedMap = new Map()
      rows.forEach(r => {
        const code = String(r && r.materialCode != null ? r.materialCode : '').trim()
        const wh = String(r && r.warehouse != null ? r.warehouse : '').trim()
        const qn = Number(r.quantity)
        const qty = isNaN(qn) ? 0 : qn
        const key = `${code}|${wh}`
        const existing = mergedMap.get(key)
        const prev = existing != null ? existing : {
          materialCode: code,
          materialName: (r && r.materialName != null ? String(r.materialName) : ''),
          specification: (r && r.specification != null ? String(r.specification) : ''),
          unit: (r && r.unit != null ? String(r.unit) : ''),
          warehouse: wh,
          quantity: 0
        }
        prev.quantity += qty
        if (prev.materialName == null || String(prev.materialName).length === 0) prev.materialName = (r && r.materialName != null ? String(r.materialName) : '')
        if (prev.specification == null || String(prev.specification).length === 0) prev.specification = (r && r.specification != null ? String(r.specification) : '')
        if (prev.unit == null || String(prev.unit).length === 0) prev.unit = (r && r.unit != null ? String(r.unit) : '')
        prev.warehouse = wh
        mergedMap.set(key, prev)
      })
      const items = Array.from(mergedMap.values())
      const namesSet = new Set(rows.map(r => String(r && r.projectName != null ? r.projectName : '').trim()).filter(n => String(n).length > 0))
      const projectTitle = Array.from(namesSet).join('+')
      let id = ''
      try { const res = await uniCloud.callFunction({ name: 'outbound-order', data: { action: 'getNextDailyId' } }); if (res.result && res.result.code === 200 && res.result.data && res.result.data.id) { id = res.result.data.id } } catch (e) { const now = new Date(String(Date.now())); const y = now.getFullYear(); const m = String(now.getMonth() + 1).padStart(2, '0'); const d = String(now.getDate()).padStart(2, '0'); id = `${y}${m}${d}001` }
      this.previewModal.id = id; this.previewModal.projectTitle = projectTitle; this.previewModal.items = items; this.previewModal.visible = true
    },
    closePreview() { this.previewModal.visible = false },
    closeImportTip() {
      this.importTipModal.visible = false
      this.importTipModal.lines = []
    },
    onBulkWarehouseChange(e) {
      let raw = 0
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
      const realIdx = idx - 1; this.bulkWarehouseIndex = realIdx; this.bulkWarehouseLabel = ((this.warehouseOptions[realIdx] && this.warehouseOptions[realIdx].label) ? String(this.warehouseOptions[realIdx].label) : ''); this.bulkWarehouseApplied = false
    },
    applyBulkWarehouse() {
      const idx = this.bulkWarehouseIndex
      if (idx < 0 || idx >= this.warehouseOptions.length) { uni.showToast({ title: '请选择仓库', icon: 'none' }); return }
      const selected = this.warehouseOptions[idx]
      let changed = false
      this.tableData = this.tableData.map(r => {
        const codeStr = String(r && r.materialCode != null ? r.materialCode : '').trim()
        const valid = codeStr.length > 0 && Number(r.quantity) > 0
        const whStr = String(r && r.warehouse != null ? r.warehouse : '').trim()
        const emptyWh = whStr.length === 0
        const canOverride = r.warehouseAuto === true
        if (valid && (emptyWh || canOverride)) {
          changed = true
          return { ...r, warehouse: selected.value, warehouseAuto: true }
        }
        return r
      })
      this.bulkWarehouseApplied = changed
      if (changed) {
        this.canSubmit = false
      }
      uni.showToast({ title: '已应用到空行', icon: 'none' })
    },
    async loadApprovers(open = false) {
      try {
        const curRaw = uni.getStorageSync('current_user')
        const current = curRaw != null ? curRaw : {}
        const company = current && current.company != null ? String(current.company) : ''
        const [approveRes, mangerRes, devRes] = await Promise.all([
          uniCloud.callFunction({ name: 'users', data: { action: 'getByRole', data: { role: 'approve', company } } }),
          uniCloud.callFunction({ name: 'users', data: { action: 'getByRole', data: { role: 'manger', company } } }),
          uniCloud.callFunction({ name: 'users', data: { action: 'getByRole', data: { role: 'developer', company } } })
        ])
        const listA = (approveRes.result && approveRes.result.code === 200) ? (Array.isArray(approveRes.result.data) ? approveRes.result.data : []) : []
        const listB = (mangerRes.result && mangerRes.result.code === 200) ? (Array.isArray(mangerRes.result.data) ? mangerRes.result.data : []) : []
        const listC = (devRes.result && devRes.result.code === 200) ? (Array.isArray(devRes.result.data) ? devRes.result.data : []) : []
        const seen = new Set()
        const merged = []
        ;[...listA, ...listB].forEach(u => {
          const key = u.username
          if (!seen.has(key)) { merged.push(u); seen.add(key) }
        })
        ;[...listA, ...listB, ...listC].forEach(u => {
          const key = u.username
          if (!seen.has(key)) { merged.push(u); seen.add(key) }
        })
        this.approverModal.list = merged; this.approverModal.selectedIndex = -1; this.approverModal.visible = !!open
      } catch (e) { console.error('获取审批人失败', e); uni.showToast({ title: '获取审批人失败', icon: 'none' }) }
    },
    async loadWorkers() {
      try {
        const curRaw = uni.getStorageSync('current_user')
        const current = curRaw != null ? curRaw : {}
        const company = current && current.company != null ? String(current.company) : ''
        const res = await uniCloud.callFunction({ name: 'users', data: { action: 'getByRole', data: { role: 'worker', company } } })
        this.workers = (res.result && res.result.code === 200) ? (Array.isArray(res.result.data) ? res.result.data : []) : []
        this.workerSelectedIndex = -1
      } catch (e) {
        console.error('获取领料人员失败', e)
      }
    },
    onApproverPickerChange(e) {
      const idx = e && e.detail && e.detail.value != null ? Number(e.detail.value) : 0
      this.approverModal.selectedIndex = idx
    },
    goBack() {
      uni.navigateBack()
    },
    async submitAudit() {
      const rows = this.tableData.filter(r => (String(r && r.materialCode != null ? r.materialCode : '').trim().length > 0) && Number(r.quantity) > 0)
      if (rows.length === 0) {
        uni.showToast({ title: '请先填写物料信息', icon: 'none' })
        return
      }
      if (!this.borrowDetail) {
        uni.showToast({ title: '借料单信息缺失', icon: 'none' })
        return
      }
      const list = Array.isArray(this.approverModal.list) ? this.approverModal.list : []
      let approver = null
      if (list.length > 0) {
        const idx = this.approverModal.selectedIndex
        const useIdx = idx >= 0 && idx < list.length ? idx : 0
        approver = list[useIdx]
      } else {
        approver = { username: '', name: '' }
      }

      const curRaw = uni.getStorageSync('current_user')
      const current = curRaw != null ? curRaw : {}
      const operatorUsername = current && current.username != null ? String(current.username) : ''
      if (!operatorUsername) {
        uni.showToast({ title: '登录信息缺失，请重新登录', icon: 'none' })
        return
      }

      uni.showModal({
        title: '提示',
        content: '确认提交平料？',
        success: async (res) => {
          if (!res || !res.confirm) return

          const mergedMap = new Map()
          rows.forEach(r => {
            const code = String(r && r.materialCode != null ? r.materialCode : '').trim()
            const wh = String(r && r.warehouse != null ? r.warehouse : '').trim()
            const qn = Number(r.quantity)
            const qty = isNaN(qn) ? 0 : qn
            const key = `${code}|${wh}`
            const existing = mergedMap.get(key)
            const prev = existing != null ? existing : {
              material_code: code,
              material_name: (r && r.materialName != null ? String(r.materialName) : ''),
              specification: (r && r.specification != null ? String(r.specification) : ''),
              unit: (r && r.unit != null ? String(r.unit) : ''),
              warehouse: wh,
              quantity: 0,
              remark: (r && r.remark != null ? String(r.remark) : '')
            }
            prev.quantity += qty
            if (prev.material_name == null || String(prev.material_name).length === 0) prev.material_name = (r && r.materialName != null ? String(r.materialName) : '')
            if (prev.specification == null || String(prev.specification).length === 0) prev.specification = (r && r.specification != null ? String(r.specification) : '')
            if (prev.unit == null || String(prev.unit).length === 0) prev.unit = (r && r.unit != null ? String(r.unit) : '')
            prev.warehouse = wh
            mergedMap.set(key, prev)
          })

          const mergedMaterials = Array.from(mergedMap.values())

          const namesSet = new Set(rows.map(r => {
            const s = r && r.projectName != null ? String(r.projectName) : ''
            return s.trim()
          }).filter(n => n.length > 0))
          const projectTitle = Array.from(namesSet).join('+')

          const compositionDetails = []
          rows.forEach(r => {
            const materialCode = r && r.materialCode != null ? String(r.materialCode) : ''
            const materialName = r && r.materialName != null ? String(r.materialName) : ''
            const specification = r && r.specification != null ? String(r.specification) : ''
            const unit = r && r.unit != null ? String(r.unit) : ''
            const remark = r && r.remark != null ? String(r.remark) : ''
            const qtyRaw = r && r.quantity != null ? r.quantity : 0
            const qtyNum = Number(qtyRaw)
            const baseQuantity = isNaN(qtyNum) ? 0 : qtyNum
            const details = Array.isArray(r && r.projectDetails) ? r.projectDetails : null
            if (details && details.length > 0) {
              details.forEach(d => {
                const pn = d && d.projectName != null ? String(d.projectName) : ''
                const dqRaw = d && d.quantity != null ? d.quantity : 0
                const dqNum = Number(dqRaw)
                const dq = isNaN(dqNum) ? 0 : dqNum
                const projectName = pn
                if (String(projectName).trim().length === 0) return
                if (!(dq > 0)) return
                compositionDetails.push({
                  projectName,
                  materialCode,
                  materialName,
                  specification,
                  unit,
                  quantity: dq,
                  remark
                })
              })
            } else {
              const projectName = r && r.projectName != null ? String(r.projectName) : ''
              if (String(projectName).trim().length === 0) return
              if (!(baseQuantity > 0)) return
              compositionDetails.push({
                projectName,
                materialCode,
                materialName,
                specification,
                unit,
                quantity: baseQuantity,
                remark
              })
            }
          })

          const payload = {
            id: this.borrowId,
            importedMaterials: mergedMaterials,
            projectName: projectTitle,
            compositionDetails,
            approverUsername: approver.username || approver.name || '',
            approverName: approver.name || approver.username || '',
            operatorUsername
          }

          try {
            uni.showLoading({ title: '正在提交平料...', mask: true })
            const res = await uniCloud.callFunction({
              name: 'borrow-order',
              data: { action: 'convertToOutbound', data: payload }
            })
            const result = res && res.result ? res.result : null
            if (result && result.code === 200 && result.converted === true) {
              uni.showToast({ title: '提交成功，物料已平衡', icon: 'success', duration: 2000 })
              setTimeout(() => {
                uni.redirectTo({ url: '/pages/warehouse/requisition/index' })
              }, 2000)
            } else if (result && result.code === 200 && result.converted === false && Array.isArray(result.diff) && result.diff.length > 0) {
              uni.showToast({ title: '平料数据与借料单不一致，请检查', icon: 'none' })
            } else {
              const msg = result && result.message ? result.message : '平料提交失败'
              uni.showToast({ title: msg, icon: 'none' })
            }
          } catch (e) {
            const msg = e && e.message ? e.message : '平料提交失败'
            uni.showToast({ title: msg, icon: 'none' })
          } finally {
            uni.hideLoading()
          }
        }
      })
    }
  }
}
</script>

<style>
.container {
  padding: 0;
  background-color: #ffffff;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.header {
  padding: 16px;
  border-bottom: 1px solid #f0f0f0;
  text-align: center;
}

.page-title {
  font-size: 18px;
  font-weight: 600;
  color: #333333;
  text-align: center;
  width: 100%;
}

.material-table-container {
  flex: 1;
  padding: 0 10px;
}

.material-table-scroll {
  width: 100%;
}

.material-table-detail {
  min-width: 960px;
}

.table-content {
  border: 1px solid #d0d0d0;
  border-radius: 4px;
  overflow: visible;
}

.table-header {
  flex-direction: row;
  background-color: #f7f7f7;
  border-bottom: 1px solid #d0d0d0;
  display: flex;
  box-sizing: border-box;
  width: 100%;
  overflow: hidden;
}

.header-cell {
  padding: 0 6px;
  border-right: 1px solid #d0d0d0;
  border-top: 0;
  border-left: 0;
  border-bottom: 0;
  justify-content: center;
  align-items: center;
  text-align: center;
  height: 32px;
  line-height: 32px;
  font-size: 12px;
  font-weight: 500;
  color: #333333;
  display: flex;
  box-sizing: content-box;
  flex-shrink: 0;
  min-width: 0;
  overflow: hidden;
  position: relative;
}



.col-project {
  width: 120px;
}

.col-code {
  width: 65px;
}

.col-name {
  width: 65px;
}

.col-spec {
  width: 65px;
}

.col-unit {
  width: 60px;
}

.col-warehouse {
  width: 60px;
}

.col-qty,
.col-borrow-qty,
.col-balance-qty,
.col-diff,
.col-ratio,
.col-pass {
  width: 60px;
}

.col-remark {
  width: 45px;
}

.col-actions {
  width: 70px;
}

.table-body {
  max-height: none;
}

.table-row {
  flex-direction: row;
  border-bottom: 1px solid #d0d0d0;
  display: flex;
  box-sizing: border-box;
}

.table-cell,
.table-cell-narrow {
  justify-content: center;
  align-items: center;
  text-align: center;
  border-right: 1px solid #d0d0d0;
  border-top: 0;
  border-left: 0;
  border-bottom: 0;
  padding: 0 6px;
  height: 32px;
  display: flex;
  box-sizing: content-box;
  flex-shrink: 0;
  min-width: 0;
  overflow: hidden;
}



.project-search-cell .project-display,
.material-search-cell .project-display {
  width: 100%;
  text-align: center;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}



.project-display {
  font-size: 12px;
  color: #333333;
}

.readonly-cell {
  color: #555555;
}

.picker-text {
  font-size: 12px;
  color: #333333;
}

.table-input {
  width: 100%;
  border-width: 0;
  font-size: 12px;
  padding: 0 2px;
}

.table-input::placeholder {
  font-size: 10px;
}

.placeholder-text {
  color: #ff0000;
  text-decoration: underline;
  font-size: 12px;
}

.auto-placeholder-text {
  color: #999999;
  font-size: 10px;
}

.delete-btn {
  min-width: 50px;
  height: 26px;
  padding: 0 8px;
  background-color: #ff4d4f;
  color: #ffffff;
  border-radius: 4px;
  border-width: 0;
  font-size: 12px;
}

.table-tip {
  padding: 4px 10px 0;
}

.tip-text {
  font-size: 11px;
  color: #FF8C00;
}

.direct-actions {
  padding: 8px 10px 0;
}

.direct-row {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  display: flex;
}

.direct-label {
  font-size: 14px;
  color: #333333;
}

.picker-display {
  min-width: 160px;
  padding: 4px 8px;
  border-radius: 4px;
  border-width: 1px;
  border-color: #e0e0e0;
  font-size: 13px;
  color: #333333;
}

.bottom-buttons {
  flex-direction: row;
  justify-content: space-around;
  padding: 8px 10px 10px;
  display: flex;
  margin-bottom: 60px;
}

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
  border-width: 0;
  margin: 0 4px;
}

.add-row-btn {
  background-color: #e6a23c;
  color: #ffffff;
}

.import-btn {
  background-color: #bc79ff;
  color: #ffffff;
}

.preview-btn {
  background-color: #4a90e2;
  color: #ffffff;
}

.submit-btn {
  background-color: #55aaff;
  color: #ffffff;
}

.go-back-btn {
  background-color: #fffae8;
  color: #333333;
}

.preview-modal-overlay {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(161, 161, 161, 0.4);
  justify-content: center;
  align-items: center;
  display: flex;
  z-index: 1000;
}

.preview-modal {
  width: 90%;
  max-width: 600px;
  max-height: 80vh;
  background-color: #ffffff;
  border-radius: 8px;
  padding: 10px 10px 12px;
}

.preview-header {
  padding: 4px 0 6px;
}

.preview-title {
  font-size: 16px;
  font-weight: 600;
  color: #333333;
  text-align: center;
  width: 100%;
}

.preview-subtitle {
  padding-bottom: 6px;
}

.preview-table-scroll {
  max-height: 320px;
}

.preview-table {
  min-width: 450px;
}

.preview-thead {
  flex-direction: row;
  background-color: #f7f7f7;
  border-bottom-width: 1px;
  border-bottom-color: #e0e0e0;
  display: flex;
}

.preview-thead text {
  padding: 0 4px;
  height: 30px;
  line-height: 30px;
  font-size: 11px;
  color: #333333;
  border-right-width: 1px;
  border-right-color: #e0e0e0;
}

.preview-tbody {
  flex-direction: column;
  display: flex;
}

.preview-row {
  flex-direction: row;
  border-bottom-width: 1px;
  border-bottom-color: #adadad;
  display: flex;
}

.preview-row text {
  padding: 0 4px;
  height: 30px;
  line-height: 30px;
  font-size: 10px;
  color: #333333;
  border-right-width: 1px;
  border-right-color: #d0d0d0;
}

.th-idx,
.td-idx {
  width: 30px;
}

.th-code,
.td-code {
  width: 50px;
}

.th-name,
.td-name {
  width: 60px;
}

.th-spec,
.td-spec {
  width: 65px;
}

.th-unit,
.td-unit {
  width: 30px;
}

.th-wh,
.td-wh {
  width: 80px;
}

.th-qty,
.td-qty {
  width: 50px;
}

.th-pass,
.td-pass {
  width: 60px;
}

.preview-actions {
  padding-top: 8px;
  justify-content: flex-end;
  display: flex;
}

.preview-btn {
  min-width: 80px;
  height: 30px;
  line-height: 30px;
  text-align: center;
  font-size: 13px;
  border-radius: 15px;
  background-color: #4a90e2;
  color: #ffffff;
}

.cancel-btn {
  background-color: #f5f5f5;
  color: #333333;
}

.project-modal {
  max-height: 80vh;
}

.project-modal-form {
  padding: 4px 0 8px;
}

.form-row {
  flex-direction: row;
  align-items: center;
  display: flex;
}

.form-label {
  width: 70px;
  font-size: 14px;
  color: #333333;
}

.direct-input {
  flex: 1;
  border-width: 1px;
  border-color: #d0d0d0;
  border-radius: 4px;
  padding: 4px 6px;
  font-size: 13px;
  border-style: solid;
}

.project-modal-input {
  border-width: 1px;
  border-color: #d0d0d0;
  border-style: solid;
}

.project-name-text {
  font-size: 10px;
  color: #333333;
}

.project-used-flag {
  margin-left: 20px;
  font-size: 10px;
  color: #ff4d4f;
  text-decoration: underline;
}

.project-unavailable-flag {
  color: #ff4d4f;
  margin-left: 5px;
  font-size: 12px;
}

.project-count {
  font-size: 10px;
  color: #999999;
  margin-top: 2px;
}

.import-tip-line {
  padding: 2px 0;
}

.import-tip-text {
  font-size: 10px;
  color: #666666;
  line-height: 1.4;
}

.import-tip-success {
  color: #52c41a;
}

.project-empty {
  padding: 12px 0;
  text-align: center;
  font-size: 10px;
  color: #999999;
}

.project-table-scroll {
  max-height: 260px;
}

.project-table {
  border-width: 1px;
  border-color: #e5e5e5;
  border-style: solid;
  border-radius: 4px;
}

.project-table-header {
  flex-direction: row;
  background-color: #f7f7f7;
  border-bottom-width: 1px;
  border-bottom-color: #f0f0f0;
  display: flex;
}

.project-th,
.project-td {
  padding: 6px 4px;
  border-width: 1px;
  border-color: #e5e5e5;
  border-style: solid;
  justify-content: center;
  align-items: center;
  text-align: center;
  display: flex;
  font-size: 10px;
}

.project-th:last-child,
.project-td:last-child {
  border-right-width: 0;
}

.project-table-row {
  flex-direction: row;
  display: flex;
  border-bottom-width: 0;
}

.project-table-row:last-child {
  border-bottom-width: 0;
}

.col-check {
  width: 20px;
}

.col-project {
  flex: 2;
}

.col-code,
.col-name,
.col-spec,
.col-unit {
  flex: 1;
}

.col-completed {
  width: 50px;
}

.project-table .col-name {
  width: 80px;
}

.project-table .col-spec {
  width: 80px;
}

.project-material-text {
  font-size: 10px;
  color: #555555;
}

.project-summary-text,
.project-total-text {
  font-size: 10px;
}

.project-checkbox {
  width: 12px;
  height: 12px;
  border-width: 1px;
  border-color: #bbbbbb;
  border-radius: 50%;
  background-color: #ffffff;
  border-style: solid;
}

.project-checkbox-checked {
  background-color: #bbbbbb;
  border-color: #bbbbbb;
}

.project-row-disabled .project-name-text,
.project-row-disabled .project-material-text {
  color: #bbbbbb;
}

.project-checkbox-disabled {
  border-color: #cccccc;
  background-color: #f5f5f5;
}

.validate-pass {
  color: #52c41a;
  font-weight: bold;
}

.validate-fail {
  color: #ff4d4f;
  font-weight: bold;
}

.diff-highlight {
  background-color: #fff2e8;
  color: #d4380d;
  font-weight: bold;
}

.load-more {
  padding: 10px 0;
  text-align: center;
  font-size: 13px;
  color: #4a90e2;
}
</style>
