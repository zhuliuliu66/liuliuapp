<template>
  <view class="container">
    <view class="system-header">
      <view class="title-container">
        <text class="system-title">工单详情</text>
        <view class="title-underline"></view>
      </view>
    </view>

    <view class="content">
      <view v-if="loading" class="loading-text">正在加载...</view>
      <view v-else-if="!detail">
        <text class="empty-text">未找到工单数据</text>
      </view>
      <view v-else>
        <view class="section card basic-card">
          <text class="section-title basic-title">基本信息</text>
          <view class="info-row single-row">
            <text class="info-text">
              工程名称：{{ detail.title || '-' }}
            </text>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                创建人员：{{ detail.createByName || '-' }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                创建时间：{{ formatDateTime(detail.createTime) }}
              </text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                施工人员：{{ detail.builderName || '-' }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                施工时间：{{ formatDateTime(detail.workTime) }}
              </text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                调试人员：{{ detail.assignedDebuggerName || '-' }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                工单状态：{{ getStatusText(detail) }}
              </text>
            </view>
          </view>
        </view>

        <view class="section card">
          <text class="section-title">工程设计内容</text>
          <view class="content-box">
            <text class="content-text">{{ detail.content || '-' }}</text>
          </view>
        </view>

        <view class="section card">
          <text class="section-title">工程历史记录</text>
          <view v-if="!detail.steps || !detail.steps.length" class="info-row single-row">
            <text class="info-text">暂无历史记录</text>
          </view>
          <view
            v-else
            class="steps-list"
          >
            <view
              v-for="(step, index) in detail.steps"
              :key="index"
              class="step-item"
            >
              <view class="step-header">
                <text class="step-index">步骤 {{ index + 1 }}</text>
                <text class="step-time">
                  {{ formatStepTime(step) }}
                </text>
              </view>
              <view class="step-body">
                <text class="step-text">
                  操作：{{ step.action || step.stepType || '-' }}
                </text>
                <text class="step-text">
                  处理人：{{ getStepHandlerName(step) }}
                </text>
                <text
                  v-if="step.comment"
                  class="step-text"
                >
                  说明：{{ step.comment }}
                </text>
                <text
                  v-if="step.result"
                  class="step-text"
                >
                  结果：{{ step.result }}
                </text>
              </view>
            </view>
          </view>
        </view>

        <view class="section card">
          <text class="section-title">稽核信息</text>
          <view class="content-box">
            <text class="content-text">
              {{ detail.judgementComment || '-' }}
            </text>
          </view>
        </view>

        <view class="section card">
          <text class="section-title">调试信息</text>
          <view class="content-box">
            <text class="content-text">
              {{ detail.debugContent || '-' }}
            </text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      id: '',
      loading: false,
      detail: null
    }
  },
  onLoad(options) {
    if (options && options.id) {
      this.id = String(options.id)
      this.loadDetail()
    }
  },
  methods: {
    formatDateTime(ts) {
      if (!ts) return '-'
      const n = typeof ts === 'number' ? ts : 0
      if (!n) return '-'
      const d = new Date(n)
      if (isNaN(d.getTime())) return '-'
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      const h = String(d.getHours()).padStart(2, '0')
      const mm = String(d.getMinutes()).padStart(2, '0')
      const s = String(d.getSeconds()).padStart(2, '0')
      return `${y}-${m}-${day} ${h}:${mm}:${s}`
    },
    getStatusText(order) {
      if (!order) return '-'
      const step = String(order.currentStep || '').toLowerCase()
      const status = String(order.status || '').toLowerCase()
      if (status === 'archived') return '已归档'
      if (step === 'construction') return '施工中'
      if (!step && status === 'pending') return '待处理'
      if (!step && !status) return '-'
      return order.currentStep || order.status || '-'
    },
    formatStepTime(step) {
      if (!step) return '-'
      const t = step.time || step.startTime || ''
      if (!t) return '-'
      const d = new Date(t)
      if (!isNaN(d.getTime())) {
        return this.formatDateTime(d.getTime())
      }
      return t
    },
    getStepHandlerName(step) {
      if (!step) return '-'
      const h = step.handler || {}
      if (h.name) return h.name
      if (h.username) return h.username
      return '-'
    },
    async loadDetail() {
      if (!this.id) {
        this.detail = null
        return
      }
      this.loading = true
      try {
        const res = await uni.request({
          url: '/旧版工单/旧版工单数据文件.json',
          method: 'GET',
          responseType: 'text'
        })
        const rawData = res && res.data != null ? res.data : ''
        const text = typeof rawData === 'string' ? rawData : JSON.stringify(rawData)
        const lines = String(text)
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter((line) => !!line)
        let found = null
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i]
          try {
            const obj = JSON.parse(line)
            const normalized = this.normalizeOrder(obj)
            if (!normalized) continue
            const key = normalized._id || normalized.id || normalized.workorderId || ''
            if (key && key === this.id) {
              found = normalized
              break
            }
          } catch (e) {}
        }
        this.detail = found
      } catch (e) {
        this.detail = null
      } finally {
        this.loading = false
      }
    },
    normalizeOrder(raw) {
      if (!raw || typeof raw !== 'object') return null
      const createBy = raw.createBy || {}
      const builder = raw.Builder || {}
      const assignedDebugger = raw.assignedDebugger || {}
      const createTimeRaw = raw.createTime
      let createTime = 0
      if (typeof createTimeRaw === 'number') {
        createTime = createTimeRaw
      } else if (createTimeRaw && typeof createTimeRaw === 'object' && createTimeRaw.$date) {
        const d = new Date(createTimeRaw.$date)
        if (!isNaN(d.getTime())) createTime = d.getTime()
      } else if (typeof createTimeRaw === 'string') {
        const d = new Date(createTimeRaw)
        if (!isNaN(d.getTime())) createTime = d.getTime()
      }
      const steps = Array.isArray(raw.steps) ? raw.steps : []
      let workTime = 0
      if (steps.length > 0) {
        let s = steps.find((it) => it && it.action === '提交施工信息' && it.time)
        if (!s && steps.length > 1) {
          s = steps[1]
        }
        if (!s) {
          s = steps[0]
        }
        if (s && (s.time || s.startTime)) {
          const t = s.time || s.startTime
          const d = new Date(t)
          if (!isNaN(d.getTime())) {
            workTime = d.getTime()
          }
        }
      }
      return {
        _id: raw._id || raw.id || raw.workorderId || '',
        id: raw.id || raw.workorderId || '',
        title: raw.title || '',
        content: raw.content || '',
        createByName: createBy.name || '',
        createTime,
        builderName: builder.name || '',
        assignedDebuggerName: assignedDebugger && assignedDebugger.name ? assignedDebugger.name : '',
        status: raw.status || '',
        currentStep: raw.currentStep || '',
        steps,
        workTime,
        judgementComment: raw.judgementComment || '',
        debugContent: raw.debugContent || ''
      }
    }
  }
}
</script>

<style>
.container {
  background: #ffffff;
  min-height: 100vh;
  padding: 0 0 40px;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  box-sizing: border-box;
}

.system-header {
  background-color: #f8f9fa;
  padding: 20px 0 15px;
  border-bottom: 1px solid #e9ecef;
  position: relative;
  overflow: hidden;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.title-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
  z-index: 2;
}

.system-title {
  font-size: 25px;
  font-weight: 700;
  color: #2c3e50;
  margin-bottom: 8px;
  text-align: center;
  letter-spacing: 1px;
  position: relative;
  z-index: 3;
}

.title-underline {
  width: 110px;
  height: 4px;
  background: linear-gradient(90deg, #4e73df, #00b4d8);
  margin: 0 auto;
  border-radius: 2px;
}

.content {
  width: 100%;
  padding: 10px 16px 16px;
  box-sizing: border-box;
}

.section {
  margin-bottom: 12px;
}

.card {
  background: #ffffff;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
  padding: 12px 14px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #1f2933;
  margin-bottom: 8px;
}

.basic-card {
  margin-bottom: 10px;
}

.basic-title {
  text-align: left;
}

.info-row {
  display: flex;
  flex-direction: row;
  margin-bottom: 4px;
}

.info-row.single-row {
  flex-direction: row;
}

.info-col {
  flex: 1;
}

.info-col.half {
  width: 50%;
}

.info-text {
  font-size: 14px;
  color: #374151;
}

.content-box {
  margin-top: 4px;
}

.content-text {
  font-size: 14px;
  color: #4b5563;
  line-height: 1.6;
}

.steps-list {
  margin-top: 4px;
}

.step-item {
  padding: 8px 10px;
  border-radius: 6px;
  background: #f9fafb;
  margin-bottom: 6px;
}

.step-header {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  margin-bottom: 4px;
}

.step-index {
  font-size: 13px;
  font-weight: 600;
  color: #111827;
}

.step-time {
  font-size: 12px;
  color: #6b7280;
}

.step-body {
  display: flex;
  flex-direction: column;
}

.step-text {
  font-size: 13px;
  color: #374151;
  margin-top: 2px;
}

.loading-text {
  margin-top: 20px;
  font-size: 14px;
  color: #666666;
  text-align: center;
}

.empty-text {
  margin-top: 20px;
  font-size: 14px;
  color: #888888;
  text-align: center;
}
</style>
