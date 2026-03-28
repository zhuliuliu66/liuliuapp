<template>
  <view class="container">
    <view class="header">
      <text class="page-title">物料消耗信息库</text>
    </view>
    <view class="summary-row">
      <view class="summary-left">
        <text class="label">领料人：</text>
        <picker
          v-if="canSelectWorker"
          class="worker-picker"
          :range="workerOptions"
          range-key="displayName"
          :value="workerIndex"
          @change="onWorkerChange"
        >
          <view class="picker-text">
            <text>{{ currentWorkerLabel }}</text>
          </view>
        </picker>
        <text v-else class="value">{{ currentWorkerLabel }}</text>
      </view>
      <view class="summary-right">
        <text class="label">截止统计时间：</text>
        <text class="value">{{ cutoffTime }}</text>
      </view>
    </view>
    <view class="content">
      <view v-if="loading" class="loading">
        <text class="loading-text">正在加载数据...</text>
      </view>
      <view v-else-if="cards.length === 0" class="empty">
        <text class="empty-text">暂无物料消耗数据</text>
      </view>
      <scroll-view v-else class="card-list" scroll-y="true">
        <view
          v-for="card in cards"
          :key="card.warehouse"
          class="warehouse-card"
        >
          <view class="card-header">
            <text class="warehouse-name">{{ card.warehouse }}</text>
            <text class="warehouse-total"
              >物料种类：{{ card.materials.length }}</text
            >
          </view>
          <scroll-view
            class="card-table-scroll"
            scroll-x="true"
            scroll-y="false"
          >
            <view class="card-table">
              <view class="table-header">
                <text class="th th-status">库存状况</text>
                <text class="th th-code">物料编码</text>
                <text class="th th-name">物料名称</text>
                <text class="th th-spec">规格型号</text>
                <text class="th th-unit">单位</text>
                <text class="th th-qty">累计领料数量</text>
                <text class="th th-qty">累计完工数量</text>
                <text class="th th-qty th-qty-ongoing">预估在建数量</text>
                <text class="th th-qty">累计剩余数量</text>
                <text class="th th-export">导出</text>
              </view>
              <view class="table-body">
                <view
                  v-for="row in card.materials"
                  :key="row.materialCode + '_' + row.warehouse"
                  class="table-row"
                >
                  <text
                    class="td td-status stock-status"
                    :class="row.stockStatusLevel ? 'stock-status-' + row.stockStatusLevel : ''"
                  >
                    {{ row.stockStatusLabel }}
                  </text>
                  <text class="td td-code">{{ row.materialCode }}</text>
                  <text class="td td-name">{{ row.materialName }}</text>
                  <text class="td td-spec">{{ row.specification }}</text>
                  <text class="td td-unit">{{ row.unit }}</text>
                  <text class="td td-qty">{{ row.totalPicked }}</text>
                  <text class="td td-qty">{{ row.totalCompleted }}</text>
                  <view class="td td-qty td-qty-ongoing">
                    <template v-if="role === 'developer'">
                      <view class="line-ongoing-top">
                        <input
                          class="line-ongoing-input"
                          type="number"
                          v-model="row.ongoingQuantityInput"
                          @confirm="applyLineOngoing(row)"
                          @blur="applyLineOngoing(row)"
                        />
                      </view>
                      <view class="line-ongoing-edit">
                        <button
                          class="line-ongoing-save-btn"
                          @click.stop="applyLineOngoing(row)"
                        >
                          保存
                        </button>
                        <button
                          class="line-ongoing-save-btn"
                          @click.stop="openOngoingProjectModal(row)"
                        >
                          工程
                        </button>
                      </view>
                    </template>
                    <template v-else>
                      <text class="line-ongoing-value">{{ row.ongoingQuantity }}</text>
                      <view
                        v-if="role === 'worker'"
                        class="line-ongoing-edit"
                      >
                        <button
                          class="line-ongoing-save-btn"
                          @click="openOngoingProjectDetail(row)"
                        >
                          详情
                        </button>
                      </view>
                    </template>
                  </view>
                  <text class="td td-qty">{{ row.remainingQuantity }}</text>
                  <text
                    class="td td-export export-link"
                    @click="exportCompositionDetail(row)"
                  >
                    导出
                  </text>
                </view>
              </view>
            </view>
          </scroll-view>
        </view>
      </scroll-view>
    </view>
    <view
      v-if="ongoingProjectModal.visible"
      class="preview-modal-overlay"
      @click="closeOngoingProjectModal"
    >
      <view class="preview-modal project-modal" @click.stop>
        <view class="preview-header">
          <text class="preview-title">选择工程物料</text>
        </view>
        <view class="project-modal-summary">
          <text class="project-summary-text">
            当前物料：{{ ongoingProjectModal.materialLabel }}
          </text>
        </view>
        <view class="project-modal-body">
          <view class="project-modal-left">
            <view class="project-modal-form">
              <view class="form-row">
                <text class="form-label">工程查询</text>
                <input
                  class="project-modal-input direct-input"
                  v-model="ongoingProjectModal.keyword"
                  placeholder="输入关键字"
                  @input="onOngoingKeywordChange"
                  @confirm="loadOngoingProjectsFromCloud(false)"
                />
              </view>
            </view>
            <scroll-view class="project-table-scroll" scroll-y="true">
              <view class="project-table">
                <view class="project-table-header">
                  <view class="project-th col-project">工程名称</view>
                  <view class="project-th col-mat">物料名称</view>
                  <view class="project-th col-spec">规格型号</view>
                  <view class="project-th col-qty">数量</view>
                  <view class="project-th col-op">操作</view>
                </view>
                <view
                  v-for="item in ongoingProjectFilteredItems"
                  :key="getOngoingProjectItemId(item)"
                  class="project-table-row"
                >
                  <view class="project-td col-project">
                    <text class="project-name-text">
                      {{ item.projectName }}
                    </text>
                  </view>
                  <view class="project-td col-mat">
                    <text class="project-material-text">
                      {{ item.materialName }}
                    </text>
                  </view>
                  <view class="project-td col-spec">
                    <text class="project-material-text">
                      {{ item.specification }}
                    </text>
                  </view>
                  <view class="project-td col-qty">
                    <text class="project-material-text">
                      {{ formatQuantity(item.quantity) }}
                    </text>
                  </view>
                  <view class="project-td col-op">
                    <button
                      class="project-add-btn"
                      @click.stop="addOngoingProjectItem(item)"
                    >
                      添加
                    </button>
                  </view>
                </view>
                <view
                  v-if="!ongoingProjectModal.loading && ongoingProjectFilteredItems.length === 0"
                  class="project-empty"
                >
                  暂无匹配工程
                </view>
                <view
                  v-if="ongoingProjectModal.loading"
                  class="project-empty"
                >
                  加载中...
                </view>
              </view>
            </scroll-view>
          </view>
          <view class="project-modal-right">
            <view class="project-selected-header">
              <text class="project-selected-title">已选择工程物料</text>
            </view>
            <scroll-view class="project-table-scroll" scroll-y="true">
              <view class="project-table">
                <view class="project-table-header">
                  <view class="project-th col-project">工程名称</view>
                  <view class="project-th col-mat">物料名称</view>
                  <view class="project-th col-spec">规格型号</view>
                  <view class="project-th col-qty">数量</view>
                  <view class="project-th col-op">操作</view>
                </view>
                <view
                  v-for="item in ongoingSelectedItems"
                  :key="getOngoingProjectItemId(item)"
                  class="project-table-row"
                >
                  <view class="project-td col-project">
                    <text class="project-name-text">
                      {{ item.projectName }}
                    </text>
                  </view>
                  <view class="project-td col-mat">
                    <text class="project-material-text">
                      {{ item.materialName }}
                    </text>
                  </view>
                  <view class="project-td col-spec">
                    <text class="project-material-text">
                      {{ item.specification }}
                    </text>
                  </view>
                  <view class="project-td col-qty">
                    <text class="project-material-text">
                      {{ formatQuantity(item.quantity) }}
                    </text>
                  </view>
                  <view class="project-td col-op">
                    <button
                      class="project-remove-btn"
                      @click.stop="removeOngoingProjectItem(item)"
                    >
                      删除
                    </button>
                  </view>
                </view>
                <view
                  v-if="!ongoingProjectModal.loading && ongoingSelectedItems.length === 0"
                  class="project-empty"
                >
                  暂无已选工程
                </view>
              </view>
            </scroll-view>
            <view class="project-modal-footer">
              <text class="project-total-text">
                已选数量合计：{{ formatQuantity(ongoingProjectModal.totalQuantity) }}
              </text>
            </view>
          </view>
        </view>
        <view class="preview-actions">
          <view class="preview-actions-left">
            <button
              class="preview-btn cancel-btn"
              style="background:#ccc;color:#333"
              @click="closeOngoingProjectModal"
            >
              取消
            </button>
          </view>
          <view class="preview-actions-right">
            <button
              class="preview-btn"
              :disabled="ongoingProjectModal.totalQuantity <= 0"
              @click="confirmOngoingProjectSelection"
            >
              保存
            </button>
          </view>
        </view>
      </view>
    </view>
    <view
      v-if="ongoingProjectDetailModal.visible"
      class="preview-modal-overlay"
      @click="closeOngoingProjectDetail"
    >
      <view class="preview-modal project-modal" @click.stop>
        <view class="preview-header">
          <text class="preview-title">工程物料明细</text>
        </view>
        <view class="project-modal-summary">
          <text class="project-summary-text">
            当前物料：{{ ongoingProjectDetailModal.materialLabel }}
          </text>
        </view>
        <scroll-view class="project-table-scroll" scroll-y="true">
          <view class="project-table">
            <view class="project-table-header">
              <view class="project-th col-project">工程名称</view>
              <view class="project-th col-mat">物料名称</view>
              <view class="project-th col-spec">规格型号</view>
              <view class="project-th col-qty">数量</view>
            </view>
            <view
              v-for="item in ongoingProjectDetailModal.items"
              :key="getOngoingProjectItemId(item)"
              class="project-table-row"
            >
              <view class="project-td col-project">
                <text class="project-name-text">
                  {{ item.projectName }}
                </text>
              </view>
              <view class="project-td col-mat">
                <text class="project-material-text">
                  {{ item.materialName }}
                </text>
              </view>
              <view class="project-td col-spec">
                <text class="project-material-text">
                  {{ item.specification }}
                </text>
              </view>
              <view class="project-td col-qty">
                <text class="project-material-text">
                  {{ formatQuantity(item.quantity) }}
                </text>
              </view>
            </view>
            <view
              v-if="!ongoingProjectDetailModal.loading && (!ongoingProjectDetailModal.items || ongoingProjectDetailModal.items.length === 0)"
              class="project-empty"
            >
              暂无工程物料明细
            </view>
            <view
              v-if="ongoingProjectDetailModal.loading"
              class="project-empty"
            >
              加载中...
            </view>
          </view>
        </scroll-view>
        <view class="preview-actions">
          <view class="preview-actions-center">
            <button
              class="preview-btn cancel-btn"
              style="background:#ccc;color:#333"
              @click="closeOngoingProjectDetail"
            >
              关闭
            </button>
          </view>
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
      currentUser: {},
      role: '',
      workerOptions: [],
      workerIndex: 0,
      selectedWorkerName: '',
      selectedWorkerUsername: '',
      cutoffTime: '',
      loading: false,
      cards: [],
      ongoingQuantityBase: 150,
      ongoingQuantityBaseInput: 150,
      lineOngoingOverrides: {},
      ongoingProjectSelections: {},
      displayMaterialCodes: ['GL001', 'GL002', 'GL003', 'GL004', 'GL005', 'GJX002', 'GJX003', 'GJX004', 'GFX002', 'GFX003', 'GFX004'],
      ongoingProjectModal: {
        visible: false,
        loading: false,
        items: [],
        selectedIds: [],
        totalQuantity: 0,
        keyword: '',
        materialCode: '',
        warehouse: '',
        materialLabel: '',
        company: '',
        currentKey: ''
      },
      ongoingProjectDetailModal: {
        visible: false,
        loading: false,
        items: [],
        materialCode: '',
        warehouse: '',
        materialLabel: '',
        company: '',
        currentKey: ''
      }
    }
  },
  computed: {
    canSelectWorker() {
      return this.role === 'out_house' || this.role === 'manger' || this.role === 'developer'
    },
    currentWorkerLabel() {
      const name = this.selectedWorkerName != null ? String(this.selectedWorkerName).trim() : ''
      const username = this.selectedWorkerUsername != null ? String(this.selectedWorkerUsername).trim() : ''
      if (name.length > 0) {
        return name
      }
      if (username.length > 0) {
        return username
      }
      return '请选择领料人员'
    },
    ongoingProjectFilteredItems() {
      const items = this.ongoingProjectModal && Array.isArray(this.ongoingProjectModal.items) ? this.ongoingProjectModal.items : []
      const kw = this.ongoingProjectModal && this.ongoingProjectModal.keyword != null ? String(this.ongoingProjectModal.keyword).trim() : ''
      if (!kw || kw.length < 2) {
        return []
      }
      const low = kw.toLowerCase()
      return items.filter(item => {
        const pn = item && item.projectName != null ? String(item.projectName) : ''
        return pn.toLowerCase().includes(low)
      })
    },
    ongoingSelectedItems() {
      const ids = this.ongoingProjectModal && Array.isArray(this.ongoingProjectModal.selectedIds) ? this.ongoingProjectModal.selectedIds : []
      if (!ids.length) {
        return []
      }
      const items = this.ongoingProjectModal && Array.isArray(this.ongoingProjectModal.items) ? this.ongoingProjectModal.items : []
      return ids
        .map(id => items.find(x => this.getOngoingProjectItemId(x) === id))
        .filter(it => !!it)
    }
  },
  onLoad() {
    const raw = uni.getStorageSync('current_user')
    this.currentUser = raw != null ? raw : {}
    const roleRaw = this.currentUser && this.currentUser.role != null ? String(this.currentUser.role).toLowerCase() : ''
    let r = roleRaw
    if (roleRaw === 'approver' || roleRaw === 'approve') {
      r = 'approve'
    } else if (roleRaw === 'manager' || roleRaw === 'manger') {
      r = 'manger'
    } else if (roleRaw === 'developer' || roleRaw === 'admin' || roleRaw === 'develop') {
      r = 'developer'
    }
    this.role = r
    this.updateCutoffTime()
    if (this.role === 'worker') {
      const name = this.currentUser && this.currentUser.name != null ? String(this.currentUser.name) : ''
      const username = this.currentUser && this.currentUser.username != null ? String(this.currentUser.username) : ''
      this.selectedWorkerName = name
      this.selectedWorkerUsername = username
      this.initOngoingBase().then(() => {
        this.loadConsumptionData()
      })
    } else if (this.role === 'out_house' || this.role === 'manger' || this.role === 'developer') {
      this.loadWorkers()
    } else {
      uni.showToast({
        title: '当前角色无权查看物料消耗信息',
        icon: 'none'
      })
    }
  },
  onShow() {
    const username = this.selectedWorkerUsername != null ? String(this.selectedWorkerUsername).trim() : ''
    if (username) {
      this.updateCutoffTime()
      this.initOngoingBase().then(() => {
        this.loadConsumptionData()
      })
    }
  },
  methods: {
    updateCutoffTime() {
      const now = new Date()
      const y = now.getFullYear()
      const m = String(now.getMonth() + 1).padStart(2, '0')
      const d = String(now.getDate()).padStart(2, '0')
      const hh = String(now.getHours()).padStart(2, '0')
      const mm = String(now.getMinutes()).padStart(2, '0')
      this.cutoffTime = `${y}/${m}/${d} ${hh}:${mm}`
    },
    async initOngoingBase() {
      const username = this.selectedWorkerUsername != null ? String(this.selectedWorkerUsername).trim() : ''
      if (username) {
        try {
          const res = await uniCloud.callFunction({
            name: 'users',
            data: {
              action: 'getConsumptionSettings',
              data: {
                username
              }
            }
          })
          const ok = res && res.result && res.result.code === 200 && res.result.data
          if (ok) {
            const dataVal = res.result.data
            const baseRaw = dataVal && dataVal.ongoingBase
            if (baseRaw !== null && baseRaw !== undefined && baseRaw !== '') {
              const num = typeof baseRaw === 'number' ? baseRaw : Number(baseRaw)
              if (!isNaN(num) && num >= 0) {
                this.ongoingQuantityBase = num
                this.ongoingQuantityBaseInput = num
              }
            } else {
              this.ongoingQuantityBaseInput = this.ongoingQuantityBase
            }
            const overridesRaw = dataVal && dataVal.lineOverrides
            if (overridesRaw && typeof overridesRaw === 'object') {
              this.lineOngoingOverrides = overridesRaw
            } else {
              this.lineOngoingOverrides = {}
            }
            const projectsRaw = dataVal && dataVal.ongoingProjects
            if (projectsRaw && typeof projectsRaw === 'object') {
              this.ongoingProjectSelections = projectsRaw
            } else {
              this.ongoingProjectSelections = {}
            }
            return
          }
        } catch (e) {
        }
      }
      let savedBase = null
      try {
        savedBase = uni.getStorageSync('consumption_ongoing_base')
      } catch (e2) {
        savedBase = null
      }
      if (savedBase !== null && savedBase !== undefined && savedBase !== '') {
        const numBase = typeof savedBase === 'number' ? savedBase : Number(savedBase)
        if (!isNaN(numBase) && numBase >= 0) {
          this.ongoingQuantityBase = numBase
          this.ongoingQuantityBaseInput = numBase
        } else {
          this.ongoingQuantityBaseInput = this.ongoingQuantityBase
        }
      } else {
        this.ongoingQuantityBaseInput = this.ongoingQuantityBase
      }
      let savedOverrides = null
      try {
        savedOverrides = uni.getStorageSync('consumption_line_ongoing_overrides')
      } catch (e3) {
        savedOverrides = null
      }
      if (!savedOverrides) {
        this.lineOngoingOverrides = {}
      } else if (typeof savedOverrides === 'string') {
        try {
          const parsed = JSON.parse(savedOverrides)
          if (parsed && typeof parsed === 'object') {
            this.lineOngoingOverrides = parsed
          } else {
            this.lineOngoingOverrides = {}
          }
        } catch (e4) {
          this.lineOngoingOverrides = {}
        }
      } else if (typeof savedOverrides === 'object') {
        this.lineOngoingOverrides = savedOverrides
      } else {
        this.lineOngoingOverrides = {}
      }
      let savedProjects = null
      try {
        savedProjects = uni.getStorageSync('consumption_ongoing_projects')
      } catch (e5) {
        savedProjects = null
      }
      if (!savedProjects) {
        this.ongoingProjectSelections = {}
      } else if (typeof savedProjects === 'string') {
        try {
          const parsedProjects = JSON.parse(savedProjects)
          if (parsedProjects && typeof parsedProjects === 'object') {
            this.ongoingProjectSelections = parsedProjects
          } else {
            this.ongoingProjectSelections = {}
          }
        } catch (e6) {
          this.ongoingProjectSelections = {}
        }
      } else if (typeof savedProjects === 'object') {
        this.ongoingProjectSelections = savedProjects
      } else {
        this.ongoingProjectSelections = {}
      }
    },
    applyOngoingBase() {
      let raw = this.ongoingQuantityBaseInput
      let num = typeof raw === 'number' ? raw : Number(raw)
      if (isNaN(num) || num < 0) {
        uni.showToast({
          title: '预估在建数量必须为非负数字',
          icon: 'none'
        })
        this.ongoingQuantityBaseInput = this.ongoingQuantityBase
        return
      }
      this.ongoingQuantityBase = num
      this.ongoingQuantityBaseInput = num
      try {
        uni.setStorageSync('consumption_ongoing_base', num)
      } catch (e) {
      }
      try {
        const username = this.selectedWorkerUsername != null ? String(this.selectedWorkerUsername).trim() : ''
        if (username) {
          uniCloud.callFunction({
            name: 'users',
            data: {
              action: 'saveConsumptionSettings',
              data: {
                username,
                ongoingBase: num
              }
            }
          })
        }
      } catch (e2) {
      }
      this.loadConsumptionData()
    },
    async loadWorkers() {
      try {
        const cur = this.currentUser || {}
        const companyRaw = cur && cur.company != null ? String(cur.company) : ''
        const dataPayload = {
          role: 'worker'
        }
        if (this.role !== 'developer' && companyRaw) {
          dataPayload.company = companyRaw
        }
        const res = await uniCloud.callFunction({
          name: 'users',
          data: {
            action: 'getByRole',
            data: dataPayload
          }
        })
        const list = res && res.result && res.result.code === 200 && Array.isArray(res.result.data) ? res.result.data : []
        this.workerOptions = list.map(u => {
          const nameStr = u && u.name != null ? String(u.name) : ''
          const userStr = u && u.username != null ? String(u.username) : ''
          const base = nameStr.trim().length > 0 ? nameStr.trim() : userStr.trim()
          return Object.assign({}, u, { displayName: base })
        })
        if (this.workerOptions.length > 0 && !this.selectedWorkerName && !this.selectedWorkerUsername) {
          const first = this.workerOptions[0]
          this.workerIndex = 0
          this.selectedWorkerName = first && first.name != null ? String(first.name) : ''
          this.selectedWorkerUsername = first && first.username != null ? String(first.username) : ''
          await this.initOngoingBase()
          this.loadConsumptionData()
        }
      } catch (e) {
        this.workerOptions = []
        uni.showToast({
          title: '获取领料人员失败',
          icon: 'none'
        })
      }
    },
    async onWorkerChange(e) {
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
      if (!Array.isArray(this.workerOptions) || this.workerOptions.length === 0) {
        return
      }
      if (idx < 0 || idx >= this.workerOptions.length) {
        idx = 0
      }
      this.workerIndex = idx
      const u = this.workerOptions[idx]
      this.selectedWorkerName = u && u.name != null ? String(u.name) : ''
      this.selectedWorkerUsername = u && u.username != null ? String(u.username) : ''
      await this.initOngoingBase()
      this.loadConsumptionData()
    },
    async loadConsumptionData() {
      const name = this.selectedWorkerName != null ? String(this.selectedWorkerName).trim() : ''
      const username = this.selectedWorkerUsername != null ? String(this.selectedWorkerUsername).trim() : ''
      if (this.role !== 'worker' && !(this.role === 'out_house' || this.role === 'manger' || this.role === 'developer')) {
        uni.showToast({
          title: '当前角色无权查询物料消耗',
          icon: 'none'
        })
        return
      }
      if (this.role !== 'worker' && name.length === 0 && username.length === 0) {
        uni.showToast({
          title: '请选择领料人员',
          icon: 'none'
        })
        return
      }
      this.loading = true
      this.cards = []
      try {
        const cur = this.currentUser || {}
        let company = cur && cur.company != null ? String(cur.company) : ''
        if (this.role === 'developer') {
          company = ''
        }
        const workerName = name.length > 0 ? name : (cur && cur.name != null ? String(cur.name).trim() : '')
        const workerUsername = username.length > 0 ? username : (cur && cur.username != null ? String(cur.username).trim() : '')
        const outboundResult = await this.fetchOutboundMaterials(workerName, workerUsername, company)
        const cardsBase = outboundResult.cards
        let codes = outboundResult.codes
        const displayCodes = Array.isArray(this.displayMaterialCodes) ? this.displayMaterialCodes : []
        if (Array.isArray(codes) && codes.length > 0 && displayCodes.length > 0) {
          codes = codes.filter(code => displayCodes.includes(code))
        }
        if (!codes || codes.length === 0) {
          this.cards = []
          return
        }
        const completedMap = {}
        const pairMap = {}
        if (Array.isArray(cardsBase)) {
          cardsBase.forEach(card => {
            const wh = card && card.warehouse != null ? String(card.warehouse).trim() : ''
            const rows = Array.isArray(card && card.materials) ? card.materials : []
            if (!wh) {
              return
            }
            rows.forEach(row => {
              const codeVal = row && row.materialCode != null ? String(row.materialCode).trim() : ''
              if (!codeVal) {
                return
              }
              const key = wh + '||' + codeVal
              if (!pairMap[key]) {
                pairMap[key] = {
                  warehouse: wh,
                  code: codeVal
                }
              }
            })
          })
        }
        try {
          const warehouses = Array.isArray(cardsBase)
            ? Array.from(
                new Set(
                  cardsBase
                    .map(c => (c && c.warehouse != null ? String(c.warehouse).trim() : ''))
                    .filter(w => w.length > 0)
                )
              )
            : []
          const payloadCompleted = {
            action: 'getByWorkerAndCodes',
            workerName,
            workerUsername,
            materialCodes: codes,
            warehouses
          }
          if (company && String(company).length > 0) {
            payloadCompleted.company = String(company)
          }
          const compRes = await uniCloud.callFunction({
            name: 'project-materials',
            data: payloadCompleted
          })
          const ok = compRes && compRes.result && compRes.result.code === 200 && compRes.result.data && typeof compRes.result.data === 'object'
          if (ok) {
            const map = compRes.result.data
            Object.keys(map).forEach(k => {
              const v = map[k]
              const num = Number(v)
              if (!isNaN(num)) {
                completedMap[k] = num
              }
            })
          } else {
            throw new Error('batch_failed')
          }
        } catch (e) {
          const pairs = Object.values(pairMap)
          for (let i = 0; i < pairs.length; i++) {
            const pair = pairs[i]
            const totalCompleted = await this.fetchCompletedQuantity(
              workerName,
              workerUsername,
              pair.code,
              company,
              pair.warehouse
            )
            const key = pair.warehouse + '||' + pair.code
            completedMap[key] = totalCompleted
          }
        }
        const finalCards = cardsBase.map(card => {
          const displayCodesInner = Array.isArray(this.displayMaterialCodes) ? this.displayMaterialCodes : []
          let rows = Array.isArray(card.materials) ? card.materials.slice() : []
          if (displayCodesInner.length > 0) {
            rows = rows.filter(r => displayCodesInner.includes(r.materialCode))
            rows.sort((a, b) => {
              const ia = displayCodesInner.indexOf(a.materialCode)
              const ib = displayCodesInner.indexOf(b.materialCode)
              const sa = ia === -1 ? Number.MAX_SAFE_INTEGER : ia
              const sb = ib === -1 ? Number.MAX_SAFE_INTEGER : ib
              if (sa < sb) return -1
              if (sa > sb) return 1
              return 0
            })
          }
          const materials = rows.map(row => {
            const wh = row.warehouse
            const code = row.materialCode
            const key = (wh != null ? String(wh).trim() : '') + '||' + (code != null ? String(code).trim() : '')
            const completed = completedMap[key] != null ? completedMap[key] : 0
            const cableCodes = ['GL001', 'GL002', 'GL003', 'GL004', 'GL005']
            const crossBoxCodes = ['GJX002', 'GJX003', 'GJX004']
            const distributionBoxCodes = ['GFX002', 'GFX003', 'GFX004']
            let ongoing = null
            if (this.lineOngoingOverrides && this.lineOngoingOverrides[key] != null) {
              const raw = this.lineOngoingOverrides[key]
              const num = typeof raw === 'number' ? raw : Number(raw)
              if (!isNaN(num) && num >= 0) {
                ongoing = num
              }
            }
            if (ongoing === null) {
              ongoing = cableCodes.includes(code) ? 3000 : this.ongoingQuantityBase
            }
            const remaining = row.totalPicked - completed - ongoing
            let stockStatusLabel = ''
            let stockStatusLevel = ''
            if (cableCodes.includes(code)) {
              if (remaining < 500) {
                stockStatusLabel = '库存告急'
                stockStatusLevel = 'danger'
              } else if (remaining > 3000) {
                stockStatusLabel = '库存异常'
                stockStatusLevel = 'warning'
              } else {
                stockStatusLabel = '库存健康'
                stockStatusLevel = 'good'
              }
            } else if (crossBoxCodes.includes(code)) {
              if (remaining < 0 || remaining > 3) {
                stockStatusLabel = '库存异常'
                stockStatusLevel = 'warning'
              } else if (remaining === 0) {
                stockStatusLabel = '库存告急'
                stockStatusLevel = 'danger'
              } else if (remaining > 0 && remaining <= 3) {
                stockStatusLabel = '库存健康'
                stockStatusLevel = 'good'
              }
            } else if (distributionBoxCodes.includes(code)) {
              if (remaining < 0 || remaining > 30) {
                stockStatusLabel = '库存异常'
                stockStatusLevel = 'warning'
              } else if (remaining >= 0 && remaining < 5) {
                stockStatusLabel = '库存告急'
                stockStatusLevel = 'danger'
              } else if (remaining >= 5 && remaining <= 30) {
                stockStatusLabel = '库存健康'
                stockStatusLevel = 'good'
              }
            }
            return {
              warehouse: row.warehouse,
              materialCode: row.materialCode,
              materialName: row.materialName,
              specification: row.specification,
              unit: row.unit,
              totalPicked: row.totalPicked,
              totalCompleted: completed,
              ongoingQuantity: ongoing,
              remainingQuantity: remaining,
              ongoingQuantityInput: ongoing,
              stockStatusLabel,
              stockStatusLevel
            }
          })
          return {
            warehouse: card.warehouse,
            materials
          }
        }).filter(card => Array.isArray(card.materials) && card.materials.length > 0)
        this.cards = finalCards
      } catch (e) {
        uni.showToast({
          title: '加载物料消耗数据失败',
          icon: 'none'
        })
      } finally {
        this.loading = false
      }
    },
    openOngoingProjectDetail(row) {
      if (!row) {
        return
      }
      const wh = row.warehouse != null ? String(row.warehouse).trim() : ''
      const code = row.materialCode != null ? String(row.materialCode).trim() : ''
      if (!wh || !code) {
        uni.showToast({
          title: '缺少仓库或物料编码',
          icon: 'none'
        })
        return
      }
      const cur = this.currentUser || {}
      const name = this.selectedWorkerName != null ? String(this.selectedWorkerName).trim() : ''
      const username = this.selectedWorkerUsername != null ? String(this.selectedWorkerUsername).trim() : ''
      const workerName = name.length > 0 ? name : (cur && cur.name != null ? String(cur.name).trim() : '')
      const workerUsername = username.length > 0 ? username : (cur && cur.username != null ? String(cur.username).trim() : '')
      if (!workerName && !workerUsername) {
        uni.showToast({
          title: '缺少领料人信息，无法查看明细',
          icon: 'none'
        })
        return
      }
      let workerCompany = ''
      if (Array.isArray(this.workerOptions) && this.workerOptions.length > 0) {
        const match = this.workerOptions.find(w => {
          const wn = w && w.name != null ? String(w.name).trim() : ''
          const wu = w && w.username != null ? String(w.username).trim() : ''
          return (wn && wn === workerName) || (wu && wu === workerUsername)
        })
        if (match && match.company != null) {
          workerCompany = String(match.company).trim()
        }
      }
      if (!workerCompany) {
        workerCompany = cur && cur.company != null ? String(cur.company).trim() : ''
      }
      if (!workerCompany) {
        uni.showToast({
          title: '当前领料人缺少公司信息',
          icon: 'none'
        })
        return
      }
      const key = wh + '||' + code
      const map = this.ongoingProjectSelections && typeof this.ongoingProjectSelections === 'object' ? this.ongoingProjectSelections : {}
      const savedIds = Array.isArray(map[key]) ? map[key].slice() : []
      if (!savedIds.length) {
        uni.showToast({
          title: '当前物料暂无工程物料明细',
          icon: 'none'
        })
        return
      }
      const nameLabel = row.materialName != null ? String(row.materialName).trim() : ''
      const specLabel = row.specification != null ? String(row.specification).trim() : ''
      const parts = []
      if (code.length > 0) {
        parts.push(code)
      }
      if (nameLabel.length > 0) {
        parts.push(nameLabel)
      }
      if (specLabel.length > 0) {
        parts.push(specLabel)
      }
      const label = parts.join(' ')
      this.ongoingProjectDetailModal.visible = true
      this.ongoingProjectDetailModal.loading = true
      this.ongoingProjectDetailModal.items = []
      this.ongoingProjectDetailModal.materialCode = code
      this.ongoingProjectDetailModal.warehouse = wh
      this.ongoingProjectDetailModal.materialLabel = label
      this.ongoingProjectDetailModal.company = workerCompany
      this.ongoingProjectDetailModal.currentKey = key
      uniCloud.callFunction({
        name: 'project-materials',
        data: {
          action: 'getForOngoingByCompanyAndCode',
          materialCode: code,
          company: workerCompany
        }
      }).then(res => {
        const list = res && res.result && res.result.success === true && Array.isArray(res.result.data) ? res.result.data : []
        const filteredByQty = list.filter(item => {
          const qRaw = item && item.quantity != null ? item.quantity : 0
          const qNum = Number(qRaw)
          return !isNaN(qNum) && qNum > 0
        })
        const items = filteredByQty.filter(item => {
          const id = this.getOngoingProjectItemId(item)
          return savedIds.includes(id)
        })
        this.ongoingProjectDetailModal.items = items
      }).catch(() => {
        uni.showToast({
          title: '加载工程物料明细失败',
          icon: 'none'
        })
      }).finally(() => {
        this.ongoingProjectDetailModal.loading = false
      })
    },
    openOngoingProjectModal(row) {
      if (!row) {
        return
      }
      const wh = row.warehouse != null ? String(row.warehouse).trim() : ''
      const code = row.materialCode != null ? String(row.materialCode).trim() : ''
      if (!wh || !code) {
        uni.showToast({
          title: '缺少仓库或物料编码',
          icon: 'none'
        })
        return
      }
      const cur = this.currentUser || {}
      const name = this.selectedWorkerName != null ? String(this.selectedWorkerName).trim() : ''
      const username = this.selectedWorkerUsername != null ? String(this.selectedWorkerUsername).trim() : ''
      const workerName = name.length > 0 ? name : (cur && cur.name != null ? String(cur.name).trim() : '')
      const workerUsername = username.length > 0 ? username : (cur && cur.username != null ? String(cur.username).trim() : '')
      if (!workerName && !workerUsername) {
        uni.showToast({
          title: '请选择领料人员',
          icon: 'none'
        })
        return
      }
      let workerCompany = ''
      if (Array.isArray(this.workerOptions) && this.workerOptions.length > 0) {
        const match = this.workerOptions.find(w => {
          const wn = w && w.name != null ? String(w.name).trim() : ''
          const wu = w && w.username != null ? String(w.username).trim() : ''
          return (wn && wn === workerName) || (wu && wu === workerUsername)
        })
        if (match && match.company != null) {
          workerCompany = String(match.company).trim()
        }
      }
      if (!workerCompany) {
        workerCompany = cur && cur.company != null ? String(cur.company).trim() : ''
      }
      if (!workerCompany) {
        uni.showToast({
          title: '当前领料人缺少公司信息',
          icon: 'none'
        })
        return
      }
      const nameLabel = row.materialName != null ? String(row.materialName).trim() : ''
      const specLabel = row.specification != null ? String(row.specification).trim() : ''
      const parts = []
      if (code.length > 0) {
        parts.push(code)
      }
      if (nameLabel.length > 0) {
        parts.push(nameLabel)
      }
      if (specLabel.length > 0) {
        parts.push(specLabel)
      }
      const label = parts.join(' ')
      /* #ifndef H5 */
      const query = []
      query.push('warehouse=' + encodeURIComponent(wh))
      query.push('code=' + encodeURIComponent(code))
      query.push('label=' + encodeURIComponent(label))
      query.push('company=' + encodeURIComponent(workerCompany))
      query.push('username=' + encodeURIComponent(workerUsername))
      uni.navigateTo({
        url: '/pages/warehouse/management/consumption-ongoing?' + query.join('&')
      })
      return
      /* #endif */
      this.ongoingProjectModal.visible = true
      this.ongoingProjectModal.loading = true
      this.ongoingProjectModal.items = []
      this.ongoingProjectModal.keyword = ''
      this.ongoingProjectModal.materialCode = code
      this.ongoingProjectModal.warehouse = wh
      this.ongoingProjectModal.materialLabel = label
      this.ongoingProjectModal.company = workerCompany
      const key = wh + '||' + code
      this.ongoingProjectModal.currentKey = key
      const map = this.ongoingProjectSelections && typeof this.ongoingProjectSelections === 'object' ? this.ongoingProjectSelections : {}
      const saved = map && map[key]
      if (Array.isArray(saved)) {
        this.ongoingProjectModal.selectedIds = saved.slice()
      } else {
        this.ongoingProjectModal.selectedIds = []
      }
      this.ongoingProjectModal.totalQuantity = 0
      this.loadOngoingProjectsFromCloud(true)
    },
    closeOngoingProjectModal() {
      this.ongoingProjectModal.visible = false
      this.ongoingProjectModal.loading = false
      this.ongoingProjectModal.items = []
      this.ongoingProjectModal.selectedIds = []
      this.ongoingProjectModal.totalQuantity = 0
      this.ongoingProjectModal.keyword = ''
      this.ongoingProjectModal.materialCode = ''
      this.ongoingProjectModal.warehouse = ''
      this.ongoingProjectModal.materialLabel = ''
      this.ongoingProjectModal.company = ''
      this.ongoingProjectModal.currentKey = ''
    },
    closeOngoingProjectDetail() {
      this.ongoingProjectDetailModal.visible = false
      this.ongoingProjectDetailModal.loading = false
      this.ongoingProjectDetailModal.items = []
      this.ongoingProjectDetailModal.materialCode = ''
      this.ongoingProjectDetailModal.warehouse = ''
      this.ongoingProjectDetailModal.materialLabel = ''
      this.ongoingProjectDetailModal.company = ''
      this.ongoingProjectDetailModal.currentKey = ''
    },
    onOngoingKeywordChange() {
      const kw = this.ongoingProjectModal && this.ongoingProjectModal.keyword != null ? String(this.ongoingProjectModal.keyword).trim() : ''
      if (!kw || kw.length < 2) {
        return
      }
      this.loadOngoingProjectsFromCloud(false)
    },
    loadOngoingProjectsFromCloud(ignoreKeyword) {
      const kw = this.ongoingProjectModal && this.ongoingProjectModal.keyword != null ? String(this.ongoingProjectModal.keyword).trim() : ''
      const ignore = !!ignoreKeyword
      if (!ignore) {
        if (!kw) {
          this.ongoingProjectModal.items = []
          this.ongoingProjectModal.selectedIds = []
          this.ongoingProjectModal.totalQuantity = 0
          return
        }
      }
      const code = this.ongoingProjectModal && this.ongoingProjectModal.materialCode != null ? String(this.ongoingProjectModal.materialCode).trim() : ''
      const company = this.ongoingProjectModal && this.ongoingProjectModal.company != null ? String(this.ongoingProjectModal.company).trim() : ''
      if (!code || !company) {
        uni.showToast({
          title: '缺少公司或物料编码，无法加载工程',
          icon: 'none'
        })
        return
      }
      this.ongoingProjectModal.loading = true
      const currentSelected = Array.isArray(this.ongoingProjectModal.selectedIds) ? this.ongoingProjectModal.selectedIds.slice() : []
      uniCloud.callFunction({
        name: 'project-materials',
        data: {
          action: 'getForOngoingByCompanyAndCode',
          materialCode: code,
          company
        }
      }).then(res => {
        const list = res && res.result && res.result.success === true && Array.isArray(res.result.data) ? res.result.data : []
        const filteredByQty = list.filter(item => {
          const qRaw = item && item.quantity != null ? item.quantity : 0
          const qNum = Number(qRaw)
          return !isNaN(qNum) && qNum > 0
        })
        const kwLower = kw.toLowerCase()
        const items = filteredByQty.filter(item => {
          const name = item && item.projectName != null ? String(item.projectName).trim() : ''
          if (!kwLower) {
            return true
          }
          return name.toLowerCase().indexOf(kwLower) >= 0
        })
        if (!currentSelected.length) {
          this.ongoingProjectModal.items = items
          this.ongoingProjectModal.selectedIds = []
          this.ongoingProjectModal.totalQuantity = 0
          return
        }
        const ids = []
        let total = 0
        currentSelected.forEach(id => {
          const it = items.find(y => this.getOngoingProjectItemId(y) === id)
          if (!it) {
            return
          }
          const v = it && it.quantity != null ? it.quantity : 0
          const n = Number(v)
          if (!isNaN(n) && n > 0) {
            ids.push(id)
            total += n
          }
        })
        this.ongoingProjectModal.items = items
        this.ongoingProjectModal.selectedIds = ids
        this.ongoingProjectModal.totalQuantity = total
      }).catch(() => {
        this.ongoingProjectModal.items = []
        this.ongoingProjectModal.selectedIds = []
        this.ongoingProjectModal.totalQuantity = 0
        uni.showToast({
          title: '加载工程物料失败',
          icon: 'none'
        })
      }).finally(() => {
        this.ongoingProjectModal.loading = false
      })
    },
    getOngoingProjectItemId(item) {
      if (!item) {
        return ''
      }
      const pn = item.projectName != null ? String(item.projectName).trim() : ''
      const mc = item.materialCode != null ? String(item.materialCode).trim() : ''
      const sp = item.specification != null ? String(item.specification).trim() : ''
      const unit = item.unit != null ? String(item.unit).trim() : ''
      return `${pn}|${mc}|${sp}|${unit}`
    },
    isOngoingProjectItemSelected(item) {
      const id = this.getOngoingProjectItemId(item)
      const ids = Array.isArray(this.ongoingProjectModal.selectedIds) ? this.ongoingProjectModal.selectedIds : []
      return id.length > 0 && ids.indexOf(id) >= 0
    },
    addOngoingProjectItem(item) {
      const id = this.getOngoingProjectItemId(item)
      if (!id) {
        return
      }
      let ids = Array.isArray(this.ongoingProjectModal.selectedIds) ? this.ongoingProjectModal.selectedIds.slice() : []
      if (ids.indexOf(id) >= 0) {
        return
      }
      ids.push(id)
      this.ongoingProjectModal.selectedIds = ids
      const items = Array.isArray(this.ongoingProjectModal.items) ? this.ongoingProjectModal.items : []
      let total = 0
      ids.forEach(x => {
        const it = items.find(y => this.getOngoingProjectItemId(y) === x)
        if (!it) {
          return
        }
        const v = it && it.quantity != null ? it.quantity : 0
        const n = Number(v)
        if (!isNaN(n) && n > 0) {
          total += n
        }
      })
      this.ongoingProjectModal.totalQuantity = total
    },
    removeOngoingProjectItem(item) {
      const id = this.getOngoingProjectItemId(item)
      if (!id) {
        return
      }
      let ids = Array.isArray(this.ongoingProjectModal.selectedIds) ? this.ongoingProjectModal.selectedIds.slice() : []
      const idx = ids.indexOf(id)
      if (idx < 0) {
        return
      }
      ids.splice(idx, 1)
      this.ongoingProjectModal.selectedIds = ids
      const items = Array.isArray(this.ongoingProjectModal.items) ? this.ongoingProjectModal.items : []
      let total = 0
      ids.forEach(x => {
        const it = items.find(y => this.getOngoingProjectItemId(y) === x)
        if (!it) {
          return
        }
        const v = it && it.quantity != null ? it.quantity : 0
        const n = Number(v)
        if (!isNaN(n) && n > 0) {
          total += n
        }
      })
      this.ongoingProjectModal.totalQuantity = total
    },
    toggleOngoingProjectItemSelection(item) {
      this.addOngoingProjectItem(item)
    },
    formatQuantity(value) {
      const v = value != null ? value : 0
      const n = Number(v)
      if (isNaN(n)) {
        return 0
      }
      return n
    },
    confirmOngoingProjectSelection() {
      const total = this.ongoingProjectModal && this.ongoingProjectModal.totalQuantity != null ? Number(this.ongoingProjectModal.totalQuantity) : 0
      if (isNaN(total) || total < 0) {
        uni.showToast({
          title: '预估在建数量必须为非负数字',
          icon: 'none'
        })
        return
      }
      const wh = this.ongoingProjectModal && this.ongoingProjectModal.warehouse != null ? String(this.ongoingProjectModal.warehouse).trim() : ''
      const code = this.ongoingProjectModal && this.ongoingProjectModal.materialCode != null ? String(this.ongoingProjectModal.materialCode).trim() : ''
      if (!wh || !code) {
        uni.showToast({
          title: '缺少仓库或物料编码',
          icon: 'none'
        })
        return
      }
      const keyFromModal = this.ongoingProjectModal && this.ongoingProjectModal.currentKey ? this.ongoingProjectModal.currentKey : ''
      const key = keyFromModal || (wh + '||' + code)
      if (!this.lineOngoingOverrides) {
        this.lineOngoingOverrides = {}
      }
      this.$set(this.lineOngoingOverrides, key, total)
      if (!this.ongoingProjectSelections) {
        this.ongoingProjectSelections = {}
      }
      const ids = Array.isArray(this.ongoingProjectModal.selectedIds) ? this.ongoingProjectModal.selectedIds.slice() : []
      this.$set(this.ongoingProjectSelections, key, ids)
      try {
        const serialized = JSON.stringify(this.lineOngoingOverrides)
        uni.setStorageSync('consumption_line_ongoing_overrides', serialized)
      } catch (e) {
      }
      try {
        const projSerialized = JSON.stringify(this.ongoingProjectSelections)
        uni.setStorageSync('consumption_ongoing_projects', projSerialized)
      } catch (e3) {
      }
      try {
        const username = this.selectedWorkerUsername != null ? String(this.selectedWorkerUsername).trim() : ''
        if (username) {
          uniCloud.callFunction({
            name: 'users',
            data: {
              action: 'saveConsumptionSettings',
              data: {
                username,
                lineOverrides: this.lineOngoingOverrides,
                ongoingProjects: this.ongoingProjectSelections
              }
            }
          })
        }
      } catch (e2) {
      }
      this.closeOngoingProjectModal()
      this.loadConsumptionData()
    },
    applyLineOngoing(row) {
      if (!row) {
        return
      }
      const wh = row.warehouse != null ? String(row.warehouse).trim() : ''
      const code = row.materialCode != null ? String(row.materialCode).trim() : ''
      if (!wh || !code) {
        uni.showToast({
          title: '缺少仓库或物料编码',
          icon: 'none'
        })
        return
      }
      let raw = row.ongoingQuantityInput
      let num = typeof raw === 'number' ? raw : Number(raw)
      if (isNaN(num) || num < 0) {
        uni.showToast({
          title: '预估在建数量必须为非负数字',
          icon: 'none'
        })
        row.ongoingQuantityInput = row.ongoingQuantity
        return
      }
      const key = wh + '||' + code
      if (!this.lineOngoingOverrides) {
        this.lineOngoingOverrides = {}
      }
      this.$set(this.lineOngoingOverrides, key, num)
      try {
        const serialized = JSON.stringify(this.lineOngoingOverrides)
        uni.setStorageSync('consumption_line_ongoing_overrides', serialized)
      } catch (e) {
      }
      try {
        const username = this.selectedWorkerUsername != null ? String(this.selectedWorkerUsername).trim() : ''
        if (username) {
          uniCloud.callFunction({
            name: 'users',
            data: {
              action: 'saveConsumptionSettings',
              data: {
                username,
                lineOverrides: this.lineOngoingOverrides
              }
            }
          })
        }
      } catch (e2) {
      }
      this.loadConsumptionData()
    },
    async exportCompositionDetail(row) {
      const code = row && row.materialCode != null ? String(row.materialCode).trim() : ''
      if (!code) {
        uni.showToast({
          title: '缺少物料编码，无法导出',
          icon: 'none'
        })
        return
      }
      const name = this.selectedWorkerName != null ? String(this.selectedWorkerName).trim() : ''
      const username = this.selectedWorkerUsername != null ? String(this.selectedWorkerUsername).trim() : ''
      if (this.role !== 'worker' && name.length === 0 && username.length === 0) {
        uni.showToast({
          title: '请选择领料人员',
          icon: 'none'
        })
        return
      }
      const cur = this.currentUser || {}
      let company = cur && cur.company != null ? String(cur.company) : ''
      if (this.role === 'developer') {
        company = ''
      }
      const workerName = name.length > 0 ? name : (cur && cur.name != null ? String(cur.name).trim() : '')
      const workerUsername = username.length > 0 ? username : (cur && cur.username != null ? String(cur.username).trim() : '')
      if (!workerName && !workerUsername) {
        uni.showToast({
          title: '缺少领料人员信息，无法导出',
          icon: 'none'
        })
        return
      }
      uni.showLoading({
        title: '正在导出...'
      })
      try {
        const res = await uniCloud.callFunction({
          name: 'outbound-order',
          data: {
            action: 'export_consumption_detail',
            data: {
              workerName,
              workerUsername,
              materialCode: code,
              company
            }
          }
        })
        if (!res || !res.result || res.result.code !== 200) {
          const msg = res && res.result && res.result.message ? String(res.result.message) : '导出失败'
          uni.showToast({
            title: msg,
            icon: 'none'
          })
          return
        }
        const rr = res.result
        let filename = ''
        let base64 = ''
        const dataVal = rr && rr.data != null ? rr.data : null
        if (dataVal != null) {
          if (dataVal.filename != null) {
            filename = String(dataVal.filename)
          }
          if (dataVal.base64 != null) {
            base64 = String(dataVal.base64)
          }
        }
        if (!base64) {
          uni.showToast({
            title: '下载数据为空',
            icon: 'none'
          })
          return
        }
        if (typeof document !== 'undefined') {
          const binary = atob(base64)
          const len = binary.length
          const bytes = new Uint8Array(len)
          for (let i = 0; i < len; i++) {
            bytes[i] = binary.charCodeAt(i)
          }
          const blob = new Blob([bytes], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          })
          const link = document.createElement('a')
          link.href = URL.createObjectURL(blob)
          link.download = filename && filename.length > 0 ? filename : `物料消耗组成明细_${code}_${Date.now()}.xlsx`
          document.body.appendChild(link)
          link.click()
          setTimeout(() => {
            URL.revokeObjectURL(link.href)
            link.remove()
          }, 200)
        } else {
          uni.showToast({
            title: '当前端暂不支持下载，请在H5端使用',
            icon: 'none'
          })
        }
      } catch (e) {
        const msg = e && e.message ? String(e.message) : '导出失败'
        uni.showToast({
          title: msg,
          icon: 'none'
        })
      } finally {
        uni.hideLoading()
      }
    },
    async fetchOutboundMaterials(workerName, workerUsername, company) {
      const name = workerName != null ? String(workerName).trim() : ''
      const username = workerUsername != null ? String(workerUsername).trim() : ''
      const identifiers = []
      if (name.length > 0) {
        identifiers.push(name)
      }
      if (username.length > 0 && username !== name) {
        identifiers.push(username)
      }
      const seenOrderIds = {}
      const recordMap = {}
      const codeSet = {}
      for (let j = 0; j < identifiers.length; j++) {
        const recipient = identifiers[j]
        const payload = {
          status: 'completed',
          page: 1,
          pageSize: 1000
        }
        if (recipient.length > 0) {
          payload.recipient = recipient
        }
        if (company && String(company).length > 0) {
          payload.company = String(company)
        }
        try {
          const res = await uniCloud.callFunction({
            name: 'outbound-order',
            data: {
              action: 'list',
              data: payload
            }
          })
          const list = res && res.result && res.result.code === 200 && res.result.data && Array.isArray(res.result.data.list) ? res.result.data.list : []
          for (let k = 0; k < list.length; k++) {
            const order = list[k]
            const idVal = order && order._id != null ? String(order._id) : (order && order.id != null ? String(order.id) : '')
            if (idVal && seenOrderIds[idVal]) {
              continue
            }
            if (idVal) {
              seenOrderIds[idVal] = true
            }
            const materials = Array.isArray(order && order.materials) ? order.materials : []
            for (let m = 0; m < materials.length; m++) {
              const item = materials[m]
              const code = item && (item.material_code || item.materialCode) != null ? String(item.material_code || item.materialCode).trim() : ''
              const warehouse = item && item.warehouse != null ? String(item.warehouse).trim() : ''
              if (!code || !warehouse) {
                continue
              }
              const nameField = item && (item.material_name || item.materialName) != null ? String(item.material_name || item.materialName) : ''
              const specField = item && item.specification != null ? String(item.specification) : ''
              const unitField = item && item.unit != null ? String(item.unit) : ''
              const rawQty = item && (item.actual_quantity != null ? item.actual_quantity : (item.requested_quantity != null ? item.requested_quantity : (item.approved_quantity != null ? item.approved_quantity : (item.quantity != null ? item.quantity : 0))))
              const qtyNum = Number(rawQty)
              if (!(qtyNum > 0)) {
                continue
              }
              const key = warehouse + '||' + code
              if (!recordMap[key]) {
                recordMap[key] = {
                  warehouse,
                  materialCode: code,
                  materialName: nameField,
                  specification: specField,
                  unit: unitField,
                  totalPicked: 0
                }
              }
              recordMap[key].totalPicked += qtyNum
              codeSet[code] = true
            }
          }
        } catch (e) {
        }
      }
      for (let j = 0; j < identifiers.length; j++) {
        const recipient2 = identifiers[j]
        const payload2 = {
          page: 1,
          pageSize: 1000,
          keyword: '',
          adv_creator: '',
          adv_material: ''
        }
        if (company && String(company).length > 0) {
          payload2.company = String(company)
        }
        try {
          const res2 = await uniCloud.callFunction({
            name: 'borrow-order',
            data: {
              action: 'list',
              data: payload2
            }
          })
          const list2 = res2 && res2.result && res2.result.code === 200 && res2.result.data && Array.isArray(res2.result.data.list) ? res2.result.data.list : []
          for (let k2 = 0; k2 < list2.length; k2++) {
            const order2 = list2[k2]
            const status2 = order2 && order2.status != null ? String(order2.status) : ''
            const writtenOff2 = !!(order2 && order2.written_off)
            const recipientField = order2 && order2.recipient != null ? String(order2.recipient).trim() : ''
            const isCompletedBorrow = status2 === 'completed' || (status2 === 'approved' && writtenOff2)
            if (!isCompletedBorrow) {
              continue
            }
            if (!recipientField || recipientField !== recipient2) {
              continue
            }
            const idVal2 = order2 && order2._id != null ? String(order2._id) : (order2 && order2.id != null ? String(order2.id) : '')
            if (idVal2 && seenOrderIds[idVal2]) {
              continue
            }
            if (idVal2) {
              seenOrderIds[idVal2] = true
            }
            const materials2 = Array.isArray(order2 && order2.materials) ? order2.materials : []
            for (let m2 = 0; m2 < materials2.length; m2++) {
              const item2 = materials2[m2]
              const code2 = item2 && (item2.material_code || item2.materialCode) != null ? String(item2.material_code || item2.materialCode).trim() : ''
              const warehouse2 = item2 && item2.warehouse != null ? String(item2.warehouse).trim() : ''
              if (!code2 || !warehouse2) {
                continue
              }
              const nameField2 = item2 && (item2.material_name || item2.materialName) != null ? String(item2.material_name || item2.materialName) : ''
              const specField2 = item2 && item2.specification != null ? String(item2.specification) : ''
              const unitField2 = item2 && item2.unit != null ? String(item2.unit) : ''
              const rawQty2 = item2 && (item2.actual_quantity != null ? item2.actual_quantity : (item2.requested_quantity != null ? item2.requested_quantity : (item2.approved_quantity != null ? item2.approved_quantity : (item2.quantity != null ? item2.quantity : 0))))
              const qtyNum2 = Number(rawQty2)
              if (!(qtyNum2 > 0)) {
                continue
              }
              const key2 = warehouse2 + '||' + code2
              if (!recordMap[key2]) {
                recordMap[key2] = {
                  warehouse: warehouse2,
                  materialCode: code2,
                  materialName: nameField2,
                  specification: specField2,
                  unit: unitField2,
                  totalPicked: 0
                }
              }
              recordMap[key2].totalPicked += qtyNum2
              codeSet[code2] = true
            }
          }
        } catch (e) {
        }
      }
      const byWarehouse = {}
      Object.keys(recordMap).forEach(key => {
        const row = recordMap[key]
        const wh = row.warehouse
        if (!byWarehouse[wh]) {
          byWarehouse[wh] = []
        }
        byWarehouse[wh].push(row)
      })
      const cards = Object.keys(byWarehouse).map(wh => {
        const materials = byWarehouse[wh].slice().sort((a, b) => {
          const ca = a.materialCode || ''
          const cb = b.materialCode || ''
          if (ca < cb) return -1
          if (ca > cb) return 1
          return 0
        })
        return {
          warehouse: wh,
          materials
        }
      })
      const codes = Object.keys(codeSet)
      return {
        cards,
        codes
      }
    },
    async fetchCompletedQuantity(workerName, workerUsername, materialCode, company, warehouse) {
      const code = materialCode != null ? String(materialCode).trim() : ''
      const wName = workerName != null ? String(workerName).trim() : ''
      const wUser = workerUsername != null ? String(workerUsername).trim() : ''
      if (!code || (!wName && !wUser)) {
        return 0
      }
      try {
        const payload = {
          action: 'getByWorkerAndCode',
          workerName: wName,
          workerUsername: wUser,
          materialCode: code
        }
        if (company && String(company).length > 0) {
          payload.company = String(company)
        }
        const wh = warehouse != null ? String(warehouse).trim() : ''
        if (wh.length > 0) {
          payload.warehouse = wh
        }
        const res = await uniCloud.callFunction({
          name: 'project-materials',
          data: payload
        })
        const list = res && res.result && res.result.code === 200 && Array.isArray(res.result.data) ? res.result.data : []
        let total = 0
        for (let i = 0; i < list.length; i++) {
          const item = list[i]
          const raw = item && (item.completedQuantity != null ? item.completedQuantity : (item.completed_quantity != null ? item.completed_quantity : 0))
          const num = Number(raw)
          if (!isNaN(num)) {
            total += num
          }
        }
        return total
      } catch (e) {
        return 0
      }
    }
  }
}
</script>

<style>
.container {
  background: #ffffff;
  padding: 0;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}
.header {
  padding: 20px 16px 12px;
  align-items: center;
  justify-content: center;
  text-align: center;
}
.page-title {
  font-size: 19px;
  font-weight: 700;
  color: #333333;
}
.summary-row {
  padding: 8px 16px 4px;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  border-bottom: 1px solid #eeeeee;
}
.summary-left {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-bottom: 4px;
}
.summary-right {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-bottom: 4px;
}
.ongoing-config-row {
  padding: 4px 16px 4px;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 6px;
}
.label {
  font-size: 11px;
  color: #666666;
}
.value {
  font-size: 11px;
  color: #333333;
}
.worker-picker {
  min-width: 140px;
  padding: 4px 8px;
  border-radius: 12px;
  background-color: #f5f5f5;
  margin-left: 4px;
}
.ongoing-input {
  width: 80px;
  height: 26px;
  padding: 0 6px;
  margin-left: 4px;
  border-radius: 6px;
  border: 1px solid #cccccc;
  font-size: 11px;
  box-sizing: border-box;
}
.ongoing-save-btn {
  margin-left: 6px;
  padding: 4px 10px;
  border-radius: 6px;
  border: none;
  font-size: 11px;
  background-color: #2f5597;
  color: #ffffff;
}
.picker-text {
  font-size: 11px;
  color: #333333;
}
.content {
  flex: 1;
  padding: 8px 8px 56px;
  box-sizing: border-box;
}
.loading,
.empty {
  padding: 24px 16px;
  align-items: center;
  justify-content: center;
  text-align: center;
}
.loading-text,
.empty-text {
  font-size: 11px;
  color: #999999;
}
.card-list {
  width: 100%;
  height: 100%;
}
.warehouse-card {
  background-color: #fcfce7;
  border-radius: 0;
  border: none;
  margin-bottom: 12px;
  overflow: hidden;
}
.card-header {
  padding: 10px 12px;
  background-color: #ffffff;
  flex-direction: row;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.warehouse-name {
  font-size: 13px;
  font-weight: 600;
  color: #333333;
}
.warehouse-total {
  font-size: 9px;
  color: #666666;
}
.card-table-scroll {
  width: 100%;
}
.card-table {
  min-width: 620px;
  width: 100%;
  border-top: 1px solid #d9d9d9;
  border-left: 1px solid #d9d9d9;
}
.table-header {
  flex-direction: row;
  display: flex;
  background-color: #2f5597;
  border-bottom: 1px solid #d9d9d9;
}
.th {
  padding: 8px 2px;
  font-size: 9px;
  font-weight: 600;
  color: #ffffff;
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
  border-right: 1px solid #d9d9d9;
}
.th-code,
.td-code {
  width: 45px;
}
.th-name,
.td-name {
  width: 70px;
}
.th-spec,
.td-spec {
  width: 60px;
}
.th-unit,
.td-unit {
  width: 30px;
}
.th-qty,
.td-qty {
  width: 60px;
}
.th-qty-ongoing,
.td-qty-ongoing {
  width: 80px;
}
.th-qty-ongoing {
  justify-content: center;
}
.td-qty-ongoing {
  justify-content: flex-start;
  align-items: flex-start;
  flex-direction: column;
}
.th-status,
.td-status {
  width: 80px;
}
.th-export,
.td-export {
  width: 52px;
}
.table-body {
  max-height: 360px;
}
.table-row {
  flex-direction: row;
  display: flex;
  border-bottom: 1px solid #d9d9d9;
}
.td {
  padding: 8px 2px;
  font-size: 9px;
  color: #333333;
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
  border-right: 1px solid #d9d9d9;
}
.td.td-qty-ongoing {
  justify-content: flex-start;
}
.export-link {
  color: #1a73e8;
  text-decoration: underline;
}

.line-ongoing-edit {
  flex-direction: row;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  margin-top: 2px;
}
.line-ongoing-input {
  width: 37px;
  height: 24px;
  padding: 0 4px;
  border-radius: 4px;
  border: 1px solid #cccccc;
  font-size: 9px;
  box-sizing: border-box;
}
.line-ongoing-save-btn {
  margin-left: 4px;
  padding: 2px 6px;
  border-radius: 4px;
  border: none;
  font-size: 9px;
  background-color: #2f5597;
  color: #ffffff;
}

.line-ongoing-value {
  font-size: 9px;
  color: #333333;
  margin-left: 6px;
  margin-right: 2px;
  text-align: left;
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

/* #ifndef H5 */
.preview-modal-overlay {
  align-items: flex-start;
  background-color: #ffffff;
}

.preview-modal {
  margin-top: 70px;
}
/* #endif */

/* #ifdef H5 */
.preview-modal {
  width: 800px;
  max-width: 800px;
  height: 440px;
  max-height: 440px;
  background-color: #ffffff;
  border-radius: 8px;
  padding: 10px 10px 12px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.project-modal-body {
  flex-direction: row;
  display: flex;
  margin-top: 4px;
  flex: 1;
}
/* #endif */

/* #ifndef H5 */
.preview-modal {
  width: 100%;
  max-width: 100%;
  height: 350px;
  max-height: 350px;
  background-color: #ffffff;
  border-radius: 8px;
  padding: 10px 10px 12px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

.project-modal-body {
  flex-direction: column;
  display: flex;
  margin-top: 4px;
  flex: 1;
}
/* #endif */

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

.project-modal {
  flex: 1;
}

.project-modal-summary {
  padding: 4px 0 8px;
}

.project-summary-text,
.project-total-text {
  font-size: 10px;
  color: #333333;
}

.project-modal-left {
  flex: 1;
  padding-right: 0;
  margin-right: 15px;
}

.project-modal-right {
  flex: 1;
  padding-left: 0;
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
  font-size: 12px;
  color: #333333;
}

.direct-input {
  flex: 1;
  border-width: 1px;
  border-color: #d0d0d0;
  border-radius: 4px;
  padding: 4px 6px;
  font-size: 12px;
  border-style: solid;
}

.project-modal-input {
  border-width: 1px;
  border-color: #d0d0d0;
  border-style: solid;
}

.project-selected-header {
  padding: 4px 0 8px;
}

.project-selected-title {
  font-size: 12px;
  font-weight: 500;
  color: #333333;
}

.project-add-btn,
.project-remove-btn {
  font-size: 10px;
  padding: 2px 6px;
  line-height: 1.4;
}

.project-remove-btn {
  background-color: #ff4d4f;
  color: #ffffff;
}

.project-table-scroll {
  height: 250px;
  max-height: 250px;
  border-width: 1px;
  border-color: #e5e5e5;
  border-style: solid;
  border-radius: 4px;
  box-sizing: border-box;
}

/* #ifndef H5 */
.project-modal .project-table-scroll {
  max-height: none;
  flex: 1;
}
/* #endif */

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

.project-table-row {
  flex-direction: row;
  display: flex;
}

.col-check {
  width: 20px;
}

.col-project {
  flex: 3;
}

.col-mat {
  flex: 2;
}

.col-spec {
  flex: 2;
}

.col-qty {
  width: 50px;
}

.col-op {
  width: 55px;
}

.project-name-text {
  font-size: 10px;
  color: #333333;
}

.project-material-text {
  font-size: 10px;
  color: #555555;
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

.project-empty {
  padding: 12px 0;
  text-align: center;
  font-size: 10px;
  color: #999999;
}

.preview-actions {
  padding-top: 8px;
  display: flex;
  flex-direction: row;
}

.preview-actions-left {
  flex: 1;
  display: flex;
  justify-content: flex-end;
  margin-right: 15px;
}

.preview-actions-right {
  flex: 1;
  display: flex;
  justify-content: flex-start;
}

.preview-actions-center {
  flex: 1;
  display: flex;
  justify-content: center;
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
  margin-left: 0;
}

.cancel-btn {
  background-color: #f5f5f5;
  color: #333333;
}

.stock-status {
  font-weight: 600;
}

.stock-status-danger {
  color: #fa8c16;
}

.stock-status-warning {
  color: #ff4d4f;
}

.stock-status-good {
  color: #52c41a;
}

@keyframes stock-blink {
  0% {
    opacity: 1;
  }
  50% {
    opacity: 1;
  }
  100% {
    opacity: 1;
  }
}
</style>
