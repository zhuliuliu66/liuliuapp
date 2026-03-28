<template>
  <view class="container">
    <view class="system-header">
      <view class="title-container">
        <text class="system-title">旧版工单列表</text>
        <view class="title-underline"></view>
      </view>
    </view>

    <view class="content">
      <view class="toolbar">
        <view class="search-container">
          <input
            class="search-input"
            v-model="searchKeyword"
            placeholder="输入关键字搜索旧版工单..."
            @confirm="handleSearch"
            confirm-type="search"
          />
          <view class="search-icon" @click="handleSearch">🔍</view>
        </view>
      </view>

      <view v-if="loading" class="loading-text">正在加载旧版工单...</view>
      <view v-else-if="error" class="empty-text">{{ error }}</view>
      <view v-else>
        <view class="table-container">
          <scroll-view class="table-scroll" scroll-x="true" scroll-y="true">
            <view class="table-inner">
              <view class="table-header">
                <view class="header-cell col-idx">序号</view>
                <view class="header-cell col-status">工单状态</view>
                <view class="header-cell col-title">工程名称</view>
                <view class="header-cell col-creator">创建人员</view>
                <view class="header-cell col-worker">施工人员</view>
                <view class="header-cell col-debugger">调试人员</view>
                <view class="header-cell col-create-time">创建时间</view>
              </view>
              <view
                v-for="(order, index) in pagedOrders"
                :key="order._id || order.id || index"
                class="table-row"
              >
                <view class="table-cell col-idx">
                  <text>{{ (currentPage - 1) * pageSize + index + 1 }}</text>
                </view>
                <view class="table-cell col-status">
                  <text class="status-tag">{{ getStatusText(order) }}</text>
                </view>
                <view class="table-cell col-title">
                  <text
                    class="order-project-name"
                    @click.stop="goToDetail(order)"
                  >
                    {{ order.title || '-' }}
                  </text>
                </view>
                <view class="table-cell col-creator">
                  <text>{{ order.createByName || '-' }}</text>
                </view>
                <view class="table-cell col-worker">
                  <text>{{ order.builderName || '-' }}</text>
                </view>
                <view class="table-cell col-debugger">
                  <text>{{ order.assignedDebuggerName || '-' }}</text>
                </view>
                <view class="table-cell col-create-time">
                  <text>{{ formatDateShort(order.createTime) }}</text>
                </view>
              </view>
              <view class="empty-state" v-if="!pagedOrders.length">
                <text class="empty-text">
                  {{ searchKeyword ? '未找到匹配的旧版工单' : '暂无旧版工单数据' }}
                </text>
              </view>
            </view>
          </scroll-view>
        </view>

        <view
          class="pager"
          v-if="filteredOrders && filteredOrders.length"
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
  </view>
</template>

<script>
import BottomNav from '../../components/bottom-nav.vue'

export default {
  components: { BottomNav },
  data() {
    let defaultPageSize = 10
    // #ifdef H5
    defaultPageSize = 20
    // #endif
    return {
      searchKeyword: '',
      loading: false,
      error: '',
      orders: [],
      currentPage: 1,
      pageSize: defaultPageSize
    }
  },
  onLoad() {
    this.loadOrders()
  },
  computed: {
    filteredOrders() {
      const kw = (this.searchKeyword || '').trim().toLowerCase()
      const list = Array.isArray(this.orders) ? this.orders : []
      if (!kw) return list
      return list.filter((item) => {
        if (!item) return false
        const parts = [
          item.title,
          item.content,
          item.createByName,
          item.builderName,
          item.assignedDebuggerName
        ]
        const text = parts
          .filter((v) => v != null)
          .map((v) => String(v).toLowerCase())
          .join(' ')
        if (!text) return false
        return text.includes(kw)
      })
    },
    pagedOrders() {
      const list = this.filteredOrders || []
      const size = this.pageSize > 0 ? this.pageSize : 10
      const page = this.currentPage > 0 ? this.currentPage : 1
      const start = (page - 1) * size
      return list.slice(start, start + size)
    },
    totalPages() {
      const list = this.filteredOrders || []
      const size = this.pageSize > 0 ? this.pageSize : 10
      if (!list.length) return 1
      return Math.max(1, Math.ceil(list.length / size))
    }
  },
  methods: {
    handleSearch() {
      this.currentPage = 1
    },
    goPrevPage() {
      if (this.currentPage > 1) {
        this.currentPage -= 1
      }
    },
    goNextPage() {
      if (this.currentPage < this.totalPages) {
        this.currentPage += 1
      }
    },
    formatDateShort(ts) {
      if (!ts) return '-'
      const n = typeof ts === 'number' ? ts : 0
      if (!n) return '-'
      const d = new Date(n)
      if (isNaN(d.getTime())) return '-'
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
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
    async loadLegacySourceText() {
      // #ifdef APP-PLUS
      return await new Promise((resolve, reject) => {
        if (
          typeof plus === 'undefined' ||
          !plus ||
          !plus.io ||
          typeof plus.io.resolveLocalFileSystemURL !== 'function'
        ) {
          reject(new Error('app_not_support'))
          return
        }
        plus.io.resolveLocalFileSystemURL(
          '_www/旧版工单/旧版工单数据文件.json',
          (entry) => {
            entry.file(
              (file) => {
                let reader = null
                try {
                  reader = new plus.io.FileReader()
                } catch (e) {
                  reject(e)
                  return
                }
                reader.onloadend = (evt) => {
                  const text = evt && evt.target && evt.target.result != null
                    ? String(evt.target.result)
                    : ''
                  resolve(text)
                }
                reader.onerror = (err) => {
                  reject(err || new Error('read_failed'))
                }
                reader.readAsText(file, 'utf-8')
              },
              (err) => {
                reject(err || new Error('open_file_failed'))
              }
            )
          },
          (err) => {
            reject(err || new Error('resolve_failed'))
          }
        )
      })
      // #endif
      const res = await uni.request({
        url: '/旧版工单/旧版工单数据文件.json',
        method: 'GET',
        responseType: 'text'
      })
      const rawData = res && res.data != null ? res.data : ''
      return typeof rawData === 'string' ? rawData : JSON.stringify(rawData)
    },
    async loadOrders() {
      this.loading = true
      this.error = ''
      try {
        const text = await this.loadLegacySourceText()
        const lines = String(text)
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter((line) => !!line)
        const list = []
        lines.forEach((line) => {
          try {
            const obj = JSON.parse(line)
            const normalized = this.normalizeOrder(obj)
            if (normalized) list.push(normalized)
          } catch (e) {}
        })
        this.orders = list
        this.currentPage = 1
      } catch (e) {
        this.error = '加载旧版工单失败'
        this.orders = []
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
        steps: Array.isArray(raw.steps) ? raw.steps : [],
        judgementComment: raw.judgementComment || '',
        debugContent: raw.debugContent || ''
      }
    },
    goToDetail(order) {
      if (!order) return
      const id = order._id || order.id || order.workorderId || ''
      if (!id) return
      if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
        uni.navigateTo({
          url: '/pages/project/legacy-detail?id=' + encodeURIComponent(id)
        })
      }
    }
  }
}
</script>

<style>
.container {
  background: #ffffff;
  min-height: 100vh;
  padding: 0 0 70px;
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
  padding: 10px 16px 0;
  box-sizing: border-box;
}

.toolbar {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.search-container {
  flex: 1;
  display: flex;
  flex-direction: row;
  align-items: center;
  border: 1px solid #ddd;
  border-radius: 20px;
  padding: 4px 10px;
  background: #ffffff;
}

.search-input {
  flex: 1;
  font-size: 14px;
  padding: 4px 6px;
}

.search-icon {
  margin-left: 8px;
  font-size: 14px;
  color: #999;
}

.table-container {
  width: 100%;
  margin-top: 4px;
  border-radius: 8px;
  border: 1px solid #e5e5e5;
  overflow: hidden;
}

.table-scroll {
  width: 100%;
  max-height: 70vh;
}

.table-inner {
  min-width: 800px;
}

.table-header {
  display: flex;
  flex-direction: row;
  background: #f1f3f5;
  border-bottom: 1px solid #dee2e6;
}

.header-cell {
  padding: 8px 6px;
  font-size: 12px;
  font-weight: 600;
  color: #495057;
  border-right: 1px solid #dee2e6;
  text-align: center;
  flex-shrink: 0;
}

.col-idx {
  width: 60px;
}

.col-status {
  width: 90px;
}

.col-title {
  width: 260px;
}

.col-creator {
  width: 120px;
}

.col-worker {
  width: 120px;
}

.col-debugger {
  width: 120px;
}

.col-create-time {
  width: 140px;
}

.table-row {
  display: flex;
  flex-direction: row;
  border-bottom: 1px solid #f1f3f5;
}

.table-cell {
  padding: 8px 6px;
  font-size: 12px;
  color: #212529;
  border-right: 1px solid #f1f3f5;
  text-align: center;
  flex-shrink: 0;
}

.order-project-name {
  color: #007bff;
}

.status-tag {
  display: inline-block;
  padding: 2px 6px;
  border-radius: 12px;
  font-size: 12px;
  background: #e9ecef;
  color: #495057;
}

.loading-text {
  margin-top: 20px;
  font-size: 14px;
  color: #666666;
  text-align: center;
}

.empty-state {
  padding: 16px 0;
}

.empty-text {
  font-size: 14px;
  color: #888888;
  text-align: center;
}

.pager {
  margin: 12px 0 8px;
  width: 100%;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
}

.pager-btn {
  margin: 0 12px;
  padding: 6px 16px;
  border-radius: 16px;
  border: 1px solid #007bff;
  background: #ffffff;
  color: #007bff;
  font-size: 13px;
}

.pager-btn:disabled {
  border-color: #ced4da;
  color: #adb5bd;
}

.pager-info {
  font-size: 13px;
  color: #555555;
}
</style>
