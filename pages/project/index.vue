<template>
  <view class="container">
    <view class="system-header">
      <view class="title-container">
        <text class="system-title">新建工程管理</text>
        <view class="title-underline"></view>
      </view>
    </view>

    <view class="modules-container">
      <view class="module-row">
        <view
          class="module-item"
          v-if="canCreateWorkOrder"
          @click="handleFunction('create')"
        >
          <view class="module-icon">
            <text class="icon-text">创</text>
          </view>
          <text class="module-text">创建工单</text>
          <view class="module-arrow">></view>
        </view>
        <view
          class="module-item"
          v-if="canExportData"
          @click="handleExportFullList"
        >
          <view class="module-icon">
            <text class="icon-text">导</text>
          </view>
          <text class="module-text">导出数据</text>
          <view class="module-arrow">></view>
        </view>
        <view
          class="module-item"
          v-if="canAdvancedEdit"
          @click="toggleAdvancedEdit"
        >
          <view class="module-icon">
            <text class="icon-text">编</text>
          </view>
          <text class="module-text">
            {{ advancedEditMode ? '退出高级编辑' : '高级编辑' }}
          </text>
          <view class="module-arrow">></view>
        </view>
        <view
          class="module-item"
          v-if="canMockOrder"
          @click="handleCreateMockTimeoutOrders"
        >
          <view class="module-icon">
            <text class="icon-text">模</text>
          </view>
          <text class="module-text">生成模拟工单</text>
          <view class="module-arrow">></view>
        </view>
        <view
          class="module-item"
          v-if="canLegacyWorkOrder"
          @click="goLegacyWorkOrderList"
        >
          <view class="module-icon">
            <text class="icon-text">旧</text>
          </view>
          <text class="module-text">旧版工单</text>
          <view class="module-arrow">></view>
        </view>
      </view>
    </view>

      <view class="content">
        <view class="toolbar">
          <view class="search-container">
            <input
              class="search-input"
              v-model="searchKeyword"
              placeholder="输入关键字搜索工单..."
              @confirm="handleSearch"
              confirm-type="search"
            />
            <view class="search-icon" @click="handleSearch">🔍</view>
          </view>
          <view class="advanced-toggle">
            <button class="edit-btn" @click="toggleAdvancedSearch">
              {{ showAdvancedSearch ? '收起高级搜索' : '高级搜索' }}
            </button>
          </view>
        </view>

        <!-- #ifndef H5 -->
        <view class="tab-row">
          <button :class="['tab-btn', activeTab === 'all' ? 'active' : '']" @click="switchTab('all')">全部</button>
          <button :class="['tab-btn', activeTab === 'not_started' ? 'active' : '']" @click="switchTab('not_started')">
            未施工
          </button>
          <button :class="['tab-btn', activeTab === 'in_progress' ? 'active' : '']" @click="switchTab('in_progress')">
            待稽核
          </button>
          <button :class="['tab-btn', activeTab === 'preparing' ? 'active' : '']" @click="switchTab('preparing')">
            待交图
          </button>
        </view>
        <view class="tab-row tab-row-second">
          <button :class="['tab-btn', activeTab === 'archive_review' ? 'active' : '']" @click="switchTab('archive_review')">
            归档审核
          </button>
          <button :class="['tab-btn', activeTab === 'archived' ? 'active' : '']" @click="switchTab('archived')">
            已归档
          </button>
          <button :class="['tab-btn', activeTab === 'paused' ? 'active' : '']" @click="switchTab('paused')">
            已暂停
          </button>
          <button :class="['tab-btn', activeTab === 'cancelled' ? 'active' : '']" @click="switchTab('cancelled')">
            已取消
          </button>
        </view>
        <!-- #endif -->

        <!-- #ifdef H5 -->
        <view class="tab-row h5-tab-row">
          <button :class="['tab-btn', activeTab === 'all' ? 'active' : '']" @click="switchTab('all')">全部</button>
          <button :class="['tab-btn', activeTab === 'not_started' ? 'active' : '']" @click="switchTab('not_started')">
            未施工
          </button>
          <button :class="['tab-btn', activeTab === 'in_progress' ? 'active' : '']" @click="switchTab('in_progress')">
            待稽核
          </button>
          <button :class="['tab-btn', activeTab === 'preparing' ? 'active' : '']" @click="switchTab('preparing')">
            待交图
          </button>
          <button :class="['tab-btn', activeTab === 'archive_review' ? 'active' : '']" @click="switchTab('archive_review')">
            归档审核
          </button>
          <button :class="['tab-btn', activeTab === 'archived' ? 'active' : '']" @click="switchTab('archived')">
            已归档
          </button>
          <button :class="['tab-btn', activeTab === 'paused' ? 'active' : '']" @click="switchTab('paused')">
            已暂停
          </button>
          <button :class="['tab-btn', activeTab === 'cancelled' ? 'active' : '']" @click="switchTab('cancelled')">
            已取消
          </button>
        </view>
        <!-- #endif -->

        <view v-if="advancedEditMode" class="advanced-edit-ops">
          <button class="edit-op-btn" @click="selectAllVisible">全选</button>
          <button class="edit-op-btn" @click="invertSelection">反选</button>
          <button class="edit-op-btn danger" @click="handleBatchDelete">批量删除工单</button>
          <button class="edit-op-btn" @click="handleBatchExport">批量导出工单明细</button>
        </view>

        <view v-if="showAdvancedSearch" class="advanced-panel">
          <view class="advanced-row">
            <text class="advanced-label">工程名称</text>
            <input class="advanced-input" v-model="advProjectName" placeholder="输入工程名称" />
          </view>
          <view class="advanced-row">
            <text class="advanced-label">归档名称</text>
            <input class="advanced-input" v-model="advArchiveName" placeholder="输入归档名称" />
          </view>
          <view class="advanced-row">
            <text class="advanced-label">创建人员</text>
            <input class="advanced-input" v-model="advCreator" placeholder="输入创建人员" />
          </view>
          <view class="advanced-row">
            <text class="advanced-label">创建时间</text>
            <picker mode="date" @change="onCreateStartChange">
              <view :class="['picker-display', advCreateStart ? 'picker-display-filled' : '']">
                {{ advCreateStart || '开始日期' }}
              </view>
            </picker>
            <text class="advanced-sep">至</text>
            <picker mode="date" @change="onCreateEndChange">
              <view :class="['picker-display', advCreateEnd ? 'picker-display-filled' : '']">
                {{ advCreateEnd || '结束日期' }}
              </view>
            </picker>
          </view>
          <view class="advanced-row">
            <text class="advanced-label">施工人员</text>
            <input class="advanced-input" v-model="advWorkerName" placeholder="输入施工人员" />
          </view>
          <view class="advanced-row">
            <text class="advanced-label">地址信息</text>
            <input class="advanced-input" v-model="advAddressInfo" placeholder="输入地址关键字" />
          </view>
          <view class="advanced-row">
            <text class="advanced-label">施工时间</text>
            <picker mode="date" @change="onWorkStartChange">
              <view :class="['picker-display', advWorkStart ? 'picker-display-filled' : '']">
                {{ advWorkStart || '开始日期' }}
              </view>
            </picker>
            <text class="advanced-sep">至</text>
            <picker mode="date" @change="onWorkEndChange">
              <view :class="['picker-display', advWorkEnd ? 'picker-display-filled' : '']">
                {{ advWorkEnd || '结束日期' }}
              </view>
            </picker>
          </view>
          <view class="advanced-row">
            <text class="advanced-label">工单状态</text>
            <picker mode="selector" :range="statusFilterRange" @change="onStatusSelectChange">
              <view class="picker-display">{{ statusFilterLabel }}</view>
            </picker>
          </view>
          <view class="advanced-row">
            <button class="search-adv-btn" @click="handleAdvancedSearch">按条件搜索</button>
            <button class="clear-adv-btn" @click="handleClearFilters">清空条件</button>
          </view>
        </view>

      <view class="table-container">
        <scroll-view class="table-scroll" scroll-x="true" scroll-y="true">
          <view class="table-inner">
            <view class="table-header">
              <view v-if="advancedEditMode" class="header-cell select-col">选择</view>
              <view class="header-cell col-2">序号</view>
              <view class="header-cell status-col">工单状态</view>
              <view class="header-cell col-3">工程名称</view>
              <view class="header-cell col-alert">超时告警</view>
              <view class="header-cell col-worker">施工人员</view>
              <view class="header-cell col-tester">调试人员</view>
              <view class="header-cell col-debug-info">调试信息</view>
              <view class="header-cell col-create-time">创建时间</view>
            </view>

            <view
              v-for="(order, index) in pagedWorkOrders"
              :key="order.id || index"
              :class="['table-row', activeRowIndex === index ? 'row-active' : '']"
              @click="setActiveRow(index)"
            >
              <view v-if="advancedEditMode" class="table-cell select-col">
                <view
                  class="select-toggle"
                  :class="isOrderSelected(order) ? 'selected' : ''"
                  @click.stop="toggleSelectOrder(order)"
                >
                  {{ isOrderSelected(order) ? '✓' : '' }}
                </view>
              </view>
              <view class="table-cell col-2">
                <text>{{ (currentPage - 1) * pageSize + index + 1 }}</text>
              </view>
              <view class="table-cell status-col">
                <text class="status-tag" :class="getStatusClass(order.status)">
                  {{ getStatusText(order.status, order) }}
                </text>
              </view>
              <view class="table-cell col-3">
                <view class="project-name-cell">
                  <text
                    v-if="order.timeout"
                    class="timeout-icon timeout-icon-error"
                  >
                    !
                  </text>
                  <text
                    v-else-if="order.willTimeoutSoon"
                    class="timeout-icon timeout-icon-warning"
                  >
                    !
                  </text>
                  <text
                    class="order-project-name"
                    @click.stop="goToDetail(order)"
                  >
                    {{ order.projectName }}
                  </text>
                </view>
              </view>
              <view class="table-cell col-alert">
                <text
                  :class="
                    order.timeout
                      ? 'timeout-alarm'
                      : order.willTimeoutSoon
                        ? 'timeout-warning'
                        : 'timeout-normal'
                  "
                >
                  {{
                    order.timeout
                      ? '超时'
                      : order.willTimeoutSoon
                        ? '即将超时'
                        : '正常'
                  }}
                </text>
              </view>
              <view class="table-cell col-worker">
                <text>{{ order.workerName || '-' }}</text>
              </view>
              <view class="table-cell col-tester">
                <text>{{ order.debuggername || '-' }}</text>
              </view>
              <view class="table-cell col-debug-info">
                <text
                  v-if="isDebugged(order.debugStatus)"
                  class="debug-info-link"
                  @click.stop="goToDebugDetail(order)"
                >
                  查看详情
                </text>
                <text
                  v-else
                  class="debug-info-disabled"
                >
                  未调试
                </text>
              </view>
              <view class="table-cell col-create-time">
                <text>{{ formatDateShort(order.createTime) }}</text>
              </view>
            </view>

            <view class="empty-state" v-if="filteredWorkOrders.length === 0">
              <text class="empty-text">
                {{ searchKeyword || hasAdvancedFilters ? '未找到匹配的工单' : '暂无工单数据' }}
              </text>
            </view>
          </view>
        </scroll-view>
      </view>
      <view
        class="pager"
        v-if="filteredWorkOrders && filteredWorkOrders.length"
      >
        <button
          class="pager-btn"
          :disabled="currentPage <= 1"
          @click="goPrevPage"
        >
          上一页
        </button>
        <text class="pager-info">
          第 {{ currentPage }} / {{ totalPages }} 页
        </text>
        <button
          class="pager-btn"
          :disabled="currentPage >= totalPages"
          @click="goNextPage"
        >
          下一页
        </button>
      </view>
    </view>

    <!-- #ifndef MP-WEIXIN -->
    <bottom-nav />
    <!-- #endif -->
  </view>
</template>

<script>
import BottomNav from '../../components/bottom-nav.vue'
import {
  AUTH_DENIED_MESSAGE,
  normalizeDepartmentList,
  getCurrentUserContext,
  canAccessPage,
  canAccessButton,
  showDeniedAndRedirect
} from '../../utils/auth-permission.js'

const PROJECT_INDEX_PENDING_STATUS_KEY = 'project_index_pending_status'

export default {
  components: { BottomNav },
  data() {
    let defaultPageSize = 10
    // #ifdef H5
    defaultPageSize = 20
    // #endif
    return {
      title: '工程管理',
      searchKeyword: '',
      activeTab: 'all',
      activeRowIndex: -1,
      showAdvancedSearch: false,
      advProjectName: '',
      advArchiveName: '',
      advCreator: '',
      advCreateStart: '',
      advCreateEnd: '',
      advWorkerName: '',
      advAddressInfo: '',
      advWorkStart: '',
      advWorkEnd: '',
      advStatus: '',
      statusFilterIndex: 0,
      statusFilterRange: ['全部', '未施工', '待稽核', '待交图', '归档审核', '已归档', '已暂停', '已取消'],
      statusFilterValues: ['', 'not_started', 'in_progress', 'preparing', 'archive_review', 'archived', 'paused', 'cancelled'],
      currentUserUsername: '',
      currentUserRole: '',
      currentUserRoles: [],
      currentUserCompany: '',
      currentUserDepartment: '',
      currentUserDepartments: [],
      authContext: null,
      workOrders: [],
      pageSize: defaultPageSize,
      currentPage: 1,
      advancedEditMode: false,
      selectedOrderIds: []
    }
  },
  onLoad(options) {
    const raw = options && options.status ? String(options.status) : ''
    const status = raw.toLowerCase()
    if (this.isValidStatusTab(status)) {
      this.activeTab = status
    }
    this.applyPendingStatusFromStorage()
    this.initUserAndOrders()
  },
  onShow() {
    this.applyPendingStatusFromStorage()
  },
  async onPullDownRefresh() {
    try {
      await this.initUserAndOrders()
    } catch (e) {
    } finally {
      if (typeof uni !== 'undefined' && uni && typeof uni.stopPullDownRefresh === 'function') {
        uni.stopPullDownRefresh()
      }
    }
  },
  computed: {
    filteredWorkOrders() {
      const keyword = (this.searchKeyword || '').trim().toLowerCase()
      const finalStatus =
        this.advStatus && this.advStatus.length > 0
          ? this.advStatus
          : this.activeTab === 'all'
          ? ''
          : this.activeTab

      const startCreateTs = this.advCreateStart
        ? new Date(this.advCreateStart + ' 00:00:00').getTime()
        : 0
      const endCreateTs = this.advCreateEnd
        ? new Date(this.advCreateEnd + ' 23:59:59').getTime()
        : 0
      const startWorkTs = this.advWorkStart
        ? new Date(this.advWorkStart + ' 00:00:00').getTime()
        : 0
      const endWorkTs = this.advWorkEnd
        ? new Date(this.advWorkEnd + ' 23:59:59').getTime()
        : 0

      return this.workOrders.filter((item) => {
        if (!item) return false
        if (finalStatus && item.status !== finalStatus) return false

        if (keyword) {
          const ji = item.judgeInfo || null
          const judgeRemark = ji && ji.remark ? ji.remark : ''
          const finishRemark =
            item.finishInfo && item.finishInfo.remark ? item.finishInfo.remark : ''
          const addressInfo =
            ji && ji.addressInfo != null ? String(ji.addressInfo) : ''
          const textParts = [
            item.projectName,
            item.archiveName,
            item.creator,
            item.workerName,
            item.content,
            judgeRemark,
            finishRemark,
            addressInfo
          ]
          const text = textParts
            .filter((v) => v != null)
            .map((v) => String(v).toLowerCase())
            .join(' ')
          if (!text.includes(keyword)) return false
        }

        if (this.advProjectName) {
          const v = String(this.advProjectName).trim().toLowerCase()
          if (!String(item.projectName || '').toLowerCase().includes(v)) return false
        }

        if (this.advArchiveName) {
          const v = String(this.advArchiveName).trim().toLowerCase()
          if (!String(item.archiveName || '').toLowerCase().includes(v)) return false
        }

        if (this.advCreator) {
          const v = String(this.advCreator).trim().toLowerCase()
          if (!String(item.creator || '').toLowerCase().includes(v)) return false
        }

        if (startCreateTs && item.createTime < startCreateTs) return false
        if (endCreateTs && item.createTime > endCreateTs) return false

        if (this.advWorkerName) {
          const v = String(this.advWorkerName).trim().toLowerCase()
          if (!String(item.workerName || '').toLowerCase().includes(v)) return false
        }

        if (this.advAddressInfo) {
          const v = String(this.advAddressInfo).trim().toLowerCase()
          const ji = item.judgeInfo || null
          const addr =
            ji && ji.addressInfo != null ? String(ji.addressInfo).toLowerCase() : ''
          if (!addr || !addr.includes(v)) return false
        }

        if (startWorkTs && item.workTime < startWorkTs) return false
        if (endWorkTs && item.workTime > endWorkTs) return false

        return true
      })
    },
    pagedWorkOrders() {
      const list = this.filteredWorkOrders || []
      const size = this.pageSize > 0 ? this.pageSize : 10
      const page = this.currentPage > 0 ? this.currentPage : 1
      const start = (page - 1) * size
      return list.slice(start, start + size)
    },
    totalPages() {
      const list = this.filteredWorkOrders || []
      const size = this.pageSize > 0 ? this.pageSize : 10
      if (!list.length) return 1
      return Math.max(1, Math.ceil(list.length / size))
    },
    hasAdvancedFilters() {
      return (
        !!this.advProjectName ||
        !!this.advArchiveName ||
        !!this.advCreator ||
        !!this.advCreateStart ||
        !!this.advCreateEnd ||
        !!this.advWorkerName ||
        !!this.advAddressInfo ||
        !!this.advWorkStart ||
        !!this.advWorkEnd ||
        this.statusFilterIndex > 0
      )
    },
    statusFilterLabel() {
      const idx = this.statusFilterIndex
      const range = Array.isArray(this.statusFilterRange) ? this.statusFilterRange : []
      if (idx >= 0 && idx < range.length) {
        return range[idx]
      }
      return '全部'
    },
    canCreateWorkOrder() {
      return this.canAccessAction('create')
    },
    canExportData() {
      return this.canAccessAction('export')
    },
    canAdvancedEdit() {
      return this.canAccessAction('advancedEdit')
    },
    canMockOrder() {
      return this.canAccessAction('mock')
    },
    canLegacyWorkOrder() {
      return this.canAccessAction('legacy')
    }
  },
  methods: {
    isValidStatusTab(status) {
      const tabs = [
        'all',
        'not_started',
        'in_progress',
        'preparing',
        'archive_review',
        'archived',
        'paused',
        'cancelled'
      ]
      return !!status && tabs.includes(String(status).toLowerCase())
    },
    applyPendingStatusFromStorage() {
      if (typeof uni === 'undefined' || !uni || typeof uni.getStorageSync !== 'function') {
        return
      }
      const raw = uni.getStorageSync(PROJECT_INDEX_PENDING_STATUS_KEY)
      const status = raw != null ? String(raw).toLowerCase() : ''
      if (!this.isValidStatusTab(status)) {
        if (typeof uni.removeStorageSync === 'function') {
          uni.removeStorageSync(PROJECT_INDEX_PENDING_STATUS_KEY)
        }
        return
      }
      if (this.activeTab !== status) {
        this.activeTab = status
      }
      this.currentPage = 1
      if (typeof uni.removeStorageSync === 'function') {
        uni.removeStorageSync(PROJECT_INDEX_PENDING_STATUS_KEY)
      }
    },
    canAccessAction(actionKey) {
      const ctx = this.authContext || {
        role: this.currentUserRole || '',
        roles: Array.isArray(this.currentUserRoles) ? this.currentUserRoles : [],
        departments: Array.isArray(this.currentUserDepartments) ? this.currentUserDepartments : []
      }
      return canAccessButton('/pages/project/index.vue', actionKey, ctx)
    },
    handleDepartmentDenied() {
      showDeniedAndRedirect('/pages/project/home')
    },
    formatDateShort(ts) {
      if (ts === null || ts === undefined) return '-'
      const n = typeof ts === 'number' ? ts : 0
      if (!n) return '-'
      const d = new Date(n)
      if (isNaN(d.getTime())) return '-'
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
    },
    async initUserAndOrders() {
      try {
        let cur = {}
        if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
          const raw = uni.getStorageSync('current_user')
          cur = raw != null ? raw : {}
        }
        const hasUsername = cur && cur.username != null ? String(cur.username).trim() : ''
        if (!hasUsername && typeof localStorage !== 'undefined') {
          try {
            const s = localStorage.getItem('current_user')
            const parsed = s != null ? JSON.parse(String(s)) : {}
            cur = parsed && typeof parsed === 'object' ? parsed : cur
          } catch (e) {}
        }
        const username = cur && cur.username ? String(cur.username) : ''
        const roleRaw = cur && cur.role ? String(cur.role) : ''
        const r0 = roleRaw.toLowerCase()
        let role = r0
        if (r0 === 'manager' || r0 === 'manger') {
          role = 'manger'
        } else if (r0 === 'developer' || r0 === 'develop' || r0 === 'admin') {
          role = 'developer'
        }
        const rolesRaw = Array.isArray(cur.roles) ? cur.roles : []
        const roles = rolesRaw
          .map((it) => (typeof it === 'string' ? it.toLowerCase() : ''))
          .map((r) => {
            if (r === 'manager' || r === 'manger') return 'manger'
            if (r === 'developer' || r === 'develop' || r === 'admin') return 'developer'
            return r
          })
          .filter((r) => !!r)
        const company = cur && cur.company ? String(cur.company) : ''
        const department = cur && cur.department ? String(cur.department) : ''
        const departments = normalizeDepartmentList(
          cur && cur.departments ? cur.departments : null,
          department
        )
        const ctx = getCurrentUserContext(cur)
        this.currentUserUsername = ctx.username || username
        this.currentUserRole = ctx.role || role
        this.currentUserRoles = Array.isArray(ctx.roles) && ctx.roles.length ? ctx.roles : roles
        this.currentUserCompany = ctx.company || company
        this.currentUserDepartment = ctx.department || department
        this.currentUserDepartments =
          Array.isArray(ctx.departments) && ctx.departments.length ? ctx.departments : departments
        this.authContext = ctx
        if (!canAccessPage('/pages/project/index.vue', ctx)) {
          this.workOrders = []
          this.handleDepartmentDenied()
          return
        }
        await this.loadWorkOrdersFromCloud()
        this.currentPage = 1
      } catch (e) {
        this.workOrders = []
        this.currentPage = 1
      }
    },
    async loadWorkOrdersFromCloud() {
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'list',
            data: {
              company: this.currentUserCompany || '',
              username: this.currentUserUsername || '',
              role: this.currentUserRole || ''
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && Array.isArray(rr.data)) {
          this.workOrders = rr.data
        } else {
          this.workOrders = []
        }
      } catch (e) {
        this.workOrders = []
      }
    },
    async handleCreateMockTimeoutOrders() {
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'createMockTimeoutOrders',
            data: {
              username: this.currentUserUsername || '',
              company: this.currentUserCompany || ''
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '已生成模拟工单',
              icon: 'none'
            })
          }
          await this.loadWorkOrdersFromCloud()
          this.currentPage = 1
        } else {
          const msg = (rr && rr.message) || '生成模拟工单失败'
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: msg,
              icon: 'none'
            })
          }
        }
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '生成模拟工单出错',
            icon: 'none'
          })
        }
      }
    },
    handleFunction(type) {
      switch (type) {
        case 'create':
          if (!this.canCreateWorkOrder) {
            if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
              uni.showToast({
                title: AUTH_DENIED_MESSAGE,
                icon: 'none'
              })
            }
            break
          }
          if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
            uni.navigateTo({ url: '/pages/project/create' })
          }
          break
        default:
          break
      }
    },
    goLegacyWorkOrderList() {
      if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
        uni.navigateTo({ url: '/pages/project/legacy-list' })
      }
    },
    switchTab(tab) {
      if (this.activeTab !== tab) {
        this.activeTab = tab
        this.currentPage = 1
      }
    },
    handleSearch() {
      this.currentPage = 1
    },
    toggleAdvancedSearch() {
      this.showAdvancedSearch = !this.showAdvancedSearch
    },
    handleAdvancedSearch() {
      this.currentPage = 1
    },
    handleClearFilters() {
      this.advProjectName = ''
      this.advArchiveName = ''
      this.advCreator = ''
      this.advCreateStart = ''
      this.advCreateEnd = ''
      this.advWorkerName = ''
      this.advAddressInfo = ''
      this.advWorkStart = ''
      this.advWorkEnd = ''
      this.statusFilterIndex = 0
      this.advStatus = ''
      this.currentPage = 1
    },
    onCreateStartChange(e) {
      this.advCreateStart = e.detail.value
      this.currentPage = 1
    },
    onCreateEndChange(e) {
      this.advCreateEnd = e.detail.value
      this.currentPage = 1
    },
    onWorkStartChange(e) {
      this.advWorkStart = e.detail.value
      this.currentPage = 1
    },
    onWorkEndChange(e) {
      this.advWorkEnd = e.detail.value
      this.currentPage = 1
    },
    onStatusSelectChange(e) {
      const index = Number(e.detail.value || 0)
      this.statusFilterIndex = index
      const values = Array.isArray(this.statusFilterValues) ? this.statusFilterValues : []
      this.advStatus = values[index] || ''
      this.currentPage = 1
    },
    toggleAdvancedEdit() {
      if (!this.canAdvancedEdit) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: AUTH_DENIED_MESSAGE,
            icon: 'none'
          })
        }
        return
      }
      this.advancedEditMode = !this.advancedEditMode
      if (!this.advancedEditMode) {
        this.selectedOrderIds = []
      }
    },
    isOrderSelected(order) {
      if (!order || !order.id) return false
      return this.selectedOrderIds.includes(order.id)
    },
    toggleSelectOrder(order) {
      if (!this.advancedEditMode || !order || !order.id) return
      const id = order.id
      const list = Array.isArray(this.selectedOrderIds) ? this.selectedOrderIds.slice() : []
      const idx = list.indexOf(id)
      if (idx >= 0) {
        list.splice(idx, 1)
      } else {
        list.push(id)
      }
      this.selectedOrderIds = list
    },
    selectAllVisible() {
      const ids = (this.pagedWorkOrders || [])
        .map((o) => (o && o.id ? String(o.id) : ''))
        .filter((v) => !!v)
      this.selectedOrderIds = ids
    },
    invertSelection() {
      const ids = (this.pagedWorkOrders || [])
        .map((o) => (o && o.id ? String(o.id) : ''))
        .filter((v) => !!v)
      if (!ids.length) return
      const current = Array.isArray(this.selectedOrderIds) ? this.selectedOrderIds : []
      const next = ids.filter((id) => !current.includes(id))
      this.selectedOrderIds = next
    },
    handleBatchDelete() {
      const ids = Array.isArray(this.selectedOrderIds) ? this.selectedOrderIds.slice() : []
      if (!ids.length) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请先选择要操作的工单',
            icon: 'none'
          })
        }
        return
      }
      const doDelete = async () => {
        try {
          const resp = await uniCloud.callFunction({
            name: 'work-order',
            data: {
              action: 'batchDelete',
              data: {
                ids,
                operatorUsername: this.currentUserUsername || '',
                company: this.currentUserCompany || ''
              }
            }
          })
          const rr = resp && resp.result ? resp.result : null
          if (rr && rr.code === 200) {
            if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
              uni.showToast({
                title: '批量删除成功',
                icon: 'success'
              })
            }
            this.selectedOrderIds = []
            await this.loadWorkOrdersFromCloud()
          } else {
            const msg = (rr && rr.message) || '批量删除失败'
            if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
              uni.showToast({
                title: msg,
                icon: 'none'
              })
            }
          }
        } catch (e) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '批量删除失败',
              icon: 'none'
            })
          }
        }
      }
      if (typeof uni !== 'undefined' && uni && typeof uni.showModal === 'function') {
        uni.showModal({
          title: '确认删除',
          content: `确定删除选中的 ${ids.length} 个工单吗？删除后不可恢复`,
          confirmColor: '#e74c3c',
          success: (res) => {
            if (res && res.confirm) {
              doDelete()
            }
          }
        })
      } else {
        doDelete()
      }
    },
    async handleBatchExport() {
      const ids = Array.isArray(this.selectedOrderIds) ? this.selectedOrderIds.slice() : []
      if (!ids.length) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请先选择要导出的工单',
            icon: 'none'
          })
        }
        return
      }
      if (typeof uni !== 'undefined' && uni && typeof uni.showLoading === 'function') {
        uni.showLoading({
          title: '正在导出...'
        })
      }
      const details = []
      for (let i = 0; i < ids.length; i++) {
        const id = ids[i]
        try {
          const resp = await uniCloud.callFunction({
            name: 'work-order',
            data: {
              action: 'detail',
              data: { id }
            }
          })
          const rr = resp && resp.result ? resp.result : null
          if (rr && rr.code === 200 && rr.data) {
            details.push(rr.data)
          }
        } catch (e) {}
      }
      if (typeof uni !== 'undefined' && uni && typeof uni.hideLoading === 'function') {
        uni.hideLoading()
      }
      if (!details.length) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '未获取到任何工单详情',
            icon: 'none'
          })
        }
        return
      }
      const csv = this.buildWorkOrderCsv(details)
      const filename = '工单明细_' + this.formatDateForFilename(Date.now()) + '.csv'
      this.downloadCsv(csv, filename)
    },
    handleExportFullList() {
      const list = Array.isArray(this.filteredWorkOrders) ? this.filteredWorkOrders : []
      if (!list.length) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '当前列表没有可导出数据',
            icon: 'none'
          })
        }
        return
      }
      if (typeof uni !== 'undefined' && uni && typeof uni.showLoading === 'function') {
        uni.showLoading({
          title: '正在导出...'
        })
      }
      try {
        const html = this.buildFullListExcelHtml(list)
        const filename = '导出工单列表信息_' + this.formatDateTimeForFilename(Date.now()) + '.xls'
        this.downloadExcelHtml(html, filename)
      } finally {
        if (typeof uni !== 'undefined' && uni && typeof uni.hideLoading === 'function') {
          uni.hideLoading()
        }
      }
    },
    buildFullListExcelHtml(list) {
      const headers = [
        '序号',
        '工单状态',
        '工程名称',
        '超时告警',
        '创建人员',
        '创建时间',
        '施工人员',
        '开工时间',
        '稽核完成时间',
        '归档时间',
        '调试人员',
        '调试时间'
      ]
      const escapeHtml = (val) => {
        const v = val == null ? '' : String(val)
        return v
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;')
      }
      const formatTime = (ts) => {
        const n = typeof ts === 'number' ? ts : 0
        if (!n) return ''
        const d = new Date(n)
        if (isNaN(d.getTime())) return ''
        const y = d.getFullYear()
        const m = String(d.getMonth() + 1).padStart(2, '0')
        const day = String(d.getDate()).padStart(2, '0')
        return `${y}-${m}-${day}`
      }
      const colWidths = ['3cm', '3cm', '9cm', '3cm', '3cm', '3cm', '3cm', '3cm', '3cm', '3cm', '3cm', '3cm']
      const colsHtml = colWidths.map((w) => `<col style="width:${w};">`).join('')
      const thStyle = 'background:#245bb8;color:#ffffff;font-weight:700;text-align:center;vertical-align:middle;border:0.5px solid #5d83c7;padding:6px 4px;height:30px;white-space:nowrap;'
      const tdStyle = 'text-align:center;vertical-align:middle;border:0.5px solid #5d83c7;padding:4px;height:26px;white-space:nowrap;'
      const tableStyle = 'border-collapse:collapse;table-layout:fixed;font-size:12px;color:#000000;font-family:Microsoft YaHei,SimSun,sans-serif;border:0.5px solid #5d83c7;'
      const headHtml = headers.map((h) => `<th style="${thStyle}">${escapeHtml(h)}</th>`).join('')
      const rowHtml = (list || [])
        .map((item, index) => {
          if (!item) return ''
          const startInfo = item.startInfo || null
          const judgeInfo = item.judgeInfo || null
          const timeoutText = item.timeout ? '超时' : item.willTimeoutSoon ? '即将超时' : '正常'
          const cells = [
            index + 1,
            this.getStatusText(item.status || '', item),
            item.projectName || '',
            timeoutText,
            item.creator || item.creatorUsername || '',
            formatTime(item.createTime),
            item.workerName || '',
            formatTime((startInfo && startInfo.time) || item.workTime),
            formatTime(judgeInfo && judgeInfo.time),
            formatTime(item.archiveTime),
            item.debuggername || '',
            formatTime(item.testTime)
          ]
          return `<tr>${cells.map((c, cellIndex) => {
            const cellStyle = cellIndex === 2 ? tdStyle + 'text-align:left;' : tdStyle
            return `<td style="${cellStyle}">${escapeHtml(c)}</td>`
          }).join('')}</tr>`
        })
        .join('')
      return (
        '<html><head><meta charset="utf-8"></head><body style="margin:0;padding:8px;background:#ffffff;">' +
        `<table border="1" cellspacing="0" cellpadding="0" style="${tableStyle}">` +
        `<colgroup>${colsHtml}</colgroup><thead><tr>${headHtml}</tr></thead><tbody>${rowHtml}</tbody></table>` +
        '</body></html>'
      )
    },
    buildFullListCsv(list) {
      const rows = []
      const head = [
        '序号',
        '工单状态',
        '工程名称',
        '超时告警',
        '创建人员',
        '创建时间',
        '施工人员',
        '开工时间',
        '稽核完成时间',
        '归档时间',
        '调试人员',
        '调试时间'
      ]
      rows.push(head.join(','))
      const safe = (val) => {
        const v = val == null ? '' : String(val)
        if (v.includes('"') || v.includes(',') || v.includes('\n') || v.includes('\r')) {
          return '"' + v.replace(/"/g, '""') + '"'
        }
        return v
      }
      const formatTime = (ts) => {
        const n = typeof ts === 'number' ? ts : 0
        if (!n) return ''
        const d = new Date(n)
        if (isNaN(d.getTime())) return ''
        const y = d.getFullYear()
        const m = String(d.getMonth() + 1).padStart(2, '0')
        const day = String(d.getDate()).padStart(2, '0')
        return `${y}-${m}-${day}`
      }
      ;(list || []).forEach((item, index) => {
        if (!item) return
        const startInfo = item.startInfo || null
        const judgeInfo = item.judgeInfo || null
        const timeoutText = item.timeout ? '超时' : item.willTimeoutSoon ? '即将超时' : '正常'
        const row = [
          safe(index + 1),
          safe(this.getStatusText(item.status || '', item)),
          safe(item.projectName || ''),
          safe(timeoutText),
          safe(item.creator || item.creatorUsername || ''),
          safe(formatTime(item.createTime)),
          safe(item.workerName || ''),
          safe(formatTime((startInfo && startInfo.time) || item.workTime)),
          safe(formatTime(judgeInfo && judgeInfo.time)),
          safe(formatTime(item.archiveTime)),
          safe(item.debuggername || ''),
          safe(formatTime(item.testTime))
        ]
        rows.push(row.join(','))
      })
      return rows.join('\r\n')
    },
    buildWorkOrderCsv(list) {
      const rows = []
      const head = [
        '序号',
        '工程编号',
        '工程名称',
        '工单状态',
        '创建人',
        '创建时间',
        '施工人员',
        '调试人员',
        '开工时间',
        '稽核时间',
        '完工时间',
        '归档时间',
        '工程内容',
        '开工说明',
        '稽核意见',
        '完工说明'
      ]
      rows.push(head.join(','))
      const safe = (val) => {
        const v = val == null ? '' : String(val)
        if (v.includes('"') || v.includes(',') || v.includes('\n') || v.includes('\r')) {
          return '"' + v.replace(/"/g, '""') + '"'
        }
        return v
      }
      const formatTime = (ts) => {
        const n = typeof ts === 'number' ? ts : 0
        if (!n) return ''
        const d = new Date(n)
        const y = d.getFullYear()
        const m = String(d.getMonth() + 1).padStart(2, '0')
        const day = String(d.getDate()).padStart(2, '0')
        const h = String(d.getHours()).padStart(2, '0')
        const mm = String(d.getMinutes()).padStart(2, '0')
        const s = String(d.getSeconds()).padStart(2, '0')
        return `${y}-${m}-${day} ${h}:${mm}:${s}`
      }
      ;(list || []).forEach((item, index) => {
        if (!item) return
        const startInfo = item.startInfo || null
        const judgeInfo = item.judgeInfo || null
        const finishInfo = item.finishInfo || null
        const row = [
          safe(index + 1),
          safe(item.projectId || ''),
          safe(item.projectName || ''),
          safe(this.getStatusText(item.status || '', item)),
          safe(item.creator || item.creatorUsername || ''),
          safe(formatTime(item.createTime)),
          safe(item.workerName || ''),
          safe(item.debuggername || ''),
          safe(formatTime(startInfo && startInfo.time)),
          safe(formatTime(judgeInfo && judgeInfo.time)),
          safe(formatTime(finishInfo && finishInfo.time)),
          safe(formatTime(item.archiveTime)),
          safe(item.content || ''),
          safe(startInfo && startInfo.remark),
          safe(judgeInfo && judgeInfo.remark),
          safe(finishInfo && finishInfo.remark)
        ]
        rows.push(row.join(','))
      })
      return rows.join('\r\n')
    },
    formatDateForFilename(ts) {
      const n = typeof ts === 'number' ? ts : 0
      if (!n) return ''
      const d = new Date(n)
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}${m}${day}`
    },
    formatDateTimeForFilename(ts) {
      const n = typeof ts === 'number' ? ts : 0
      if (!n) return ''
      const d = new Date(n)
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      const h = String(d.getHours()).padStart(2, '0')
      const mm = String(d.getMinutes()).padStart(2, '0')
      const s = String(d.getSeconds()).padStart(2, '0')
      return `${y}${m}${day}${h}${mm}${s}`
    },
    isAppPlusEnv() {
      return typeof plus !== 'undefined' && !!plus && !!plus.io && !!plus.runtime
    },
    saveTextToAppFile(content, filename) {
      return new Promise((resolve, reject) => {
        if (!this.isAppPlusEnv()) {
          reject(new Error('not_app_plus'))
          return
        }
        const safeName = filename && String(filename).trim() ? String(filename).trim() : ('work-orders-' + Date.now() + '.txt')
        plus.io.resolveLocalFileSystemURL(
          '_doc/',
          (rootEntry) => {
            rootEntry.getDirectory(
              'export',
              { create: true },
              (dirEntry) => {
                dirEntry.getFile(
                  safeName,
                  { create: true },
                  (fileEntry) => {
                    fileEntry.createWriter(
                      (writer) => {
                        writer.onwrite = () => {
                          const localPath = typeof fileEntry.toLocalURL === 'function'
                            ? fileEntry.toLocalURL()
                            : fileEntry.fullPath
                          resolve(localPath)
                        }
                        writer.onerror = (err) => {
                          reject(err || new Error('write_failed'))
                        }
                        writer.write(content)
                      },
                      (err) => reject(err || new Error('create_writer_failed'))
                    )
                  },
                  (err) => reject(err || new Error('get_file_failed'))
                )
              },
              (err) => reject(err || new Error('get_dir_failed'))
            )
          },
          (err) => reject(err || new Error('resolve_root_failed'))
        )
      })
    },
    async downloadAppFile(content, filename) {
      try {
        const localPath = await this.saveTextToAppFile(content, filename)
        if (this.isAppPlusEnv() && typeof plus.runtime.openFile === 'function') {
          plus.runtime.openFile(
            localPath,
            () => {},
            () => {
              if (typeof uni !== 'undefined' && uni && typeof uni.showModal === 'function') {
                uni.showModal({
                  title: '导出成功',
                  content: '文件已保存：' + localPath,
                  showCancel: false
                })
              }
            }
          )
        } else if (typeof uni !== 'undefined' && uni && typeof uni.showModal === 'function') {
          uni.showModal({
            title: '导出成功',
            content: '文件已保存：' + localPath,
            showCancel: false
          })
        }
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '导出失败',
            icon: 'none'
          })
        }
      }
    },
    downloadCsv(csvContent, filename) {
      const hasWindow = typeof window !== 'undefined'
      const hasDocument = typeof document !== 'undefined'
      if (!hasWindow || !hasDocument) {
        if (this.isAppPlusEnv()) {
          this.downloadAppFile(csvContent, filename || 'work-orders.csv')
          return
        }
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '当前端暂不支持导出',
            icon: 'none'
          })
        }
        return
      }
      try {
        const blob = new Blob([csvContent], {
          type: 'text/csv;charset=utf-8;'
        })
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = filename || 'work-orders.csv'
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        window.URL.revokeObjectURL(url)
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '导出失败',
            icon: 'none'
          })
        }
      }
    },
    downloadExcelHtml(htmlContent, filename) {
      const hasWindow = typeof window !== 'undefined'
      const hasDocument = typeof document !== 'undefined'
      if (!hasWindow || !hasDocument) {
        if (this.isAppPlusEnv()) {
          this.downloadAppFile(htmlContent, filename || 'work-orders.xls')
          return
        }
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '当前端暂不支持导出',
            icon: 'none'
          })
        }
        return
      }
      try {
        const blob = new Blob([htmlContent], {
          type: 'application/vnd.ms-excel;charset=utf-8;'
        })
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = filename || 'work-orders.xls'
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        window.URL.revokeObjectURL(url)
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '导出失败',
            icon: 'none'
          })
        }
      }
    },
    getStatusText(status, order) {
      const d = order || null
      if (d && (d.skipWork || d.workerName === '无需施工')) {
        return '无需施工'
      }
      const map = {
        not_started: '未施工',
        in_progress: '待稽核',
        preparing: '待交图',
        archive_review: '归档审核',
        archived: '已归档',
        paused: '已暂停',
        cancelled: '已取消'
      }
      return map[status] || status
    },
    getStatusClass(status) {
      const map = {
        not_started: 'status-not-started',
        in_progress: 'status-in-progress',
        preparing: 'status-preparing',
        archive_review: 'status-preparing',
        archived: 'status-archived',
        paused: 'status-paused',
        cancelled: 'status-cancelled'
      }
      return map[status] || ''
    },
    setActiveRow(index) {
      this.activeRowIndex = this.activeRowIndex === index ? -1 : index
    },
    clearActiveRow() {
      this.activeRowIndex = -1
    },
    goPrevPage() {
      if (this.currentPage > 1) {
        this.currentPage -= 1
        this.clearActiveRow()
      }
    },
    goNextPage() {
      if (this.currentPage < this.totalPages) {
        this.currentPage += 1
        this.clearActiveRow()
      }
    },
    isDebugged(status) {
      const s = String(status || '').toLowerCase()
      return s === 'debugged'
    },
    goToDebugDetail(order) {
      if (!order || !order.id) {
        return
      }
      const id = encodeURIComponent(order.id)
      if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
        uni.navigateTo({
          url: '/pages/project/debug-detail?id=' + id
        })
      }
    },
    goToDetail(order) {
      if (!order || !order.id) {
        return
      }
      const id = encodeURIComponent(order.id)
      const usernameRaw = this.currentUserUsername != null ? String(this.currentUserUsername).trim() : ''
      const usernameQuery = usernameRaw ? '&username=' + encodeURIComponent(usernameRaw) : ''
      if (usernameRaw && typeof uni !== 'undefined' && uni && typeof uni.setStorageSync === 'function') {
        uni.setStorageSync('project_detail_request_username', usernameRaw)
      }
      if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
        if (this.currentUserRole === 'debugger') {
          uni.navigateTo({
            url: '/pages/project/debug-detail?id=' + id
          })
        } else {
          uni.navigateTo({
            url: '/pages/project/detail?id=' + id + usernameQuery
          })
        }
      }
    }
  }
}
</script>

<style>
  .container {
    background-color: #ffffff;
    padding: 0 20px 20px;
    display: flex;
    flex-direction: column;
    align-items: center;
    box-sizing: border-box;
  }

  /* #ifdef H5 */
  .container {
    width: 100%;
    max-width: 100%;
    margin: 0 auto;
  }
  /* #endif */

  .system-header {
    background-color: #ffffff;
    padding: 12px 0 16px;
    border-bottom: 2px solid #e9ecef;
    position: relative;
    overflow: hidden;
    width: 100%;
  }

  .title-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    position: relative;
    z-index: 2;
  }

  .system-title {
    font-size: 26px;
    font-weight: 700;
    color: #2c3e50;
    margin-bottom: 4px;
    text-align: center;
    letter-spacing: 1px;
  }

  .title-underline {
    width: 170px;
    height: 4px;
    background: linear-gradient(90deg, #4e73df, #00b4d8);
    border-radius: 2px;
  }

  .modules-container {
    width: 100%;
    padding: 0 20px 0;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    background-color: #ffffff;
  }

  .module-row {
    display: flex;
    flex-wrap: nowrap;
    justify-content: center;
  }

  .modules-container .module-item {
    flex: 1 1 25%;
    max-width: none;
    margin: 0 6px 2px;
  }

  .module-item {
    width: 100%;
    min-height: 96px;
    padding: 10px 6px 4px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    position: relative;
    transition: all 0.3s ease;
    box-sizing: border-box;
    flex-shrink: 0;
  }

  .module-item:active {
    transform: scale(0.95);
  }

  .module-icon {
    width: 46px;
    height: 46px;
    background: linear-gradient(135deg, #4a90e2, #357abd);
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 6px;
    box-shadow: 0 6px 10px rgba(74, 144, 226, 0.4);
  }

  .icon-text {
    font-size: 13px;
    color: #ffffff;
    font-weight: bold;
  }

  .module-text {
    font-size: 12px;
    color: #333333;
    font-weight: normal;
    text-align: center;
    margin-bottom: 0;
    line-height: 1.2;
  }

  .module-arrow {
    display: none;
  }

  .content {
    padding: 4rpx 10rpx 90rpx;
    margin-top: 0;
    width: 100%;
  }

  .toolbar {
    display: flex;
    flex-direction: row;
    align-items: center;
    margin-bottom: 10px;
  }

  .search-container {
    flex: 1;
    display: flex;
    flex-direction: row;
    align-items: center;
    border: 1px solid #e0e0e0;
    border-radius: 4px;
    padding: 0 6px;
    background-color: #ffffff;
  }

  .search-input {
    flex: 1;
    height: 32px;
    font-size: 14px;
    padding: 0 4px;
  }

  .search-icon {
    width: 28px;
    height: 28px;
    text-align: center;
    line-height: 28px;
    font-size: 16px;
  }

  .tab-row {
    display: flex;
    justify-content: center;
    width: 330px;
    margin: 0 auto 10px;
  }

  .tab-row-second {
    margin-top: -4px;
  }

  .tab-btn {
    flex: 1;
    margin: 0 2px;
    padding: 0 4px;
    height: 28px;
    line-height: 28px;
    border-radius: 16px;
    border: 1px solid #ddd;
    background-color: #f5f5f5;
    font-size: 9px;
    color: #333;
  }

  .tab-btn.active {
    background-color: #4a90e2;
    color: #fff;
    border-color: #4a90e2;
    font-weight: 700;
  }

  /* #ifdef H5 */
  .toolbar {
    width: 100%;
    max-width: 982px;
    margin: 0 auto 10px;
  }

  .h5-tab-row {
    display: flex;
    flex-wrap: nowrap;
    justify-content: space-between;
    width: 100%;
    max-width: 982px;
    margin: 0 auto 10px;
  }

  .h5-tab-row .tab-btn {
    flex: 1;
    min-width: 0;
    margin: 0 4px;
    height: 32px;
    line-height: 32px;
    font-size: 14px;
    letter-spacing: 1px;
    font-weight: 400;
  }
  /* #endif */

  .advanced-toggle {
    margin-left: 8px;
  }

  .edit-btn {
    min-width: 90px;
    padding: 0 12px;
    border: 1px solid #ddd;
    background-color: #f5f5f5;
    font-size: 12px;
    height: 32px;
    border-radius: 4px;
    color: #333;
    text-align: center;
  }

  .advanced-edit-ops {
    display: flex;
    flex-wrap: wrap;
    margin-bottom: 10px;
  }

  .edit-op-btn {
    padding: 6px 10px;
    margin-right: 8px;
    margin-bottom: 6px;
    font-size: 12px;
    border-radius: 4px;
    border: 1px solid #ddd;
    background-color: #f8f9fa;
    color: #333;
  }

  .edit-op-btn.danger {
    border-color: #e74c3c;
    color: #e74c3c;
  }

  .advanced-panel {
    background-color: #f8f9fa;
    padding: 15px;
    border-radius: 8px;
    margin-bottom: 15px;
  }

  .advanced-row {
    display: flex;
    align-items: center;
    margin-bottom: 10px;
  }

  .advanced-label {
    width: 80px;
    font-size: 14px;
    color: #333;
  }

  .advanced-input {
    flex: 1;
    height: 32px;
    padding: 0 10px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 14px;
  }

  .picker-display {
    height: 32px;
    line-height: 32px;
    padding: 0 10px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 14px;
    background-color: #fff;
    min-width: 100px;
  }

  /* #ifdef APP-PLUS */
  .picker-display {
    min-width: 66px;
  }
  /* #endif */

  .picker-display-filled {
    font-size: 10px;
  }

  .advanced-sep {
    margin: 0 10px;
    color: #666;
  }

  .search-adv-btn,
  .clear-adv-btn {
    padding: 6px 15px;
    border: none;
    border-radius: 4px;
    font-size: 14px;
    margin-right: 10px;
  }

  .search-adv-btn {
    background-color: #4e73df;
    color: white;
  }

  .clear-adv-btn {
    background-color: #f1f3f4;
    color: #5f6368;
  }

  /* #ifndef H5 */
  .table-container {
    width: 350px;
    max-width: 100%;
    margin: 0 auto 20px;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    overflow: hidden;
  }
  /* #endif */

  /* #ifdef H5 */
  .table-container {
    width: 100%;
    max-width: 1500px;
    margin: 0 auto 20px;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    overflow: hidden;
    box-sizing: border-box;
  }
  /* #endif */

  /* #ifdef H5 */
  .tab-row {
    width: 100%;
    max-width: 982px;
    margin: 0 auto 10px;
  }
  /* #endif */

  .table-header {
    display: flex;
  }

  .header-cell {
    padding: 0 8px;
    text-align: center;
    font-weight: bold;
    font-size: 12px;
    background-color: #f5f5f5;
    border-right: 1px solid #e0e0e0;
    border-bottom: 1px solid #e0e0e0;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .header-cell:last-child {
    border-right: none;
  }

  /* #ifdef H5 */
  .header-cell {
    font-size: 15px;
  }
  /* #endif */

  .select-col {
    width: 32px;
    flex: 0 0 32px;
  }

  .col-2 {
    width: 30px;
    flex: 0 0 30px;
  }

  .action-col {
    width: 60px;
    flex: 0 0 60px;
  }

  .col-3 {
    width: 244px;
    flex: 0 0 244px;
  }

  .col-worker {
    width: 60px;
    flex: 0 0 60px;
  }

  .col-tester {
    width: 50px;
    flex: 0 0 50px;
  }

  .col-debug-info {
    width: 60px;
    flex: 0 0 60px;
  }

  .col-alert {
    flex: 1;
    min-width: 57px;
  }

  .col-create-time {
    width: 90px;
    flex: 0 0 90px;
  }

  .status-col {
    width: 50px;
    flex: 0 0 50px;
  }

  /* #ifdef H5 */
  .col-3 {
    width: 266px;
    flex: 0 0 266px;
  }

  @media screen and (min-width: 768px) {
    .col-3 {
      width: 811px;
      flex: 0 0 811px;
    }
  }

  .select-col {
    width: 54px;
    flex: 0 0 54px;
  }

  .col-2 {
    width: 52px;
    flex: 0 0 52px;
  }

  .action-col {
    width: 82px;
    flex: 0 0 82px;
  }

  .col-worker {
    width: 82px;
    flex: 0 0 82px;
  }

  .col-tester {
    width: 72px;
    flex: 0 0 72px;
  }

  .col-debug-info {
    width: 82px;
    flex: 0 0 82px;
  }

  .col-alert {
    min-width: 79px;
  }

  .col-create-time {
    width: 112px;
    flex: 0 0 112px;
  }

  .status-col {
    width: 72px;
    flex: 0 0 72px;
  }
  /* #endif */

  .table-scroll {
    width: 100%;
  }

  .table-inner {
    width: 560px;
    min-width: 560px;
  }

  /* #ifdef H5 */
  .table-inner {
    width: 682px;
    min-width: 682px;
  }
  /* #endif */

  .table-content {
    max-height: 600rpx;
  }

  .pager {
    margin-top: 12px;
    width: 100%;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
  }

  .pager-btn {
    min-width: 80px;
    height: 30px;
    line-height: 30px;
    margin: 0 8px;
    padding: 0 12px;
    border-radius: 4px;
    border: 1px solid #4e73df;
    background-color: #4e73df;
    color: #ffffff;
    font-size: 14px;
  }

  .pager-btn[disabled] {
    border-color: #cccccc;
    background-color: #eaeaea;
    color: #999999;
  }

  .pager-info {
    font-size: 14px;
    color: #333333;
  }

  .table-row {
    display: flex;
  }

  .table-cell {
    padding: 0 8px;
    font-size: 11px;
    border-right: 1px solid #f0f0f0;
    border-bottom: 1px solid #f0f0f0;
    display: flex;
    justify-content: center;
    align-items: center;
    word-break: break-all;
    min-height: 35px;
    position: relative;
  }

  /* #ifdef H5 */
  .table-cell {
    font-size: 13px;
  }
  /* #endif */

  .index-cell {
    position: relative;
  }

  .warning-corner {
    position: absolute;
    top: 0;
    right: 0;
    width: 14px;
    height: 14px;
    overflow: hidden;
  }

  .warning-corner-text {
    position: absolute;
    top: 0;
    right: 2px;
    font-size: 10px;
    color: #ff3b30;
  }

  .debug-info-link {
    color: #007bff;
  }

  .debug-info-disabled {
    color: #616161;
  }

  .select-toggle {
    width: 18px;
    height: 18px;
    border-radius: 3px;
    border: 1px solid #ccc;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    color: #4e73df;
    box-sizing: border-box;
  }

  .select-toggle.selected {
    background-color: #4e73df;
    color: #fff;
    border-color: #4e73df;
  }

  .row-active .table-cell {
    background-color: #f0f8ff;
  }

  .table-cell.col-3 {
    justify-content: flex-start;
  }

  .project-name-cell {
    display: flex;
    flex-direction: row;
    align-items: center;
  }

  .timeout-icon {
    font-size: 18px;
    font-weight: 900;
    margin-right: 4px;
  }

  .timeout-icon-error {
    color: #ff3b30;
  }

  .timeout-icon-warning {
    color: #ffc107;
  }

  .timeout-inline-flag {
    position: relative;
    width: 18px;
    height: 18px;
    margin-right: 2px;
  }

  .timeout-icon-img {
    width: 20px;
    height: 20px;
    margin-right: 2px;
  }

  .timeout-inline-flag-error {
    /* 复用同样的尺寸和间距 */
  }

  .timeout-inline-flag-circle {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 18px;
    height: 18px;
    border-radius: 50%;
    border: 2px solid #ff3b30;
  }

  .timeout-inline-flag-error-text {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    font-size: 12px;
    font-weight: 900;
    color: #ff3b30;
  }

  .timeout-inline-flag-triangle {
    position: absolute;
    bottom: 0;
    left: 50%;
    transform: translateX(-50%);
    width: 0;
    height: 0;
    border-left-width: 10px;
    border-left-style: solid;
    border-left-color: transparent;
    border-right-width: 10px;
    border-right-style: solid;
    border-right-color: transparent;
    border-bottom-width: 18px;
    border-bottom-style: solid;
    border-bottom-color: #ffc107;
  }

  .timeout-inline-flag-triangle-inner {
    position: absolute;
    bottom: 2px;
    left: 50%;
    transform: translateX(-50%);
    width: 0;
    height: 0;
    border-left-width: 8px;
    border-left-style: solid;
    border-left-color: transparent;
    border-right-width: 8px;
    border-right-style: solid;
    border-right-color: transparent;
    border-bottom-width: 14px;
    border-bottom-style: solid;
    border-bottom-color: #ffe8a1;
  }

  .timeout-inline-flag-text {
    position: absolute;
    top: 4px;
    left: 50%;
    transform: translateX(-50%);
    font-size: 12px;
    font-weight: 900;
    color: #000000;
  }

  .table-cell.col-create-time {
    min-width: 90px;
  }

  .order-project-name {
    max-width: 100%;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
    word-break: break-all;
    white-space: normal;
    color: #007bff;
  }

  .status-tag {
    padding: 0;
    border-radius: 0;
    font-size: 11px;
    color: #333;
    text-align: center;
    background-color: transparent;
    letter-spacing: 1px;
  }

  .status-not-started {
    color: #ff3b30;
  }

  .status-in-progress {
    color: #ff9500;
  }

  .status-preparing {
    color: #007bff;
  }

  .status-archived {
    color: #28a745;
  }

  .status-paused {
    color: #8e44ad;
  }

  .status-cancelled {
    color: #000000;
  }

  .timeout-alarm {
    color: #ff3b30;
    font-weight: 700;
    letter-spacing: 2px;
  }

  .timeout-warning {
    color: #ffc107;
    font-weight: 700;
    letter-spacing: 2px;
  }

  .timeout-normal {
    color: #333333;
    letter-spacing: 2px;
  }

  .empty-state {
    padding: 40px;
    text-align: center;
  }

  .empty-text {
    color: #6c757d;
    font-size: 16px;
  }

  .action-link {
    font-size: 12px;
    color: #007bff;
    text-decoration: underline;
  }
</style>
