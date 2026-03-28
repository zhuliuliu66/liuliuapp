<template>
  <view class="container">
    <view class="system-header">
      <view class="title-container">
        <text class="system-title">验收管理</text>
        <view class="title-underline"></view>
      </view>
    </view>

    <view v-if="showTopFunctionButtons" class="modules-container">
      <view class="module-row">
        <view
          class="module-item"
          v-if="canImportAcceptance"
          @click="openImportAcceptance"
        >
          <view class="module-icon">
            <text class="icon-text">导</text>
          </view>
          <text class="module-text">
            导入验收单
          </text>
          <view class="module-arrow">></view>
        </view>
        <view
          class="module-item"
          v-if="isDeveloper"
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
          v-if="isDeveloper"
          @click="handleSyncAcceptanceFromOrders"
        >
          <view class="module-icon">
            <text class="icon-text">同</text>
          </view>
          <text class="module-text">
            同步工单
          </text>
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
          <button
            v-if="canUseExportModule"
            class="edit-btn"
            @click="toggleExportMode"
          >
            {{ exportMode ? '退出导出' : '导出' }}
          </button>
        </view>
      </view>

      <view v-if="advancedEditMode" class="advanced-edit-ops">
        <button class="edit-op-btn" @click="selectAllVisible">全选</button>
        <button class="edit-op-btn" @click="invertSelection">反选</button>
        <button class="edit-op-btn" @click="selectMyImportedAcceptances">选中我导入的验收单</button>
        <button class="edit-op-btn danger" @click="handleBatchDelete">批量删除工单</button>
        <button class="edit-op-btn" @click="handleBatchExport">批量导出工单明细</button>
      </view>

      <view v-if="exportMode" class="advanced-edit-ops">
        <button class="edit-op-btn" @click="selectAllVisible">全选</button>
        <button class="edit-op-btn" @click="invertSelection">反选</button>
        <button class="edit-op-btn" @click="handleBatchExport">批量导出工单明细</button>
      </view>

      <view v-if="showAdvancedSearch" class="advanced-panel">
        <view class="advanced-row">
          <text class="advanced-label">工程名称</text>
          <input class="advanced-input" v-model="advProjectName" placeholder="输入工程名称" />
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

      <view v-if="showImportAcceptance" class="create-acceptance-mask" @click="handleCancelImportAcceptance">
        <view class="create-acceptance-card card import-acceptance-card" @click.stop>
          <view class="import-top">
            <!-- #ifdef H5 -->
            <view class="create-row import-row-3">
              <view class="import-field">
                <text class="create-label">施工人员</text>
                <view class="picker-display picker-display-clickable" @click.stop="openImportWorkerSheet">
                  {{ importWorkerIndex < 0 ? '请选择施工人员' : importWorkerOptions[importWorkerIndex].label }}
                </view>
                <view
                  v-if="importWorkerDropdownOpen"
                  class="import-dropdown"
                >
                  <view
                    v-for="(w, idx) in importWorkerOptions"
                    :key="idx"
                    class="import-dropdown-item"
                    @click.stop="importWorkerIndex = idx; importWorkerDropdownOpen = false"
                  >
                    {{ (w && w.label) || '' }}
                  </view>
                </view>
              </view>
              <view class="import-field">
                <text class="create-label">区域</text>
                <view class="picker-display picker-display-clickable" @click.stop="openImportWorkAreaSheet">
                  {{ importWorkAreaIndex < 0 ? '请选择区域' : importWorkAreaOptions[importWorkAreaIndex] }}
                </view>
                <view
                  v-if="importWorkAreaDropdownOpen"
                  class="import-dropdown"
                >
                  <view
                    v-for="(v, idx) in importWorkAreaOptions"
                    :key="idx"
                    class="import-dropdown-item"
                    @click.stop="importWorkAreaIndex = idx; importWorkAreaDropdownOpen = false"
                  >
                    {{ v }}
                  </view>
                </view>
              </view>
              <view class="import-field">
                <text class="create-label">专业</text>
                <view class="picker-display picker-display-clickable" @click.stop="openImportProjectTypeSheet">
                  {{ importProjectTypeIndex < 0 ? '请选择专业' : importProjectTypeOptions[importProjectTypeIndex] }}
                </view>
                <view
                  v-if="importProjectTypeDropdownOpen"
                  class="import-dropdown"
                >
                  <view
                    v-for="(v, idx) in importProjectTypeOptions"
                    :key="idx"
                    class="import-dropdown-item"
                    @click.stop="importProjectTypeIndex = idx; importProjectTypeDropdownOpen = false"
                  >
                    {{ v }}
                  </view>
                </view>
              </view>
            </view>
            <!-- #endif -->
            <!-- #ifndef H5 -->
            <view class="create-row">
              <text class="create-label">施工人员</text>
              <picker
                mode="selector"
                :value="importWorkerIndex >= 0 ? importWorkerIndex : 0"
                :range="importWorkerOptions.map((w) => (w && w.label) || '')"
                @change="onImportWorkerChange"
              >
                <view class="picker-display">
                  {{ importWorkerIndex < 0 ? '请选择施工人员' : importWorkerOptions[importWorkerIndex].label }}
                </view>
              </picker>
            </view>
            <view class="create-row">
              <text class="create-label">区域</text>
              <picker
                mode="selector"
                :value="importWorkAreaIndex >= 0 ? importWorkAreaIndex : 0"
                :range="importWorkAreaOptions"
                @change="onImportWorkAreaChange"
              >
                <view class="picker-display">
                  {{ importWorkAreaIndex < 0 ? '请选择区域' : importWorkAreaOptions[importWorkAreaIndex] }}
                </view>
              </picker>
            </view>
            <view class="create-row">
              <text class="create-label">专业</text>
              <picker
                mode="selector"
                :value="importProjectTypeIndex >= 0 ? importProjectTypeIndex : 0"
                :range="importProjectTypeOptions"
                @change="onImportProjectTypeChange"
              >
                <view class="picker-display">
                  {{ importProjectTypeIndex < 0 ? '请选择专业' : importProjectTypeOptions[importProjectTypeIndex] }}
                </view>
              </picker>
            </view>
            <!-- #endif -->
          </view>
          <view class="import-bottom">
            <view class="create-row">
              <text class="create-label">验收单</text>
              <button class="create-btn" :disabled="importInProgress" @click.stop="handleChooseImportFiles">
                上传验收单
              </button>
            </view>
            <view v-if="importProgressTotal > 0" class="create-row">
              <text class="create-label">上传进度</text>
              <view class="import-progress-wrap">
                <view class="import-progress-bar">
                  <view class="import-progress-fill" :style="{ width: importProgressPercent + '%' }"></view>
                </view>
                <text class="import-progress-text">
                  {{ importProgressStage }} {{ importProgressCurrent }}/{{ importProgressTotal }} ({{ importProgressPercent }}%)
                </text>
              </view>
            </view>
            <view v-if="importFiles && importFiles.length" class="create-row">
              <text class="create-label">已选附件</text>
              <view class="import-file-list">
                <text
                  v-for="(f, idx) in importFiles"
                  :key="idx"
                  class="import-file-item"
                >
                  {{ f.displayName || f.filename || ('验收单' + (idx + 1)) }}
                </text>
              </view>
            </view>
            <view class="create-actions">
              <button class="create-btn cancel" :disabled="importInProgress" @click="handleCancelImportAcceptance">
                取消
              </button>
              <button class="create-btn submit" :disabled="importInProgress" @click="handleSubmitImportAcceptance">
                {{ importInProgress ? '处理中...' : '导入' }}
              </button>
            </view>
          </view>
        </view>
      </view>

      <view class="table-container">
        <scroll-view class="table-scroll" scroll-x="true" scroll-y="true">
          <view class="table-inner">
            <view class="table-header">
              <view v-if="selectionMode" class="header-cell select-col">选择</view>
              <view class="header-cell col-2">序号</view>
              <view class="header-cell status-col">工单状态</view>
              <view class="header-cell col-accept-status">验收状态</view>
              <view class="header-cell col-3">工程名称</view>
              <view v-if="canEditAcceptance" class="header-cell col-edit">编辑</view>
              <view class="header-cell col-area">区域</view>
              <view class="header-cell col-type">专业</view>
              <view class="header-cell col-worker">施工人员</view>
              <view class="header-cell col-date">创建日期</view>
              <view class="header-cell col-date">归档日期</view>
              <view class="header-cell col-date">上传日期</view>
            </view>

            <view
              v-for="(order, index) in pagedWorkOrders"
              :key="getRowId(order) || index"
              :class="['table-row', activeRowIndex === index ? 'row-active' : '']"
              @click="setActiveRow(index)"
            >
              <view v-if="selectionMode" class="table-cell select-col">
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
                <text class="status-tag order-status-tag" :class="getStatusClass(order.status)">
                  {{ getStatusText(order.status) }}
                </text>
              </view>
              <view class="table-cell col-accept-status">
                <text class="status-tag" :class="getAcceptanceStatusClass(order)">
                  {{ getAcceptanceStatusText(order) }}
                </text>
              </view>
              <view class="table-cell col-3">
                <view class="project-name-cell">
                  <text
                    class="order-project-name"
                    @click.stop="goToDetail(order)"
                  >
                    {{ order.projectName }}
                  </text>
                </view>
              </view>
              <view
                v-if="canEditAcceptance"
                class="table-cell col-edit"
              >
                <text class="action-link" @click.stop="goToAcceptanceEdit(order)">编辑</text>
              </view>
              <view class="table-cell col-area">
                <text>{{ order.workArea || '-' }}</text>
              </view>
              <view class="table-cell col-type">
                <text>{{ order.projectType || '-' }}</text>
              </view>
              <view class="table-cell col-worker">
                <text>{{ order.workerName || '-' }}</text>
              </view>
              <view class="table-cell col-date">
                <text>{{ formatDateShort(order.createTime) }}</text>
              </view>
              <view class="table-cell col-date">
                <text>{{ formatDateShort(order.archiveTime) }}</text>
              </view>
              <view class="table-cell col-date">
                <text>{{ formatDateShort(order.acceptanceTime) }}</text>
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

    <bottom-nav />
  </view>
</template>

<script>
import BottomNav from '../../components/bottom-nav.vue'

export default {
  components: { BottomNav },
  data() {
    let defaultPageSize = 20
    return {
      title: '验收管理',
      searchKeyword: '',
      activeTab: 'all',
      activeRowIndex: -1,
      showAdvancedSearch: false,
      advProjectName: '',
      advCreateStart: '',
      advCreateEnd: '',
      advWorkerName: '',
      advStatus: '',
      statusFilterIndex: 0,
      statusFilterRange: ['全部', '未施工', '待稽核', '待交图', '归档审核', '已归档', '已暂停', '已取消'],
      statusFilterValues: ['', 'not_started', 'in_progress', 'preparing', 'archive_review', 'archived', 'paused', 'cancelled'],
      currentUserUsername: '',
      currentUserRole: '',
      currentUserRoles: [],
      currentUserCompany: '',
      workOrders: [],
      showImportAcceptance: false,
      importProjectTypeOptions: ['传输', '管道', '客户接入', '公众宽带', '迁改'],
      importWorkAreaOptions: ['市区', '铜山', '贾汪', '丰县', '沛县', '邳州', '睢宁'],
      importWorkerOptions: [],
      importProjectTypeIndex: -1,
      importWorkAreaIndex: -1,
      importWorkerIndex: -1,
      importWorkerDropdownOpen: false,
      importWorkAreaDropdownOpen: false,
      importProjectTypeDropdownOpen: false,
      importFiles: [],
      importInProgress: false,
      importProgressStage: '',
      importProgressTotal: 0,
      importProgressCurrent: 0,
      importProgressPercent: 0,
      pageSize: defaultPageSize,
      currentPage: 1,
      advancedEditMode: false,
      exportMode: false,
      selectedOrderIds: []
    }
  },
  onLoad() {
    this.initUserAndOrders()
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
      return this.workOrders.filter((item) => {
        if (!item) return false
        if (finalStatus && item.status !== finalStatus) return false

        if (keyword) {
          const acceptanceRemark =
            item.acceptanceRemark && typeof item.acceptanceRemark === 'string'
              ? item.acceptanceRemark
              : ''
          const textParts = [
            item.projectName,
            item.archiveName,
            item.creator,
            item.workerName,
            item.content,
            acceptanceRemark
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

        if (startCreateTs && item.createTime < startCreateTs) return false
        if (endCreateTs && item.createTime > endCreateTs) return false

        if (this.advWorkerName) {
          const v = String(this.advWorkerName).trim().toLowerCase()
          if (!String(item.workerName || '').toLowerCase().includes(v)) return false
        }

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
    selectionMode() {
      return this.advancedEditMode || this.exportMode
    },
    hasAdvancedFilters() {
      return (
        !!this.advProjectName ||
        !!this.advCreateStart ||
        !!this.advCreateEnd ||
        !!this.advWorkerName ||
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
    isDeveloper() {
      const role = (this.currentUserRole || '').toLowerCase()
      const roles = Array.isArray(this.currentUserRoles)
        ? this.currentUserRoles.map((r) => (typeof r === 'string' ? r.toLowerCase() : ''))
        : []
      if (role === 'developer') return true
      if (roles.includes('developer')) return true
      return false
    },
    isAdmin2() {
      const role = (this.currentUserRole || '').toLowerCase()
      const roles = Array.isArray(this.currentUserRoles)
        ? this.currentUserRoles.map((r) => (typeof r === 'string' ? r.toLowerCase() : ''))
        : []
      if (role === 'admin_2') return true
      if (roles.includes('admin_2')) return true
      return false
    },
    canImportAcceptance() {
      return this.isDeveloper || this.isAdmin2
    },
    isMangerRoleAccount() {
      const role = (this.currentUserRole || '').toLowerCase()
      if (role) {
        return role === 'manger' || role === 'manager'
      }
      const roles = Array.isArray(this.currentUserRoles)
        ? this.currentUserRoles.map((r) => (typeof r === 'string' ? r.toLowerCase() : ''))
        : []
      return roles.includes('manger') || roles.includes('manager')
    },
    showTopFunctionButtons() {
      if (this.isMangerRoleAccount) return false
      return this.canImportAcceptance || this.isDeveloper
    },
    isSpecialAcceptanceUser() {
      const u = (this.currentUserUsername || '').trim()
      return u === 'JL-刘洋' || u === 'JL-夏德运'
    },
    canUseExportModule() {
      if (this.isMangerRoleAccount) return false
      return this.isDeveloper || this.isAdmin2 || this.isSpecialAcceptanceUser
    },
    canEditAcceptance() {
      return this.isDeveloper || this.isAdmin2
    }
  },
  methods: {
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
        this.currentUserUsername = username
        this.currentUserRole = role
        this.currentUserRoles = roles
        this.currentUserCompany = company
        await this.loadWorkOrdersFromCloud()
        this.currentPage = 1
      } catch (e) {
        await this.loadWorkOrdersFromCloud()
        this.currentPage = 1
      }
    },
    async loadWorkOrdersFromCloud() {
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'acceptanceList',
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
    handleSearch() {
      this.currentPage = 1
    },
    toggleAdvancedSearch() {
      this.showAdvancedSearch = !this.showAdvancedSearch
    },
    async handleSyncAcceptanceFromOrders() {
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'syncAcceptanceFromOrders',
            data: {
              company: this.currentUserCompany || '',
              username: this.currentUserUsername || '',
              role: this.currentUserRole || ''
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (!rr || rr.code !== 200) {
          const msg = (rr && rr.message) || '同步失败'
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: msg,
              icon: 'none'
            })
          }
          return
        }
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          const info = rr.data || {}
          const created = info.created != null ? Number(info.created) : 0
          uni.showToast({
            title: created > 0 ? `已同步${created}条工单` : '没有可同步的工单',
            icon: created > 0 ? 'success' : 'none'
          })
        }
        await this.loadWorkOrdersFromCloud()
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '同步失败',
            icon: 'none'
          })
        }
      }
    },
    async initImportWorkerOptions() {
      let company = this.currentUserCompany || ''
      if (!company) {
        try {
          if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
            const raw = uni.getStorageSync('current_user')
            const cur = raw != null ? raw : {}
            company = cur && cur.company ? String(cur.company) : ''
          }
        } catch (e) {}
      }
      try {
        const res = await uniCloud.callFunction({
          name: 'users',
          data: {
            action: 'getByRole',
            data: {
              role: 'worker',
              company
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && Array.isArray(rr.data)) {
          this.importWorkerOptions = rr.data.map((u) => {
            const nameStr = u && u.name != null ? String(u.name) : ''
            const userStr = u && u.username != null ? String(u.username) : ''
            const base = nameStr.trim().length > 0 ? nameStr.trim() : userStr.trim()
            return {
              label: base,
              username: userStr
            }
          })
        } else {
          this.importWorkerOptions = []
        }
      } catch (e) {
        this.importWorkerOptions = []
      }
    },
    onImportWorkerChange(e) {
      const val = e && e.detail && e.detail.value != null ? Number(e.detail.value) : -1
      this.importWorkerIndex = isNaN(val) ? -1 : val
    },
    onImportWorkAreaChange(e) {
      const val = e && e.detail && e.detail.value != null ? Number(e.detail.value) : -1
      this.importWorkAreaIndex = isNaN(val) ? -1 : val
    },
    onImportProjectTypeChange(e) {
      const val = e && e.detail && e.detail.value != null ? Number(e.detail.value) : -1
      this.importProjectTypeIndex = isNaN(val) ? -1 : val
    },
    openImportWorkerSheet() {
      const list = Array.isArray(this.importWorkerOptions) ? this.importWorkerOptions : []
      if (!list.length) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '暂无施工人员',
            icon: 'none'
          })
        }
        return
      }
      this.importWorkerDropdownOpen = !this.importWorkerDropdownOpen
      if (this.importWorkerDropdownOpen) {
        this.importWorkAreaDropdownOpen = false
        this.importProjectTypeDropdownOpen = false
      }
    },
    openImportWorkAreaSheet() {
      const list = Array.isArray(this.importWorkAreaOptions)
        ? this.importWorkAreaOptions
        : []
      if (!list.length) return
      this.importWorkAreaDropdownOpen = !this.importWorkAreaDropdownOpen
      if (this.importWorkAreaDropdownOpen) {
        this.importWorkerDropdownOpen = false
        this.importProjectTypeDropdownOpen = false
      }
    },
    openImportProjectTypeSheet() {
      const list = Array.isArray(this.importProjectTypeOptions)
        ? this.importProjectTypeOptions
        : []
      if (!list.length) return
      this.importProjectTypeDropdownOpen = !this.importProjectTypeDropdownOpen
      if (this.importProjectTypeDropdownOpen) {
        this.importWorkerDropdownOpen = false
        this.importWorkAreaDropdownOpen = false
      }
    },
    handleCancelImportAcceptance() {
      if (this.importInProgress) {
        return
      }
      this.showImportAcceptance = false
      this.importProjectTypeIndex = -1
      this.importWorkAreaIndex = -1
      this.importWorkerIndex = -1
      this.importFiles = []
      this.importInProgress = false
      this.importProgressStage = ''
      this.importProgressTotal = 0
      this.importProgressCurrent = 0
      this.importProgressPercent = 0
    },
    async handleChooseImportFiles() {
      if (this.importInProgress) {
        return
      }
      if (typeof uni === 'undefined' || !uni || typeof uni.chooseImage !== 'function') {
        return
      }
      let res
      try {
        res = await new Promise((resolve, reject) => {
          uni.chooseImage({
            count: 50,
            sizeType: ['compressed'],
            success: (r) => resolve(r),
            fail: (err) => reject(err)
          })
        })
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '选择文件失败',
            icon: 'none'
          })
        }
        return
      }
      const tempFiles = (res && res.tempFiles) || []
      this.importInProgress = true
      this.importProgressStage = '上传中'
      this.importProgressTotal = tempFiles.length
      this.importProgressCurrent = 0
      this.importProgressPercent = 0
      const updateUploadProgress = (current) => {
        this.importProgressCurrent = current
        if (this.importProgressTotal > 0) {
          this.importProgressPercent = Math.min(
            100,
            Math.floor((this.importProgressCurrent * 100) / this.importProgressTotal)
          )
        } else {
          this.importProgressPercent = 0
        }
      }
      const list = []
      for (let i = 0; i < tempFiles.length; i++) {
        const f = tempFiles[i] || {}
        const path = f.path || f.tempFilePath || ''
        if (!path) {
          updateUploadProgress(i + 1)
          continue
        }
        const nameRaw =
          (f.name != null ? String(f.name) : '') ||
          path.split(/[\\/]/).pop() ||
          '验收单'
        const dotIndex = nameRaw.lastIndexOf('.')
        const baseName = dotIndex > 0 ? nameRaw.slice(0, dotIndex) : nameRaw
        const ext = dotIndex > 0 ? nameRaw.slice(dotIndex) : ''
        let uploadRes
        try {
          uploadRes = await uniCloud.uploadFile({
            filePath: path,
            cloudPath: 'acceptance/' + Date.now() + '_' + i + ext
          })
        } catch (e) {
          updateUploadProgress(i + 1)
          continue
        }
        const fid =
          uploadRes && (uploadRes.fileID || uploadRes.fileId || uploadRes.fileId)
            ? String(uploadRes.fileID || uploadRes.fileId)
            : ''
        if (!fid) {
          updateUploadProgress(i + 1)
          continue
        }
        list.push({
          fileID: fid,
          filename: nameRaw,
          localPath: path,
          displayName: baseName
        })
        updateUploadProgress(i + 1)
      }
      if (this.importProgressTotal > 0 && this.importProgressCurrent < this.importProgressTotal) {
        this.importProgressCurrent = this.importProgressTotal
        this.importProgressPercent = 100
      }
      this.importInProgress = false
      this.importProgressStage = '上传完成'
      const selectedCount = Array.isArray(tempFiles) ? tempFiles.length : 0
      const uploadFailedCount = selectedCount - list.length
      if (!list.length) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '未选择有效的验收单',
            icon: 'none'
          })
        }
        return
      }
      this.importFiles = list
      if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
        const tip = uploadFailedCount > 0
          ? `已选${selectedCount}，可导入${list.length}，失败${uploadFailedCount}`
          : `已选择${selectedCount}条验收单`
        uni.showToast({
          title: tip,
          icon: 'none',
          duration: 2200
        })
      }
    },
    async handleSubmitImportAcceptance() {
      if (this.importInProgress) {
        return
      }
      const files = Array.isArray(this.importFiles) ? this.importFiles : []
      if (!files.length) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请先上传验收单',
            icon: 'none'
          })
        }
        return
      }
      const workerIndex = this.importWorkerIndex
      const workAreaIndex = this.importWorkAreaIndex
      const projectTypeIndex = this.importProjectTypeIndex
      let workerName = null
      let workerUsername = null
      let workArea = null
      let projectType = null
      if (
        workerIndex >= 0 &&
        workerIndex < this.importWorkerOptions.length
      ) {
        const worker = this.importWorkerOptions[workerIndex] || {}
        workerName = worker.label || ''
        workerUsername = worker.username || ''
      }
      if (
        workAreaIndex >= 0 &&
        workAreaIndex < this.importWorkAreaOptions.length
      ) {
        workArea = this.importWorkAreaOptions[workAreaIndex] || ''
      }
      if (
        projectTypeIndex >= 0 &&
        projectTypeIndex < this.importProjectTypeOptions.length
      ) {
        projectType = this.importProjectTypeOptions[projectTypeIndex] || ''
      }
      const creatorUsername = this.currentUserUsername || ''
      const creatorCompany = this.currentUserCompany || ''
      const selectedCount = files.length
      const batchSize = 10
      let success = 0
      let failed = 0
      const failedLogs = []
      const existingNameSet = new Set()
      ;(this.workOrders || []).forEach((item) => {
        const normalized = this.normalizeProjectName(item && item.projectName)
        if (normalized) {
          existingNameSet.add(normalized)
        }
      })
      const importingNameSet = new Set()
      this.importInProgress = true
      this.importProgressStage = '导入中'
      this.importProgressTotal = selectedCount
      this.importProgressCurrent = 0
      this.importProgressPercent = 0
      const updateImportProgress = (current) => {
        this.importProgressCurrent = current
        if (this.importProgressTotal > 0) {
          this.importProgressPercent = Math.min(
            100,
            Math.floor((this.importProgressCurrent * 100) / this.importProgressTotal)
          )
        } else {
          this.importProgressPercent = 0
        }
      }
      for (let start = 0; start < files.length; start += batchSize) {
        const batch = files.slice(start, start + batchSize)
        for (let i = 0; i < batch.length; i++) {
          const fileIndex = start + i
          const f = batch[i] || {}
          const projectNameRaw =
            (f.displayName && String(f.displayName)) ||
            (f.filename && String(f.filename)) ||
            '验收单' + (fileIndex + 1)
          const projectName = String(projectNameRaw).trim()
          const normalizedProjectName = this.normalizeProjectName(projectName)
          if (!normalizedProjectName) {
            failed++
            failedLogs.push({
              projectName: projectName || `验收单${fileIndex + 1}`,
              reason: '工程名称为空'
            })
            updateImportProgress(fileIndex + 1)
            continue
          }
          if (
            existingNameSet.has(normalizedProjectName) ||
            importingNameSet.has(normalizedProjectName)
          ) {
            failed++
            failedLogs.push({
              projectName,
              reason: '工程名称重复，禁止重复导入'
            })
            updateImportProgress(fileIndex + 1)
            continue
          }
          let addId = ''
          try {
            const resAdd = await uniCloud.callFunction({
              name: 'work-order',
              data: {
                action: 'acceptanceAdd',
                data: {
                  projectName,
                  creatorUsername,
                  creatorCompany
                }
              }
            })
            const rrAdd = resAdd && resAdd.result ? resAdd.result : null
            if (rrAdd && rrAdd.code === 200 && rrAdd.data && rrAdd.data.id) {
              addId = String(rrAdd.data.id)
              importingNameSet.add(normalizedProjectName)
              existingNameSet.add(normalizedProjectName)
            } else {
              failed++
              failedLogs.push({
                projectName,
                reason: (rrAdd && rrAdd.message) || '创建验收单失败'
              })
              updateImportProgress(fileIndex + 1)
              continue
            }
          } catch (e) {
            failed++
            failedLogs.push({
              projectName,
              reason: '创建验收单失败'
            })
            updateImportProgress(fileIndex + 1)
            continue
          }
          try {
            await uniCloud.callFunction({
              name: 'work-order',
              data: {
                action: 'acceptanceUpdate',
                data: {
                  id: addId,
                  remark: '',
                  time: Date.now(),
                  attachments: [
                    {
                      fileID: f.fileID,
                      filename: f.filename,
                      cloudPath: ''
                    }
                  ],
                  projectType,
                  workArea,
                  workerName,
                  workerUsername
                }
              }
            })
            success++
          } catch (e) {
            failed++
            failedLogs.push({
              projectName,
              reason: '保存验收附件失败'
            })
          }
          updateImportProgress(fileIndex + 1)
        }
      }
      if (this.importProgressTotal > 0 && this.importProgressCurrent < this.importProgressTotal) {
        this.importProgressCurrent = this.importProgressTotal
        this.importProgressPercent = 100
      }
      this.importInProgress = false
      this.importProgressStage = '导入完成'
      if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
        uni.showToast({
          title: `已选${selectedCount}，成功${success}，失败${failed}`,
          icon: success > 0 ? 'success' : 'none',
          duration: 2600
        })
      }
      if (failedLogs.length > 0) {
        const failureLogText = this.buildImportFailureLogText(failedLogs)
        this.showImportFailureLog(failureLogText)
      }
      if (success > 0) {
        this.handleCancelImportAcceptance()
        await this.loadWorkOrdersFromCloud()
      }
    },
    normalizeProjectName(name) {
      if (name == null) return ''
      return String(name).replace(/\s+/g, '').toLowerCase()
    },
    buildImportFailureLogText(list) {
      const rows = Array.isArray(list) ? list : []
      const lines = ['导入失败日志', `失败总数：${rows.length}`, '未导入工程：']
      rows.forEach((item, idx) => {
        const name = item && item.projectName ? String(item.projectName) : '未命名工程'
        const reason = item && item.reason ? String(item.reason) : '导入失败'
        lines.push(`${idx + 1}. ${name}（${reason}）`)
      })
      return lines.join('\n')
    },
    showImportFailureLog(logText) {
      const text = logText ? String(logText) : ''
      if (!text) return
      if (typeof uni !== 'undefined' && uni && typeof uni.showModal === 'function') {
        uni.showModal({
          title: '导入失败日志',
          content: text,
          showCancel: true,
          cancelText: '关闭',
          confirmText: '复制日志',
          success: (res) => {
            if (res && res.confirm) {
              this.copyImportFailureLog(text)
            }
          }
        })
      }
    },
    copyImportFailureLog(text) {
      const content = text ? String(text) : ''
      if (!content) return
      if (typeof uni !== 'undefined' && uni && typeof uni.setClipboardData === 'function') {
        uni.setClipboardData({
          data: content,
          success: () => {
            if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
              uni.showToast({
                title: '日志已复制',
                icon: 'success'
              })
            }
          },
          fail: () => {
            if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
              uni.showToast({
                title: '复制失败',
                icon: 'none'
              })
            }
          }
        })
      }
    },
    handleAdvancedSearch() {
      this.currentPage = 1
    },
    async openImportAcceptance() {
      this.showImportAcceptance = true
      if (!Array.isArray(this.importWorkerOptions) || this.importWorkerOptions.length === 0) {
        await this.initImportWorkerOptions()
      }
    },
    handleClearFilters() {
      this.advProjectName = ''
      this.advCreateStart = ''
      this.advCreateEnd = ''
      this.advWorkerName = ''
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
    onStatusSelectChange(e) {
      const index = Number(e.detail.value || 0)
      this.statusFilterIndex = index
      const values = Array.isArray(this.statusFilterValues) ? this.statusFilterValues : []
      this.advStatus = values[index] || ''
      this.currentPage = 1
    },
    toggleExportMode() {
      this.exportMode = !this.exportMode
      if (this.exportMode) {
        this.advancedEditMode = false
      } else {
        this.selectedOrderIds = []
      }
    },
    toggleAdvancedEdit() {
      if (!this.isDeveloper) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '仅开发者和二级管理员可使用高级编辑',
            icon: 'none'
          })
        }
        return
      }
      this.advancedEditMode = !this.advancedEditMode
      if (this.advancedEditMode) {
        this.exportMode = false
      }
      if (!this.advancedEditMode) {
        this.selectedOrderIds = []
      }
    },
    getRowId(order) {
      if (!order) return ''
      const aid = order.acceptanceId != null ? String(order.acceptanceId) : ''
      if (aid) return aid
      const wid = order.id != null ? String(order.id) : ''
      return wid
    },
    isOrderSelected(order) {
      const rid = this.getRowId(order)
      if (!rid) return false
      return this.selectedOrderIds.includes(rid)
    },
    toggleSelectOrder(order) {
      if (!this.selectionMode || !order) return
      const id = this.getRowId(order)
      if (!id) return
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
      const baseList =
        this.exportMode && Array.isArray(this.filteredWorkOrders)
          ? this.filteredWorkOrders
          : this.pagedWorkOrders || []
      const ids = baseList.map((o) => (o ? this.getRowId(o) : '')).filter((v) => !!v)
      this.selectedOrderIds = ids
    },
    invertSelection() {
      const ids = (this.pagedWorkOrders || [])
        .map((o) => (o ? this.getRowId(o) : ''))
        .filter((v) => !!v)
      if (!ids.length) return
      const current = Array.isArray(this.selectedOrderIds) ? this.selectedOrderIds : []
      const next = ids.filter((id) => !current.includes(id))
      this.selectedOrderIds = next
    },
    selectMyImportedAcceptances() {
      const username = (this.currentUserUsername || '').toLowerCase()
      if (!username) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '当前用户信息缺失，无法筛选',
            icon: 'none'
          })
        }
        return
      }
      const list = Array.isArray(this.filteredWorkOrders) ? this.filteredWorkOrders : []
      const ids = []
      for (let i = 0; i < list.length; i++) {
        const item = list[i]
        if (!item) continue
        const hasWorkOrderFlag = item.hasWorkOrder === true
        const workOrderIdStr =
          item.workOrderId != null ? String(item.workOrderId) : ''
        const isImported = !hasWorkOrderFlag && !workOrderIdStr
        if (!isImported) continue
        const creatorUsernameRaw =
          (item.creatorUsername != null ? String(item.creatorUsername) : '') ||
          (item.creator != null ? String(item.creator) : '')
        const creatorUsername = creatorUsernameRaw.toLowerCase()
        if (creatorUsername && creatorUsername === username) {
          const rid = this.getRowId(item)
          if (rid) {
            ids.push(rid)
          }
        }
      }
      if (!ids.length) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '当前列表中没有你导入的验收单',
            icon: 'none'
          })
        }
        this.selectedOrderIds = []
        return
      }
      this.selectedOrderIds = ids
      if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
        uni.showToast({
          title: `已选中${ids.length}条你导入的验收单`,
          icon: 'none'
        })
      }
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
              action: 'acceptanceBatchDelete',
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
      const hasLoading =
        typeof uni !== 'undefined' && uni && typeof uni.showLoading === 'function'
      if (hasLoading) {
        uni.showLoading({
          title: '正在导出...'
        })
      }
      try {
        const all = Array.isArray(this.filteredWorkOrders) ? this.filteredWorkOrders : []
        const idSet = new Set(ids.map((v) => String(v)))
        const list = all.filter((item) => {
          if (!item) return false
          const rid = this.getRowId(item)
          if (!rid) return false
          return idSet.has(String(rid))
        })
        if (!list.length) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '未找到要导出的记录',
              icon: 'none'
            })
          }
          return
        }
        const csv = this.buildWorkOrderCsv(list)
        const filename =
          '导出验收工单明细_' + this.formatDateShort(Date.now()) + '.csv'
        this.downloadCsv(csv, filename)
      } finally {
        if (typeof uni !== 'undefined' && uni && typeof uni.hideLoading === 'function') {
          uni.hideLoading()
        }
      }
    },
    buildWorkOrderCsv(list) {
      const rows = []
      const head = [
        '工程名称',
        '工单状态',
        '验收状态',
        '区域',
        '专业',
        '施工人员',
        '创建日期',
        '归档日期',
        '上传日期'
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
        const row = [
          safe(item.projectName || ''),
          safe(this.getStatusText(item.status || '')),
          safe(this.getAcceptanceStatusText(item)),
          safe(item.workArea || ''),
          safe(item.projectType || ''),
          safe(item.workerName || ''),
          safe(formatTime(item.createTime)),
          safe(formatTime(item.archiveTime)),
          safe(formatTime(item.acceptanceTime))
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
    downloadCsv(csvContent, filename) {
      const hasWindow = typeof window !== 'undefined'
      const hasDocument = typeof document !== 'undefined'
      if (!hasWindow || !hasDocument) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '导出仅支持H5端',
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
    getStatusText(status) {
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
    getAcceptanceStatusText(order) {
      if (!order) return '-'
      const status = order.status != null ? String(order.status) : ''
      if (status === 'paused') return '已暂停'
      if (status === 'cancelled') return '已取消'
      const acceptanceStatus = order.acceptanceStatus != null ? String(order.acceptanceStatus) : ''
      if (acceptanceStatus === 'paused') return '已暂停'
      if (acceptanceStatus === 'cancelled') return '已取消'
      const attachments = Array.isArray(order.acceptanceAttachments)
        ? order.acceptanceAttachments
        : []
      if (!attachments.length) return '未验收'
      return '已验收'
    },
    getAcceptanceStatusClass(order) {
      if (!order) return ''
      const status = order.status != null ? String(order.status) : ''
      if (status === 'paused') return 'status-paused'
      if (status === 'cancelled') return 'status-cancelled'
      const acceptanceStatus = order.acceptanceStatus != null ? String(order.acceptanceStatus) : ''
      if (acceptanceStatus === 'paused') return 'status-paused'
      if (acceptanceStatus === 'cancelled') return 'status-cancelled'
      const attachments = Array.isArray(order.acceptanceAttachments)
        ? order.acceptanceAttachments
        : []
      if (!attachments.length) return 'status-not-started'
      return 'status-archived'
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
    switchTab(tab) {
      if (this.activeTab !== tab) {
        this.activeTab = tab
        this.currentPage = 1
      }
    },
    goToDetail(order) {
      if (!order) {
        return
      }
      const remark =
        typeof order.acceptanceRemark === 'string' ? order.acceptanceRemark.trim() : ''
      const attachments = Array.isArray(order.acceptanceAttachments)
        ? order.acceptanceAttachments
        : []
      const hasAcceptance = !!(remark || attachments.length)
      if (!hasAcceptance) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '工程未验收，无法进入验收详情页',
            icon: 'none'
          })
        }
        return
      }
      if (order.hasWorkOrder && order.id) {
        const id = encodeURIComponent(order.id)
        if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
          uni.navigateTo({
            url: '/pages/acceptance/detail?id=' + id
          })
        }
        return
      }
      if (order.acceptanceId) {
        const aid = encodeURIComponent(order.acceptanceId)
        if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
          uni.navigateTo({
            url: '/pages/acceptance/detail?acceptanceId=' + aid
          })
        }
        return
      }
      if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
        uni.showToast({
          title: '未找到验收单详情',
          icon: 'none'
        })
      }
    },
    goToAcceptanceEdit(order) {
      if (!order) {
        return
      }
      if (order.hasWorkOrder && order.id) {
        const id = encodeURIComponent(order.id)
        if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
          uni.navigateTo({
            url: '/pages/acceptance/edit?id=' + id
          })
        }
        return
      }
      if (order.acceptanceId) {
        const aid = encodeURIComponent(order.acceptanceId)
        if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
          uni.navigateTo({
            url: '/pages/acceptance/edit?acceptanceId=' + aid
          })
        }
        return
      }
      if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
        uni.showToast({
          title: '未找到可编辑的验收单',
          icon: 'none'
        })
      }
    },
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
    width: 77%;
    max-width: 77%;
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
    flex: 0 0 33.33%;
    max-width: 120px;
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

  .toolbar .search-container {
    flex: 0 0 65%;
  }

  .toolbar .advanced-toggle {
    flex: 0 0 35%;
    display: flex;
    justify-content: flex-end;
  }

  .search-container {
    display: flex;
    flex-direction: row;
    align-items: center;
    border: 1px solid #e0e0e0;
    border-radius: 4px;
    padding: 0 6px;
    background-color: #ffffff;
  }

  /* #ifdef APP-PLUS */
  .toolbar .search-container {
    flex-basis: calc(65% - 20px);
  }
  /* #endif */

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
    width: 50%;
    max-width: 100%;
    margin: 0 auto 10px;
  }

  .h5-tab-row {
    display: flex;
    flex-wrap: nowrap;
    justify-content: space-between;
    width: 100%;
    max-width: 100%;
    margin: 0 0 10px;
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

  /* #ifdef APP-PLUS */
  .edit-btn {
    min-width: 52px;
    padding: 0 3px;
  }
  /* #endif */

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

  .create-acceptance-mask {
    position: fixed;
    left: 0;
    top: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.4);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10;
  }

  .create-acceptance-card {
    width: 360px;
    max-width: 90%;
    background-color: #ffffff;
    border-radius: 8px;
    padding: 12px;
  }

  .import-acceptance-card {
    /* #ifdef H5 */
    width: 520px;
    max-width: 96%;
    min-height: 260px;
    max-height: 80vh;
    /* #endif */
    display: flex;
    flex-direction: column;
  }

  .import-top {
  }

  .import-bottom {
    margin-top: auto;
  }

  .import-file-list {
    flex: 1;
    min-height: 32px;
    max-height: 200px;
    padding: 4px 8px;
    border-radius: 4px;
    background-color: #f7f7f7;
    overflow-y: auto;
  }

  .import-progress-wrap {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .import-progress-bar {
    width: 100%;
    height: 8px;
    border-radius: 999px;
    background-color: #e9ecef;
    overflow: hidden;
  }

  .import-progress-fill {
    height: 100%;
    border-radius: 999px;
    background-color: #4e73df;
    transition: width 0.2s ease;
  }

  .import-progress-text {
    font-size: 12px;
    color: #555;
    line-height: 1.4;
  }

  .import-file-item {
    font-size: 12px;
    line-height: 1.6;
    color: #333;
  }

  .create-row {
    flex-direction: row;
    display: flex;
    align-items: center;
    margin-bottom: 8px;
  }

  .import-row-3 {
    align-items: flex-start;
  }

  .import-field {
    flex: 1;
    flex-direction: column;
    display: flex;
  }

  .picker-display-clickable {
    cursor: pointer;
  }

  .import-dropdown {
    margin-top: 4px;
    border-radius: 4px;
    border: 1px solid #ddd;
    background-color: #ffffff;
    max-height: 150px;
    overflow-y: auto;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
  }

  .import-dropdown-item {
    padding: 4px 8px;
    font-size: 14px;
    line-height: 1.6;
    color: #333;
  }

  .create-label {
    width: 72px;
    font-size: 14px;
    color: #333;
  }

  .create-input {
    flex: 1;
    height: 32px;
    padding: 0 8px;
    border-radius: 4px;
    border: 1px solid #ddd;
    font-size: 14px;
    box-sizing: border-box;
  }

  .create-actions {
    flex-direction: row;
    display: flex;
    justify-content: flex-end;
    margin-top: 4px;
  }

  .create-btn {
    min-width: 80px;
    height: 30px;
    line-height: 30px;
    font-size: 14px;
    border-radius: 4px;
    margin-left: 8px;
  }

  .create-btn.cancel {
    background-color: #f1f3f4;
    color: #333;
  }

  .create-btn.submit {
    background-color: #4e73df;
    color: #ffffff;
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
    max-width: 100%;
    margin: 0 0 20px;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    overflow: hidden;
    box-sizing: border-box;
  }
  /* #endif */

  /* #ifdef H5 */
  .tab-row {
    width: 100%;
    max-width: 100%;
    margin: 0 0 10px;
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
    font-size: 18px;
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

  .status-col {
    width: 50px;
    flex: 0 0 50px;
  }

  .col-accept-status {
    width: 60px;
    flex: 0 0 60px;
  }

  .col-3 {
    width: 244px;
    flex: 0 0 244px;
  }

  .col-edit {
    width: 40px;
    flex: 0 0 40px;
  }

  .col-area {
    width: 45px;
    flex: 0 0 45px;
  }

  .col-type {
    width: 45px;
    flex: 0 0 45px;
  }

  .col-worker {
    width: 48px;
    flex: 0 0 48px;
  }

  /* #ifdef H5 */
  .col-2,
  .status-col,
  .col-accept-status,
  .col-area,
  .col-type,
  .col-worker {
    width: 81px;
    flex: 0 0 81px;
  }
  /* #endif */

  /* #ifdef H5 */
  .col-3 {
    width: 563px;
    flex: 0 0 563px;
  }
  /* #endif */

  .col-date {
    width: 90px;
    flex: 0 0 90px;
  }

  /* #ifdef H5 */
  @media screen and (min-width: 768px) {
    .col-3 {
      width: 751px;
      flex: 0 0 751px;
    }
  }
  /* #endif */

  .table-scroll {
    width: 100%;
  }

  .table-inner {
    width: 960px;
    min-width: 960px;
  }

  /* #ifdef H5 */
  .table-inner {
    width: auto;
    min-width: auto;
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

  .action-link {
    font-size: 12px;
    color: #007bff;
    text-decoration: underline;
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

  .status-tag {
    padding: 0;
    border-radius: 0;
    color: #333;
    text-align: center;
    background-color: transparent;
    letter-spacing: 1px;
  }

  /* #ifdef H5 */
  .status-tag {
    font-size: 13px;
  }
  /* #endif */

  .order-status-tag {
    color: #000000 !important;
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

  .empty-state {
    padding: 40px;
    text-align: center;
  }

  .empty-text {
    color: #6c757d;
    font-size: 16px;
  }
</style>
