<template>
  <view class="ongoing-page">
    <view class="ongoing-header">
      <view class="ongoing-title">选择工程物料</view>
      <view class="ongoing-subtitle">当前物料：{{ materialLabel }}</view>
    </view>
    <view class="ongoing-search">
      <text class="ongoing-label">工程查询</text>
      <input
        class="ongoing-input"
        v-model="keyword"
        placeholder="输入关键字"
        @input="onKeywordChange"
        @confirm="loadProjects(false)"
      />
    </view>
    <view class="ongoing-body">
      <scroll-view class="ongoing-list" scroll-y="true">
        <view class="ongoing-section-title">待选工程物料</view>
        <view class="project-table">
          <view class="project-table-header">
            <view class="project-th col-project">工程名称</view>
            <view class="project-th col-mat">物料名称</view>
            <view class="project-th col-spec">规格型号</view>
            <view class="project-th col-qty">数量</view>
            <view class="project-th col-op">操作</view>
          </view>
          <view
            v-for="item in searchItems"
            :key="getItemId(item)"
            class="project-table-row"
          >
            <view class="project-td col-project">
              <text class="project-name-text">{{ item.projectName }}</text>
            </view>
            <view class="project-td col-mat">
              <text class="project-material-text">{{ item.materialName }}</text>
            </view>
            <view class="project-td col-spec">
              <text class="project-material-text">{{ item.specification }}</text>
            </view>
            <view class="project-td col-qty">
              <text class="project-material-text">
                {{ formatQuantity(item.quantity) }}
              </text>
            </view>
            <view class="project-td col-op">
              <button class="project-add-btn" @click.stop="addItem(item)">
                添加
              </button>
            </view>
          </view>
          <view
            v-if="!loading && items.length === 0"
            class="project-empty"
          >
            暂无匹配工程
          </view>
          <view v-if="loading" class="project-empty">加载中...</view>
        </view>
      </scroll-view>
      <scroll-view class="ongoing-list ongoing-list-selected" scroll-y="true">
        <view class="ongoing-section-title">已选择工程物料</view>
        <view class="project-table">
          <view class="project-table-header">
            <view class="project-th col-project">工程名称</view>
            <view class="project-th col-mat">物料名称</view>
            <view class="project-th col-spec">规格型号</view>
            <view class="project-th col-qty">数量</view>
            <view class="project-th col-op">操作</view>
          </view>
          <view
            v-for="item in selectedItems"
            :key="getItemId(item)"
            class="project-table-row"
          >
            <view class="project-td col-project">
              <text class="project-name-text">{{ item.projectName }}</text>
            </view>
            <view class="project-td col-mat">
              <text class="project-material-text">{{ item.materialName }}</text>
            </view>
            <view class="project-td col-spec">
              <text class="project-material-text">{{ item.specification }}</text>
            </view>
            <view class="project-td col-qty">
              <text class="project-material-text">
                {{ formatQuantity(item.quantity) }}
              </text>
            </view>
            <view class="project-td col-op">
              <button class="project-remove-btn" @click.stop="removeItem(item)">
                删除
              </button>
            </view>
          </view>
          <view
            v-if="!loading && selectedItems.length === 0"
            class="project-empty"
          >
            暂无已选工程
          </view>
        </view>
      </scroll-view>
    </view>
    <view class="ongoing-footer">
      <text class="project-total-text">
        已选数量合计：{{ formatQuantity(totalQuantity) }}
      </text>
      <view class="ongoing-footer-actions">
        <button class="preview-btn cancel-btn" @click="cancel">
          取消
        </button>
        <button
          class="preview-btn"
          :disabled="totalQuantity <= 0"
          @click="confirm"
        >
          保存
        </button>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      materialLabel: '',
      warehouse: '',
      materialCode: '',
      company: '',
      username: '',
      keyword: '',
      loading: false,
      items: [],
      selectedIds: [],
      totalQuantity: 0,
      allLineOverrides: {},
      allOngoingProjects: {}
    }
  },
  computed: {
    currentKey() {
      const wh = this.warehouse != null ? String(this.warehouse).trim() : ''
      const code = this.materialCode != null ? String(this.materialCode).trim() : ''
      if (!wh || !code) {
        return ''
      }
      return wh + '||' + code
    },
    selectedItems() {
      const ids = Array.isArray(this.selectedIds) ? this.selectedIds : []
      const list = Array.isArray(this.items) ? this.items : []
      if (!ids.length || !list.length) {
        return []
      }
      return list.filter(it => ids.indexOf(this.getItemId(it)) >= 0)
    },
    searchItems() {
      const list = Array.isArray(this.items) ? this.items : []
      const kw = this.keyword != null ? String(this.keyword).trim() : ''
      if (!kw || kw.length < 2) {
        return []
      }
      const lower = kw.toLowerCase()
      return list.filter(item => {
        const name = item && item.projectName != null ? String(item.projectName).trim() : ''
        return name.toLowerCase().indexOf(lower) >= 0
      })
    }
  },
  onLoad(options) {
    const opt = options || {}
    this.warehouse = opt.warehouse ? decodeURIComponent(opt.warehouse) : ''
    this.materialCode = opt.code ? decodeURIComponent(opt.code) : ''
    this.materialLabel = opt.label ? decodeURIComponent(opt.label) : ''
    this.company = opt.company ? decodeURIComponent(opt.company) : ''
    this.username = opt.username ? decodeURIComponent(opt.username) : ''
    this.initFromStorage()
    if (this.company && this.materialCode) {
      this.loadProjects(true)
    }
  },
  methods: {
    initFromStorage() {
      try {
        const raw = uni.getStorageSync('consumption_line_ongoing_overrides')
        if (raw) {
          const obj = JSON.parse(raw)
          if (obj && typeof obj === 'object') {
            this.allLineOverrides = obj
          }
        }
      } catch (e) {
      }
      try {
        const raw2 = uni.getStorageSync('consumption_ongoing_projects')
        if (raw2) {
          const obj2 = JSON.parse(raw2)
          if (obj2 && typeof obj2 === 'object') {
            this.allOngoingProjects = obj2
          }
        }
      } catch (e2) {
      }
      const key = this.currentKey
      if (key && this.allOngoingProjects && typeof this.allOngoingProjects === 'object') {
        const saved = this.allOngoingProjects[key]
        if (Array.isArray(saved)) {
          this.selectedIds = saved.slice()
        }
      }
    },
    onKeywordChange() {
      const kw = this.keyword != null ? String(this.keyword).trim() : ''
      if (!kw || kw.length < 2) {
        return
      }
      if (!this.items || !this.items.length) {
        this.loadProjects(true)
      }
    },
    loadProjects(ignoreKeyword) {
      const kw = this.keyword != null ? String(this.keyword).trim() : ''
      const ignore = !!ignoreKeyword
      if (!ignore) {
        if (!kw || kw.length < 2) {
          return
        }
      }
      const code = this.materialCode != null ? String(this.materialCode).trim() : ''
      const company = this.company != null ? String(this.company).trim() : ''
      if (!code || !company) {
        uni.showToast({
          title: '缺少公司或物料编码，无法加载工程',
          icon: 'none'
        })
        return
      }
      this.loading = true
      const currentSelected = Array.isArray(this.selectedIds) ? this.selectedIds.slice() : []
      uniCloud.callFunction({
        name: 'project-materials',
        data: {
          action: 'getForOngoingByCompanyAndCode',
          materialCode: code,
          company
        }
      }).then(res => {
        const list = res && res.result && res.result.success === true && Array.isArray(res.result.data) ? res.result.data : []
        const items = list.filter(item => {
          const qRaw = item && item.quantity != null ? item.quantity : 0
          const qNum = Number(qRaw)
          return !isNaN(qNum) && qNum > 0
        })
        if (!currentSelected.length) {
          this.items = items
          this.selectedIds = []
          this.totalQuantity = 0
          return
        }
        const ids = []
        let total = 0
        currentSelected.forEach(id => {
          const it = items.find(y => this.getItemId(y) === id)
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
        this.items = items
        this.selectedIds = ids
        this.totalQuantity = total
      }).catch(() => {
        this.items = []
        this.selectedIds = []
        this.totalQuantity = 0
        uni.showToast({
          title: '加载工程物料失败',
          icon: 'none'
        })
      }).finally(() => {
        this.loading = false
      })
    },
    getItemId(item) {
      if (!item) {
        return ''
      }
      const pn = item.projectName != null ? String(item.projectName).trim() : ''
      const mc = item.materialCode != null ? String(item.materialCode).trim() : ''
      const sp = item.specification != null ? String(item.specification).trim() : ''
      const unit = item.unit != null ? String(item.unit).trim() : ''
      return `${pn}|${mc}|${sp}|${unit}`
    },
    addItem(item) {
      const id = this.getItemId(item)
      if (!id) {
        return
      }
      let ids = Array.isArray(this.selectedIds) ? this.selectedIds.slice() : []
      if (ids.indexOf(id) >= 0) {
        return
      }
      ids.push(id)
      this.selectedIds = ids
      const list = Array.isArray(this.items) ? this.items : []
      let total = 0
      ids.forEach(x => {
        const it = list.find(y => this.getItemId(y) === x)
        if (!it) {
          return
        }
        const v = it && it.quantity != null ? it.quantity : 0
        const n = Number(v)
        if (!isNaN(n) && n > 0) {
          total += n
        }
      })
      this.totalQuantity = total
    },
    removeItem(item) {
      const id = this.getItemId(item)
      if (!id) {
        return
      }
      let ids = Array.isArray(this.selectedIds) ? this.selectedIds.slice() : []
      const idx = ids.indexOf(id)
      if (idx < 0) {
        return
      }
      ids.splice(idx, 1)
      this.selectedIds = ids
      const list = Array.isArray(this.items) ? this.items : []
      let total = 0
      ids.forEach(x => {
        const it = list.find(y => this.getItemId(y) === x)
        if (!it) {
          return
        }
        const v = it && it.quantity != null ? it.quantity : 0
        const n = Number(v)
        if (!isNaN(n) && n > 0) {
          total += n
        }
      })
      this.totalQuantity = total
    },
    formatQuantity(value) {
      const v = value != null ? value : 0
      const n = Number(v)
      if (isNaN(n)) {
        return 0
      }
      return n
    },
    confirm() {
      const total = this.totalQuantity != null ? Number(this.totalQuantity) : 0
      if (isNaN(total) || total < 0) {
        uni.showToast({
          title: '预估在建数量必须为非负数字',
          icon: 'none'
        })
        return
      }
      const wh = this.warehouse != null ? String(this.warehouse).trim() : ''
      const code = this.materialCode != null ? String(this.materialCode).trim() : ''
      if (!wh || !code) {
        uni.showToast({
          title: '缺少仓库或物料编码',
          icon: 'none'
        })
        return
      }
      const key = this.currentKey
      if (!key) {
        uni.showToast({
          title: '关键参数异常',
          icon: 'none'
        })
        return
      }
      const overrides = this.allLineOverrides && typeof this.allLineOverrides === 'object' ? this.allLineOverrides : {}
      overrides[key] = total
      this.allLineOverrides = overrides
      const projMap = this.allOngoingProjects && typeof this.allOngoingProjects === 'object' ? this.allOngoingProjects : {}
      const ids = Array.isArray(this.selectedIds) ? this.selectedIds.slice() : []
      projMap[key] = ids
      this.allOngoingProjects = projMap
      try {
        const serialized = JSON.stringify(overrides)
        uni.setStorageSync('consumption_line_ongoing_overrides', serialized)
      } catch (e) {
      }
      try {
        const projSerialized = JSON.stringify(projMap)
        uni.setStorageSync('consumption_ongoing_projects', projSerialized)
      } catch (e3) {
      }
      try {
        const username = this.username != null ? String(this.username).trim() : ''
        if (username) {
          uniCloud.callFunction({
            name: 'users',
            data: {
              action: 'saveConsumptionSettings',
              data: {
                username,
                lineOverrides: overrides,
                ongoingProjects: projMap
              }
            }
          })
        }
      } catch (e2) {
      }
      uni.showToast({
        title: '已保存',
        icon: 'success'
      })
      setTimeout(() => {
        uni.navigateBack()
      }, 300)
    },
    cancel() {
      uni.navigateBack()
    }
  }
}
</script>

<style scoped>
.ongoing-page {
  flex: 1;
  min-height: 100vh;
  background-color: #ffffff;
  padding: 10px 10px 12px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

.ongoing-header {
  padding-bottom: 8px;
}

.ongoing-title {
  font-size: 16px;
  font-weight: 600;
  color: #333333;
  text-align: center;
}

.ongoing-subtitle {
  margin-top: 4px;
  font-size: 10px;
  color: #333333;
}

.ongoing-search {
  margin-top: 8px;
  flex-direction: row;
  align-items: center;
  display: flex;
}

.ongoing-label {
  width: 70px;
  font-size: 12px;
  color: #333333;
}

.ongoing-input {
  flex: 1;
  border-width: 1px;
  border-color: #d0d0d0;
  border-radius: 4px;
  padding: 4px 6px;
  font-size: 12px;
  border-style: solid;
}

.ongoing-body {
  margin-top: 8px;
}

.ongoing-list {
  height: 250px;
}

.ongoing-list-selected {
  margin-top: 8px;
  height: 250px;
  border-top-width: 1px;
  border-top-color: #e5e5e5;
  border-top-style: solid;
}

.ongoing-section-title {
  font-size: 12px;
  font-weight: 500;
  color: #333333;
  margin-bottom: 4px;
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

.project-table-row {
  flex-direction: row;
  display: flex;
}

.col-project {
  flex: 1;
  min-width: 90px;
}

.col-mat {
  width: 55px;
  flex: 0 0 55px;
}

.col-spec {
  width: 55px;
  flex: 0 0 55px;
}

.col-qty {
  width: 40px;
  flex: 0 0 40px;
}

.col-op {
  width: 40px;
  flex: 0 0 40px;
}

.project-name-text {
  font-size: 10px;
  color: #333333;
}

.project-material-text {
  font-size: 10px;
  color: #555555;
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

.project-empty {
  padding: 12px 0;
  text-align: center;
  font-size: 10px;
  color: #999999;
}

.project-total-text {
  font-size: 10px;
  color: #333333;
}

.ongoing-footer {
  padding-top: 8px;
  border-top-width: 1px;
  border-top-color: #f0f0f0;
  border-top-style: solid;
}

.ongoing-footer-actions {
  margin-top: 6px;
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
  margin-left: 12px;
}

.cancel-btn {
  background-color: #f5f5f5;
  color: #333333;
}
</style>
