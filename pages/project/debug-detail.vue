<template>
  <view class="container">
    <view class="system-header">
      <view class="title-container">
        <text class="system-title">调试工单详情</text>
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
              工程名称：{{ detail.projectName || '-' }}
            </text>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                工程类别：{{ detail.projectType || '-' }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                施工区域：{{ detail.workArea || '-' }}
              </text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                创建人员：{{ detail.creator || detail.creatorUsername || '-' }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                创建时间：{{ formatDate(detail.createTime || detail.createdAt) }}
              </text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                施工人员：{{ detail.workerName || '-' }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                调试人员：{{ detail.debuggername || '-' }}
              </text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                调试时间：{{ formatDate(detail.testTime) }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                调试状态：
                <text class="status-tag" :class="getDebugStatusClass(detail.debugStatus)">
                  {{ getDebugStatusText(detail.debugStatus) }}
                </text>
              </text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                施工工单状态：
                <text class="status-tag" :class="getWorkStatusClass(detail.status)">
                  {{ getWorkStatusText(detail.status) }}
                </text>
              </text>
            </view>
          </view>
        </view>

        <view class="section card">
          <text class="section-title content-title">工程内容及附件</text>
          <view class="content-box">
            <text class="content-text">{{ detail.content || '-' }}</text>
          </view>
          <view class="attachment-block">
            <view class="attachment-panel">
              <text class="attachment-label">设计附件：</text>
              <view
                v-if="detail.attachments && detail.attachments.length"
                class="attachment-grid attachment-grid-design-2"
              >
                <view
                  v-for="(att, idx) in detail.attachments"
                  :key="att.fileID || idx"
                  class="attachment-item"
                >
                  <view
                    v-if="getAttachmentThumb(att)"
                    class="attach-thumb-wrapper"
                  >
                    <image
                      class="attach-thumb"
                      :src="getAttachmentThumb(att)"
                      mode="aspectFill"
                      @click="handleThumbClick(att, idx, 'content')"
                      @longpress="handleThumbLongPress(att)"
                    />
                    <view
                      class="attach-download-badge"
                      @click.stop="handleDownloadAttachment(att)"
                    >
                      <text class="attach-download-icon">↓</text>
                    </view>
                  </view>
                  <view
                    v-else
                    :class="['attach-icon', getAttachmentIconClass(att)]"
                  >
                    <text class="attach-icon-text">
                      {{ getAttachmentIconText(att) }}
                    </text>
                    <view
                      class="attach-download-badge"
                      @click.stop="handleDownloadAttachment(att)"
                    >
                      <text class="attach-download-icon">↓</text>
                    </view>
                  </view>
                  <text
                    v-if="!isImageAttachment(att)"
                    class="attachment-name"
                  >
                    {{ formatAttachmentName(att, idx) }}
                  </text>
                </view>
              </view>
              <view v-else>
                <text class="empty-text">暂无附件</text>
              </view>
            </view>
          </view>
        </view>

        <view class="section card">
          <text class="section-title">完工图纸</text>
          <view class="attachment-block">
            <view class="attachment-panel">
              <view
                v-if="getConstructionPlanAttachments().length"
                class="attachment-grid"
              >
                <view
                  v-for="(att, idx) in getConstructionPlanAttachments()"
                  :key="att.fileID || idx"
                  class="attachment-item"
                >
                  <view
                    v-if="getAttachmentThumb(att)"
                    class="attach-thumb-wrapper"
                  >
                    <image
                      class="attach-thumb"
                      :src="getAttachmentThumb(att)"
                      mode="aspectFill"
                      @click="handleThumbClick(att, idx, 'construction')"
                      @longpress="handleThumbLongPress(att)"
                    />
                    <view
                      class="attach-download-badge"
                      @click.stop="handleDownloadAttachment(att)"
                    >
                      <text class="attach-download-icon">↓</text>
                    </view>
                  </view>
                  <view
                    v-else
                    :class="['attach-icon', getAttachmentIconClass(att)]"
                  >
                    <text class="attach-icon-text">
                      {{ getAttachmentIconText(att) }}
                    </text>
                    <view
                      class="attach-download-badge"
                      @click.stop="handleDownloadAttachment(att)"
                    >
                      <text class="attach-download-icon">↓</text>
                    </view>
                  </view>
                  <text
                    v-if="!isImageAttachment(att)"
                    class="attachment-name"
                  >
                    {{ formatAttachmentName(att, idx) }}
                  </text>
                </view>
              </view>
              <view v-else>
                <text class="empty-text">暂无完工图纸</text>
              </view>
            </view>
          </view>
        </view>

        <view
          v-if="detail.debugInfo && !detail.skipDebug"
          class="section card"
        >
          <text class="section-title">调试信息</text>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                调试时间：{{ formatDateTime(detail.debugInfo.time || detail.testTime) }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                操作人：{{ detail.debugInfo.operatorUsername || '-' }}
              </text>
            </view>
          </view>
          <view class="info-row single-row">
            <text class="info-text">
              跳纤信息：{{ detail.debugInfo.remark || '-' }}
            </text>
          </view>
          <view class="attachment-block">
            <view class="attachment-panel">
              <text class="attachment-label">测试照片：</text>
              <view
                v-if="getDebugAttachmentsByCategory('test').length"
                class="attachment-grid"
              >
                <view
                  v-for="(att, idx) in getDebugAttachmentsByCategory('test')"
                  :key="att.fileID || idx"
                  class="attachment-item"
                >
                  <view
                    v-if="getAttachmentThumb(att)"
                    class="attach-thumb-wrapper"
                  >
                    <image
                      class="attach-thumb"
                      :src="getAttachmentThumb(att)"
                      mode="aspectFill"
                      @click="handleThumbClick(att, idx)"
                    />
                  </view>
                  <view
                    v-else
                    :class="['attach-icon', getAttachmentIconClass(att)]"
                  >
                    <text class="attach-icon-text">
                      {{ getAttachmentIconText(att) }}
                    </text>
                  </view>
                </view>
              </view>
              <view v-else>
                <text class="empty-text">暂无测试照片</text>
              </view>
            </view>

            <view class="attachment-panel">
              <text class="attachment-label">成端照片：</text>
              <view
                v-if="getDebugAttachmentsByCategory('end').length"
                class="attachment-grid"
              >
                <view
                  v-for="(att, idx) in getDebugAttachmentsByCategory('end')"
                  :key="att.fileID || idx"
                  class="attachment-item"
                >
                  <view
                    v-if="getAttachmentThumb(att)"
                    class="attach-thumb-wrapper"
                  >
                    <image
                      class="attach-thumb"
                      :src="getAttachmentThumb(att)"
                      mode="aspectFill"
                      @click="handleThumbClick(att, idx)"
                    />
                  </view>
                  <view
                    v-else
                    :class="['attach-icon', getAttachmentIconClass(att)]"
                  >
                    <text class="attach-icon-text">
                      {{ getAttachmentIconText(att) }}
                    </text>
                  </view>
                </view>
              </view>
              <view v-else>
                <text class="empty-text">暂无成端照片</text>
              </view>
            </view>

            <view class="attachment-panel">
              <text class="attachment-label">其他照片：</text>
              <view
                v-if="getDebugAttachmentsByCategory('other').length"
                class="attachment-grid"
              >
                <view
                  v-for="(att, idx) in getDebugAttachmentsByCategory('other')"
                  :key="att.fileID || idx"
                  class="attachment-item"
                >
                  <view
                    v-if="getAttachmentThumb(att)"
                    class="attach-thumb-wrapper"
                  >
                    <image
                      class="attach-thumb"
                      :src="getAttachmentThumb(att)"
                      mode="aspectFill"
                      @click="handleThumbClick(att, idx)"
                    />
                  </view>
                  <view
                    v-else
                    :class="['attach-icon', getAttachmentIconClass(att)]"
                  >
                    <text class="attach-icon-text">
                      {{ getAttachmentIconText(att) }}
                    </text>
                  </view>
                </view>
              </view>
              <view v-else>
                <text class="empty-text">暂无其他照片</text>
              </view>
            </view>
          </view>
        </view>

        <view
          v-if="detail.skipDebug"
          class="section card remark-card"
        >
          <text class="section-title">说明</text>
          <view class="info-row single-row">
            <text class="info-text">
              本工程无需调试，只要施工。详见
              <text class="link-text" @click="goOrderDetail">工单详情</text>
            </text>
          </view>
        </view>

        <view class="bottom-actions">
          <button class="btn cancel" @click="handleBack">返回</button>
          <button
            v-if="canEditDebug() && !detail.skipDebug"
            class="btn submit"
            @click="goEditDebug"
          >
            填写调试信息
          </button>
          <button
            v-if="canShowRejectDebugButton()"
            class="btn danger"
            @click="handleRejectDebug"
          >
            驳回调试
          </button>
          <button
            v-if="canShowTransferDebuggerButton()"
            class="btn submit"
            @click="handleTransferDebugger"
          >
            转派调试人员
          </button>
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
      detail: null,
      currentUser: null,
      currentRoles: [],
      attachmentImageUrls: {}
    }
  },
  onLoad(options) {
    if (options && options.id) {
      this.id = String(options.id)
      this.initCurrentUser()
      this.loadDetail()
    }
  },
  methods: {
    formatDate(ts) {
      const n = typeof ts === 'number' ? ts : 0
      if (!n) return '-'
      const d = new Date(n)
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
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
      const d = this.detail || null
      if (d && d.skipDebug) {
        return '无需调试'
      }
      const s = String(status || '').toLowerCase()
      if (s === 'debugged') return '已调试'
      return '未调试'
    },
    getDebugStatusClass(status) {
      const s = String(status || '').toLowerCase()
      if (s === 'debugged') return 'status-archived'
      return 'status-not-started'
    },
    getWorkStatusText(status) {
      const d = this.detail || null
      if (d && d.skipWork) {
        return '无需施工'
      }
      const s = String(status || '').toLowerCase()
      const map = {
        not_started: '未施工',
        in_progress: '待稽核',
        preparing: '待交图',
        archive_review: '归档审核',
        archived: '已归档',
        paused: '已暂停',
        cancelled: '已取消'
      }
      return map[s] || s || '-'
    },
    getWorkStatusClass(status) {
      const s = String(status || '').toLowerCase()
      const map = {
        not_started: 'status-not-started',
        in_progress: 'status-not-started',
        preparing: 'status-not-started',
        archive_review: 'status-not-started',
        archived: 'status-archived',
        paused: 'status-not-started',
        cancelled: 'status-not-started'
      }
      return map[s] || 'status-not-started'
    },
    getConstructionPlanAttachments() {
      const fi = this.detail && this.detail.finishInfo ? this.detail.finishInfo : null
      const list = fi && Array.isArray(fi.attachments) ? fi.attachments : []
      if (!list.length) return []
      return list.filter((it) => {
        const category = it && it.category != null ? String(it.category).toLowerCase() : ''
        return !category || category === 'plan'
      })
    },
    getAttachmentThumb(att) {
      if (!att) return ''
      if (att.thumbUrl) return att.thumbUrl
      if (att.tempFileURL) return att.tempFileURL
      if (att.url) return att.url
      return ''
    },
    isImageAttachment(item) {
      const name = item && item.filename ? String(item.filename).toLowerCase() : ''
      if (!name) return false
      if (name.endsWith('.jpg')) return true
      if (name.endsWith('.jpeg')) return true
      if (name.endsWith('.png')) return true
      return false
    },
    formatAttachmentName(att, idx) {
      const base = att && att.filename ? String(att.filename) : '附件' + (idx + 1)
      const max = 60
      if (base.length <= max) return base
      return base.slice(0, max) + '...'
    },
    getAttachmentThumb(item) {
      const fid = item && item.fileID ? String(item.fileID) : ''
      if (!fid) return ''
      const map = this.attachmentImageUrls || {}
      const url = map[fid]
      return url || ''
    },
    getAttachmentIconText(item) {
      const name = item && item.filename ? String(item.filename).toLowerCase() : ''
      if (!name) return 'FILE'
      if (name.endsWith('.pdf')) return 'PDF'
      if (name.endsWith('.xls') || name.endsWith('.xlsx') || name.endsWith('.csv')) return 'EXCL'
      if (name.endsWith('.zip') || name.endsWith('.rar') || name.endsWith('.7z')) return 'ZIP'
      if (name.endsWith('.doc') || name.endsWith('.docx')) return 'WORD'
      return 'FILE'
    },
    getAttachmentIconClass(item) {
      const name = item && item.filename ? String(item.filename).toLowerCase() : ''
      if (!name) return 'file'
      if (name.endsWith('.pdf')) return 'pdf'
      if (name.endsWith('.xls') || name.endsWith('.xlsx') || name.endsWith('.csv')) return 'excel'
      if (name.endsWith('.zip') || name.endsWith('.rar') || name.endsWith('.7z')) return 'zip'
      if (name.endsWith('.doc') || name.endsWith('.docx')) return 'word'
      return 'file'
    },
    handleThumbClick(item, index, group) {
      if (typeof uni === 'undefined' || !uni || typeof uni.previewImage !== 'function') {
        return
      }
      const url = this.getAttachmentThumb(item)
      if (!url) return
      let list = []
      if (group === 'content' && this.detail) {
        list = Array.isArray(this.detail.attachments) ? this.detail.attachments : []
      } else if (group === 'construction' && this.detail) {
        list = this.getConstructionPlanAttachments()
      } else if (
        this.detail &&
        this.detail.debugInfo &&
        Array.isArray(this.detail.debugInfo.attachments)
      ) {
        list = this.detail.debugInfo.attachments
      }
      if (!list.length) {
        list = [item]
      }
      const images = list
        .map((att) => this.getAttachmentThumb(att))
        .filter((u) => u && typeof u === 'string')
      if (!images.length) return
      uni.previewImage({
        current: url,
        urls: images
      })
    },
    async handleThumbLongPress(item) {
      const url = this.getAttachmentThumb(item)
      if (!url) return
      if (typeof uni === 'undefined' || !uni) return
      if (typeof uni.showActionSheet === 'function') {
        uni.showActionSheet({
          itemList: ['保存图片到相册'],
          success: async (res) => {
            if (res && res.tapIndex === 0) {
              await this.saveImageToAlbum(url)
            }
          }
        })
      } else {
        await this.saveImageToAlbum(url)
      }
    },
    async saveImageToAlbum(url) {
      if (typeof uni === 'undefined' || !uni) return
      try {
        if (
          typeof uni.downloadFile !== 'function' ||
          typeof uni.saveImageToPhotosAlbum !== 'function'
        ) {
          return
        }
        const downloadRes = await new Promise((resolve, reject) => {
          uni.downloadFile({
            url,
            success: (r) => resolve(r),
            fail: () => reject(new Error('下载失败'))
          })
        })
        const filePath =
          downloadRes &&
          (downloadRes.tempFilePath ||
            (downloadRes.tempFile && downloadRes.tempFile.tempFilePath))
            ? downloadRes.tempFilePath || downloadRes.tempFile.tempFilePath
            : ''
        if (!filePath) {
          return
        }
        await new Promise((resolve, reject) => {
          uni.saveImageToPhotosAlbum({
            filePath,
            success: () => resolve(true),
            fail: () => reject(new Error('保存失败'))
          })
        })
        if (typeof uni.showToast === 'function') {
          uni.showToast({
            title: '已保存到相册',
            icon: 'success'
          })
        }
      } catch (e) {
        if (typeof uni.showToast === 'function') {
          uni.showToast({
            title: '保存失败',
            icon: 'none'
          })
        }
      }
    },
    async handleDownloadAttachment(att) {
      if (!att) return
      const fileId = att && att.fileID ? String(att.fileID) : ''
      const filename = att && att.filename ? String(att.filename) : '附件'
      if (!fileId) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '暂无可下载的附件',
            icon: 'none'
          })
        }
        return
      }
      if (
        typeof uniCloud === 'undefined' ||
        !uniCloud ||
        typeof uniCloud.getTempFileURL !== 'function'
      ) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '当前端暂不支持下载，请在H5或APP端使用',
            icon: 'none'
          })
        }
        return
      }
      try {
        if (typeof window !== 'undefined' && window && typeof window.open === 'function') {
          const urlRes = await uniCloud.getTempFileURL({ fileList: [fileId] })
          let url = ''
          if (urlRes && urlRes.fileList && urlRes.fileList.length > 0) {
            const item = urlRes.fileList[0]
            url = item.tempFileURL || item.url || ''
          }
          if (!url) {
            if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
              uni.showToast({
                title: '获取文件地址失败',
                icon: 'none'
              })
            }
            return
          }
          window.open(url, '_blank')
          return
        }
        if (
          typeof uni !== 'undefined' &&
          uni &&
          typeof uni.downloadFile === 'function' &&
          typeof uni.openDocument === 'function'
        ) {
          if (typeof uni.showToast === 'function') {
            uni.showToast({
              title: '正在下载附件...',
              icon: 'none'
            })
          }
          const urlRes = await uniCloud.getTempFileURL({ fileList: [fileId] })
          let url = ''
          if (urlRes && urlRes.fileList && urlRes.fileList.length > 0) {
            const item = urlRes.fileList[0]
            url = item.tempFileURL || item.url || ''
          }
          if (!url) {
            if (typeof uni.showToast === 'function') {
              uni.showToast({
                title: '获取文件地址失败',
                icon: 'none'
              })
            }
            return
          }
          await new Promise((resolve, reject) => {
            uni.downloadFile({
              url,
              success: (dlRes) => {
                if (dlRes.statusCode === 200) {
                  uni.openDocument({
                    filePath: dlRes.tempFilePath,
                    showMenu: true,
                    success: () => {
                      resolve(true)
                    },
                    fail: () => {
                      if (typeof uni.showToast === 'function') {
                        uni.showToast({
                          title: '打开附件失败',
                          icon: 'none'
                        })
                      }
                      reject(new Error('open fail'))
                    }
                  })
                } else {
                  if (typeof uni.showToast === 'function') {
                    uni.showToast({
                      title: '下载失败',
                      icon: 'none'
                    })
                  }
                  reject(new Error('status error'))
                }
              },
              fail: () => {
                if (typeof uni.showToast === 'function') {
                  uni.showToast({
                    title: '下载失败',
                    icon: 'none'
                  })
                }
                reject(new Error('download fail'))
              }
            })
          })
          return
        }
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '当前端暂不支持下载，请在H5或APP端使用',
            icon: 'none'
          })
        }
      } catch (e) {
        if (typeof uni.showToast === 'function') {
          uni.showToast({
            title: '下载失败',
            icon: 'none'
          })
        }
      }
    },
    async prepareAttachmentThumbnails(detail) {
      if (!detail) {
        this.attachmentImageUrls = {}
        return
      }
      const map = this.attachmentImageUrls || {}
      const fileIds = []
      const collect = (list, assumeImage) => {
        const arr = Array.isArray(list) ? list : []
        arr.forEach((att) => {
          const fid = att && att.fileID ? String(att.fileID) : ''
          if (!fid) return
          if (!assumeImage && !this.isImageAttachment(att)) return
          if (map[fid]) return
          if (fileIds.indexOf(fid) !== -1) return
          fileIds.push(fid)
        })
      }
      collect(detail.attachments, false)
      if (detail.finishInfo && detail.finishInfo.attachments) {
        collect(detail.finishInfo.attachments, false)
      }
      if (detail.debugInfo && detail.debugInfo.attachments) {
        collect(detail.debugInfo.attachments, true)
      }
      if (
        !fileIds.length ||
        typeof uniCloud === 'undefined' ||
        !uniCloud ||
        typeof uniCloud.getTempFileURL !== 'function'
      ) {
        return
      }
      try {
        const res = await uniCloud.getTempFileURL({
          fileList: fileIds
        })
        const list = res && res.fileList ? res.fileList : []
        const next = Object.assign({}, map)
        list.forEach((item) => {
          if (!item) return
          const fid =
            (item.fileID != null ? item.fileID : null) != null
              ? item.fileID
              : item.fileId != null
              ? item.fileId
              : ''
          const url = item.tempFileURL || item.url || ''
          if (!fid || !url) return
          next[String(fid)] = url
        })
        this.attachmentImageUrls = next
      } catch (e) {}
    },
    getDebugAttachmentsByCategory(category) {
      const info = this.detail && this.detail.debugInfo ? this.detail.debugInfo : null
      if (!info || !Array.isArray(info.attachments)) return []
      const cat = String(category || '').toLowerCase()
      return info.attachments.filter((it) => {
        const c = String(it && it.category ? it.category : '').toLowerCase()
        return c === cat
      })
    },
    initCurrentUser() {
      try {
        if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
          const raw = uni.getStorageSync('current_user')
          const cur = raw != null ? raw : {}
          this.currentUser = cur
          const roles = []
          if (Array.isArray(cur.roles)) {
            cur.roles.forEach((v) => {
              const r = String(v || '').toLowerCase()
              if (r === 'manager' || r === 'manger') {
                if (!roles.includes('manger')) roles.push('manger')
              } else if (r === 'developer' || r === 'develop' || r === 'admin') {
                if (!roles.includes('developer')) roles.push('developer')
              } else if (r === 'debugger') {
                if (!roles.includes('debugger')) roles.push('debugger')
              }
            })
          }
          if (cur.role != null) {
            const r2 = String(cur.role || '').toLowerCase()
            if (r2 === 'manager' || r2 === 'manger') {
              if (!roles.includes('manger')) roles.push('manger')
            } else if (r2 === 'developer' || r2 === 'develop' || r2 === 'admin') {
              if (!roles.includes('developer')) roles.push('developer')
            } else if (r2 === 'debugger') {
              if (!roles.includes('debugger')) roles.push('debugger')
            }
          }
          this.currentRoles = roles
        }
      } catch (e) {
        this.currentUser = null
        this.currentRoles = []
      }
    },
    getCurrentUsername() {
      const u = this.currentUser
      if (!u) return ''
      const v = u.username != null ? String(u.username).trim() : ''
      return v
    },
    isCurrentUserCreator() {
      const uname = this.getCurrentUsername()
      if (!uname || !this.detail) return false
      const creator = this.detail.creatorUsername || this.detail.creator || ''
      return String(creator) === uname
    },
    isCurrentUserDeveloper() {
      const roles = this.currentRoles || []
      return roles.includes('developer')
    },
    canShowRejectDebugButton() {
      if (!this.detail) return false
      if (this.detail.skipDebug) return false
      const status = String(this.detail.status || '').toLowerCase()
      if (status === 'cancelled') return false
      const debugStatus = String(this.detail.debugStatus || '').toLowerCase()
      if (debugStatus !== 'debugged') return false
      if (this.isCurrentUserCreator()) return true
      if (this.isCurrentUserDeveloper()) return true
      return false
    },
    canShowTransferDebuggerButton() {
      if (!this.detail) return false
      if (!this.isCurrentUserCreator() && !this.isCurrentUserDeveloper()) return false
      if (this.detail.skipDebug) return false
      const debugStatus = String(this.detail.debugStatus || '').toLowerCase()
      if (debugStatus === 'debugged') return false
      return true
    },
    canEditDebug() {
      if (!this.detail) return false
      const orderStatus = String(this.detail.status || '').toLowerCase()
      if (orderStatus === 'cancelled') return false
      const status = String(this.detail.debugStatus || '').toLowerCase()
      if (status === 'debugged') return false
      const roles = this.currentRoles || []
      if (roles.includes('developer') || roles.includes('manger')) return true
      const uname = this.getCurrentUsername()
      if (!uname) return false
      if (roles.includes('debugger') && this.detail.debuggerUsername === uname) return true
      return false
    },
    async handleRejectDebug() {
      if (!this.canShowRejectDebugButton()) return
      if (!this.id) return
      const uname = this.getCurrentUsername()
      if (!uname) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '未获取到当前用户信息',
            icon: 'none'
          })
        }
        return
      }
      let remark = ''
      if (typeof uni !== 'undefined' && uni && typeof uni.showModal === 'function') {
        const res = await new Promise(resolve => {
          uni.showModal({
            title: '驳回调试',
            editable: true,
            placeholderText: '请输入驳回原因，便于调试人员修改资料',
            success: r => resolve(r),
            fail: () => resolve(null)
          })
        })
        if (!res || !res.confirm) {
          return
        }
        remark = res.content != null ? String(res.content).trim() : ''
      }
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'rejectDebug',
            data: {
              id: this.id,
              operatorUsername: uname,
              remark
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (!rr || rr.code !== 200) {
          const msg = rr && rr.message ? String(rr.message) : '驳回失败'
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: msg,
              icon: 'none'
            })
          }
          return
        }
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '调试信息已驳回',
            icon: 'none'
          })
        }
        await this.loadDetail()
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '驳回失败',
            icon: 'none'
          })
        }
      }
    },
    async handleTransferDebugger() {
      if (!this.canShowTransferDebuggerButton()) return
      if (!this.id) return
      const uname = this.getCurrentUsername()
      if (!uname) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '未获取到当前用户信息',
            icon: 'none'
          })
        }
        return
      }
      let company = ''
      try {
        if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
          const raw = uni.getStorageSync('current_user')
          const cur = raw != null ? raw : {}
          company = cur && cur.company ? String(cur.company) : ''
        }
      } catch (e) {}
      let options = []
      try {
        const res = await uniCloud.callFunction({
          name: 'users',
          data: {
            action: 'getByRole',
            data: {
              role: 'debugger',
              company
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && Array.isArray(rr.data)) {
          options = rr.data
            .map((u) => {
              const nameStr = u && u.name != null ? String(u.name) : ''
              const userStr = u && u.username != null ? String(u.username) : ''
              const base = nameStr.trim().length > 0 ? nameStr.trim() : userStr.trim()
              return {
                label: base,
                username: userStr
              }
            })
            .filter((it) => it && it.username)
        }
      } catch (e) {}
      if (!Array.isArray(options) || options.length === 0) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '暂无可用调试人员',
            icon: 'none'
          })
        }
        return
      }
      const currentDebugger = this.detail && this.detail.debuggerUsername ? String(this.detail.debuggerUsername) : ''
      const itemList = options.map((it) => it.label || it.username)
      let selectIndex = -1
      if (typeof uni !== 'undefined' && uni && typeof uni.showActionSheet === 'function') {
        try {
          const res = await new Promise((resolve) => {
            uni.showActionSheet({
              itemList,
              success: (r) => resolve(r),
              fail: () => resolve(null)
            })
          })
          if (!res || typeof res.tapIndex === 'undefined') {
            return
          }
          selectIndex = res.tapIndex
        } catch (e) {
          selectIndex = -1
        }
      }
      if (selectIndex == null || selectIndex < 0 || selectIndex >= options.length) {
        return
      }
      const selected = options[selectIndex]
      if (!selected || !selected.username) {
        return
      }
      const targetUsername = String(selected.username)
      const targetName = selected.label || targetUsername
      if (currentDebugger && currentDebugger === targetUsername) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请选择不同的调试人员',
            icon: 'none'
          })
        }
        return
      }
      if (typeof uni !== 'undefined' && uni && typeof uni.showModal === 'function') {
        const confirmRes = await new Promise((resolve) => {
          uni.showModal({
            title: '确认转派调试人员',
            content: '确定将调试人员转派为：' + targetName + '？',
            success: (r) => resolve(r),
            fail: () => resolve(null)
          })
        })
        if (!confirmRes || !confirmRes.confirm) {
          return
        }
      }
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'transferDebugger',
            data: {
              id: this.id,
              operatorUsername: uname,
              debuggerUsername: targetUsername,
              debuggername: targetName
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (!rr || rr.code !== 200) {
          const msg = rr && rr.message ? String(rr.message) : '转派失败'
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: msg,
              icon: 'none'
            })
          }
          return
        }
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '调试人员已转派',
            icon: 'success'
          })
        }
        await this.loadDetail()
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '转派失败',
            icon: 'none'
          })
        }
      }
    },
    async loadDetail() {
      if (!this.id) return
      try {
        this.loading = true
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'detail',
            data: {
              id: this.id,
              username: this.getCurrentUsername()
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && rr.data) {
          const detail = rr.data
          this.detail = detail
          await this.prepareAttachmentThumbnails(detail)
        } else {
          this.detail = null
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: rr && rr.message ? String(rr.message) : '未找到工单',
              icon: 'none'
            })
          }
        }
      } catch (e) {
        this.detail = null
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
    goOrderDetail() {
      const id = this.detail && this.detail.id ? String(this.detail.id) : ''
      if (!id) return
      if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
        uni.navigateTo({
          url: '/pages/project/detail?id=' + encodeURIComponent(id)
        })
      }
    },
    handleBack() {
      if (typeof uni !== 'undefined' && uni) {
        if (typeof uni.navigateBack === 'function') {
          uni.navigateBack()
        } else if (typeof uni.redirectTo === 'function') {
          uni.redirectTo({ url: '/pages/project/index' })
        }
      }
    },
    goEditDebug() {
      if (!this.id) return
      if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
        uni.navigateTo({
          url: '/pages/project/debug-edit?id=' + encodeURIComponent(this.id)
        })
      }
    }
  }
}
</script>

<style>
  .container {
    background-color: #ffffff;
    padding: 0 20px 20px;
    box-sizing: border-box;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }

  /* #ifdef H5 */
  .container {
    max-width: 50%;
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
    width: 155px;
    height: 4px;
    background: linear-gradient(90deg, #4e73df, #00b4d8);
    border-radius: 2px;
  }

  .content {
    padding-top: 16px;
  }

  .section {
    margin-bottom: 16px;
  }

  .section-title {
    display: block;
    text-align: center;
    font-size: 12px;
    font-weight: 700;
    margin-bottom: 8px;
    color: #333;
  }

  .card {
    padding: 10px 12px;
    border-radius: 8px;
    background-color: #f7f6f7;
  }

  .basic-card {
    border-radius: 8px;
    background-color: #f7f6f7;
  }

  .basic-title {
    display: block;
    text-align: center;
    font-weight: 700;
    margin-bottom: 10px;
  }

  .info-row {
    display: flex;
    flex-direction: row;
    margin-bottom: 6px;
  }

  .info-row.single-row {
    flex-direction: column;
  }

  .info-col {
    flex: 1;
  }

  .info-text {
    font-size: 12px;
    color: #222;
  }

  .content-box {
    padding: 8px 10px;
    border-radius: 6px;
    background-color: #ffffff;
    border: 1px solid #e0e0e0;
    margin-bottom: 8px;
  }

  .content-text {
    font-size: 12px;
    color: #333;
    line-height: 1.6;
  }

  .attachment-block {
    margin-top: 6px;
  }

  .attachment-panel {
    margin-bottom: 8px;
  }

  .attachment-label {
    font-size: 12px;
    font-weight: 600;
    color: #555;
    margin-bottom: 4px;
    display: block;
  }

  .attachment-grid {
    display: flex;
    flex-wrap: wrap;
  }

  .attachment-item {
    width: 30%;
    margin-right: 3.3333%;
    margin-bottom: 8px;
  }

  .attachment-item:nth-child(3n) {
    margin-right: 0;
  }

  .attachment-grid-design-2 .attachment-item {
    width: 50%;
  }

  .attach-thumb-wrapper {
    width: 100%;
    padding-top: 75%;
    position: relative;
    border-radius: 6px;
    overflow: hidden;
    background-color: #e9ecef;
  }

  .attach-thumb {
    position: absolute;
    left: 0;
    top: 0;
    right: 0;
    bottom: 0;
    width: 100%;
    height: 100%;
  }

  .attach-icon {
    width: 32px;
    height: 32px;
    border-radius: 4px;
    border: 1px solid #4a90e2;
    background-color: #f0f6ff;
    color: #4a90e2;
    margin: 0 auto 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
  }

  .attach-icon-text {
    font-size: 10px;
  }

  .attach-icon.pdf {
    border-color: #e74c3c;
    background-color: #fdeceb;
    color: #e74c3c;
  }

  .attach-icon.excel {
    border-color: #27ae60;
    background-color: #e7f7ee;
    color: #27ae60;
  }

  .attach-icon.zip {
    border-color: #e67e22;
    background-color: #fdf0e4;
    color: #e67e22;
  }

  .attach-icon.word {
    border-color: #2980b9;
    background-color: #e7f1fb;
    color: #2980b9;
  }

  .attach-icon.file {
    border-color: #999999;
    background-color: #f5f5f5;
    color: #666666;
  }

  .attach-download-badge {
    position: absolute;
    bottom: -2px;
    right: -2px;
    width: 16px;
    height: 16px;
    border-radius: 8px;
    background-color: rgba(74, 144, 226, 0.95);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .attach-download-icon {
    font-size: 12px;
    color: #ffffff;
    line-height: 16px;
  }

  .attachment-name {
    font-size: 12px;
    color: #333;
    text-align: center;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
    word-break: break-all;
  }

  .empty-text {
    font-size: 12px;
    color: #999;
  }

  .link-text {
    color: #1a64bf;
    text-decoration: underline;
  }

  .remark-card .info-text {
    font-size: 12px;
  }

  .status-tag {
    padding: 0;
    border-radius: 0;
    font-size: 11px;
    color: #333;
    text-align: center;
    background-color: transparent;
  }

  .status-not-started {
    color: #ff3b30;
  }

  .status-archived {
    color: #28a745;
  }

  .bottom-actions {
    margin-top: 16px;
    display: flex;
    flex-direction: row;
    justify-content: center;
  }

  .btn {
    min-width: 80px;
    height: 32px;
    line-height: 32px;
    font-size: 14px;
    border-radius: 4px;
    margin: 0 8px;
  }

  .btn.cancel {
    background-color: #f1f3f5;
    color: #333;
  }

  .btn.submit {
    background-color: #4e73df;
    color: #ffffff;
  }

  .loading-text {
    font-size: 14px;
    color: #666;
    text-align: center;
    padding: 40px 0;
  }
</style>
