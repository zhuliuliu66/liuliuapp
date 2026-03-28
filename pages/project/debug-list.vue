<template>
  <view class="container">
    <view class="system-header">
      <view class="title-container">
        <text class="system-title">调试工单列表</text>
        <view class="title-underline"></view>
      </view>
    </view>

    <view class="content">
      <view class="toolbar">
        <view class="search-container">
          <input
            class="search-input"
            v-model="searchKeyword"
            placeholder="输入工程名称搜索调试工单..."
            @confirm="handleSearch"
            confirm-type="search"
          />
          <view class="search-icon" @click="handleSearch">🔍</view>
        </view>
        <button class="refresh-btn" @click="reload">刷新</button>
      </view>

      <view class="filter-tabs">
        <view class="filter-tabs-inner">
          <button
            class="filter-tab"
            :class="activeTab === 'undebugged' ? 'active' : ''"
            @click="switchTab('undebugged')"
          >
            未调试
          </button>
          <button
            class="filter-tab"
            :class="activeTab === 'debugged' ? 'active' : ''"
            @click="switchTab('debugged')"
          >
            已调试
          </button>
          <button
            class="filter-tab"
            :class="activeTab === 'pool' ? 'active' : ''"
            @click="switchTab('pool')"
          >
            地址池
          </button>
        </view>
      </view>

      <view class="table-container">
        <scroll-view class="table-scroll" scroll-x="true" scroll-y="true">
          <view class="table-inner">
            <view class="table-header">
              <view class="header-cell col-index">序号</view>
              <view class="header-cell status-col">调试状态</view>
              <view class="header-cell col-name">工程名称</view>
              <view class="header-cell col-debugger debugger-filter-head" @click="openDebuggerFilter">
                <text>调试人员</text>
                <text class="debugger-filter-indicator">{{ selectedDebugger ? '▼*' : '▼' }}</text>
              </view>
              <view class="header-cell col-time">派单时间</view>
              <view class="header-cell col-time">调试时间</view>
            </view>

            <view
              v-for="(order, index) in pagedOrders"
              :key="order.id || index"
              class="table-row"
            >
              <view class="table-cell col-index">
                {{ (currentPage - 1) * pageSize + index + 1 }}
              </view>
              <view class="table-cell status-col">
                <text class="status-tag" :class="getDebugStatusClass(order.debugStatus)">
                  {{ getDebugStatusText(order.debugStatus) }}
                </text>
              </view>
              <view class="table-cell col-name">
                <text
                  class="order-project-name"
                  @click.stop="goToDetail(order)"
                >
                  {{ order.projectName || '-' }}
                </text>
              </view>
              <view class="table-cell col-debugger">
                <text>{{ order.debuggername || '-' }}</text>
              </view>
              <view class="table-cell col-time">
                <text>{{ formatDateTime(order.createTime) }}</text>
              </view>
              <view class="table-cell col-time">
                <text>{{ formatDateTime(order.testTime) }}</text>
              </view>
            </view>

            <view v-if="!loading && filteredOrders.length === 0" class="empty-state">
              <text class="empty-text">
                {{ searchKeyword ? '未找到匹配的调试工单' : '暂无调试工单' }}
              </text>
            </view>

            <view v-if="loading" class="loading-state">
              <text class="loading-text">正在加载...</text>
            </view>
          </view>
        </scroll-view>

        <view
          v-if="!loading && filteredOrders.length > 0"
          class="pagination-container"
        >
          <button
            class="page-btn"
            :disabled="currentPage === 1"
            @click="goPrevPage"
          >
            上一页
          </button>
          <text class="page-info">
            第 {{ currentPage }} / {{ totalPages }} 页（共 {{ filteredOrders.length }} 条）
          </text>
          <button
            class="page-btn"
            :disabled="currentPage === totalPages"
            @click="goNextPage"
          >
            下一页
          </button>
          <!-- #ifdef H5 -->
          <button class="page-btn back-home-btn" @click="goHome">
            返回首页
          </button>
          <!-- #endif -->
        </view>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      searchKeyword: '',
      loading: false,
      allOrders: [],
      currentPage: 1,
      pageSize: 20,
      currentUser: null,
      currentRole: '',
      currentCompany: '',
      currentUsername: '',
      currentUserDepartment: '',
      currentUserDepartments: [],
      activeTab: 'undebugged',
      selectedDebugger: ''
    }
  },
  onBackPress() {
    try {
      if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
        const raw = uni.getStorageSync('current_user')
        const cur = raw != null ? raw : {}
        const role = cur.role != null ? String(cur.role).toLowerCase() : ''
        if (role === 'debugger') {
          if (typeof uni !== 'undefined' && uni && typeof uni.reLaunch === 'function') {
            uni.reLaunch({ url: '/pages/index/index' })
          } else if (typeof uni !== 'undefined' && uni && typeof uni.switchTab === 'function') {
            uni.switchTab({ url: '/pages/index/index' })
          }
          return true
        }
      }
    } catch (e) {}
    return false
  },
  onShow() {
    this.initPageSize()
    this.initCurrentUser()
    if (!this.isEngineeringDepartment()) {
      this.handleDepartmentDenied()
      return
    }
    this.reload()
  },
  async onPullDownRefresh() {
    try {
      this.initPageSize()
      this.initCurrentUser()
      await this.reload()
    } catch (e) {
    } finally {
      if (typeof uni !== 'undefined' && uni && typeof uni.stopPullDownRefresh === 'function') {
        uni.stopPullDownRefresh()
      }
    }
  },
  computed: {
    tabScopedOrders() {
      const list = Array.isArray(this.allOrders) ? this.allOrders : []
      const uname = String(this.currentUsername || '').trim()
      const roleLower = String(this.currentRole || '').toLowerCase()
      const isFullViewRole =
        roleLower === 'developer' ||
        roleLower === 'develop' ||
        roleLower === 'admin' ||
        roleLower === 'admin_2' ||
        roleLower === 'judge' ||
        roleLower === 'achive' ||
        roleLower === 'archive'
      let base = list.filter((it) => {
        const dn = it && it.debuggername ? String(it.debuggername).trim() : ''
        if (!dn.length) return false
        const skipDebug = !!(it && it.skipDebug)
        if (skipDebug || dn === '无需调试') return false
        const s = it && it.status ? String(it.status).toLowerCase() : ''
        if (s === 'cancelled') return false
        return true
      })

      const filterByMineScope = (arr) => {
        if (!uname) {
          return []
        }
        if (!isFullViewRole) {
          return arr.filter((it) => {
            const creatorRaw =
              (it && it.creatorUsername != null ? String(it.creatorUsername) : '') ||
              (it && it.creator != null ? String(it.creator) : '')
            const creator = creatorRaw.trim()
            const debuggerU =
              it && it.debuggerUsername != null ? String(it.debuggerUsername).trim() : ''
            const dn = it && it.debuggername != null ? String(it.debuggername).trim() : ''
            if ((it && it.skipDebug) || dn === '无需调试') return false
            if (creator && creator === uname) return true
            if (debuggerU && debuggerU === uname) return true
            return false
          })
        }
        return arr
      }

      if (this.activeTab === 'undebugged') {
        base = filterByMineScope(base).filter((it) => {
          const s = it && it.debugStatus ? String(it.debugStatus).toLowerCase() : ''
          return s !== 'debugged'
        })
      } else if (this.activeTab === 'debugged') {
        base = filterByMineScope(base).filter((it) => {
          const s = it && it.debugStatus ? String(it.debugStatus).toLowerCase() : ''
          return s === 'debugged'
        })
      } else if (this.activeTab === 'pool') {
        base = base.filter((it) => {
          const s = it && it.debugStatus ? String(it.debugStatus).toLowerCase() : ''
          const dn = it && it.debuggername != null ? String(it.debuggername).trim() : ''
          if ((it && it.skipDebug) || dn === '无需调试') return false
          return s === 'debugged'
        })
      }
      return base
    },
    debuggerFilterOptions() {
      const list = Array.isArray(this.tabScopedOrders) ? this.tabScopedOrders : []
      const names = []
      list.forEach((it) => {
        const dn = it && it.debuggername != null ? String(it.debuggername).trim() : ''
        if (!dn) return
        if (dn === '无需调试') return
        if (!names.includes(dn)) {
          names.push(dn)
        }
      })
      return names.sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'))
    },
    filteredOrders() {
      let base = Array.isArray(this.tabScopedOrders) ? this.tabScopedOrders : []
      const selectedDebugger = String(this.selectedDebugger || '').trim()
      if (selectedDebugger) {
        base = base.filter((it) => {
          const dn = it && it.debuggername != null ? String(it.debuggername).trim() : ''
          return dn === selectedDebugger
        })
      }

      const kw = String(this.searchKeyword || '').trim()
      if (!kw) return base
      const lower = kw.toLowerCase()
      return base.filter((it) => {
        const name = it && it.projectName ? String(it.projectName) : ''
        const di = it && it.debugInfo ? it.debugInfo : null
        const remark =
          di && di.remark != null ? String(di.remark) : ''
        const operator =
          di && di.operatorUsername != null ? String(di.operatorUsername) : ''
        const haystack = (name + ' ' + remark + ' ' + operator).toLowerCase()
        return haystack.indexOf(lower) !== -1
      })
    },
    totalPages() {
      const total = this.filteredOrders.length
      if (!total) return 1
      const size = this.pageSize > 0 ? this.pageSize : 20
      return Math.ceil(total / size)
    },
    pagedOrders() {
      const list = this.filteredOrders
      const size = this.pageSize > 0 ? this.pageSize : 20
      const totalPage = Math.max(1, Math.ceil(list.length / size))
      let page = this.currentPage || 1
      if (page > totalPage) page = totalPage
      if (page < 1) page = 1
      const start = (page - 1) * size
      const end = start + size
      return list.slice(start, end)
    }
  },
  watch: {
    debuggerFilterOptions() {
      this.ensureSelectedDebuggerValid()
    }
  },
  methods: {
    normalizeDepartmentList(rawDepartments, primaryDepartment) {
      const result = []
      const append = (value) => {
        if (value == null) return
        const text = String(value).trim()
        if (!text) return
        text
          .split(/[，,、/;\s]+/)
          .map((it) => it.trim())
          .filter((it) => !!it)
          .forEach((it) => {
            if (!result.includes(it)) {
              result.push(it)
            }
          })
      }
      if (Array.isArray(rawDepartments)) {
        rawDepartments.forEach((it) => append(it))
      } else {
        append(rawDepartments)
      }
      append(primaryDepartment)
      return result
    },
    isEngineeringDepartment() {
      const list = this.normalizeDepartmentList(
        this.currentUserDepartments,
        this.currentUserDepartment
      )
      return list.includes('工程部')
    },
    handleDepartmentDenied() {
      if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
        uni.showToast({
          title: '您当前的部门或角色无权访问，请切换相应部门或角色',
          icon: 'none'
        })
      }
      setTimeout(() => {
        if (typeof uni !== 'undefined' && uni && typeof uni.navigateBack === 'function') {
          uni.navigateBack({
            fail: () => {
              if (typeof uni !== 'undefined' && uni && typeof uni.reLaunch === 'function') {
                uni.reLaunch({ url: '/pages/project/home' })
              }
            }
          })
        } else if (typeof uni !== 'undefined' && uni && typeof uni.reLaunch === 'function') {
          uni.reLaunch({ url: '/pages/project/home' })
        }
      }, 300)
    },
    initPageSize() {
      let size = 20
      try {
        if (
          typeof uni !== 'undefined' &&
          uni &&
          typeof uni.getSystemInfoSync === 'function'
        ) {
          const info = uni.getSystemInfoSync()
          const platform =
            info && info.platform ? String(info.platform).toLowerCase() : ''
          if (platform === 'android' || platform === 'ios') {
            size = 15
          }
        }
      } catch (e) {}
      this.pageSize = size
    },
    switchTab(tab) {
      if (this.activeTab === tab) return
      this.activeTab = tab
      this.selectedDebugger = ''
      this.currentPage = 1
    },
    ensureSelectedDebuggerValid() {
      const selected = String(this.selectedDebugger || '').trim()
      if (!selected) return
      const options = Array.isArray(this.debuggerFilterOptions) ? this.debuggerFilterOptions : []
      if (!options.includes(selected)) {
        this.selectedDebugger = ''
        this.currentPage = 1
      }
    },
    openDebuggerFilter() {
      const options = Array.isArray(this.debuggerFilterOptions) ? this.debuggerFilterOptions : []
      const labels = ['全部调试人员', ...options]
      if (typeof uni !== 'undefined' && uni && typeof uni.showActionSheet === 'function') {
        uni.showActionSheet({
          itemList: labels,
          success: (res) => {
            const idx = res && typeof res.tapIndex === 'number' ? res.tapIndex : -1
            if (idx <= 0) {
              this.selectedDebugger = ''
              this.currentPage = 1
              return
            }
            const picked = labels[idx] || ''
            this.selectedDebugger = picked
            this.currentPage = 1
          }
        })
      }
    },
    initCurrentUser() {
      try {
        if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
          const raw = uni.getStorageSync('current_user')
          const cur = raw != null ? raw : {}
          this.currentUser = cur
          const role = cur.role != null ? String(cur.role) : ''
          this.currentRole = role
          this.currentCompany = cur.company != null ? String(cur.company) : ''
          this.currentUsername = cur.username != null ? String(cur.username) : ''
          const department = cur && cur.department ? String(cur.department) : ''
          const departments = this.normalizeDepartmentList(
            cur && cur.departments ? cur.departments : null,
            department
          )
          this.currentUserDepartment = department
          this.currentUserDepartments = departments
        }
      } catch (e) {
        this.currentUser = null
        this.currentRole = ''
        this.currentCompany = ''
        this.currentUsername = ''
        this.currentUserDepartment = ''
        this.currentUserDepartments = []
      }
    },
    async reload() {
      try {
        this.loading = true
        const role = this.currentRole || ''
        const company = this.currentCompany || ''
        const username = this.currentUsername || ''
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'list',
            data: {
              role,
              company,
              username,
              viewScope: 'debug_pool'
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && Array.isArray(rr.data)) {
          this.allOrders = rr.data
          this.ensureSelectedDebuggerValid()
          this.currentPage = 1
        } else {
          this.allOrders = []
          this.ensureSelectedDebuggerValid()
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: rr && rr.message ? String(rr.message) : '加载失败',
              icon: 'none'
            })
          }
        }
      } catch (e) {
        this.allOrders = []
        this.ensureSelectedDebuggerValid()
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '加载失败',
            icon: 'none'
          })
        }
      } finally {
        this.loading = false
      }
    },
    handleSearch() {
      const v = String(this.searchKeyword || '').trim()
      this.searchKeyword = v
      this.currentPage = 1
    },
    formatDateTime(ts) {
      const n = typeof ts === 'number' ? ts : 0
      if (!n) return '-'
      const d = new Date(n)
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      const hh = String(d.getHours()).padStart(2, '0')
      const mm = String(d.getMinutes()).padStart(2, '0')
      const ss = String(d.getSeconds()).padStart(2, '0')
      return `${y}-${m}-${day} ${hh}:${mm}:${ss}`
    },
    getDebugStatusText(status) {
      const s = String(status || '').toLowerCase()
      if (s === 'debugged') return '已调试'
      return '未调试'
    },
    getDebugStatusClass(status) {
      const s = String(status || '').toLowerCase()
      if (s === 'debugged') return 'status-archived'
      return 'status-not-started'
    },
    goPrevPage() {
      if (this.currentPage > 1) {
        this.currentPage = this.currentPage - 1
      }
    },
    goNextPage() {
      const total = this.totalPages
      if (this.currentPage < total) {
        this.currentPage = this.currentPage + 1
      }
    },
    goHome() {
      try {
        if (typeof uni !== 'undefined' && uni && typeof uni.reLaunch === 'function') {
          uni.reLaunch({ url: '/pages/index/index' })
        } else if (typeof uni !== 'undefined' && uni && typeof uni.switchTab === 'function') {
          uni.switchTab({ url: '/pages/index/index' })
        }
      } catch (e) {}
    },
    goToDetail(order) {
      if (!order || !order.id) return
      const id = encodeURIComponent(order.id)
      if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
        uni.navigateTo({
          url: '/pages/project/debug-detail?id=' + id
        })
      }
    }
  }
}
</script>

<style>
  .container {
    background-color: #ffffff;
    padding: 0 4px 20px;
    box-sizing: border-box;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }

  /* #ifdef H5 */
  .container {
    width: 70%;
    max-width: 70%;
    margin: 0 auto;
  }
  /* #endif */

  .system-header {
    background-color: #f8f9fa;
    padding: 12px 0 16px;
    border-bottom: 1px solid #e9ecef;
    width: 100%;
  }

  .title-container {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .system-title {
    font-size: 24px;
    font-weight: 700;
    color: #2c3e50;
    margin-bottom: 4px;
    text-align: center;
  }

  .title-underline {
    width: 156px;
    height: 4px;
    background: linear-gradient(90deg, #4e73df, #00b4d8);
    border-radius: 2px;
  }

  .content {
    padding-top: 16px;
  }

  .toolbar {
    display: flex;
    flex-direction: row;
    align-items: center;
    margin-bottom: 10px;
  }

  .filter-tabs {
    display: flex;
    flex-direction: row;
    justify-content: center;
    margin-bottom: 10px;
  }

  .filter-tabs-inner {
    display: flex;
    flex-direction: row;
  }

  .filter-tab {
    flex: 0 0 auto;
    min-width: 90px;
    height: 30px;
    line-height: 30px;
    margin-right: 8px;
    padding: 0 12px;
    border-radius: 16px;
    border: 1px solid #ddd;
    background-color: #f5f5f5;
    font-size: 12px;
    color: #333;
    text-align: center;
  }

  .filter-tab.active {
    background-color: #4e73df;
    border-color: #4e73df;
    color: #ffffff;
    font-weight: 700;
  }

  .debugger-filter-head {
    flex-direction: row;
    gap: 4px;
  }

  .debugger-filter-indicator {
    font-size: 10px;
    color: #4e73df;
    line-height: 1;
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

  .refresh-btn {
    margin-left: 8px;
    height: 32px;
    line-height: 32px;
    padding: 0 10px;
    font-size: 14px;
  }

  .table-container {
    margin-top: 10px;
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid #e0e0e0;
  }

  .table-scroll {
    width: 100%;
    max-height: 600px;
  }

  .table-inner {
    min-width: 100%;
  }

  .pagination-container {
    padding: 8px 10px;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    border-top: 1px solid #e0e0e0;
  }

  .page-btn {
    min-width: 70px;
    height: 28px;
    line-height: 28px;
    font-size: 12px;
    margin: 0 8px;
  }

  .page-info {
    font-size: 12px;
    color: #555;
  }

  .table-header {
    display: flex;
    flex-direction: row;
  }

  .table-row {
    display: flex;
    flex-direction: row;
  }

  .header-cell,
  .table-cell {
    height: 33px;
    min-height: 33px;
    padding: 8px 10px;
    font-size: 10px;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    border-right: 1px solid #e0e0e0;
    border-bottom: 1px solid #e0e0e0;
  }

  .header-cell {
    font-weight: 600;
    color: #333;
    justify-content: center;
    background-color: #f7f7f9;
  }

  .table-cell {
    color: #222;
  }

  .col-index {
    width: 60rpx;
    min-width: 60rpx;
    justify-content: center;
  }

  .action-col {
    width: 150rpx;
    min-width: 150rpx;
	
  }

  .status-col {
    width: 150rpx;
    min-width: 150rpx;
	justify-content: center;
  }

  .col-name {
    width: 280px;
    min-width: 280px;
    flex: 0 0 280px;
  }

  .table-cell.col-name {
    justify-content: flex-start;
  }

  .col-time {
    width: 220rpx;
    min-width: 220rpx;
    justify-content: center;
  }

  .col-debugger {
    width: 175rpx;
    min-width: 175rpx;
    justify-content: center;
  }

  /* #ifdef APP-PLUS */
  .col-index {
    width: 35px;
    min-width: 35px;
  }

  .status-col {
    width: 62px;
    min-width: 62px;
  }

  .col-name {
    width: 244px;
    min-width: 244px;
    flex: 0 0 244px;
  }

  .table-cell.col-name {
    justify-content: flex-start;
  }

  .col-debugger {
    width: 77px;
    min-width: 77px;
  }

  .col-time {
    width: 131px;
    min-width: 131px;
  }
  /* #endif */

  /* #ifdef H5 */
  .col-index {
    width: 60px;
    min-width: 60px;
  }

  .status-col {
    width: 90px;
    min-width: 90px;
  }

  .col-name {
    width: 696px;
    min-width: 696px;
    flex: 0 0 696px;
  }

  .table-cell.col-name {
    justify-content: flex-start;
  }

  .col-debugger {
    width: 110px;
    min-width: 110px;
  }

  .col-time {
    width: 140px;
    min-width: 140px;
  }

  .header-cell {
    font-size: 14px;
  }

  .table-cell {
    font-size: 12px;
  }
  /* #endif */

  .order-project-name {
    font-size: 12px;
    color: #1a64bf;
  }

  /* #ifdef APP-PLUS */
  .order-project-name {
    display: -webkit-box;
    overflow: hidden;
    text-overflow: ellipsis;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    word-break: break-all;
  }

  .table-cell,
  .order-project-name,
  .action-link,
  .status-tag,
  .empty-text,
  .loading-text {
    font-size: 10px;
  }
  /* #endif */

  .action-link {
    font-size: 10px;
    color: #14359f;
  }

  .status-tag {
    text-align: center;
  }

  .status-not-started {
    color: #ff3b30;
  }

  .status-archived {
    color: #28a745;
  }

  .empty-state,
  .loading-state {
    padding: 20px 10px;
    text-align: center;
  }

  .empty-text {
    font-size: 13px;
    color: #999;
  }

  .loading-text {
    font-size: 13px;
    color: #666;
  }
</style>
