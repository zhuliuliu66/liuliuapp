<template>
  <view class="container">
    <view class="header">
      <text class="title">消息信箱</text>
      <button class="edit-btn" @click="toggleEdit">{{ editMode ? '完成' : '编辑' }}</button>
    </view>
    <view v-if="editMode" class="edit-toolbar">
      <text class="toolbar-text" @click="selectAll">全选</text>
      <text class="toolbar-sep">|</text>
      <text class="toolbar-text" @click="clearSelection">全不选</text>
      <text class="toolbar-sep">|</text>
      <text class="toolbar-text" @click="invertSelection">反选</text>
    </view>
    <view class="card">
      <view v-if="loading" class="hint">
        <text>正在加载消息...</text>
      </view>
      <view v-else-if="messages.length === 0" class="hint">
        <text>暂无消息</text>
      </view>
      <scroll-view v-else class="list" scroll-y="true">
        <view
          v-for="item in messages"
          :key="item._id"
          class="msg-item"
          :class="item.status === 'read' ? 'read' : 'unread'"
          @click="onClickMessage(item)"
        >
          <view class="msg-header">
            <view v-if="editMode" class="msg-select" :class="isSelected(item._id) ? 'checked' : ''"></view>
            <view class="msg-header-main">
              <text class="msg-title">{{ item.title }}</text>
              <text class="msg-status" :class="item.status === 'read' ? 'status-read' : 'status-unread'">
                {{ item.status === 'read' ? '已读' : '未读' }}
              </text>
            </view>
          </view>
          <view class="msg-content">
            <text class="msg-text">{{ item.content }}</text>
            <text v-if="getMessageLink(item)" class="msg-link">链接：{{ getMessageLink(item) }}</text>
          </view>
          <view class="msg-footer">
            <text class="msg-time">{{ formatTime(item.create_time) }}</text>
          </view>
        </view>
      </scroll-view>
      <view v-if="editMode" class="edit-footer">
        <button class="delete-btn" :disabled="selectedIds.length === 0" @click="deleteSelected">删除选中</button>
      </view>
    </view>
    <view v-if="showDialog" class="dialog-overlay" @click="closeDialog">
      <view class="dialog" @click.stop>
        <view class="dialog-header">
          <text class="dialog-title">{{ currentMessage && currentMessage.title }}</text>
        </view>
        <scroll-view class="dialog-body" scroll-y="true">
          <text class="dialog-content">{{ currentMessage && currentMessage.content }}</text>
          <text v-if="getMessageLink(currentMessage)" class="dialog-link">链接：{{ getMessageLink(currentMessage) }}</text>
        </scroll-view>
        <view class="dialog-footer">
          <button class="dialog-btn primary" @click="handleJump">跳转</button>
          <button class="dialog-btn danger" @click="closeDialog">关闭</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      user: {},
      messages: [],
      loading: false,
      showDialog: false,
      currentMessage: null,
      editMode: false,
      selectedIds: []
    }
  },
  onShow() {
    this.ensureLoggedIn()
    if (this.user && this.user.username) {
      this.loadMessages()
    }
  },
  methods: {
    ensureLoggedIn() {
      const raw = uni.getStorageSync('current_user')
      const cur = raw != null ? raw : {}
      const username = typeof cur.username === 'string' ? cur.username : ''
      if (!username) {
        uni.showToast({ title: '请先登录', icon: 'none' })
        setTimeout(() => {
          uni.navigateTo({ url: '/pages/account/login' })
        }, 600)
        return
      }
      this.user = cur
    },
    async loadMessages() {
      if (this.loading) return
      this.loading = true
      try {
        const res = await uniCloud.callFunction({
          name: 'users',
          data: {
            action: 'listMessages',
            data: {
              username: this.user.username,
              pageNum: 1,
              pageSize: 100
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && rr.data && Array.isArray(rr.data.list)) {
          this.messages = rr.data.list
          this.emitUnreadRefresh()
        } else {
          const msg = rr && rr.message ? String(rr.message) : '加载消息失败'
          uni.showToast({ title: msg, icon: 'none' })
        }
      } catch (e) {
        uni.showToast({ title: '加载消息失败', icon: 'none' })
      } finally {
        this.loading = false
      }
    },
    async onClickMessage(item) {
      if (!item) return
      if (this.editMode) {
        this.toggleSelect(item)
        return
      }
      this.currentMessage = item
      this.showDialog = true
      if (item._id && item.status !== 'read') {
        try {
          await uniCloud.callFunction({
            name: 'users',
            data: {
              action: 'markMessageRead',
              data: {
                id: item._id,
                username: this.user.username
              }
            }
          })
          this.messages = this.messages.map(m => {
            if (m && m._id === item._id) {
              return { ...m, status: 'read' }
            }
            return m
          })
          if (this.currentMessage && this.currentMessage._id === item._id) {
            this.currentMessage = { ...this.currentMessage, status: 'read' }
          }
          this.emitUnreadRefresh()
        } catch (e) {}
      }
    },
    emitUnreadRefresh() {
      if (typeof uni === 'undefined' || !uni || typeof uni.$emit !== 'function') return
      const list = Array.isArray(this.messages) ? this.messages : []
      const unreadCount = list.reduce((sum, it) => {
        const status = it && it.status != null ? String(it.status) : ''
        return status === 'unread' ? sum + 1 : sum
      }, 0)
      uni.$emit('messages-unread-refresh', { count: unreadCount })
    },
    toggleEdit() {
      this.editMode = !this.editMode
      if (!this.editMode) {
        this.selectedIds = []
      }
    },
    isSelected(id) {
      if (!id) return false
      return this.selectedIds.indexOf(id) !== -1
    },
    toggleSelect(item) {
      if (!item || !item._id) return
      const id = item._id
      const list = this.selectedIds.slice()
      const idx = list.indexOf(id)
      if (idx >= 0) {
        list.splice(idx, 1)
      } else {
        list.push(id)
      }
      this.selectedIds = list
    },
    selectAll() {
      const ids = this.messages.map(m => m && m._id).filter(id => !!id)
      this.selectedIds = ids
    },
    clearSelection() {
      this.selectedIds = []
    },
    invertSelection() {
      const current = this.selectedIds.slice()
      const next = []
      const seen = {}
      for (let i = 0; i < current.length; i++) {
        const id = current[i]
        if (id) {
          seen[id] = true
        }
      }
      for (let i = 0; i < this.messages.length; i++) {
        const m = this.messages[i]
        const id = m && m._id
        if (!id) continue
        if (!seen[id]) {
          next.push(id)
        }
      }
      this.selectedIds = next
    },
    async deleteSelected() {
      if (!this.selectedIds.length) {
        uni.showToast({ title: '请选择要删除的消息', icon: 'none' })
        return
      }
      const ids = this.selectedIds.slice()
      try {
        const res = await uniCloud.callFunction({
          name: 'users',
          data: {
            action: 'deleteMessages',
            data: {
              username: this.user.username,
              ids
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200) {
          this.messages = this.messages.filter(m => !ids.includes(m._id))
          this.selectedIds = []
          this.emitUnreadRefresh()
          uni.showToast({ title: '删除成功', icon: 'none' })
        } else {
          const msg = rr && rr.message ? String(rr.message) : '删除失败'
          uni.showToast({ title: msg, icon: 'none' })
        }
      } catch (e) {
        uni.showToast({ title: '删除失败', icon: 'none' })
      }
    },
    closeDialog() {
      this.showDialog = false
    },
    handleJump() {
      const item = this.currentMessage
      if (!item) {
        this.showDialog = false
        return
      }
      const payloadRaw = item.payload != null ? item.payload : {}
      let payload = payloadRaw
      if (typeof payload === 'string') {
        try {
          payload = JSON.parse(payload)
        } catch (e) {
          payload = {}
        }
      }
      const t = payload && payload.type ? String(payload.type) : ''
      const id = payload && payload.orderId ? String(payload.orderId) : ''
      const link = this.getMessageLink(item)
      let url = ''
      if (t === 'borrow') {
        if (!id) {
          uni.showToast({ title: '缺少单据ID', icon: 'none' })
          return
        }
        url = '/pages/warehouse/outbound/borrow-order-detail?id=' + encodeURIComponent(id)
      } else if (t === 'outbound') {
        if (!id) {
          uni.showToast({ title: '缺少单据ID', icon: 'none' })
          return
        }
        url = '/pages/warehouse/outbound/detail?id=' + encodeURIComponent(id)
      } else if (t === 'inbound') {
        if (!id) {
          uni.showToast({ title: '缺少单据ID', icon: 'none' })
          return
        }
        url = '/pages/warehouse/inbound/detail?id=' + encodeURIComponent(id)
      } else if (t === 'work-order') {
        if (!id) {
          uni.showToast({ title: '缺少工单ID', icon: 'none' })
          return
        }
        const u = this.user || {}
        const roleList = []
        if (Array.isArray(u.roles)) {
          u.roles.forEach((it) => {
            const r0 = it != null ? String(it).trim().toLowerCase() : ''
            if (r0 && !roleList.includes(r0)) roleList.push(r0)
          })
        }
        if (u && u.role != null) {
          const r0 = String(u.role).trim().toLowerCase()
          if (r0 && !roleList.includes(r0)) roleList.push(r0)
        }
        const nestedPayload =
          payload && typeof payload.payload === 'object' && payload.payload ? payload.payload : {}
        const moduleRaw0 =
          payload && payload.module != null
            ? String(payload.module)
            : payload && payload.orderModule != null
            ? String(payload.orderModule)
            : payload && payload.businessModule != null
            ? String(payload.businessModule)
            : nestedPayload && nestedPayload.module != null
            ? String(nestedPayload.module)
            : nestedPayload && nestedPayload.orderModule != null
            ? String(nestedPayload.orderModule)
            : item && item.module != null
            ? String(item.module)
            : item && item.orderModule != null
            ? String(item.orderModule)
            : ''
        const m0 = moduleRaw0.trim().toLowerCase()
        const titleText = item && item.title != null ? String(item.title) : ''
        const contentText = item && item.content != null ? String(item.content) : ''
        const roleText = roleList.join(',')
        const isRelocationByText =
          titleText.includes('隐患') ||
          contentText.includes('隐患') ||
          titleText.includes('迁改') ||
          contentText.includes('迁改') ||
          titleText.includes('内部审核') ||
          contentText.includes('内部审核') ||
          titleText.includes('联通审批') ||
          contentText.includes('联通审批') ||
          roleText.includes('recorder') ||
          roleText.includes('auditor') ||
          roleText.includes('reporter')
        const m =
          m0 ||
          (isRelocationByText ? 'relocation' : '')
        if (m === 'relocation') {
          url = '/pages/project/relocation/detail?id=' + encodeURIComponent(id)
        } else if (roleList.includes('debugger')) {
          url = '/pages/project/debug-detail?id=' + encodeURIComponent(id)
        } else {
          url = '/pages/project/detail?id=' + encodeURIComponent(id)
        }
      } else if (t === 'url' && link) {
        try {
          if (typeof plus !== 'undefined' && plus && plus.runtime && typeof plus.runtime.openURL === 'function') {
            plus.runtime.openURL(link)
            this.showDialog = false
            return
          }
        } catch (e) {}
        url = link
      } else if (t === 'export_download') {
        const fileID = payload && payload.fileID ? String(payload.fileID) : ''
        const filename = payload && payload.filename ? String(payload.filename) : ''
        if (!fileID) {
          uni.showToast({ title: '导出文件还未就绪', icon: 'none' })
          return
        }
        this.downloadMessageFile(fileID, filename)
        this.showDialog = false
        return
      }
      if (url && typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
        uni.navigateTo({ url })
        this.showDialog = false
        return
      }
      uni.showToast({ title: '此消息没有可跳转的目标', icon: 'none' })
    },
    getMessageLink(item) {
      if (!item) return ''
      const direct = item && item.link != null ? String(item.link).trim() : ''
      if (direct) return direct
      let payload = item && item.payload != null ? item.payload : {}
      if (typeof payload === 'string') {
        try {
          payload = JSON.parse(payload)
        } catch (e) {
          payload = {}
        }
      }
      const nested = payload && payload.payload && typeof payload.payload === 'object' ? payload.payload : {}
      const link = payload && payload.url != null
        ? String(payload.url).trim()
        : nested && nested.url != null
        ? String(nested.url).trim()
        : ''
      if (link) return link
      const content = item && item.content != null ? String(item.content).trim() : ''
      return this.isHttpUrl(content) ? content : ''
    },
    isHttpUrl(text) {
      const value = text != null ? String(text).trim() : ''
      if (!value) return false
      return /^https?:\/\/[^\s]+$/i.test(value)
    },
    async downloadMessageFile(fileID, filename) {
      const finalFileID = fileID != null ? String(fileID).trim() : ''
      if (!finalFileID) {
        uni.showToast({ title: '文件ID缺失', icon: 'none' })
        return
      }
      const finalFilename = filename != null && String(filename).trim().length > 0
        ? String(filename).trim()
        : `导出文件_${Date.now()}.zip`
      try {
        const urlRes = await uniCloud.getTempFileURL({ fileList: [finalFileID] })
        let url = ''
        if (urlRes && Array.isArray(urlRes.fileList) && urlRes.fileList.length > 0) {
          const item = urlRes.fileList[0] || {}
          url = item.tempFileURL || item.url || ''
        }
        if (!url) {
          uni.showToast({ title: '获取下载地址失败', icon: 'none' })
          return
        }
        // #ifdef H5
        const a = document.createElement('a')
        a.href = url
        a.download = finalFilename
        a.target = '_blank'
        document.body.appendChild(a)
        a.click()
        a.remove()
        // #endif
        // #ifdef APP-PLUS
        uni.showToast({ title: '正在下载文件...', icon: 'none' })
        uni.downloadFile({
          url,
          success: (dlRes) => {
            if (dlRes.statusCode === 200) {
              uni.openDocument({
                filePath: dlRes.tempFilePath,
                showMenu: true,
                fail: () => {
                  uni.showToast({ title: '打开文件失败', icon: 'none' })
                }
              })
            } else {
              uni.showToast({ title: '下载失败', icon: 'none' })
            }
          },
          fail: () => {
            uni.showToast({ title: '下载失败', icon: 'none' })
          }
        })
        // #endif
      } catch (e) {
        uni.showToast({ title: '下载失败', icon: 'none' })
      }
    },
    formatTime(ts) {
      if (!ts) return ''
      const d = new Date(ts)
      const y = d.getFullYear()
      const m = (d.getMonth() + 1).toString().padStart(2, '0')
      const day = d.getDate().toString().padStart(2, '0')
      const hh = d.getHours().toString().padStart(2, '0')
      const mm = d.getMinutes().toString().padStart(2, '0')
      return `${y}-${m}-${day} ${hh}:${mm}`
    }
  }
}
</script>

<style>
.container {
  padding: 12px;
}
.header {
  margin-bottom: 12px;
  flex-direction: row;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  position: relative;
}
.title {
  font-size: 20px;
  font-weight: bold;
  position: absolute;
  left: 0;
  right: 0;
  text-align: center;
}
.edit-btn {
  font-size: 10px;
  padding: 2px 8px;
  margin: 0;
  background-color: #3c9cff;
  color: #ffffff;
  border: none;
  border-radius: 4px;
}
.edit-toolbar {
  margin-top: -8px;
  margin-bottom: 4px;
  flex-direction: row;
  display: flex;
  justify-content: flex-end;
  align-items: center;
}
.toolbar-text {
  font-size: 12px;
  color: #333333;
}
.toolbar-sep {
  margin: 0 6px;
  font-size: 12px;
  color: #bbbbbb;
}
.card {
  background-color: #ffffff;
  border-radius: 8px;
  padding: 12px 0;
  min-height: 80px;
}
.list {
  max-height: 520px;
}
.msg-item {
  border-radius: 6px;
  padding: 8px 10px;
  margin-bottom: 8px;
  border-left-width: 4px;
  border-left-style: solid;
  border-left-color: #00aa00;
  background-color: #f6fff6;
}
.msg-item.read {
  border-left-color: #cccccc;
  background-color: #f5f5f5;
}
.msg-header {
  flex-direction: row;
  display: flex;
  align-items: center;
}
.msg-header-main {
  flex-direction: row;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex: 1;
}
.msg-select {
  width: 18px;
  height: 18px;
  border-radius: 9px;
  border-width: 1px;
  border-style: solid;
  border-color: #cccccc;
  margin-right: 8px;
}
.msg-select.checked {
  background-color: #3cc51f;
  border-color: #3cc51f;
}
.msg-title {
  font-size: 15px;
  font-weight: 500;
}
.msg-status {
  font-size: 12px;
}
.status-unread {
  color: #00aa00;
}
.status-read {
  color: #999999;
}
.msg-content {
  margin-top: 4px;
}
.msg-text {
  font-size: 14px;
  color: #333333;
  display: block;
  width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.msg-link {
  margin-top: 4px;
  font-size: 12px;
  color: #2b73ff;
  display: block;
  word-break: break-all;
}
.msg-footer {
  margin-top: 4px;
}
.msg-time {
  font-size: 12px;
  color: #888888;
}
.edit-footer {
  margin-top: 8px;
  align-items: center;
  justify-content: center;
  display: flex;
}
.delete-btn {
  padding: 4px 16px;
  font-size: 14px;
  background-color: #ff4d4f;
  color: #ffffff;
}
.hint {
  padding: 12px;
  align-items: center;
  justify-content: center;
  display: flex;
}
.dialog-overlay {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.4);
  justify-content: center;
  align-items: center;
  display: flex;
  padding: 16px;
}
.dialog {
  background-color: #ffffff;
  border-radius: 8px;
  padding: 12px;
  width: 100%;
  max-width: 520px;
  max-height: 80%;
}
.dialog-header {
  margin-bottom: 8px;
}
.dialog-title {
  font-size: 16px;
  font-weight: 600;
}
.dialog-body {
  max-height: 260px;
}
.dialog-content {
  font-size: 14px;
  color: #333333;
  display: block;
  white-space: pre-wrap;
  word-break: break-all;
}
.dialog-link {
  margin-top: 10px;
  font-size: 13px;
  color: #2b73ff;
  display: block;
  word-break: break-all;
}
.dialog-footer {
  margin-top: 12px;
  flex-direction: row;
  display: flex;
  justify-content: center;
  align-items: center;
}
.dialog-btn {
  padding: 3px 10px;
  font-size: 11px;
  margin: 0;
}
.dialog-btn + .dialog-btn {
  margin-left: 40px;
}
.dialog-btn.primary {
  background-color: #3cc51f;
  color: #ffffff;
}
.dialog-btn.danger {
  background-color: #ff4d4f;
  color: #ffffff;
}
</style>
