<template>
  <view class="container">
    <view class="system-header">
      <view class="title-container">
        <text class="system-title">工单统计</text>
        <view class="title-underline"></view>
      </view>
    </view>

    <view class="content">
      <view v-if="loading" class="loading-text">正在加载工单数据...</view>
      <view v-else>
        <view class="section">
          <text class="section-title">总体概览</text>
          <view class="summary-section">
            <view class="summary-card summary-card-total">
              <text class="summary-label">工单总数</text>
              <text class="summary-value">{{ totalCount }}</text>
            </view>
            <view class="summary-row summary-row-first">
              <view
                class="summary-card summary-card-link"
                @click="goToStatusList('not_started')"
              >
                <view class="summary-link-row">
                  <text class="summary-label">未施工</text>
                  <text class="summary-value">
                    {{ statusCountMap.not_started || 0 }}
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
                    {{ statusCountMap.preparing || 0 }}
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
                    {{ statusCountMap.in_progress || 0 }}
                  </text>
                </view>
              </view>
              <view class="summary-card summary-card-timeout">
                <view class="summary-link-row">
                  <text class="summary-label">已超时</text>
                  <text class="summary-value">{{ timeoutTotalCount }}</text>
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
                    {{ statusCountMap.archive_review || 0 }}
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
                    {{ statusCountMap.archived || 0 }}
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
                    {{ statusCountMap.paused || 0 }}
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
                    {{ statusCountMap.cancelled || 0 }}
                  </text>
                </view>
              </view>
            </view>
          </view>
        </view>

        <view class="section">
          <text class="section-title">工单阶段分布图</text>
          <view v-if="!totalCount" class="empty-text">暂无工单数据</view>
          <view v-else class="pie-row">
            <canvas
              canvas-id="statusPie"
              id="statusPie"
              type="2d"
              class="pie-canvas"
            ></canvas>
            <view class="pie-legend">
              <view
                v-for="(item, index) in statusStats"
                :key="item.key"
                class="pie-legend-item"
              >
                <view
                  class="pie-legend-color"
                  :style="{ backgroundColor: getStatusColor(item.key, index) }"
                ></view>
                <text class="pie-legend-label">{{ item.label }}</text>
                <text class="pie-legend-value">{{ item.count }}</text>
              </view>
            </view>
          </view>
        </view>

        <view
          v-if="statisticsMode !== 'worker'"
          class="section"
        >
          <view class="section-header">
            <text class="section-title key-section-title">未施工工单分布图</text>
          </view>
          <view v-if="!keyNotStartedTotalCount" class="empty-text">
            暂无数据
          </view>
          <view v-else class="bar-card">
            <view class="key-chart-main">
              <view class="key-y-axis">
                <view class="key-y-axis-labels">
                  <text
                    v-for="tick in getKeyTicks(15, 3)"
                    :key="tick"
                    class="key-y-tick"
                  >
                    {{ tick }}
                  </text>
                </view>
              </view>
              <view class="key-chart-area">
                <view class="bar-chart-wrapper">
                  <view class="bar-chart">
                    <view
                      v-for="(item, index) in keyNotStartedDistribution"
                      :key="item.name"
                      class="bar-column"
                    >
                      <view class="bar-wrapper">
                        <view
                          v-if="item && item.count > 0"
                          class="bar-value-text"
                        >
                          <text>{{ item.count }}</text>
                        </view>
                        <view
                          class="bar-rect"
                          :style="[getKeyBarStyle(item.count, 15, index), { backgroundColor: '#e74c3c' }]"
                        ></view>
                      </view>
                    </view>
                  </view>
                  <view class="key-chart-x-axis"></view>
                </view>
                <view class="key-x-labels">
                  <text
                    v-for="item in keyNotStartedDistribution"
                    :key="item.name"
                    class="key-x-label"
                  >
                    {{ item.name }}
                  </text>
                </view>
              </view>
            </view>
          </view>
        </view>

        <view
          v-if="statisticsMode !== 'worker'"
          class="section"
        >
          <view class="section-header">
            <text class="section-title key-section-title">待交图工单分布图</text>
          </view>
          <view class="bar-card">
            <view class="key-chart-main">
              <view class="key-y-axis">
                <view class="key-y-axis-labels">
                  <text
                    v-for="tick in getKeyTicks(15, 3)"
                    :key="tick"
                    class="key-y-tick"
                  >
                    {{ tick }}
                  </text>
                </view>
              </view>
              <view class="key-chart-area">
                <view class="bar-chart-wrapper">
                  <view class="bar-chart">
                    <view
                      v-for="(item, index) in keyPreparingDistribution"
                      :key="item.name"
                      class="bar-column"
                    >
                      <view class="bar-wrapper">
                        <view
                          v-if="item && item.count > 0"
                          class="bar-value-text"
                        >
                          <text>{{ item.count }}</text>
                        </view>
                        <view
                          class="bar-rect"
                          :style="[getKeyBarStyle(item.count, 15, index), { backgroundColor: '#f6c23e' }]"
                        ></view>
                      </view>
                    </view>
                  </view>
                  <view class="key-chart-x-axis"></view>
                </view>
                <view class="key-x-labels">
                  <text
                    v-for="item in keyPreparingDistribution"
                    :key="item.name"
                    class="key-x-label"
                  >
                    {{ item.name }}
                  </text>
                </view>
              </view>
            </view>
          </view>
        </view>

        <view
          v-if="statisticsMode !== 'worker'"
          class="section"
        >
          <view class="section-header">
            <text class="section-title key-section-title">已归档工单分布图</text>
          </view>
          <view v-if="!keyArchivedTotalCount" class="empty-text">
            暂无数据
          </view>
          <view v-else class="bar-card">
            <view class="key-chart-main">
              <view class="key-y-axis">
                <view class="key-y-axis-labels">
                  <text
                    v-for="tick in getKeyTicks(50, 10)"
                    :key="tick"
                    class="key-y-tick"
                  >
                    {{ tick }}
                  </text>
                </view>
              </view>
              <view class="key-chart-area">
                <view class="bar-chart-wrapper">
                  <view class="bar-chart">
                    <view
                      v-for="(item, index) in keyArchivedDistribution"
                      :key="item.name"
                      class="bar-column"
                    >
                      <view class="bar-wrapper">
                        <view
                          v-if="item && item.count > 0"
                          class="bar-value-text"
                        >
                          <text>{{ item.count }}</text>
                        </view>
                        <view
                          class="bar-rect"
                          :style="[getKeyBarStyle(item.count, 50, index), { backgroundColor: '#2ecc71' }]"
                        ></view>
                      </view>
                    </view>
                  </view>
                  <view class="key-chart-x-axis"></view>
                </view>
                <view class="key-x-labels">
                  <text
                    v-for="item in keyArchivedDistribution"
                    :key="item.name"
                    class="key-x-label"
                  >
                    {{ item.name }}
                  </text>
                </view>
              </view>
            </view>
          </view>
        </view>

        <view
          v-if="statisticsMode !== 'worker'"
          class="section"
        >
          <view class="section-header">
            <text class="section-title">超时工单分布图</text>
          </view>
          <text class="section-subtitle">
            超时工单共 {{ timeoutTotalCount }} 条，按施工人员分布如下
          </text>
          <view class="bar-card">
            <view class="key-chart-main">
              <view class="key-y-axis">
                <view class="key-y-axis-labels">
                  <text
                    v-for="tick in getKeyTicks(10, 2)"
                    :key="tick"
                    class="key-y-tick"
                  >
                    {{ tick }}
                  </text>
                </view>
              </view>
              <view class="key-chart-area">
                <view class="bar-chart-wrapper">
                  <view class="bar-chart">
                    <view
                      v-for="(item, index) in timeoutWorkerDistribution"
                      :key="item.name"
                      class="bar-column"
                    >
                      <view class="bar-wrapper">
                        <view
                          v-if="item && item.count > 0"
                          class="bar-value-text"
                        >
                          <text>{{ item.count }}</text>
                        </view>
                        <view
                          class="bar-rect"
                          :style="[getKeyBarStyle(item.count, 10, index), { backgroundColor: '#fd7e14' }]"
                        ></view>
                      </view>
                    </view>
                  </view>
                  <view class="key-chart-x-axis"></view>
                </view>
                <view class="key-x-labels">
                  <text
                    v-for="item in timeoutWorkerDistribution"
                    :key="item.name"
                    class="key-x-label"
                  >
                    {{ item.name }}
                  </text>
                </view>
              </view>
            </view>
          </view>
        </view>

        <view class="section">
          <view class="section-header">
            <text class="section-title">关键节点趋势图</text>
          </view>
          <view class="trend-filters">
            <picker
              mode="selector"
              :range="trendCreatorOptions"
              range-key="label"
              @change="onTrendCreatorChange"
            >
              <view class="trend-select">
                <text class="trend-select-text">
                  {{ trendFilterCreator || '派单人员' }}
                </text>
                <text class="trend-select-arrow">▼</text>
              </view>
            </picker>
            <picker
              mode="selector"
              :range="trendWorkerOptions"
              range-key="label"
              @change="onTrendWorkerChange"
            >
              <view class="trend-select">
                <text class="trend-select-text">
                  {{ trendFilterWorker || '施工人员' }}
                </text>
                <text class="trend-select-arrow">▼</text>
              </view>
            </picker>
            <picker
              mode="selector"
              :range="trendAreaOptions"
              range-key="label"
              @change="onTrendAreaChange"
            >
              <view class="trend-select">
                <text class="trend-select-text">
                  {{ trendFilterArea || '区域' }}
                </text>
                <text class="trend-select-arrow">▼</text>
              </view>
            </picker>
            <picker
              mode="selector"
              :range="trendProjectTypeOptions"
              range-key="label"
              @change="onTrendProjectTypeChange"
            >
              <view class="trend-select">
                <text class="trend-select-text">
                  {{ trendFilterProjectType || '工程类别' }}
                </text>
                <text class="trend-select-arrow">▼</text>
              </view>
            </picker>
            <view class="trend-reset" @click="resetTrendFilters">
              <text class="trend-reset-text">重置</text>
            </view>
          </view>
          <view v-if="!trendHasData" class="empty-text">
            当前筛选下暂无数据
          </view>
          <view v-else class="trend-chart">
            <scroll-view scroll-x="true" class="trend-scroll">
              <canvas
                canvas-id="trendLine"
                id="trendLine"
                class="trend-line-canvas"
                :style="trendCanvasStyle"
              ></canvas>
            </scroll-view>
            <view class="trend-legend">
              <view class="trend-legend-item">
                <view class="trend-legend-color trend-legend-created"></view>
                <text class="trend-legend-text">未进场</text>
              </view>
              <view class="trend-legend-item">
                <view class="trend-legend-color trend-legend-started"></view>
                <text class="trend-legend-text">待稽核</text>
              </view>
              <view class="trend-legend-item">
                <view class="trend-legend-color trend-legend-finished"></view>
                <text class="trend-legend-text">待交图</text>
              </view>
            </view>
          </view>
        </view>

        <view
          v-if="statisticsMode !== 'worker'"
          class="section"
        >
          <view class="section-header">
            <text class="section-title">工程专业分布图</text>
          </view>
          <view class="trend-filters">
            <picker
              mode="selector"
              :range="trendWorkerOptions"
              range-key="label"
              @change="onDistWorkerChange"
            >
              <view class="trend-select">
                <text class="trend-select-text">
                  {{ distFilterWorker || '施工人员' }}
                </text>
                <text class="trend-select-arrow">▼</text>
              </view>
            </picker>
            <picker
              mode="selector"
              :range="statusOptions"
              range-key="label"
              @change="onDistStatusChange"
            >
              <view class="trend-select">
                <text class="trend-select-text">
                  {{ distStatusLabel }}
                </text>
                <text class="trend-select-arrow">▼</text>
              </view>
            </picker>
            <view class="trend-reset" @click="resetDistFilters">
              <text class="trend-reset-text">重置</text>
            </view>
          </view>
          <view v-if="!projectTypeOrderTotalCount" class="empty-text">
            暂无工程类别数据
          </view>
          <view v-else class="pie-row">
            <canvas
              canvas-id="typePie"
              id="typePie"
              type="2d"
              class="pie-canvas"
            ></canvas>
            <view class="pie-legend">
              <view
                v-for="(item, index) in projectTypeDistribution"
                :key="item.type"
                class="pie-legend-item"
              >
                <view
                  class="pie-legend-color"
                  :style="{ backgroundColor: getPieColor(index) }"
                ></view>
                <text class="pie-legend-label">{{ item.type }}</text>
                <text class="pie-legend-value">{{ item.count }}</text>
              </view>
            </view>
          </view>
        </view>

        <view
          v-if="statisticsMode !== 'worker'"
          class="section"
        >
          <view class="section-header">
            <text class="section-title">工程区域分布图</text>
          </view>
          <view class="trend-filters">
            <picker
              mode="selector"
              :range="trendProjectTypeOptions"
              range-key="label"
              @change="onAreaProjectTypeChange"
            >
              <view class="trend-select">
                <text class="trend-select-text">
                  {{ areaFilterProjectType || '工程类别' }}
                </text>
                <text class="trend-select-arrow">▼</text>
              </view>
            </picker>
            <picker
              mode="selector"
              :range="statusOptions"
              range-key="label"
              @change="onAreaStatusChange"
            >
              <view class="trend-select">
                <text class="trend-select-text">
                  {{ areaStatusLabel }}
                </text>
                <text class="trend-select-arrow">▼</text>
              </view>
            </picker>
            <view class="trend-reset" @click="resetAreaFilters">
              <text class="trend-reset-text">重置</text>
            </view>
          </view>
          <view v-if="!areaOrderTotalCount" class="empty-text">
            暂无工程区域数据
          </view>
          <view v-else class="pie-row">
            <canvas
              canvas-id="areaPie"
              id="areaPie"
              type="2d"
              class="pie-canvas"
            ></canvas>
            <view class="pie-legend pie-legend-area">
              <view
                v-for="(item, index) in areaDistribution"
                :key="item.name"
                class="pie-legend-item"
              >
                <view
                  class="pie-legend-color"
                  :style="{ backgroundColor: getPieColor(index) }"
                ></view>
                <text class="pie-legend-label">{{ item.name }}</text>
                <text class="pie-legend-value">{{ item.count }}</text>
              </view>
            </view>
          </view>
        </view>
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
    return {
      loading: false,
      workOrders: [],
      workers: [],
      projectTypeStats: [],
      currentUserUsername: '',
      currentUserRole: '',
      currentUserRoles: [],
      currentUserCompany: '',
      statisticsMode: 'all',
      statusOptions: [
        { label: '全部阶段', value: '' },
        { label: '未施工', value: 'not_started' },
        { label: '待稽核', value: 'in_progress' },
        { label: '待交图', value: 'preparing' },
        { label: '归档审核', value: 'archive_review' },
        { label: '已归档', value: 'archived' },
        { label: '已暂停', value: 'paused' },
        { label: '已取消', value: 'cancelled' }
      ],
      selectedStatusIndex: 0,
      distFilterWorker: '',
      distFilterStatus: '',
      areaFilterProjectType: '',
      areaFilterStatus: '',
      trendFilterCreator: '',
      trendFilterWorker: '',
      trendFilterArea: '',
      trendFilterProjectType: '',
      trendCreatorOptions: [],
      trendWorkerOptions: [],
      trendAreaOptions: [],
      trendProjectTypeOptions: [],
      pieColors: ['#4e73df', '#1cc88a', '#f6c23e', '#36b9cc', '#e74c3c', '#8e44ad', '#2ecc71', '#3498db', '#9b59b6', '#fd7e14', '#ff6b6b', '#20c997'],
      statusColorMap: {
        not_started: '#e74c3c',
        in_progress: '#fd7e14',
        preparing: '#f6c23e',
        archive_review: '#8d6e63',
        archived: '#2ecc71',
        paused: '#8e44ad',
        cancelled: '#95a5a6'
      }
    }
  },
  onLoad(options) {
    const opt = options || {}
    const modeRaw =
      opt && opt.mode != null ? String(opt.mode).toLowerCase() : ''
    if (modeRaw === 'worker' || modeRaw === 'creator' || modeRaw === 'all') {
      this.statisticsMode = modeRaw
    } else {
      this.statisticsMode = 'all'
    }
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
    statisticsOrders() {
      const list = this.workOrders || []
      const mode = this.statisticsMode || 'all'
      const username = this.currentUserUsername || ''
      if (!list.length) return []
      if (!username) {
        return list
      }
      if (mode === 'worker') {
        return list.filter((order) => {
          if (!order) return false
          const wUser =
            order.workerUsername != null
              ? String(order.workerUsername).trim()
              : ''
          const wName =
            order.workerName != null ? String(order.workerName).trim() : ''
          if (!wUser && !wName) return false
          if (wUser && wUser === username) return true
          if (wName && wName === username) return true
          return false
        })
      }
      if (mode === 'creator') {
        return list.filter((order) => {
          if (!order) return false
          const cUser =
            order.creatorUsername != null
              ? String(order.creatorUsername).trim()
              : ''
          const cName =
            order.creator != null ? String(order.creator).trim() : ''
          if (!cUser && !cName) return false
          if (cUser && cUser === username) return true
          if (cName && cName === username) return true
          return false
        })
      }
      return list
    },
    totalCount() {
      const list = this.statisticsOrders || []
      return list.length
    },
    statusStats() {
      const list = this.statisticsOrders || []
      const statusDefs = [
        { key: 'not_started', label: '未施工' },
        { key: 'in_progress', label: '待稽核' },
        { key: 'preparing', label: '待交图' },
        { key: 'archive_review', label: '归档审核' },
        { key: 'archived', label: '已归档' },
        { key: 'paused', label: '已暂停' },
        { key: 'cancelled', label: '已取消' }
      ]
      const counters = {}
      list.forEach((item) => {
        if (!item) return
        const s = item.status != null ? String(item.status) : 'not_started'
        const key = s || 'not_started'
        if (!counters[key]) {
          counters[key] = 0
        }
        counters[key] += 1
      })
      return statusDefs.map((def) => {
        const count = counters[def.key] || 0
        return {
          key: def.key,
          label: def.label,
          count
        }
      })
    },
    statusCountMap() {
      const map = {}
      const list = this.statusStats || []
      list.forEach((item) => {
        if (!item || !item.key) return
        const k = item.key
        const c = Number(item.count || 0)
        map[k] = !isNaN(c) && c > 0 ? c : 0
      })
      return map
    },
    statusTotalCount() {
      const list = this.statusStats || []
      let total = 0
      list.forEach((item) => {
        if (!item) return
        const c = Number(item.count || 0)
        if (!isNaN(c) && c > 0) {
          total += c
        }
      })
      return total
    },
    maxStatusCount() {
      const list = this.statusStats || []
      if (!list.length) return 0
      let max = 0
      list.forEach((item) => {
        if (item && item.count > max) {
          max = item.count
        }
      })
      return max
    },
    allWorkers() {
      const list = this.workers || []
      const result = []
      list.forEach((u) => {
        if (!u) return
        const dept = u.department != null ? String(u.department).trim() : ''
        const depts = Array.isArray(u.departments) ? u.departments : []
        const deptText = [dept]
          .concat(
            depts
              .filter((d) => typeof d === 'string')
              .map((d) => d.trim())
          )
          .join(' ')
        if (!deptText || !deptText.includes('工程部')) {
          return
        }
        const nameStr = u.name != null ? String(u.name).trim() : ''
        const userStr = u.username != null ? String(u.username).trim() : ''
        const base = nameStr.length > 0 ? nameStr : userStr
        if (!base) return
        result.push(base)
      })
      result.sort()
      return result
    },
    keyNotStartedDistribution() {
      const list = this.statisticsOrders || []
      const raw = this.buildWorkerDistributionByStatus(list, 'not_started') || []
      return raw.map((item) => {
        if (!item) return null
        const name = item.name
        if (!name) return null
        const c = Number(item.count || 0)
        return {
          name,
          count: !isNaN(c) && c > 0 ? c : 0
        }
      }).filter((it) => !!it)
    },
    keyNotStartedTotalCount() {
      const list = this.keyNotStartedDistribution || []
      let total = 0
      list.forEach((item) => {
        if (!item) return
        const c = Number(item.count || 0)
        if (!isNaN(c) && c > 0) {
          total += c
        }
      })
      return total
    },
    keyPreparingDistribution() {
      const list = this.statisticsOrders || []
      const raw = this.buildWorkerDistributionByStatus(list, 'preparing') || []
      return raw.map((item) => {
        if (!item) return null
        const name = item.name
        if (!name) return null
        const c = Number(item.count || 0)
        return {
          name,
          count: !isNaN(c) && c > 0 ? c : 0
        }
      }).filter((it) => !!it)
    },
    keyPreparingTotalCount() {
      const list = this.keyPreparingDistribution || []
      let total = 0
      list.forEach((item) => {
        if (!item) return
        const c = Number(item.count || 0)
        if (!isNaN(c) && c > 0) {
          total += c
        }
      })
      return total
    },
    keyArchivedDistribution() {
      const list = this.statisticsOrders || []
      const raw = this.buildWorkerDistributionByStatus(list, 'archived') || []
      return raw.map((item) => {
        if (!item) return null
        const name = item.name
        if (!name) return null
        const c = Number(item.count || 0)
        return {
          name,
          count: !isNaN(c) && c > 0 ? c : 0
        }
      }).filter((it) => !!it)
    },
    keyNotStartedMaxCount() {
      const list = this.keyNotStartedDistribution || []
      let max = 0
      list.forEach((item) => {
        if (!item) return
        const c = Number(item.count || 0)
        if (!isNaN(c) && c > max) {
          max = c
        }
      })
      return max
    },
    keyPreparingMaxCount() {
      const list = this.keyPreparingDistribution || []
      let max = 0
      list.forEach((item) => {
        if (!item) return
        const c = Number(item.count || 0)
        if (!isNaN(c) && c > max) {
          max = c
        }
      })
      return max
    },
    keyArchivedTotalCount() {
      const list = this.keyArchivedDistribution || []
      let total = 0
      list.forEach((item) => {
        if (!item) return
        const c = Number(item.count || 0)
        if (!isNaN(c) && c > 0) {
          total += c
        }
      })
      return total
    },
    keyArchivedMaxCount() {
      const list = this.keyArchivedDistribution || []
      let max = 0
      list.forEach((item) => {
        if (!item) return
        const c = Number(item.count || 0)
        if (!isNaN(c) && c > max) {
          max = c
        }
      })
      return max
    },
    timeoutOrders() {
      const list = this.statisticsOrders || []
      return list.filter((item) => item && item.timeout)
    },
    timeoutTotalCount() {
      const list = this.timeoutOrders || []
      return list.length
    },
    timeoutWorkerDistribution() {
      const list = this.timeoutOrders || []
      const raw = this.buildWorkerDistribution(list) || []
      return raw.map((item) => {
        if (!item) return null
        const name = item.name
        if (!name) return null
        const c = Number(item.count || 0)
        return {
          name,
          count: !isNaN(c) && c > 0 ? c : 0
        }
      }).filter((it) => !!it)
    },
    timeoutWorkerTotalCount() {
      const list = this.timeoutWorkerDistribution || []
      let total = 0
      list.forEach((item) => {
        if (!item) return
        const c = Number(item.count || 0)
        if (!isNaN(c) && c > 0) {
          total += c
        }
      })
      return total
    },
    distFilteredOrders() {
      const list = this.statisticsOrders || []
      const workerName = (this.distFilterWorker || '').trim()
      const statusValue = this.distFilterStatus || ''
      if (!workerName && !statusValue) {
        return list
      }
      return list.filter((order) => {
        if (!order) return false
        if (workerName) {
          const wname = order.workerName != null ? String(order.workerName).trim() : ''
          if (wname !== workerName) {
            return false
          }
        }
        if (statusValue) {
          const st = order.status != null ? String(order.status) : ''
          if (st !== statusValue) {
            return false
          }
        }
        return true
      })
    },
    distStatusLabel() {
      const code = this.distFilterStatus || ''
      if (!code) {
        return '工单阶段'
      }
      const opts = this.statusOptions || []
      const hit = opts.find((o) => o && o.value === code)
      if (hit && hit.label) {
        return hit.label
      }
      return '工单阶段'
    },
    projectTypeDistribution() {
      const list = this.distFilteredOrders || []
      const map = {}
      list.forEach((order) => {
        if (!order) return
        const raw = order.projectType != null ? String(order.projectType) : ''
        const key = raw || '未填写工程类别'
        if (!map[key]) {
          map[key] = 0
        }
        map[key] += 1
      })
      const names = Object.keys(map)
      names.sort((a, b) => map[b] - map[a])
      return names.map((name) => ({
        type: name,
        count: map[name] || 0
      }))
    },
    projectTypeOrderTotalCount() {
      const list = this.projectTypeDistribution || []
      let total = 0
      list.forEach((item) => {
        if (!item) return
        const c = Number(item.count || 0)
        if (!isNaN(c) && c > 0) {
          total += c
        }
      })
      return total
    },
    areaFilteredOrders() {
      const list = this.statisticsOrders || []
      const typeName = (this.areaFilterProjectType || '').trim()
      const statusValue = this.areaFilterStatus || ''
      if (!typeName && !statusValue) {
        return list
      }
      return list.filter((order) => {
        if (!order) return false
        if (typeName) {
          const tname = order.projectType != null ? String(order.projectType).trim() : ''
          if (tname !== typeName) {
            return false
          }
        }
        if (statusValue) {
          const st = order.status != null ? String(order.status) : ''
          if (st !== statusValue) {
            return false
          }
        }
        return true
      })
    },
    areaStatusLabel() {
      const code = this.areaFilterStatus || ''
      if (!code) {
        return '工单阶段'
      }
      const opts = this.statusOptions || []
      const hit = opts.find((o) => o && o.value === code)
      if (hit && hit.label) {
        return hit.label
      }
      return '工单阶段'
    },
    areaDistribution() {
      const list = this.areaFilteredOrders || []
      const map = {}
      list.forEach((order) => {
        if (!order) return
        const raw = order.workArea != null ? String(order.workArea) : ''
        const key = raw || '未填写区域'
        if (!map[key]) {
          map[key] = 0
        }
        map[key] += 1
      })
      const names = Object.keys(map)
      names.sort((a, b) => map[b] - map[a])
      return names.map((name) => ({
        name,
        count: map[name] || 0
      }))
    },
    areaOrderTotalCount() {
      const list = this.areaDistribution || []
      let total = 0
      list.forEach((item) => {
        if (!item) return
        const c = Number(item.count || 0)
        if (!isNaN(c) && c > 0) {
          total += c
        }
      })
      return total
    },
    trendFilteredOrders() {
      const list = this.statisticsOrders || []
      const creatorKey = (this.trendFilterCreator || '').trim().toLowerCase()
      const workerKey = (this.trendFilterWorker || '').trim().toLowerCase()
      const areaKey = (this.trendFilterArea || '').trim().toLowerCase()
      const typeKey = (this.trendFilterProjectType || '').trim().toLowerCase()
      return list.filter((order) => {
        if (!order) return false
        if (creatorKey) {
          const creatorText = [
            order.creator || '',
            order.creatorUsername || ''
          ]
            .filter((v) => !!v)
            .join(' ')
            .toLowerCase()
          if (!creatorText.includes(creatorKey)) {
            return false
          }
        }
        if (workerKey) {
          const workerText = String(order.workerName || '')
            .toLowerCase()
          if (!workerText.includes(workerKey)) {
            return false
          }
        }
        if (areaKey) {
          const areaText = String(order.workArea || '')
            .toLowerCase()
          if (!areaText.includes(areaKey)) {
            return false
          }
        }
        if (typeKey) {
          const typeText = String(order.projectType || '')
            .toLowerCase()
          if (!typeText.includes(typeKey)) {
            return false
          }
        }
        return true
      })
    },
    monthlyTrend() {
      const orders = this.trendFilteredOrders || []
      if (!orders.length) {
        const now = new Date()
        const y = now.getFullYear()
        const base = []
        for (let m = 1; m <= 12; m++) {
          base.push({
            year: y,
            month: m,
            label: m + '月',
            notStarted: 0,
            inProgress: 0,
            preparing: 0
          })
        }
        return base
      }
      let minYear = Infinity
      let maxYear = -Infinity
      orders.forEach((order) => {
        if (!order || !order.createTime) return
        const d = new Date(order.createTime)
        const y = d.getFullYear()
        if (!y || isNaN(y)) return
        if (y < minYear) minYear = y
        if (y > maxYear) maxYear = y
      })
      if (!isFinite(minYear) || !isFinite(maxYear)) {
        const now = new Date()
        const y = now.getFullYear()
        const base = []
        for (let m = 1; m <= 12; m++) {
          base.push({
            year: y,
            month: m,
            label: m + '月',
            notStarted: 0,
            inProgress: 0,
            preparing: 0
          })
        }
        return base
      }
      const base = []
      const indexMap = {}
      let idx = 0
      for (let y = minYear; y <= maxYear; y++) {
        for (let m = 1; m <= 12; m++) {
          const key = y + '-' + m
          indexMap[key] = idx++
          base.push({
            year: y,
            month: m,
            label: m + '月',
            notStarted: 0,
            inProgress: 0,
            preparing: 0
          })
        }
      }
      orders.forEach((order) => {
        if (!order || !order.createTime) return
        const d = new Date(order.createTime)
        const y = d.getFullYear()
        const m = d.getMonth() + 1
        const key = y + '-' + m
        const index = indexMap[key]
        if (index === undefined) return
        const status = order.status != null ? String(order.status) : 'not_started'
        const item = base[index]
        if (!item) return
        if (status === 'not_started') {
          item.notStarted += 1
        } else if (status === 'in_progress') {
          item.inProgress += 1
        } else if (status === 'preparing') {
          item.preparing += 1
        }
      })
      return base
    },
    trendMaxValue() {
      const list = this.monthlyTrend || []
      let max = 0
      list.forEach((item) => {
        if (!item) return
        if (item.notStarted > max) max = item.notStarted
        if (item.inProgress > max) max = item.inProgress
        if (item.preparing > max) max = item.preparing
      })
      return max
    },
    trendCanvasStyle() {
      const list = this.monthlyTrend || []
      const count = Array.isArray(list) && list.length > 0 ? list.length : 12
      const baseWidth = 340
      const minCount = 12
      const perStep = baseWidth / minCount
      const w = Math.max(baseWidth, perStep * count)
      return {
        width: w + 'px'
      }
    },
    trendHasData() {
      const max = this.trendMaxValue
      return max > 0
    }
  },
  watch: {
    workOrders() {
      this.$nextTick(() => {
        this.drawAllPies()
        this.drawTrendLine()
        this.rebuildTrendFilterOptions()
      })
    },
    loading(newVal) {
      if (!newVal) {
        this.$nextTick(() => {
          this.drawAllPies()
          this.drawTrendLine()
          this.rebuildTrendFilterOptions()
        })
      }
    },
    trendFilterCreator() {
      this.$nextTick(() => {
        this.drawTrendLine()
      })
    },
    trendFilterWorker() {
      this.$nextTick(() => {
        this.drawTrendLine()
      })
    },
    trendFilterArea() {
      this.$nextTick(() => {
        this.drawTrendLine()
      })
    },
    trendFilterProjectType() {
      this.$nextTick(() => {
        this.drawTrendLine()
      })
    },
    distFilterWorker() {
      this.$nextTick(() => {
        this.drawProjectTypePie()
      })
    },
    distFilterStatus() {
      this.$nextTick(() => {
        this.drawProjectTypePie()
      })
    },
    areaFilterProjectType() {
      this.$nextTick(() => {
        this.drawAreaPie()
      })
    },
    areaFilterStatus() {
      this.$nextTick(() => {
        this.drawAreaPie()
      })
    }
  },
  methods: {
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
      if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
        const query = target ? '?status=' + encodeURIComponent(target) : ''
        uni.navigateTo({
          url: '/pages/project/index' + query
        })
      }
    },
    async initUserAndOrders() {
      this.loading = true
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
        await Promise.all([
          this.loadWorkOrdersFromCloud(),
          this.loadWorkersFromCloud(),
          this.loadProjectTypeStatsFromCloud()
        ])
      } catch (e) {
        await Promise.all([
          this.loadWorkOrdersFromCloud(),
          this.loadWorkersFromCloud(),
          this.loadProjectTypeStatsFromCloud()
        ])
      } finally {
        this.loading = false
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
    async loadWorkersFromCloud() {
      try {
        const res = await uniCloud.callFunction({
          name: 'users',
          data: {
            action: 'getByRole',
            data: {
              role: 'worker',
              company: this.currentUserCompany || ''
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && Array.isArray(rr.data)) {
          const list = rr.data || []
          this.workers = list.map((u) => {
            const nameStr = u && u.name != null ? String(u.name) : ''
            const userStr = u && u.username != null ? String(u.username) : ''
            const base = nameStr.trim().length > 0 ? nameStr.trim() : userStr.trim()
            return Object.assign({}, u, {
              displayName: base
            })
          })
        } else {
          this.workers = []
        }
      } catch (e) {
        this.workers = []
      }
    },
    async loadProjectTypeStatsFromCloud() {
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'getProjectTypeStats',
            data: {
              company: this.currentUserCompany || ''
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && Array.isArray(rr.data)) {
          this.projectTypeStats = rr.data.map((item) => {
            const type = item && item.type != null ? String(item.type) : ''
            const c = Number(item && item.count != null ? item.count : 0)
            return {
              type: type || '未填写工程类别',
              count: !isNaN(c) && c > 0 ? c : 0
            }
          })
        } else {
          this.projectTypeStats = []
        }
      } catch (e) {
        this.projectTypeStats = []
      }
    },
    onStatusChange(e) {
      const idx = Number(e && e.detail && e.detail.value != null ? e.detail.value : 0)
      if (isNaN(idx)) {
        this.selectedStatusIndex = 0
      } else {
        this.selectedStatusIndex = idx
      }
    },
    getOwnerKey(order) {
      if (!order) return ''
      const status = order.status != null ? String(order.status) : ''
      const creatorUsername = order.creatorUsername || ''
      const creator = order.creator || creatorUsername
      const workerUsername = order.workerUsername || ''
      const workerName = order.workerName || ''
      const worker = workerUsername || workerName
      const debuggerUsername = order.debuggerUsername || ''
      const debuggerName = order.debuggername || ''
      const debuggerUser = debuggerUsername || debuggerName
      const judgeUsername = order.judgeUsername || ''
      const judgeName = order.judgeName || ''
      const judge = judgeUsername || judgeName
      const archiverUsername = order.archiverUsername || ''
      const archiverName = order.archiverName || ''
      const archiver = archiverUsername || archiverName
      if (status === 'not_started') {
        return worker || creator
      }
      if (status === 'in_progress') {
        return judge || worker || creator
      }
      if (status === 'preparing') {
        return worker || creator
      }
      if (status === 'archive_review') {
        return archiver || worker || creator
      }
      if (status === 'archived') {
        return archiver || creator
      }
      if (status === 'paused' || status === 'cancelled') {
        return creator
      }
      return worker || creator || debuggerUser
    },
    getBarWidth(count, max) {
      const c = Number(count || 0)
      const m = Number(max || 0)
      if (!m || m <= 0 || !c || c <= 0) {
        return 0
      }
      let w = (c / m) * 100
      if (w > 100) {
        w = 100
      }
      if (w > 0 && w < 6) {
        w = 6
      }
      return Math.round(w * 10) / 10
    },
    getMonthFromTimestamp(ts) {
      const n = typeof ts === 'number' ? ts : 0
      if (!n) return 0
      const d = new Date(n)
      const m = d.getMonth() + 1
      return m
    },
    getBarHeight(count, max) {
      const c = Number(count || 0)
      const m = Number(max || 0)
      if (!m || m <= 0 || !c || c <= 0) {
        return 0
      }
      let h = (c / m) * 100
      if (h > 100) {
        h = 100
      }
      if (h > 0 && h < 6) {
        h = 6
      }
      return Math.round(h * 10) / 10
    },
    getKeyBarStyle(count, max, index) {
      const height = this.getBarHeight(count, max)
      const color = this.getPieColor(index)
      return {
        height: height + '%',
        backgroundColor: color
      }
    },
    getKeyTicks(max, unit) {
      const m = Number(max || 0)
      const u = Number(unit || 0)
      if (!m || m <= 0) {
        return [0]
      }
      let step = u && u > 0 ? u : Math.ceil(m / 4)
      if (step <= 0) {
        step = 1
      }
      const ticks = []
      for (let v = m; v >= 0; v -= step) {
        ticks.push(v)
        if (ticks.length > 50) {
          break
        }
      }
      if (ticks[ticks.length - 1] !== 0) {
        ticks.push(0)
      }
      return ticks
    },
    getWorkerKey(order) {
      if (!order) return ''
      const workerName = order.workerName || ''
      const workerUsername = order.workerUsername || ''
      const worker = workerName || workerUsername
      if (worker) {
        return worker
      }
      const creatorUsername = order.creatorUsername || ''
      const creator = order.creator || creatorUsername
      return creator || '未分配'
    },
    buildWorkerDistributionByStatus(list, statusKey) {
      const status = statusKey || ''
      const all = Array.isArray(list) ? list : []
      const filtered = all.filter((order) => {
        if (!order) return false
        const s = order.status != null ? String(order.status) : ''
        return s === status
      })
      return this.buildWorkerDistribution(filtered)
    },
    buildWorkerDistribution(list) {
      const rows = Array.isArray(list) ? list : []
      const counters = {}
      rows.forEach((order) => {
        if (!order) return
        const key = this.getWorkerKey(order) || '未分配'
        if (!counters[key]) {
          counters[key] = 0
        }
        counters[key] += 1
      })
      const names = Object.keys(counters)
      const result = names.map((name) => {
        return {
          name,
          count: counters[name]
        }
      })
      result.sort((a, b) => {
        return b.count - a.count
      })
      return result
    },
    getPieColor(index) {
      const colors = this.pieColors || []
      if (!colors.length) {
        return '#4e73df'
      }
      const i = Number(index || 0)
      if (isNaN(i) || i < 0) {
        return colors[0]
      }
      const n = i % colors.length
      return colors[n]
    },
    getStatusColor(key, index) {
      const k = key || ''
      if (k && this.statusColorMap && this.statusColorMap[k]) {
        return this.statusColorMap[k]
      }
      return this.getPieColor(index)
    },
    getPercentText(count, total) {
      const c = Number(count || 0)
      const t = Number(total || 0)
      if (!t || t <= 0 || !c || c <= 0) {
        return '0%'
      }
      let p = (c / t) * 100
      if (p < 0) {
        p = 0
      }
      if (p > 100) {
        p = 100
      }
      const v = Math.round(p * 10) / 10
      return v + '%'
    },
    drawAllPies() {
      this.drawStatusPie()
      this.drawKeyNotStartedPie()
      this.drawKeyPreparingPie()
      this.drawKeyArchivedPie()
      this.drawProjectTypePie()
      this.drawAreaPie()
    },
    drawStatusPie() {
      const list = this.statusStats || []
      const segments = list.map((item, index) => {
        const v = item && item.count ? Number(item.count) : 0
        return {
          value: isNaN(v) || v < 0 ? 0 : v,
          color: this.getStatusColor(item && item.key ? String(item.key) : '', index),
          label: item && item.label ? String(item.label) : ''
        }
      })
      this.drawPie('statusPie', segments, 'large')
    },
    drawKeyNotStartedPie() {
      const list = this.keyNotStartedDistribution || []
      const segments = list.map((item, index) => {
        const v = item && item.count ? Number(item.count) : 0
        return {
          value: isNaN(v) || v < 0 ? 0 : v,
          color: this.getPieColor(index),
          label: item && item.name ? String(item.name) : ''
        }
      })
      this.drawPie('notStartedPie', segments, 'small')
    },
    drawKeyPreparingPie() {
      const list = this.keyPreparingDistribution || []
      const segments = list.map((item, index) => {
        const v = item && item.count ? Number(item.count) : 0
        return {
          value: isNaN(v) || v < 0 ? 0 : v,
          color: this.getPieColor(index),
          label: item && item.name ? String(item.name) : ''
        }
      })
      this.drawPie('preparingPie', segments, 'small')
    },
    drawKeyArchivedPie() {
      const list = this.keyArchivedDistribution || []
      const segments = list.map((item, index) => {
        const v = item && item.count ? Number(item.count) : 0
        return {
          value: isNaN(v) || v < 0 ? 0 : v,
          color: this.getPieColor(index),
          label: item && item.name ? String(item.name) : ''
        }
      })
      this.drawPie('archivedPie', segments, 'small')
    },
    drawTimeoutPie() {
      const list = this.timeoutWorkerDistribution || []
      const segments = list.map((item, index) => {
        const v = item && item.count ? Number(item.count) : 0
        return {
          value: isNaN(v) || v < 0 ? 0 : v,
          color: this.getPieColor(index),
          label: item && item.name ? String(item.name) : ''
        }
      })
      this.drawPie('timeoutPie', segments, 'large')
    },
    drawProjectTypePie() {
      const list = this.projectTypeDistribution || []
      const segments = list.map((item, index) => {
        const v = item && item.count ? Number(item.count) : 0
        return {
          value: isNaN(v) || v < 0 ? 0 : v,
          color: this.getPieColor(index),
          label: item && item.type ? String(item.type) : ''
        }
      })
      this.drawPie('typePie', segments, 'large')
    },
    drawAreaPie() {
      const list = this.areaDistribution || []
      const segments = list.map((item, index) => {
        const v = item && item.count ? Number(item.count) : 0
        return {
          value: isNaN(v) || v < 0 ? 0 : v,
          color: this.getPieColor(index),
          label: item && item.name ? String(item.name) : ''
        }
      })
      this.drawPie('areaPie', segments, 'large')
    },
    onDistWorkerChange(e) {
      const index = Number((e && e.detail && e.detail.value) || 0)
      if (
        isNaN(index) ||
        index < 0 ||
        index >= (this.trendWorkerOptions || []).length
      ) {
        this.distFilterWorker = ''
        return
      }
      const item = this.trendWorkerOptions[index]
      this.distFilterWorker = (item && item.value) || ''
    },
    onDistStatusChange(e) {
      const index = Number((e && e.detail && e.detail.value) || 0)
      const opts = this.statusOptions || []
      if (isNaN(index) || index < 0 || index >= opts.length) {
        this.distFilterStatus = ''
        return
      }
      const item = opts[index]
      this.distFilterStatus = (item && item.value) || ''
    },
    resetDistFilters() {
      this.distFilterWorker = ''
      this.distFilterStatus = ''
    },
    onAreaProjectTypeChange(e) {
      const index = Number((e && e.detail && e.detail.value) || 0)
      if (
        isNaN(index) ||
        index < 0 ||
        index >= (this.trendProjectTypeOptions || []).length
      ) {
        this.areaFilterProjectType = ''
        return
      }
      const item = this.trendProjectTypeOptions[index]
      this.areaFilterProjectType = (item && item.value) || ''
    },
    onAreaStatusChange(e) {
      const index = Number((e && e.detail && e.detail.value) || 0)
      const opts = this.statusOptions || []
      if (isNaN(index) || index < 0 || index >= opts.length) {
        this.areaFilterStatus = ''
        return
      }
      const item = opts[index]
      this.areaFilterStatus = (item && item.value) || ''
    },
    resetAreaFilters() {
      this.areaFilterProjectType = ''
      this.areaFilterStatus = ''
    },
    rebuildTrendFilterOptions() {
      const list = this.workOrders || []
      const creatorSet = new Set()
      const workerSet = new Set()
      const areaSet = new Set()
      const typeSet = new Set()
      list.forEach((order) => {
        if (!order) return
        const creatorText = [
          order.creator || '',
          order.creatorUsername || ''
        ]
          .filter((v) => !!v)
          .join(' ')
          .trim()
        if (creatorText) {
          creatorSet.add(creatorText)
        }
        const workerText = String(order.workerName || '').trim()
        if (workerText) {
          workerSet.add(workerText)
        }
        const areaText = String(order.workArea || '').trim()
        if (areaText) {
          areaSet.add(areaText)
        }
        const typeText = String(order.projectType || '').trim()
        if (typeText) {
          typeSet.add(typeText)
        }
      })
      this.trendCreatorOptions = Array.from(creatorSet).map((text) => ({
        label: text,
        value: text
      }))
      this.trendWorkerOptions = Array.from(workerSet).map((text) => ({
        label: text,
        value: text
      }))
      this.trendAreaOptions = Array.from(areaSet).map((text) => ({
        label: text,
        value: text
      }))
      this.trendProjectTypeOptions = Array.from(typeSet).map((text) => ({
        label: text,
        value: text
      }))
    },
    drawTrendLine() {
      const data = this.monthlyTrend || []
      const max = this.trendMaxValue
      if (!data || !data.length || !max) {
        const ctxEmpty = uni.createCanvasContext('trendLine', this)
        ctxEmpty.clearRect(0, 0, 340, 200)
        ctxEmpty.draw()
        return
      }
      const count = data.length
      let canvasWidth = 320
      let canvasHeight = 200
      /* #ifdef H5 */
      canvasWidth = 340
      canvasHeight = 220
      /* #endif */
      const paddingLeft = 30
      const paddingRight = 26
      const paddingTop = 20
      const paddingBottom = 30
      const baseWidth = canvasWidth
      const baseChartWidth = baseWidth - paddingLeft - paddingRight
      const baseCount = 12
      const baseStepX = baseChartWidth / (baseCount - 1)
      const stepX = baseStepX
      canvasWidth = paddingLeft + paddingRight + stepX * (count - 1)
      const chartWidth = canvasWidth - paddingLeft - paddingRight
      const chartHeight = canvasHeight - paddingTop - paddingBottom
      let stepY = Math.ceil(max / 4)
      if (stepY <= 0) stepY = 1
      const yMax = stepY * 4
      const ctx = uni.createCanvasContext('trendLine', this)
      ctx.clearRect(0, 0, canvasWidth, canvasHeight)
      ctx.setLineWidth(1)
      ctx.setStrokeStyle('#eeeeee')
      ctx.setFontSize(10)
      ctx.setFillStyle('#999999')
      for (let i = 0; i <= 4; i++) {
        const value = yMax - stepY * i
        const ratio = value / yMax
        const y = paddingTop + chartHeight * (1 - ratio)
        ctx.beginPath()
        ctx.moveTo(paddingLeft, y)
        ctx.lineTo(canvasWidth - paddingRight, y)
        ctx.stroke()
        const label = value.toString()
        ctx.fillText(label, paddingLeft - 8 - ctx.measureText(label).width, y + 3)
      }
      ctx.setStrokeStyle('#eeeeee')
      for (let i = 0; i < count; i++) {
        const x = paddingLeft + stepX * i
        ctx.beginPath()
        ctx.moveTo(x, paddingTop)
        ctx.lineTo(x, paddingTop + chartHeight)
        ctx.stroke()
      }
      ctx.setFillStyle('#666666')
      for (let i = 0; i < count; i++) {
        const x = paddingLeft + stepX * i
        const monthLabel = data[i] && data[i].month ? data[i].month : i + 1
        const label = monthLabel + '月'
        ctx.fillText(
          label,
          x - ctx.measureText(label).width / 2,
          canvasHeight - 10
        )
      }
      const series = [
        { key: 'notStarted', color: '#e74c3c', offsetY: -2 },
        { key: 'inProgress', color: '#1cc88a', offsetY: 0 },
        { key: 'preparing', color: '#4e73df', offsetY: 2 }
      ]
      series.forEach((s) => {
        const points = []
        data.forEach((item, index) => {
          const vRaw = item && typeof item[s.key] === 'number' ? item[s.key] : 0
          const v = vRaw < 0 ? 0 : vRaw
          const ratio = v > 0 ? v / yMax : 0
          const x = paddingLeft + stepX * index
          const baseY = paddingTop + chartHeight * (1 - ratio)
          const oy = typeof s.offsetY === 'number' ? s.offsetY : 0
          const y = baseY + oy
          points.push({ x, y, v, baseY })
        })
        const now = new Date()
        const curYear = now.getFullYear()
        const curMonth = now.getMonth() + 1
        let lastIndex = -1
        for (let i = count - 1; i >= 0; i--) {
          const item = data[i]
          if (!item) continue
          const y = item.year
          const m = item.month
          if (y < curYear || (y === curYear && m <= curMonth)) {
            lastIndex = i
            break
          }
        }
        if (lastIndex < 0) {
          return
        }
        const hasValueInRange = points.some(
          (p, idx) => idx <= lastIndex && p.v > 0
        )
        if (!hasValueInRange) {
          return
        }
        ctx.setLineWidth(2)
        ctx.setStrokeStyle(s.color)
        ctx.beginPath()
        for (let idx = 0; idx <= lastIndex; idx++) {
          const p = points[idx]
          if (idx === 0) {
            ctx.moveTo(p.x, p.y)
          } else {
            ctx.lineTo(p.x, p.y)
          }
        }
        ctx.stroke()
        ctx.setFillStyle(s.color)
        points.forEach((p) => {
          if (p.v <= 0) {
            return
          }
          ctx.beginPath()
          ctx.arc(p.x, p.y, 3, 0, Math.PI * 2)
          ctx.fill()
          const label = String(p.v)
          ctx.setFontSize(10)
          const labelY =
            typeof p.baseY === 'number' ? p.baseY - 6 : p.y - 6
          ctx.fillText(
            label,
            p.x - ctx.measureText(label).width / 2,
            labelY
          )
        })
      })
      ctx.draw()
    },
    onTrendCreatorChange(e) {
      const index = Number((e && e.detail && e.detail.value) || 0)
      if (
        isNaN(index) ||
        index < 0 ||
        index >= (this.trendCreatorOptions || []).length
      ) {
        this.trendFilterCreator = ''
        return
      }
      const item = this.trendCreatorOptions[index]
      this.trendFilterCreator = (item && item.value) || ''
    },
    onTrendWorkerChange(e) {
      const index = Number((e && e.detail && e.detail.value) || 0)
      if (
        isNaN(index) ||
        index < 0 ||
        index >= (this.trendWorkerOptions || []).length
      ) {
        this.trendFilterWorker = ''
        return
      }
      const item = this.trendWorkerOptions[index]
      this.trendFilterWorker = (item && item.value) || ''
    },
    onTrendAreaChange(e) {
      const index = Number((e && e.detail && e.detail.value) || 0)
      if (
        isNaN(index) ||
        index < 0 ||
        index >= (this.trendAreaOptions || []).length
      ) {
        this.trendFilterArea = ''
        return
      }
      const item = this.trendAreaOptions[index]
      this.trendFilterArea = (item && item.value) || ''
    },
    onTrendProjectTypeChange(e) {
      const index = Number((e && e.detail && e.detail.value) || 0)
      if (
        isNaN(index) ||
        index < 0 ||
        index >= (this.trendProjectTypeOptions || []).length
      ) {
        this.trendFilterProjectType = ''
        return
      }
      const item = this.trendProjectTypeOptions[index]
      this.trendFilterProjectType = (item && item.value) || ''
    },
    resetTrendFilters() {
      this.trendFilterCreator = ''
      this.trendFilterWorker = ''
      this.trendFilterArea = ''
      this.trendFilterProjectType = ''
    },
    drawPie(canvasId, segments, size) {
      const id = canvasId || ''
      const raw = Array.isArray(segments) ? segments : []
      const valid = raw.filter((s) => s && Number(s.value || 0) > 0)

      let canvasSize = size === 'small' ? 120 : 140
      /* #ifdef H5 */
      canvasSize = size === 'small' ? 120 : 180
      /* #endif */

      const drawWithContext = (items) => {
        const ctx = uni.createCanvasContext(id, this)
        ctx.clearRect(0, 0, canvasSize, canvasSize)
        if (!items || !items.length) {
          ctx.draw()
          return
        }
        let total = 0
        items.forEach((s) => {
          const v = Number(s.value || 0)
          if (!isNaN(v) && v > 0) {
            total += v
          }
        })
        if (!total || total <= 0) {
          ctx.draw()
          return
        }
        const cx = canvasSize / 2
        const cy = canvasSize / 2
        const r = canvasSize / 2 - 4
        let start = 0
        items.forEach((s) => {
          const v = Number(s.value || 0)
          if (!isNaN(v) && v > 0) {
            const angle = (2 * Math.PI * v) / total
            const mid = start + angle / 2
            ctx.beginPath()
            ctx.moveTo(cx, cy)
            ctx.arc(cx, cy, r, start, start + angle)
            ctx.closePath()
            ctx.setFillStyle(s.color || '#4e73df')
            ctx.fill()
            const percent = (v / total) * 100
            const textPercent = Math.round(percent * 10) / 10 + '%'
            const name = s.label || ''
            const tx = cx + Math.cos(mid) * r * 0.6
            const ty = cy + Math.sin(mid) * r * 0.6
            const lineHeight = 11
            ctx.setFillStyle('#ffffff')
            ctx.setFontSize(10)
            ctx.setTextAlign('center')
            ctx.fillText(textPercent, tx, ty - lineHeight / 2)
            if (name) {
              ctx.fillText(name, tx, ty + lineHeight / 2)
            }
            start += angle
          }
        })
        ctx.draw()
      }

      if (!id) {
        return
      }

      drawWithContext(valid)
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
    width: 66.6667%;
    max-width: 66.6667%;
    margin: 0 auto;
  }
  /* #endif */

  .system-header {
    background-color: #f8f9fa;
    padding: 12px 0 16px;
    border-bottom: 1px solid #e9ecef;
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
    width: 114px;
    height: 4px;
    background: linear-gradient(90deg, #4e73df, #00b4d8);
    border-radius: 2px;
  }

  .content {
    padding: 12px 10px 90px;
    margin-top: 0;
    width: 100%;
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

  .summary-row .summary-card:last-child {
    margin-right: 0;
  }

  .summary-card-total .summary-label {
    color: #f0f2f5;
  }

  .summary-card-total .summary-value {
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
  }

  .bar-list {
    margin-top: 6px;
  }

  .bar-row {
    margin-bottom: 10px;
  }

  .bar-row-top {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 4px;
  }

  .bar-label {
    font-size: 13px;
    color: #444444;
  }

  .bar-count {
    font-size: 13px;
    color: #666666;
  }

  .bar-track {
    width: 100%;
    height: 10px;
    border-radius: 6px;
    background-color: #f1f3f5;
    overflow: hidden;
  }

  .bar-fill {
    height: 100%;
    border-radius: 6px;
    background: linear-gradient(90deg, #4e73df, #1cc88a);
  }

  .bar-fill-owner {
    background: linear-gradient(90deg, #36b9cc, #f6c23e);
  }

  .bar-fill-timeout {
    background: linear-gradient(90deg, #e74c3c, #f39c12);
  }

  .bar-fill-type {
    background: linear-gradient(90deg, #8e44ad, #3498db);
  }

  .bar-card {
    margin-top: 6px;
  }

  .bar-chart {
    display: flex;
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
    padding: 4px 4px 0;
  }

  .bar-column {
    display: flex;
    flex-direction: column;
    align-items: center;
    flex: 1 1 0;
    margin: 0;
  }

  .bar-wrapper {
    width: 10px;
    height: 120px;
    border-radius: 4px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
  }

  .bar-rect {
    width: 100%;
    border-radius: 4px 4px 0 0;
  }

  .bar-value-text {
    font-size: 12px;
    color: #333333;
    margin-bottom: 4px;
  }

  .bar-label-text {
    font-size: 11px;
    color: #666666;
    margin-top: 4px;
    text-align: center;
  }

  .key-chart-main {
    display: flex;
    flex-direction: row;
    align-items: flex-start;
  }

  .key-y-axis {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: flex-end;
    width: 32px;
    height: 140px;
    padding: 4px 4px 8px 0;
    border-right: 1px solid #cccccc;
  }

  .key-y-axis-labels {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: 100%;
  }

  .key-y-tick {
    font-size: 10px;
    color: #999999;
  }

  .key-chart-area {
    flex: 1;
    margin-left: 8px;
    display: flex;
    flex-direction: column;
  }

  .bar-chart-wrapper {
    height: 140px;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
  }

  .key-chart-x-axis {
    width: 100%;
    margin-top: 0;
    margin-left: -8px;
    height: 0;
    border-top: 1px solid #bcbcbc;
  }

  .key-x-labels {
    margin-top: 6px;
    padding: 0 4px;
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    justify-content: space-between;
  }

  .key-x-label {
    flex: 1 1 0;
    font-size: 11px;
    color: #666666;
    text-align: center;
    margin: 0;
  }

  .pie-row {
    margin-top: 6px;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .pie-canvas {
    width: 140px;
    height: 140px;
    border-radius: 80px;
    background-color: #f8f9fa;
  }

  /* #ifdef H5 */
  .pie-canvas {
    width: 180px;
    height: 180px;
    border-radius: 90px;
  }
  /* #endif */

  .pie-legend {
    width: 100%;
    margin-left: 0;
    margin-top: 8px;
    display: flex;
    flex-wrap: wrap;
  }

  .pie-legend-area {
    flex-wrap: nowrap;
    overflow-x: visible;
  }

  .pie-legend-area .pie-legend-item {
    width: auto;
    flex: 1 1 0;
    white-space: nowrap;
    justify-content: center;
  }

  .pie-legend-item {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: flex-start;
    width: 25%;
    box-sizing: border-box;
    padding-right: 4px;
    margin-bottom: 4px;
  }

  .pie-legend-color {
    width: 8px;
    height: 8px;
    border-radius: 2px;
    margin-right: 2px;
  }

  .pie-legend-label {
    font-size: 11px;
    color: #444444;
    margin-left: 0;
  }

  .pie-legend-value {
    font-size: 11px;
    color: #666666;
    margin-left: 2px;
    white-space: nowrap;
  }

  .key-stage-column {
    margin-top: 8px;
    display: flex;
    flex-direction: column;
  }

  .key-stage-item {
    margin-bottom: 12px;
  }

  .key-stage-item:last-child {
    margin-bottom: 0;
  }

  .key-stage-title {
    font-size: 13px;
    font-weight: 500;
    color: #333333;
    margin-bottom: 4px;
  }

  .key-pie-column {
    margin-top: 4px;
  }

  .pie-canvas-small {
    width: 120px;
    height: 120px;
    border-radius: 60px;
    background-color: #f8f9fa;
  }

  .key-pie-legend {
    margin-left: 0;
    margin-top: 6px;
  }

  .status-picker {
    min-width: 110px;
  }

  .status-picker-inner {
    padding: 2px 8px;
    border-radius: 16px;
    background-color: #f1f3f5;
  }

  .status-picker-text {
    font-size: 12px;
    color: #555555;
  }

  .empty-text {
    text-align: center;
    font-size: 13px;
    color: #999999;
    padding: 16px 0 4px;
  }

  .trend-filters {
    display: flex;
    flex-direction: row;
    justify-content: space-between;
    margin-bottom: 6px;
  }

  .trend-select {
    flex: 1;
    height: 30px;
    border-radius: 4px;
    border: 1px solid #e0e0e0;
    padding: 0 8px;
    font-size: 12px;
    margin-right: 6px;
    background-color: #fafafa;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }

  .trend-select:last-child {
    margin-right: 0;
  }

  .trend-select-text {
    color: #666666;
    font-size: 10px;
  }

  .trend-select-arrow {
    font-size: 10px;
    color: #999999;
  }

  .trend-reset {
    margin-left: 3px;
    padding: 0 5px;
    height: 30px;
    border-radius: 2px;
    border: 1px solid #e0e0e0;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    background-color: #ffffff;
  }

  .trend-reset-text {
    font-size: 10px;
    color: #007aff;
  }

  .trend-chart {
    margin-top: 6px;
  }

  .trend-line-canvas {
    height: 220px;
  }

  .trend-scroll {
    width: 100%;
    overflow: auto;
  }

  .trend-legend {
    display: flex;
    flex-direction: row;
    justify-content: center;
    margin-top: 8px;
  }

  .trend-legend-item {
    display: flex;
    flex-direction: row;
    align-items: center;
    margin-left: 10px;
  }

  .trend-legend-color {
    width: 10px;
    height: 10px;
    border-radius: 2px;
    margin-right: 4px;
  }

  .trend-legend-created {
    background-color: #e74c3c;
  }

  .trend-legend-started {
    background-color: #1cc88a;
  }

  .trend-legend-finished {
    background-color: #4e73df;
  }

  .trend-legend-text {
    font-size: 12px;
    color: #666666;
  }
</style>
