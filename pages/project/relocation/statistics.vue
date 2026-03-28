<template>
  <view class="container">
    <view class="system-header">
      <view class="title-container">
        <text class="system-title">迁改工单统计</text>
        <view class="title-underline"></view>
      </view>
    </view>
    <view class="content">
      <view v-if="loading" class="loading-text">正在加载工单数据...</view>
      <view v-else>
        <view v-if="!isReporter" class="section">
          <text class="section-title">工单阶段分布图</text>
          <view v-if="!statusTotalCount" class="empty-text">暂无工单数据</view>
          <view v-else class="pie-row">
            <canvas
              canvas-id="relocationStatusPie"
              id="relocationStatusPie"
              type="2d"
              class="pie-canvas"
            ></canvas>
            <view class="pie-total">
              <text>工单总数：{{ statusTotalCount }}条</text>
            </view>
            <view class="pie-legend">
              <view v-for="(item, index) in statusStats" :key="item.key" class="pie-legend-item">
                <view class="pie-legend-color" :style="{ backgroundColor: getStatusColor(item.key, index) }"></view>
                <text class="pie-legend-label">{{ item.label }}</text>
                <text class="pie-legend-value">{{ item.count }}</text>
              </view>
            </view>
          </view>
        </view>

        <view v-if="!isReporter" class="section">
          <text class="section-title">施工阶段工单分布图</text>
          <view v-if="!constructionTotalCount" class="empty-text">暂无数据</view>
          <view v-else class="bar-card">
            <view class="key-chart-main">
              <view class="key-y-axis">
                <view class="key-y-axis-labels">
                  <text
                    v-for="tick in getKeyTicks(constructionChartMax, constructionTickUnit)"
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
                      v-for="(item, index) in constructionDistribution"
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
                          :style="[getKeyBarStyle(item.count, constructionChartMax, index), { backgroundColor: '#36b9cc' }]"
                        ></view>
                      </view>
                    </view>
                  </view>
                  <view class="key-chart-x-axis"></view>
                </view>
                <view class="key-x-labels">
                  <text
                    v-for="item in constructionDistribution"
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

        <view v-if="!isReporter" class="section">
          <text class="section-title">完工审核阶段工单分布图</text>
          <view v-if="!completionTotalCount" class="empty-text">暂无数据</view>
          <view v-else class="bar-card">
            <view class="key-chart-main">
              <view class="key-y-axis">
                <view class="key-y-axis-labels">
                  <text
                    v-for="tick in getKeyTicks(completionChartMax, completionTickUnit)"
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
                      v-for="(item, index) in completionDistribution"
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
                          :style="[getKeyBarStyle(item.count, completionChartMax, index), { backgroundColor: '#ff92cc' }]"
                        ></view>
                      </view>
                    </view>
                  </view>
                  <view class="key-chart-x-axis"></view>
                </view>
                <view class="key-x-labels">
                  <text
                    v-for="item in completionDistribution"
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

        <view v-if="!isReporter" class="section">
          <text class="section-title">上传图纸阶段分布图</text>
          <view v-if="!uploadDrawingTotalCount" class="empty-text">暂无数据</view>
          <view v-else class="bar-card">
            <view class="key-chart-main">
              <view class="key-y-axis">
                <view class="key-y-axis-labels">
                  <text
                    v-for="tick in getKeyTicks(uploadDrawingChartMax, uploadDrawingTickUnit)"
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
                      v-for="(item, index) in uploadDrawingDistribution"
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
                          :style="[getKeyBarStyle(item.count, uploadDrawingChartMax, index), { backgroundColor: '#3498db' }]"
                        ></view>
                      </view>
                    </view>
                  </view>
                  <view class="key-chart-x-axis"></view>
                </view>
                <view class="key-x-labels">
                  <text
                    v-for="item in uploadDrawingDistribution"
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
          <text class="section-title">隐患上报月度统计图</text>
          <view class="reporter-selector">
            <view class="reporter-filter-row">
              <picker :value="selectedYearIndex" @change="onYearChange" :range="yearOptions">
                <view class="picker-text">选择年份：{{ yearOptions[selectedYearIndex] || currentYearText }}</view>
              </picker>
              <picker v-if="!isReporter" :value="selectedReporterIndex" @change="onReporterChange" :range="reporterNames">
                <view class="picker-text">选择人员：{{ reporterNames[selectedReporterIndex] || '全部' }}</view>
              </picker>
            </view>
          </view>
          <view v-if="!hiddenDangerDistribution.length" class="empty-text">暂无数据</view>
          <view v-else class="bar-card">
            <view class="key-chart-main">
              <view class="key-y-axis">
                <view class="key-y-axis-labels">
                  <text v-for="tick in getKeyTicks(hiddenDangerChartMax, hiddenDangerTickUnit)" :key="tick" class="key-y-tick">
                    {{ tick }}
                  </text>
                </view>
              </view>
              <view class="key-chart-area">
                <view class="bar-chart-wrapper combo-chart-wrapper">
                  <view class="bar-chart">
                    <view v-for="(item, index) in hiddenDangerDistribution" :key="item.month" class="bar-column">
                      <view class="bar-wrapper">
                        <view v-if="item && item.count > 0" class="bar-value-text">
                          <text>{{ item.count }}</text>
                        </view>
                        <view class="bar-rect" :style="[getHiddenDangerBarStyle(item, hiddenDangerChartMax, index), { backgroundColor: '#e74c3c' }]"></view>
                      </view>
                    </view>
                    <svg class="trend-line-svg" viewBox="0 0 1200 120" preserveAspectRatio="none">
                      <polyline
                        v-if="hiddenDangerLinePoints.length >= 2"
                        :points="hiddenDangerLinePath"
                        class="trend-line-polyline"
                      />
                      <circle
                        v-for="point in hiddenDangerLinePoints"
                        :key="point.key"
                        :cx="point.x"
                        :cy="point.y"
                        r="4"
                        class="trend-line-point"
                      />
                    </svg>
                  </view>
                  <view class="key-chart-x-axis"></view>
                </view>
                <view class="key-x-labels">
                  <text v-for="item in hiddenDangerDistribution" :key="item.month" class="key-x-label">
                    {{ item.label }}
                  </text>
                </view>
              </view>
            </view>
          </view>
        </view>

        <view v-if="!isReporter" class="section">
          <text class="section-title">隐患区域分布图</text>
          <view v-if="!areaTotalCount" class="empty-text">暂无数据</view>
          <view v-else class="pie-row">
            <canvas
              canvas-id="relocationAreaPie"
              id="relocationAreaPie"
              type="2d"
              class="pie-canvas"
            ></canvas>
            <view class="pie-legend pie-legend-area">
              <view v-for="(item, index) in areaDistribution" :key="item.name" class="pie-legend-item">
                <view class="pie-legend-color" :style="{ backgroundColor: getPieColor(index) }"></view>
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
import BottomNav from '../../../components/bottom-nav.vue'

export default {
  components: { BottomNav },
  data() {
    return {
      loading: false,
      workOrders: [],
      currentUserUsername: '',
      currentUserRole: '',
      currentUserCompany: '',
      selectedYearIndex: 0,
      yearOptions: [],
      selectedReporterIndex: 0,
      reporterNames: ['全部'],
      pieColors: ['#4e73df', '#1cc88a', '#f6c23e', '#36b9cc', '#e74c3c', '#8e44ad', '#e081ff', '#3498db', '#9b59b6', '#fd7e14'],
      statusColorMap: {
        hazard_reported: '#e74c3c',
        internal_review: '#fd7e14',
        unicom_approval: '#f6c23e',
        relocation_construction: '#36b9cc',
        completion_review: '#ff92cc',
        upload_drawing: '#3498db',
        drawing_review: '#9b59b6',
        archived: '#2ecc71',
        cancelled: '#95a5a6',
        rejected: '#8e44ad'
      }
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
    isReporter() {
      return this.currentUserRole === 'reporter'
    },
    scopedWorkOrders() {
      const list = this.workOrders || []
      if (!this.isReporter) {
        return list
      }
      return list.filter((item) => this.isOrderCreatedByCurrentUser(item))
    },
    statusStats() {
      const list = this.scopedWorkOrders || []
      const statusDefs = [
        { key: 'internal_review', label: '内部审核' },
        { key: 'unicom_approval', label: '联通审批' },
        { key: 'relocation_construction', label: '迁改施工' },
        { key: 'completion_review', label: '完工审核' },
        { key: 'upload_drawing', label: '上传图纸' },
        { key: 'drawing_review', label: '图纸审核' },
        { key: 'archived', label: '已归档' },
        { key: 'cancelled', label: '已取消' },
        { key: 'rejected', label: '已驳回' }
      ]
      const counters = {}
      list.forEach((item) => {
        if (!item) return
        const key = item.status != null ? String(item.status) : 'hazard_reported'
        if (!counters[key]) {
          counters[key] = 0
        }
        counters[key] += 1
      })
      return statusDefs.map((def) => ({
        key: def.key,
        label: def.label,
        count: counters[def.key] || 0
      }))
    },
    statusTotalCount() {
      const list = this.statusStats || []
      return list.reduce((sum, item) => sum + Number(item && item.count ? item.count : 0), 0)
    },
    constructionDistribution() {
      return this.buildWorkerDistributionByStatus(this.scopedWorkOrders, 'relocation_construction')
    },
    constructionTotalCount() {
      const list = this.constructionDistribution || []
      return list.reduce((sum, item) => sum + Number(item && item.count ? item.count : 0), 0)
    },
    completionDistribution() {
      return this.buildWorkerDistributionByStatus(this.scopedWorkOrders, 'completion_review')
    },
    completionTotalCount() {
      const list = this.completionDistribution || []
      return list.reduce((sum, item) => sum + Number(item && item.count ? item.count : 0), 0)
    },
    completionChartMax() {
      return this.getDistributionMax(this.completionDistribution)
    },
    completionTickUnit() {
      return this.getTickUnit(this.completionChartMax)
    },
    uploadDrawingDistribution() {
      return this.buildWorkerDistributionByStatus(this.scopedWorkOrders, 'upload_drawing')
    },
    uploadDrawingTotalCount() {
      const list = this.uploadDrawingDistribution || []
      return list.reduce((sum, item) => sum + Number(item && item.count ? item.count : 0), 0)
    },
    uploadDrawingChartMax() {
      return this.getDistributionMax(this.uploadDrawingDistribution)
    },
    uploadDrawingTickUnit() {
      return this.getTickUnit(this.uploadDrawingChartMax)
    },
    constructionChartMax() {
      return this.getDistributionMax(this.constructionDistribution)
    },
    constructionTickUnit() {
      return this.getTickUnit(this.constructionChartMax)
    },
    areaDistribution() {
      const list = this.scopedWorkOrders || []
      const counters = {}
      list.forEach((item) => {
        if (!item) return
        const keyRaw = item.workArea != null ? String(item.workArea).trim() : ''
        const key = keyRaw || '未填写区域'
        if (!counters[key]) {
          counters[key] = 0
        }
        counters[key] += 1
      })
      const names = Object.keys(counters)
      names.sort((a, b) => counters[b] - counters[a])
      return names.map((name) => ({
        name,
        count: counters[name] || 0
      }))
    },
    areaTotalCount() {
      const list = this.areaDistribution || []
      return list.reduce((sum, item) => sum + Number(item && item.count ? item.count : 0), 0)
    },
    hiddenDangerDistribution() {
      const list = this.scopedWorkOrders || []
      const selectedYear = this.getSelectedYear()
      const selectedReporter = this.isReporter
        ? this.currentUserUsername
        : (this.reporterNames[this.selectedReporterIndex] || '全部')
      const filtered = list.filter(item => {
        if (!item) return false
        if (!selectedReporter || selectedReporter === '全部') {
          return true
        }
        const reporter = this.getReporterKey(item)
        return reporter === selectedReporter || this.isOrderCreatedByUsername(item, selectedReporter)
      })
      const monthlyCounters = {}
      filtered.forEach(item => {
        if (!item || !item.createTime) return
        const date = new Date(item.createTime)
        if (isNaN(date.getTime())) return
        const year = date.getFullYear()
        if (year !== selectedYear) return
        const month = String(date.getMonth() + 1).padStart(2, '0')
        if (!monthlyCounters[month]) {
          monthlyCounters[month] = 0
        }
        monthlyCounters[month] += 1
      })
      const now = new Date()
      const currentYear = now.getFullYear()
      const currentMonth = now.getMonth() + 1
      const months = Array.from({ length: 12 }, (_, index) => index + 1)
      return months.map(month => ({
        month: String(month).padStart(2, '0'),
        label: `${month}月`,
        count: monthlyCounters[String(month).padStart(2, '0')] || 0,
        started: selectedYear < currentYear || (selectedYear === currentYear && month <= currentMonth)
      }))
    },
    hiddenDangerTotalCount() {
      const list = this.hiddenDangerDistribution || []
      return list.reduce((sum, item) => sum + Number(item && item.count ? item.count : 0), 0)
    },
    hiddenDangerChartMax() {
      return this.getDistributionMax(this.hiddenDangerDistribution)
    },
    hiddenDangerTickUnit() {
      return this.getTickUnit(this.hiddenDangerChartMax)
    },
    hiddenDangerLinePoints() {
      const list = this.hiddenDangerDistribution || []
      const max = Number(this.hiddenDangerChartMax || 0)
      const total = list.length
      if (!total) {
        return []
      }
      return list
        .map((item, index) => {
          if (!item || !item.started) {
            return null
          }
          const count = Number(item.count || 0)
          const value = isNaN(count) || count < 0 ? 0 : count
          let heightPercent = 0
          if (!value || value <= 0) {
            heightPercent = 2
          } else {
            heightPercent = this.getBarHeight(value, max)
          }
          if (heightPercent > 100) {
            heightPercent = 100
          }
          const x = ((index + 0.5) / total) * 1200
          const y = 120 - (heightPercent / 100) * 120
          return {
            key: item.month,
            x: Math.round(x * 10) / 10,
            y: Math.round(y * 10) / 10
          }
        })
        .filter(item => !!item)
    },
    hiddenDangerLinePath() {
      const points = this.hiddenDangerLinePoints || []
      return points.map(point => `${point.x},${point.y}`).join(' ')
    },
    currentYearText() {
      return String(new Date().getFullYear())
    }
  },
  watch: {
    loading(newVal) {
      if (!newVal) {
        this.$nextTick(() => {
          this.drawAllPies()
        })
      }
    }
  },
  methods: {
    normalizeRole(rawRole) {
      const r0 = rawRole != null ? String(rawRole).toLowerCase() : ''
      if (r0 === 'manager' || r0 === 'manger') return 'manger'
      if (r0 === 'developer' || r0 === 'develop' || r0 === 'admin') return 'developer'
      if (r0 === 'report') return 'reporter'
      if (r0 === 'audit') return 'auditor'
      if (r0 === 'record') return 'recorder'
      return r0
    },
    async initUserAndOrders() {
      this.loading = true
      try {
        let cur = {}
        if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
          const raw = uni.getStorageSync('current_user')
          cur = raw != null ? raw : {}
        }
        this.currentUserUsername = cur && cur.username ? String(cur.username) : ''
        this.currentUserRole = this.normalizeRole(cur && cur.role ? String(cur.role) : '')
        this.currentUserCompany = cur && cur.company ? String(cur.company) : ''
        await this.loadWorkOrdersFromCloud()
      } catch (e) {
        this.workOrders = []
      } finally {
        this.loading = false
      }
    },
    async loadWorkOrdersFromCloud() {
      try {
        const res = await uniCloud.callFunction({
          name: 'relocation-work-order',
          data: {
            action: 'list',
            data: {
              company: this.currentUserCompany || '',
              username: this.currentUserUsername || '',
              role: this.currentUserRole || '',
              module: 'relocation'
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && Array.isArray(rr.data)) {
          this.workOrders = rr.data
          this.updateYearOptions()
          this.updateReporterNames()
        } else {
          this.workOrders = []
          this.updateYearOptions()
          this.reporterNames = ['全部']
        }
      } catch (e) {
        this.workOrders = []
        this.updateYearOptions()
      }
    },
    updateYearOptions() {
      const list = this.scopedWorkOrders || []
      const years = new Set()
      list.forEach((item) => {
        if (!item || !item.createTime) return
        const date = new Date(item.createTime)
        if (isNaN(date.getTime())) return
        years.add(date.getFullYear())
      })
      years.add(2026)
      years.add(new Date().getFullYear())
      const options = Array.from(years)
        .sort((a, b) => b - a)
        .map((year) => String(year))
      this.yearOptions = options.length ? options : [this.currentYearText]
      const idx = this.yearOptions.indexOf(this.currentYearText)
      this.selectedYearIndex = idx >= 0 ? idx : 0
    },
    getWorkerKey(order) {
      if (!order) return '未分配'
      const workerName = order.workerName != null ? String(order.workerName).trim() : ''
      if (workerName) return workerName
      const workerUsername = order.workerUsername != null ? String(order.workerUsername).trim() : ''
      if (workerUsername) return workerUsername
      const creator = order.creator != null ? String(order.creator).trim() : ''
      if (creator) return creator
      const creatorUsername = order.creatorUsername != null ? String(order.creatorUsername).trim() : ''
      if (creatorUsername) return creatorUsername
      return '未分配'
    },
    updateReporterNames() {
      if (this.isReporter) {
        this.reporterNames = [this.currentUserUsername || '全部']
        this.selectedReporterIndex = 0
        return
      }
      const list = this.workOrders || []
      const reporters = new Set()
      list.forEach(item => {
        if (!item) return
        const reporter = this.getReporterKey(item)
        if (reporter) reporters.add(reporter)
      })
      this.reporterNames = ['全部', ...Array.from(reporters).sort()]
      this.selectedReporterIndex = 0
    },
    onReporterChange(e) {
      const value = e && e.detail ? Number(e.detail.value) : 0
      this.selectedReporterIndex = isNaN(value) ? 0 : value
    },
    onYearChange(e) {
      const value = e && e.detail ? Number(e.detail.value) : 0
      this.selectedYearIndex = isNaN(value) ? 0 : value
    },
    getSelectedYear() {
      const value = this.yearOptions[this.selectedYearIndex] || this.currentYearText
      const year = Number(value)
      if (isNaN(year) || year <= 0) {
        return new Date().getFullYear()
      }
      return year
    },
    getReporterKey(item) {
      if (!item) return ''
      const candidates = [item.reporterName, item.reporterUsername, item.creatorName, item.creator, item.creatorUsername]
      for (let i = 0; i < candidates.length; i += 1) {
        const value = candidates[i] != null ? String(candidates[i]).trim() : ''
        if (value) return value
      }
      return ''
    },
    isOrderCreatedByUsername(item, username) {
      if (!item) return false
      const target = username != null ? String(username).trim() : ''
      if (!target) return false
      const candidates = [item.creatorUsername, item.creator, item.reporterUsername]
      for (let i = 0; i < candidates.length; i += 1) {
        const value = candidates[i] != null ? String(candidates[i]).trim() : ''
        if (value && value === target) {
          return true
        }
      }
      return false
    },
    isOrderCreatedByCurrentUser(item) {
      return this.isOrderCreatedByUsername(item, this.currentUserUsername)
    },
    getHiddenDangerBarStyle(item, max, index) {
      const count = item && item.count != null ? Number(item.count) : 0
      const base = this.getKeyBarStyle(count, max, index)
      const started = !!(item && item.started)
      if (!started) {
        return Object.assign({}, base, { height: '0%' })
      }
      if (!count || count <= 0) {
        return Object.assign({}, base, { height: '2%' })
      }
      return base
    },
    buildWorkerDistributionByStatus(list, statusKey) {
      const rows = Array.isArray(list) ? list : []
      const target = statusKey || ''
      const counters = {}
      rows.forEach((item) => {
        if (!item) return
        const status = item.status != null ? String(item.status) : ''
        if (status !== target) return
        const key = this.getWorkerKey(item)
        if (!counters[key]) {
          counters[key] = 0
        }
        counters[key] += 1
      })
      const names = Object.keys(counters)
      names.sort((a, b) => counters[b] - counters[a])
      return names.map((name) => ({
        name,
        count: counters[name] || 0
      }))
    },
    getPieColor(index) {
      const colors = this.pieColors || []
      if (!colors.length) return '#4e73df'
      const i = Number(index || 0)
      if (isNaN(i) || i < 0) return colors[0]
      return colors[i % colors.length]
    },
    getStatusColor(key, index) {
      if (key && this.statusColorMap && this.statusColorMap[key]) {
        return this.statusColorMap[key]
      }
      return this.getPieColor(index)
    },
    drawAllPies() {
      if (!this.isReporter) {
        this.drawStatusPie()
      }
      if (!this.isReporter) {
        this.drawAreaPie()
      }
    },
    drawStatusPie() {
      const list = this.statusStats || []
      const segments = list.map((item, index) => ({
        value: Number(item && item.count ? item.count : 0),
        color: this.getStatusColor(item && item.key ? item.key : '', index),
        label: item && item.label ? String(item.label) : ''
      }))
      this.drawPie('relocationStatusPie', segments, 'large')
    },
    drawAreaPie() {
      const list = this.areaDistribution || []
      const segments = list.map((item, index) => ({
        value: Number(item && item.count ? item.count : 0),
        color: this.getPieColor(index),
        label: item && item.name ? String(item.name) : ''
      }))
      this.drawPie('relocationAreaPie', segments, 'large')
    },
    getDistributionMax(list) {
      const rows = Array.isArray(list) ? list : []
      let max = 0
      rows.forEach((item) => {
        const c = Number(item && item.count ? item.count : 0)
        if (!isNaN(c) && c > max) {
          max = c
        }
      })
      if (max <= 0) {
        return 0
      }
      if (max <= 5) {
        return 5
      }
      if (max <= 10) {
        return 10
      }
      if (max <= 20) {
        return 20
      }
      if (max <= 50) {
        return 50
      }
      const ceilTo10 = Math.ceil(max / 10) * 10
      return ceilTo10
    },
    getTickUnit(max) {
      const m = Number(max || 0)
      if (!m || m <= 0) {
        return 1
      }
      const unit = Math.ceil(m / 4)
      return unit > 0 ? unit : 1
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
    min-height: 100vh;
    background-color: #f5f7fa;
    padding: 0 20px 20px;
    display: flex;
    flex-direction: column;
    align-items: center;
    box-sizing: border-box;
    margin: 0 auto;
  }

  @media screen and (min-width: 768px) {
    .container {
      width: 70%;
    }
  }

  .system-header {
    background-color: #f8f9fa;
    padding: 12px 0 16px;
    border-bottom: 1px solid #e9ecef;
    width: 100%;
  }

  .reporter-selector {
    margin-bottom: 12px;
    padding: 8px 12px;
    background-color: #f8f9fa;
    border-radius: 8px;
    text-align: center;
  }

  .reporter-filter-row {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .reporter-filter-row picker {
    flex: 1;
  }

  .picker-text {
    font-size: 14px;
    color: #2c3e50;
    font-weight: 500;
  }

  .title-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    position: relative;
  }

  .system-title {
    font-size: 24px;
    color: #2c3e50;
    font-weight: bold;
    text-align: center;
    margin-bottom: 8px;
  }

  .title-underline {
    width: 120px;
    height: 3px;
    background: linear-gradient(90deg, #4e73df, #36b9cc);
    border-radius: 2px;
  }

  .content {
    padding: 12px 10px 90px;
    margin-top: 0;
    width: 100%;
  }

  .loading-text {
    text-align: center;
    color: #666666;
    font-size: 14px;
    padding: 40px 0;
  }

  .section {
    margin-bottom: 20px;
    padding: 12px 12px 14px;
    background-color: #ffffff;
    border-radius: 8px;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
    border: 1px solid #e5e5e5;
  }

  .section-title {
    display: block;
    width: 100%;
    text-align: center;
    font-size: 16px;
    font-weight: 600;
    color: #333333;
    margin-bottom: 10px;
  }

  .empty-text {
    text-align: center;
    color: #999999;
    font-size: 13px;
    padding: 10px 0 6px;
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

  .combo-chart-wrapper {
    position: relative;
  }

  .combo-chart-wrapper .bar-chart {
    position: relative;
    z-index: 1;
  }

  .trend-line-svg {
    position: absolute;
    left: 4px;
    top: 4px;
    height: 120px;
    width: calc(100% - 8px);
    z-index: 2;
    pointer-events: none;
  }

  .trend-line-polyline {
    fill: none;
    stroke: #3b82f6;
    stroke-width: 2.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .trend-line-point {
    fill: #3b82f6;
    stroke: #ffffff;
    stroke-width: 1.5;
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

  .pie-total {
    margin-top: 4px;
    font-size: 13px;
    color: #333333;
    font-weight: 500;
    text-align: center;
  }

  /* #ifdef H5 */
  .pie-total {
    margin-top: 30px;
  }

  .pie-legend {
    margin-top: 30px;
  }
  /* #endif */

  .pie-legend-area {
    flex-wrap: wrap;
    overflow-x: hidden;
  }

  .pie-legend-area .pie-legend-item {
    width: 25%;
    flex: 0 0 25%;
    white-space: nowrap;
    justify-content: center;
  }

  /* #ifdef H5 */
  .pie-legend-area {
    flex-wrap: nowrap;
    overflow-x: visible;
  }

  .pie-legend-area .pie-legend-item {
    width: auto;
    flex: 1 1 0;
  }
  /* #endif */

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
</style>
