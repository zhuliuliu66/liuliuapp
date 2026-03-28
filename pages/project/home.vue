<template>
  <view class="container">
    <view class="system-header">
      <view class="title-container">
        <text class="system-title">智能工程管理系统</text>
        <view class="title-underline"></view>
      </view>
    </view>

    <view class="modules-grid">
      <view
        class="module-item"
        v-for="m in modules"
        :key="m.key"
        @click="handleClick(m.key)"
      >
        <view class="module-icon">
          <text class="icon-text">{{ m.icon }}</text>
        </view>
        <text class="module-text">{{ m.label }}</text>
      </view>
    </view>

    <view class="overview-card">
      <view v-if="shouldShowProjectOverview()" class="section">
        <view class="section-header">
          <text class="section-title">工单分布统计表</text>
        </view>
        <view v-if="overviewLoading" class="loading-text">正在加载工单数据...</view>
        <view v-else class="summary-section">
          <view class="summary-card summary-card-total" @click="goToIndex()">
            <view class="summary-total-row">
              <text class="summary-total-label">工单总数</text>
              <text class="summary-total-value">{{ overviewTotal }}</text>
            </view>
          </view>
          <view class="summary-row summary-row-first">
            <view
              class="summary-card summary-card-link"
              @click="goToStatusList('not_started')"
            >
              <view class="summary-link-row">
                <text class="summary-label">未施工</text>
                <text class="summary-value">
                  {{ overviewStatusMap.not_started || 0 }}
                </text>
              </view>
            </view>
            <view
              class="summary-card summary-card-link"
              @click="goToStatusList('preparing')"
            >
              <view class="summary-link-row">
                <text class="summary-label">待交图</text>
                <text class="summary-value">
                  {{ overviewStatusMap.preparing || 0 }}
                </text>
              </view>
            </view>
            <view
              class="summary-card summary-card-link"
              @click="goToStatusList('in_progress')"
            >
              <view class="summary-link-row">
                <text class="summary-label">待稽核</text>
                <text class="summary-value">
                  {{ overviewStatusMap.in_progress || 0 }}
                </text>
              </view>
            </view>
            <view class="summary-card summary-card-timeout" @click="goToTimeoutList()">
              <view class="summary-link-row">
                <text class="summary-label">已超时</text>
                <text class="summary-value">{{ overviewTimeoutTotal }}</text>
              </view>
            </view>
          </view>
          <view class="summary-row summary-row-second">
            <view
              class="summary-card summary-card-link"
              @click="goToStatusList('archive_review')"
            >
              <view class="summary-link-row">
                <text class="summary-label">归档审核</text>
                <text class="summary-value">
                  {{ overviewStatusMap.archive_review || 0 }}
                </text>
              </view>
            </view>
            <view
              class="summary-card summary-card-link"
              @click="goToStatusList('archived')"
            >
              <view class="summary-link-row">
                <text class="summary-label">已归档</text>
                <text class="summary-value">
                  {{ overviewStatusMap.archived || 0 }}
                </text>
              </view>
            </view>
            <view
              class="summary-card summary-card-link"
              @click="goToStatusList('paused')"
            >
              <view class="summary-link-row">
                <text class="summary-label">已暂停</text>
                <text class="summary-value">
                  {{ overviewStatusMap.paused || 0 }}
                </text>
              </view>
            </view>
            <view
              class="summary-card summary-card-link"
              @click="goToStatusList('cancelled')"
            >
              <view class="summary-link-row">
                <text class="summary-label">已取消</text>
                <text class="summary-value">
                  {{ overviewStatusMap.cancelled || 0 }}
                </text>
              </view>
            </view>
          </view>
          <view v-if="overviewError" class="section-subtitle">
            {{ overviewError }}
          </view>
        </view>
      </view>
      <view v-if="shouldShowRelocationOverview()" class="section">
        <view class="section-header">
          <text class="section-title">迁改隐患工单统计表</text>
        </view>
        <view v-if="relocationOverviewLoading" class="loading-text">正在加载迁改工单数据...</view>
        <view v-else class="summary-section">
          <view class="summary-card summary-card-total summary-card-total-relocation" @click="goToRelocationIndex()">
            <view class="summary-total-row">
              <text class="summary-total-label">工单总数</text>
              <text class="summary-total-value">{{ relocationOverviewTotal }}</text>
            </view>
          </view>
          <view class="summary-row summary-row-first">
            <view
              class="summary-card summary-card-link"
              @click="goToRelocationStatusList('internal_review')"
            >
              <view class="summary-link-row">
                <text class="summary-label">内部审核</text>
                <text class="summary-value">
                  {{ relocationOverviewStatusMap.internal_review || 0 }}
                </text>
              </view>
            </view>
            <view
              class="summary-card summary-card-link"
              @click="goToRelocationStatusList('unicom_approval')"
            >
              <view class="summary-link-row">
                <text class="summary-label">联通审批</text>
                <text class="summary-value">
                  {{ relocationOverviewStatusMap.unicom_approval || 0 }}
                </text>
              </view>
            </view>
            <view
              class="summary-card summary-card-link"
              @click="goToRelocationStatusList('relocation_construction')"
            >
              <view class="summary-link-row">
                <text class="summary-label">迁改施工</text>
                <text class="summary-value">
                  {{ relocationOverviewStatusMap.relocation_construction || 0 }}
                </text>
              </view>
            </view>
            <view
              class="summary-card summary-card-link"
              @click="goToRelocationStatusList('upload_drawing')"
            >
              <view class="summary-link-row">
                <text class="summary-label">上传图纸</text>
                <text class="summary-value">
                  {{ relocationOverviewStatusMap.upload_drawing || 0 }}
                </text>
              </view>
            </view>
          </view>
          <view class="summary-row summary-row-second">
            <view
              class="summary-card summary-card-link"
              @click="goToRelocationStatusList('completion_review')"
            >
              <view class="summary-link-row">
                <text class="summary-label">完工审核</text>
                <text class="summary-value">
                  {{ relocationOverviewStatusMap.completion_review || 0 }}
                </text>
              </view>
            </view>
            <view
              class="summary-card summary-card-link"
              @click="goToRelocationStatusList('drawing_review')"
            >
              <view class="summary-link-row">
                <text class="summary-label">图纸审核</text>
                <text class="summary-value">
                  {{ relocationOverviewStatusMap.drawing_review || 0 }}
                </text>
              </view>
            </view>
            <view
              class="summary-card summary-card-link"
              @click="goToRelocationStatusList('archived')"
            >
              <view class="summary-link-row">
                <text class="summary-label">已归档</text>
                <text class="summary-value">
                  {{ relocationOverviewStatusMap.archived || 0 }}
                </text>
              </view>
            </view>
            <view class="summary-card summary-card-timeout" @click="goToRelocationTimeoutList()">
              <view class="summary-link-row">
                <text class="summary-label">已超时</text>
                <text class="summary-value">{{ relocationOverviewTimeoutTotal }}</text>
              </view>
            </view>
          </view>
          <view class="summary-row summary-row-second">
            <view
              class="summary-card summary-card-link"
              @click="goToRelocationStatusList('cancelled')"
            >
              <view class="summary-link-row">
                <text class="summary-label">已取消</text>
                <text class="summary-value">
                  {{ relocationOverviewStatusMap.cancelled || 0 }}
                </text>
              </view>
            </view>
            <view
              class="summary-card summary-card-link"
              @click="goToRelocationStatusList('rejected')"
            >
              <view class="summary-link-row">
                <text class="summary-label">已驳回</text>
                <text class="summary-value">
                  {{ relocationOverviewStatusMap.rejected || 0 }}
                </text>
              </view>
            </view>
            <view class="summary-card summary-card-empty"></view>
            <view class="summary-card summary-card-empty"></view>
          </view>
          <view v-if="relocationOverviewError" class="section-subtitle">
            {{ relocationOverviewError }}
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import {
  AUTH_DENIED_MESSAGE,
  getCurrentUserContext,
  canAccessButton
} from '../../utils/auth-permission.js'

const PROJECT_INDEX_PENDING_STATUS_KEY = 'project_index_pending_status'

export default {
  data() {
    return {
      title: '工程管理',
      modules: [],
      currentRole: '',
      currentUserRoles: [],
      currentUserUsername: '',
      currentUserCompany: '',
      currentUserDepartment: '',
      currentUserDepartments: [],
      authContext: null,
      overviewLoading: false,
      overviewTotal: 0,
      overviewStatusMap: {
        not_started: 0,
        in_progress: 0,
        preparing: 0,
        archive_review: 0,
        archived: 0,
        paused: 0,
        cancelled: 0
      },
      overviewTimeoutTotal: 0,
      overviewError: '',
      relocationOverviewLoading: false,
      relocationOverviewTotal: 0,
      relocationOverviewStatusMap: {
        hazard_reported: 0,
        internal_review: 0,
        unicom_approval: 0,
        relocation_construction: 0,
        completion_review: 0,
        upload_drawing: 0,
        drawing_review: 0,
        archived: 0,
        cancelled: 0,
        rejected: 0
      },
      relocationOverviewTimeoutTotal: 0,
      relocationOverviewError: ''
    }
  },
  onLoad() {
    try {
      if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
        const raw = uni.getStorageSync('current_user')
        const cur = raw != null ? raw : {}
        const ctx = getCurrentUserContext(cur)
        this.authContext = ctx
        this.currentRole = ctx.role
        this.currentUserRoles = ctx.roles
        this.currentUserUsername = ctx.username
        this.currentUserCompany = ctx.company
        this.currentUserDepartment = ctx.department
        this.currentUserDepartments = ctx.departments
        if (ctx.roles.includes('debugger') && canAccessButton('/pages/project/home.vue', 'debug', ctx)) {
          if (typeof uni !== 'undefined' && uni && typeof uni.reLaunch === 'function') {
            uni.reLaunch({ url: '/pages/project/debug-list' })
          } else if (typeof uni !== 'undefined' && uni && typeof uni.redirectTo === 'function') {
            uni.redirectTo({ url: '/pages/project/debug-list' })
          }
          return
        }
      }
    } catch (e) {}
    this.initModules()
    if (this.shouldShowProjectOverview()) {
      this.loadOverview()
    }
    if (this.shouldShowRelocationOverview()) {
      this.loadRelocationOverview()
    }
  },
  methods: {
    getOverviewVisibility() {
      const departments = Array.isArray(this.currentUserDepartments) && this.currentUserDepartments.length > 0
        ? this.currentUserDepartments
        : this.currentUserDepartment
        ? [this.currentUserDepartment]
        : []
      const normalized = departments
        .map((item) => (item == null ? '' : String(item).trim()))
        .filter((item) => !!item)
      if (!normalized.length) {
        return {
          showProjectOverview: true,
          showRelocationOverview: true
        }
      }
      const hasEngineeringDepartment = normalized.includes('工程部')
      const hasMaintenanceDepartment = normalized.includes('维护部')
      return {
        showProjectOverview: hasEngineeringDepartment,
        showRelocationOverview: hasMaintenanceDepartment
      }
    },
    shouldShowProjectOverview() {
      const visibility = this.getOverviewVisibility()
      return !!visibility.showProjectOverview
    },
    shouldShowRelocationOverview() {
      const visibility = this.getOverviewVisibility()
      return !!visibility.showRelocationOverview
    },
    canAccessModule(buttonKey) {
      const ctx = this.authContext || {
        role: this.currentRole || '',
        roles: Array.isArray(this.currentUserRoles) ? this.currentUserRoles : [],
        departments: Array.isArray(this.currentUserDepartments) ? this.currentUserDepartments : []
      }
      const basePass = canAccessButton('/pages/project/home.vue', buttonKey, ctx)
      if (!basePass) return false
      if (buttonKey !== 'admin') return true
      const roles = Array.isArray(ctx.roles) ? ctx.roles : []
      const departments = Array.isArray(ctx.departments) ? ctx.departments : []
      const isManger = roles.includes('manger')
      if (!isManger) return true
      return departments.includes('工程部')
    },
    initModules() {
      const all = [
        { key: 'create', icon: '新', label: '新建工程' },
        { key: 'statistics', icon: '统', label: '工单统计' },
        { key: 'debug', icon: '调', label: '调试工单' },
        { key: 'admin', icon: '管', label: '工程信息库' },
        { key: 'relocation', icon: '迁', label: '迁改工程' }
      ]
      this.modules = all.filter((item) => this.canAccessModule(item.key))
    },
    handleClick(key) {
      if (!this.canAccessModule(key)) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: AUTH_DENIED_MESSAGE,
            icon: 'none'
          })
        }
        return
      }
      switch (key) {
        case 'create':
          if (typeof uni !== 'undefined' && uni) {
            if (typeof uni.navigateTo === 'function') {
              uni.navigateTo({ url: '/pages/project/index' })
            } else if (typeof uni.redirectTo === 'function') {
              uni.redirectTo({ url: '/pages/project/index' })
            } else if (typeof uni.reLaunch === 'function') {
              uni.reLaunch({ url: '/pages/project/index' })
            }
          }
          break
        case 'statistics':
          if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
            uni.navigateTo({ url: '/pages/project/statistics' })
          }
          break
        case 'debug':
          if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
            uni.navigateTo({ url: '/pages/project/debug-list' })
          }
          break
        case 'relocation':
          if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
            uni.navigateTo({ url: '/pages/project/relocation/index' })
          }
          break
        case 'admin':
          if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
            uni.navigateTo({ url: '/pages/project/maintenance' })
          }
          break
        default:
          break
      }
    },
    async loadOverview() {
      this.overviewLoading = true
      this.overviewError = ''
      try {
        let company = this.currentUserCompany || ''
        let username = this.currentUserUsername || ''
        let role = this.currentRole || ''
        if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
          if (!company || !username || !role) {
            const raw = uni.getStorageSync('current_user')
            const cur = raw != null ? raw : {}
            if (!username) {
              username = cur && cur.username != null ? String(cur.username) : ''
            }
            if (!role) {
              role = cur && cur.role != null ? String(cur.role).toLowerCase() : ''
            }
            if (!company) {
              company = cur && cur.company != null ? String(cur.company) : ''
            }
            this.currentRole = role
            this.currentUserUsername = username
            this.currentUserCompany = company
          }
        }
        if (typeof uniCloud !== 'undefined' && uniCloud && typeof uniCloud.callFunction === 'function') {
          const res = await uniCloud.callFunction({
            name: 'work-order',
            data: {
              action: 'list',
              data: {
                company: company || '',
                username: username || '',
                role: role || ''
              }
            }
          })
          const rr = res && res.result ? res.result : null
          if (rr && rr.code === 200 && Array.isArray(rr.data)) {
            const list = rr.data || []
            this.applyOverviewFromOrders(list)
          } else {
            this.overviewError = (rr && rr.message) || '工单概览加载失败'
            this.applyOverviewFromOrders([])
          }
        } else {
          this.applyOverviewFromOrders([])
        }
      } catch (e) {
        this.overviewError = '工单概览加载失败'
        this.applyOverviewFromOrders([])
      } finally {
        this.overviewLoading = false
      }
    },
    applyOverviewFromOrders(orders) {
      const list = Array.isArray(orders) ? orders : []
      const counters = {
        not_started: 0,
        in_progress: 0,
        preparing: 0,
        archive_review: 0,
        archived: 0,
        paused: 0,
        cancelled: 0
      }
      let timeoutTotal = 0
      list.forEach((item) => {
        if (!item) return
        const s = item.status != null ? String(item.status) : 'not_started'
        const key = s || 'not_started'
        if (counters[key] == null) {
          counters[key] = 0
        }
        counters[key] += 1
        if (item.timeout) {
          timeoutTotal += 1
        }
      })
      this.overviewTotal = list.length
      this.overviewStatusMap = counters
      this.overviewTimeoutTotal = timeoutTotal
    },
    async loadRelocationOverview() {
      this.relocationOverviewLoading = true
      this.relocationOverviewError = ''
      try {
        let company = this.currentUserCompany || ''
        let username = this.currentUserUsername || ''
        let role = this.currentRole || ''
        if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
          if (!company || !username || !role) {
            const raw = uni.getStorageSync('current_user')
            const cur = raw != null ? raw : {}
            if (!username) {
              username = cur && cur.username != null ? String(cur.username) : ''
            }
            if (!role) {
              role = cur && cur.role != null ? String(cur.role).toLowerCase() : ''
            }
            if (!company) {
              company = cur && cur.company != null ? String(cur.company) : ''
            }
            this.currentRole = role
            this.currentUserUsername = username
            this.currentUserCompany = company
          }
        }
        if (typeof uniCloud !== 'undefined' && uniCloud && typeof uniCloud.callFunction === 'function') {
          const res = await uniCloud.callFunction({
            name: 'relocation-work-order',
            data: {
              action: 'list',
              data: {
                company: company || '',
                username: username || '',
                role: role || '',
                module: 'relocation'
              }
            }
          })
          const rr = res && res.result ? res.result : null
          if (rr && rr.code === 200 && Array.isArray(rr.data)) {
            const list = rr.data || []
            this.applyRelocationOverviewFromOrders(list)
          } else {
            this.relocationOverviewError = (rr && rr.message) || '迁改工单概览加载失败'
            this.applyRelocationOverviewFromOrders([])
          }
        } else {
          this.applyRelocationOverviewFromOrders([])
        }
      } catch (e) {
        this.relocationOverviewError = '迁改工单概览加载失败'
        this.applyRelocationOverviewFromOrders([])
      } finally {
        this.relocationOverviewLoading = false
      }
    },
    applyRelocationOverviewFromOrders(orders) {
      const list = Array.isArray(orders) ? orders : []
      const counters = {
        hazard_reported: 0,
        internal_review: 0,
        unicom_approval: 0,
        relocation_construction: 0,
        completion_review: 0,
        upload_drawing: 0,
        drawing_review: 0,
        archived: 0,
        cancelled: 0,
        rejected: 0
      }
      let timeoutTotal = 0
      list.forEach((item) => {
        if (!item) return
        const s = item.status != null ? String(item.status) : 'hazard_reported'
        const key = s || 'hazard_reported'
        if (counters[key] == null) {
          counters[key] = 0
        }
        counters[key] += 1
        const timeoutInfo = this.calculateRelocationTimeoutStatus(item)
        if (timeoutInfo.timeout) {
          timeoutTotal += 1
        }
      })
      this.relocationOverviewTotal = list.length
      this.relocationOverviewStatusMap = counters
      this.relocationOverviewTimeoutTotal = timeoutTotal
    },
    calculateRelocationTimeoutStatus(order) {
      if (!order || !order.status) {
        return { timeout: false, willTimeoutSoon: false }
      }
      const now = Date.now()
      const createTime = Number(order.createTime || 0)
      const timeLimitMap = {
        internal_review: 3 * 24 * 60 * 60 * 1000,
        unicom_approval: 10 * 24 * 60 * 60 * 1000,
        relocation_construction: 15 * 24 * 60 * 60 * 1000,
        completion_review: 7 * 24 * 60 * 60 * 1000,
        upload_drawing: 10 * 24 * 60 * 60 * 1000
      }
      const status = String(order.status || '')
      const timeLimit = timeLimitMap[status]
      if (!timeLimit || !createTime) {
        return { timeout: false, willTimeoutSoon: false }
      }
      const elapsed = now - createTime
      return {
        timeout: elapsed > timeLimit,
        willTimeoutSoon: elapsed > timeLimit * 0.8
      }
    },
    goToRelocationIndex() {
      this.goToRelocationList('')
    },
    goToRelocationStatusList(statusKey) {
      const key = statusKey || ''
      const whiteList = [
        'hazard_reported',
        'internal_review',
        'unicom_approval',
        'relocation_construction',
        'completion_review',
        'upload_drawing',
        'drawing_review',
        'archived',
        'cancelled',
        'rejected'
      ]
      let target = ''
      if (whiteList.includes(key)) {
        target = key
      }
      this.goToRelocationList(target)
    },
    goToRelocationTimeoutList() {
      this.goToRelocationList('')
    },
    goToRelocationList(statusKey) {
      const key = statusKey ? String(statusKey) : ''
      const query = key ? '?status=' + encodeURIComponent(key) : ''
      if (typeof uni !== 'undefined' && uni) {
        if (typeof uni.navigateTo === 'function') {
          uni.navigateTo({ url: '/pages/project/relocation/index' + query })
          return
        }
        if (typeof uni.redirectTo === 'function') {
          uni.redirectTo({ url: '/pages/project/relocation/index' + query })
          return
        }
        if (typeof uni.reLaunch === 'function') {
          uni.reLaunch({ url: '/pages/project/relocation/index' + query })
        }
      }
    },
    goToIndex() {
      this.goToProjectIndex('')
    },
    goToStatusList(statusKey) {
      const key = statusKey || ''
      const whiteList = [
        'not_started',
        'in_progress',
        'preparing',
        'archive_review',
        'archived',
        'paused',
        'cancelled'
      ]
      let target = ''
      if (whiteList.includes(key)) {
        target = key
      }
      this.goToProjectIndex(target)
    },
    goToTimeoutList() {
      this.goToProjectIndex('')
    },
    goToProjectIndex(statusKey) {
      const key = statusKey ? String(statusKey) : ''
      const query = key ? '?status=' + encodeURIComponent(key) : ''
      if (typeof uni !== 'undefined' && uni) {
        if (typeof uni.setStorageSync === 'function') {
          if (key) {
            uni.setStorageSync(PROJECT_INDEX_PENDING_STATUS_KEY, key)
          } else if (typeof uni.removeStorageSync === 'function') {
            uni.removeStorageSync(PROJECT_INDEX_PENDING_STATUS_KEY)
          }
        }
        if (typeof uni.navigateTo === 'function') {
          uni.navigateTo({
            url: '/pages/project/index' + query
          })
          return
        }
        if (typeof uni.redirectTo === 'function') {
          uni.redirectTo({ url: '/pages/project/index' + query })
          return
        }
        if (typeof uni.reLaunch === 'function') {
          uni.reLaunch({ url: '/pages/project/index' + query })
        }
      }
    }
  }
}
</script>

<style>
  .container {
    background: #ffffff;
    flex: 1;
    padding: 0 20px 20px;
    display: flex;
    flex-direction: column;
  }

  .system-header {
    width: 100%;
    margin-bottom: 20px;
    padding: 20px 0 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .title-container {
    text-align: center;
    position: relative;
    z-index: 2;
  }

  .system-title {
    font-size: 28px;
    color: #333333;
    font-weight: bold;
    text-align: center;
    margin-bottom: 8px;
    position: relative;
    z-index: 3;
    text-shadow: 0 2px 4px rgba(255, 255, 255, 0.3);
  }

  .title-underline {
    width: 230px;
    height: 3px;
    background: linear-gradient(90deg, #4facfe 0%, #00f2fe 100%);
    margin: 0 auto;
    border-radius: 2px;
  }

  .modules-grid {
    display: flex;
    flex-direction: row;
    flex-wrap: nowrap;
    justify-content: space-between;
  }

  .modules-grid .module-item {
    flex: 1;
    margin-right: 12px;
  }

  .modules-grid .module-item:last-child {
    margin-right: 0;
  }

  .module-item {
    width: 100%;
    min-height: 80px;
    padding: 8px 4px 2px;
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
    width: 40px;
    height: 40px;
    background: linear-gradient(135deg, #4A90E2, #357ABD);
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 5px;
    box-shadow: 0 6px 10px rgba(74, 144, 226, 0.4);
  }

  .icon-text {
    font-size: 11px;
    color: #ffffff;
    font-weight: bold;
  }

  .module-text {
    font-size: 10px;
    color: #333333;
    font-weight: normal;
    text-align: center;
    margin-bottom: 0;
    line-height: 1.2;
  }

  .overview-card {
    margin-top: 10px;
  }

  .loading-text {
    text-align: center;
    font-size: 14px;
    color: #666666;
    padding: 40px 0;
  }

  .summary-section {
    display: flex;
    flex-direction: column;
    margin-bottom: 16px;
  }

  .summary-row {
    display: flex;
    flex-direction: row;
    margin-top: 8px;
  }

  .summary-card {
    flex: 1;
    background-color: #ffffff;
    border-radius: 8px;
    padding: 10px 12px;
    margin-bottom: 10px;
    margin-right: 8px;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
    box-sizing: border-box;
    border: 1px solid #e5e5e5;
  }

  .summary-card-link,
  .summary-card-timeout {
    padding: 5px 2px;
  }

  .summary-card-total {
    flex-basis: 100%;
    margin-right: 0;
    background: linear-gradient(135deg, #4e73df, #1cc88a);
  }

  .summary-card-total-relocation {
    background: linear-gradient(135deg, #4784ac, #ad9eff);
  }

  .summary-card-empty {
    background-color: transparent;
    border: none;
    box-shadow: none;
  }

  .summary-row .summary-card:last-child {
    margin-right: 0;
  }

  .summary-card-total .summary-label {
    color: #f0f2f5;
  }

  .summary-card-total .summary-value {
    color: #ffffff;
  }

  .summary-total-row {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }

  .summary-total-label {
    font-size: 13px;
    color: #f0f2f5;
  }

  .summary-total-value {
    font-size: 22px;
    font-weight: 700;
    color: #ffffff;
  }

  .summary-link-row {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  .summary-label {
    font-size: 13px;
    color: #666666;
    margin-bottom: 6px;
  }

  .summary-value {
    font-size: 20px;
    font-weight: 600;
    color: #2c3e50;
  }

  .summary-row .summary-value {
    position: relative;
    display: inline-block;
    margin-bottom: 2px;
  }

  .summary-row .summary-value::after {
    content: '';
    position: absolute;
    bottom: -2px;
    left: 50%;
    width: 20px;
    height: 1px;
    background-color: currentColor;
    transform: translateX(-50%);
  }

  .summary-card-link {
    cursor: pointer;
  }

  .summary-card-link .summary-label {
    color: #1e88e5;
    margin-bottom: 4px;
  }

  .summary-card-link .summary-value {
    color: #1e88e5;
    margin-top: 0;
  }

  .summary-row-first .summary-label,
  .summary-row-first .summary-value {
    color: #e74c3c;
  }

  .summary-row-first .summary-card-link .summary-label,
  .summary-row-first .summary-card-link .summary-value {
    color: #e74c3c;
  }

  .summary-row-second .summary-label,
  .summary-row-second .summary-value {
    color: #999999;
  }

  .summary-row-second .summary-card-link .summary-label,
  .summary-row-second .summary-card-link .summary-value {
    color: #999999;
  }

  .section {
    margin-bottom: 20px;
    padding: 12px 12px 14px;
    background-color: #ffffff;
    border-radius: 8px;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
    border: 1px solid #e5e5e5;
  }

  .section-header {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    margin-bottom: 0;
  }

  .section-title {
    display: block;
    width: 100%;
    font-size: 16px;
    font-weight: 600;
    color: #333333;
    text-align: center;
    margin-bottom: 10px;
  }

  .section-subtitle {
    font-size: 12px;
    color: #888888;
    margin-bottom: 8px;
    text-align: center;
  }
</style>
