<template>
  <view class="container">
    <view class="system-header">
      <view class="title-container">
        <text class="system-title">验收单详情</text>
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
                创建人员：{{ detail.creator || detail.creatorUsername || '-' }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                创建时间：{{ formatDateTime(detail.createTime || detail.createdAt) }}
              </text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                工单状态：
                <text class="status-tag" :class="getStatusClass(detail.status)">
                  {{ getStatusText(detail.status) }}
                </text>
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                验收状态：
                <text class="status-tag" :class="getAcceptanceStatusClass(detail)">
                  {{ getAcceptanceStatusText(detail) }}
                </text>
              </text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                完工时间：{{ formatDateTime(detail.finishInfo && detail.finishInfo.time) }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                验收时间：{{ formatDateTime(detail.judgeInfo && detail.judgeInfo.time) }}
              </text>
            </view>
          </view>
        </view>

        <view v-if="detail.judgeInfo" class="section card">
          <text class="section-title">验收信息</text>
          <view class="info-row single-row">
            <text class="info-text">
              验收说明：{{ detail.judgeInfo.remark || '-' }}
            </text>
          </view>
          <view class="attachment-block">
            <text class="attachment-label">验收单附件：</text>
            <view
              v-if="detail.judgeInfo.attachments && detail.judgeInfo.attachments.length"
              class="attachment-grid"
            >
              <view
                v-for="(att, idx) in detail.judgeInfo.attachments"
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
                    @click="handlePreviewAttachment(att, idx)"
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
                <text
                  v-if="!isImageAttachment(att)"
                  class="attachment-name"
                >
                  {{ formatAttachmentName(att, idx) }}
                </text>
              </view>
            </view>
            <view v-else>
              <text class="empty-text">暂无验收单附件</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <view class="bottom-actions">
      <button class="btn cancel" @click="handleBack">返回</button>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      id: '',
      acceptanceId: '',
      mode: 'workOrder',
      loading: false,
      detail: null
    }
  },
  onLoad(options) {
    if (options && options.acceptanceId && !options.id) {
      this.mode = 'acceptance'
      this.acceptanceId = String(options.acceptanceId)
      this.loadAcceptanceDetail()
    } else if (options && options.id) {
      this.mode = 'workOrder'
      this.id = String(options.id)
      this.loadDetail()
    }
  },
  methods: {
    async loadDetail() {
      if (!this.id) return
      this.loading = true
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'detail',
            data: { id: this.id }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && rr.data) {
          this.detail = rr.data
        } else {
          this.detail = null
        }
      } catch (e) {
        this.detail = null
      } finally {
        this.loading = false
      }
    },
    async loadAcceptanceDetail() {
      if (!this.acceptanceId) return
      this.loading = true
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'acceptanceGet',
            data: { id: this.acceptanceId }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && rr.data) {
          const base = rr.data
          const remark =
            base && base.acceptanceRemark ? String(base.acceptanceRemark) : ''
          const attachmentsRaw = Array.isArray(base && base.acceptanceAttachments)
            ? base.acceptanceAttachments
            : []
          const attachments = attachmentsRaw.map((att) => ({
            fileID: att && att.fileID ? String(att.fileID) : '',
            filename: att && att.filename ? String(att.filename) : '',
            cloudPath: att && att.cloudPath ? String(att.cloudPath) : '',
            localPath: '',
            isImage:
              typeof att.isImage === 'boolean'
                ? att.isImage
                : true
          }))
          const time =
            base && typeof base.acceptanceTime === 'number'
              ? base.acceptanceTime
              : 0
          const judgeInfo = {
            remark,
            attachments,
            time
          }
          this.detail = Object.assign({}, base, { judgeInfo })
        } else {
          this.detail = null
        }
      } catch (e) {
        this.detail = null
      } finally {
        this.loading = false
      }
    },
    formatDateTime(ts) {
      const n = typeof ts === 'number' ? ts : 0
      if (!n) return '-'
      const d = new Date(n)
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      const h = String(d.getHours()).padStart(2, '0')
      const mm = String(d.getMinutes()).padStart(2, '0')
      const s = String(d.getSeconds()).padStart(2, '0')
      return `${y}-${m}-${day} ${h}:${mm}:${s}`
    },
    formatAttachmentName(att, idx) {
      const base = att && att.filename ? String(att.filename) : '附件' + (idx + 1)
      const max = 60
      if (base.length <= max) return base
      return base.slice(0, max) + '...'
    },
    isImageAttachment(item) {
      if (item && item.isImage === true) {
        return true
      }
      const filename = item && item.filename ? String(item.filename) : ''
      const cloudPath = item && item.cloudPath ? String(item.cloudPath) : ''
      const localPath = item && item.localPath ? String(item.localPath) : ''
      const fileId = item && item.fileID ? String(item.fileID) : ''
      const src = (cloudPath || localPath || fileId || filename).toLowerCase()
      if (!src) return false
      if (src.endsWith('.jpg')) return true
      if (src.endsWith('.jpeg')) return true
      if (src.endsWith('.png')) return true
      if (src.endsWith('.gif')) return true
      if (src.endsWith('.webp')) return true
      return false
    },
    getAttachmentThumb(item) {
      if (!this.isImageAttachment(item)) return ''
      if (item && item.localPath) {
        return String(item.localPath)
      }
      if (item && item.cloudPath) {
        return String(item.cloudPath)
      }
      if (item && item.fileID) {
        return String(item.fileID)
      }
      return ''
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
    handlePreviewAttachment(item, index) {
      if (typeof uni === 'undefined' || !uni || typeof uni.previewImage !== 'function') {
        return
      }
      const current = this.getAttachmentThumb(item)
      if (!current) return
      const list = Array.isArray(this.detail && this.detail.judgeInfo && this.detail.judgeInfo.attachments)
        ? this.detail.judgeInfo.attachments
        : []
      const urls = list
        .map((att) => this.getAttachmentThumb(att))
        .filter((u) => u && typeof u === 'string')
      if (!urls.length) return
      uni.previewImage({
        current,
        urls
      })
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
      return map[status] || status || '-'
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
    getAcceptanceStatusText(detail) {
      if (!detail) return '未验收'
      const status = detail.status != null ? String(detail.status) : ''
      if (status === 'paused') return '已暂停'
      if (status === 'cancelled') return '已取消'
      const acceptanceStatus = detail.acceptanceStatus != null ? String(detail.acceptanceStatus) : ''
      if (acceptanceStatus === 'paused') return '已暂停'
      if (acceptanceStatus === 'cancelled') return '已取消'
      if (!detail.judgeInfo) return '未验收'
      const info = detail.judgeInfo
      const remark = typeof info.remark === 'string' ? info.remark.trim() : ''
      const attachments = Array.isArray(info.attachments) ? info.attachments : []
      if (!remark && !attachments.length) return '未验收'
      return '已验收'
    },
    getAcceptanceStatusClass(detail) {
      if (!detail) return 'status-not-started'
      const status = detail.status != null ? String(detail.status) : ''
      if (status === 'paused') return 'status-paused'
      if (status === 'cancelled') return 'status-cancelled'
      const acceptanceStatus = detail.acceptanceStatus != null ? String(detail.acceptanceStatus) : ''
      if (acceptanceStatus === 'paused') return 'status-paused'
      if (acceptanceStatus === 'cancelled') return 'status-cancelled'
      if (!detail.judgeInfo) return 'status-not-started'
      const info = detail.judgeInfo
      const remark = typeof info.remark === 'string' ? info.remark.trim() : ''
      const attachments = Array.isArray(info.attachments) ? info.attachments : []
      if (!remark && !attachments.length) return 'status-not-started'
      return 'status-archived'
    },
    handleBack() {
      if (typeof uni !== 'undefined' && uni && typeof uni.navigateBack === 'function') {
        uni.navigateBack()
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
  }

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

  .content {
    padding: 10px 0 80px;
  }

  .loading-text,
  .empty-text {
    text-align: center;
    color: #666;
    margin-top: 40px;
  }

  .section {
    margin-bottom: 12px;
  }

  .card {
    background-color: #ffffff;
    border-radius: 8px;
    padding: 12px;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
  }

  .section-title {
    font-size: 16px;
    font-weight: 600;
    margin-bottom: 8px;
    color: #333;
  }

  .basic-title {
    margin-bottom: 10px;
  }

  .info-row {
    flex-direction: row;
    margin-bottom: 4px;
    display: flex;
  }

  .info-row.single-row {
    margin-bottom: 8px;
  }

  .info-col {
    flex: 1;
  }

  .info-col.half {
    flex: 1;
  }

  .info-text {
    font-size: 14px;
    color: #333;
  }

  .attachment-block {
    margin-top: 8px;
  }

  .attachment-label {
    font-size: 14px;
    color: #333;
  }

  .attachment-grid {
    flex-direction: row;
    display: flex;
    flex-wrap: wrap;
    margin-top: 6px;
  }

  .attachment-item {
    width: 100px;
    margin-right: 10px;
    margin-bottom: 10px;
  }

  .attach-thumb-wrapper {
    width: 100px;
    height: 150px;
    border-radius: 4px;
    overflow: hidden;
    background-color: #f5f5f5;
  }

  .attach-thumb {
    width: 100px;
    height: 150px;
  }

  .attach-icon {
    width: 100px;
    height: 150px;
    align-items: center;
    justify-content: center;
    display: flex;
    background-color: #e9ecef;
  }

  .attach-icon-text {
    font-size: 12px;
    color: #555;
  }

  .attachment-name {
    font-size: 10px;
    margin-top: 2px;
    color: #333;
  }

  .status-tag {
    padding: 0;
    border-radius: 0;
    font-size: 11px;
    color: #333;
    text-align: center;
    background-color: transparent;
    letter-spacing: 1px;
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

  .bottom-actions {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 8px 16px 12px;
    background-color: #ffffff;
    box-shadow: 0 -2px 6px rgba(0, 0, 0, 0.05);
    flex-direction: row;
    display: flex;
    justify-content: center;
  }

  .btn {
    min-width: 100px;
    margin: 0 8px;
    height: 36px;
    line-height: 36px;
    border-radius: 4px;
    font-size: 14px;
  }

  .btn.cancel {
    background-color: #f1f3f4;
    color: #333;
  }
</style>
