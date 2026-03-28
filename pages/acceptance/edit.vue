<template>
  <view class="container">
    <view class="system-header">
      <view class="title-container">
        <text class="system-title">填写验收信息</text>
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
          <text class="section-title basic-title">
            {{ detail.projectName || '-' }}
          </text>
          <view class="info-row basic-info-row">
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
          <view class="info-row basic-info-row">
            <view class="info-col half">
              <view v-if="isIndependentAcceptance()" class="info-inline">
                <text class="info-text info-label">工程类别：</text>
                <picker
                  mode="selector"
                  :value="projectTypeIndex >= 0 ? projectTypeIndex : 0"
                  :range="projectTypeOptions"
                  @change="onProjectTypeChange"
                >
                  <view class="picker-wrapper">
                    <view class="picker-display">
                      <text
                        v-if="projectTypeIndex < 0"
                        class="picker-placeholder"
                      >
                        请选择
                      </text>
                      <text v-else>
                        {{ projectTypeOptions[projectTypeIndex] }}
                      </text>
                    </view>
                    <view class="picker-arrow"></view>
                  </view>
                </picker>
              </view>
              <text v-else class="info-text">
                工程类别：{{ detail.projectType || '-' }}
              </text>
            </view>
            <view class="info-col half">
              <view v-if="isIndependentAcceptance()" class="info-inline">
                <text class="info-text info-label">施工区域：</text>
                <picker
                  mode="selector"
                  :value="workAreaIndex >= 0 ? workAreaIndex : 0"
                  :range="workAreaOptions"
                  @change="onWorkAreaChange"
                >
                  <view class="picker-wrapper">
                    <view class="picker-display">
                      <text
                        v-if="workAreaIndex < 0"
                        class="picker-placeholder"
                      >
                        请选择
                      </text>
                      <text v-else>
                        {{ workAreaOptions[workAreaIndex] }}
                      </text>
                    </view>
                    <view class="picker-arrow"></view>
                  </view>
                </picker>
              </view>
              <text v-else class="info-text">
                施工区域：{{ detail.workArea || '-' }}
              </text>
            </view>
          </view>
          <view class="info-row basic-info-row">
            <view class="info-col half">
              <view v-if="isIndependentAcceptance()" class="info-inline">
                <text class="info-text info-label">施工人员：</text>
                <picker
                  mode="selector"
                  :value="workerIndex >= 0 ? workerIndex : 0"
                  :range="workerOptions"
                  range-key="label"
                  @change="onWorkerChange"
                >
                  <view class="picker-wrapper">
                    <view class="picker-display">
                      <text
                        v-if="workerIndex < 0"
                        class="picker-placeholder"
                      >
                        请选择
                      </text>
                      <text v-else>
                        {{
                          workerOptions[workerIndex]
                            ? workerOptions[workerIndex].label
                            : ''
                        }}
                      </text>
                    </view>
                    <view class="picker-arrow"></view>
                  </view>
                </picker>
              </view>
              <text v-else class="info-text">
                施工人员：{{ detail.workerName || '-' }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                完工时间：{{ formatDateTime(detail.finishInfo && detail.finishInfo.time) }}
              </text>
            </view>
          </view>
        </view>

        <view class="section card">
          <text class="section-title">验收信息</text>
          <textarea
            class="edit-textarea"
            v-model="judgeRemark"
            placeholder="请输入验收信息，默认：已验收"
            :maxlength="500"
          />
          <view class="attachment-block">
            <view class="finish-upload-row">
              <view class="finish-upload-header">
                <text class="finish-upload-label">上传验收单：</text>
                <text class="finish-upload-count">
                  {{ (judgeAttachments && judgeAttachments.length) || 0 }}/4
                </text>
              </view>
              <view class="finish-upload-icon-wrapper">
                <view
                  class="finish-upload-icon"
                  @click="handleChooseJudgeAttachments"
                >
                  <text class="finish-upload-icon-plus">+</text>
                </view>
              </view>
              <view
                v-if="judgeAttachments && judgeAttachments.length"
                class="finish-upload-grid"
              >
                <view
                  v-for="(att, idx) in judgeAttachments"
                  :key="att.fileID || idx"
                  class="finish-upload-item"
                >
                  <view class="finish-attach-thumb-wrapper">
                    <image
                      v-if="getAttachmentThumb(att)"
                      class="attach-thumb-image"
                      :src="getAttachmentThumb(att)"
                      mode="aspectFill"
                      @click="handlePreviewJudgeImage(att)"
                    />
                    <view
                      v-else
                      :class="['attach-icon', getAttachmentIconClass(att)]"
                    >
                      <text class="attach-icon-text">
                        {{ getAttachmentIconText(att) }}
                      </text>
                    </view>
                    <view
                      class="finish-attach-delete-badge"
                      @click.stop="handleRemoveJudgeAttachment(idx)"
                    >
                      <text class="finish-attach-delete-icon">×</text>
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
            </view>
          </view>
        </view>
      </view>
    </view>

    <view class="bottom-actions">
      <button class="btn cancel" @click="handleBack">返回</button>
      <button class="btn submit" @click="handleSubmitJudgeInfo">提交</button>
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
      detail: null,
      judgeRemark: '已验收',
      judgeAttachments: [],
      projectTypeOptions: ['传输', '管道', '客户接入', '公众宽带', '迁改'],
      workAreaOptions: ['市区', '铜山', '贾汪', '丰县', '沛县', '邳州', '睢宁'],
      workerOptions: [],
      projectTypeIndex: -1,
      workAreaIndex: -1,
      workerIndex: -1
    }
  },
  onLoad(options) {
    if (options && options.acceptanceId && !options.id) {
      this.mode = 'acceptance'
      this.acceptanceId = String(options.acceptanceId)
      this.initWorkerOptions()
      this.loadAcceptanceDetail()
    } else if (options && options.id) {
      this.mode = 'workOrder'
      this.id = String(options.id)
      this.loadDetail()
    }
  },
  methods: {
    isIndependentAcceptance() {
      return this.mode === 'acceptance' && this.detail && this.detail.hasWorkOrder === false
    },
    async initWorkerOptions() {
      let company = ''
      try {
        if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
          const raw = uni.getStorageSync('current_user')
          const cur = raw != null ? raw : {}
          company = cur && cur.company ? String(cur.company) : ''
        }
      } catch (e) {}
      try {
        const res = await uniCloud.callFunction({
          name: 'users',
          data: {
            action: 'getByRole',
            data: {
              role: 'worker',
              company
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && Array.isArray(rr.data)) {
          this.workerOptions = rr.data.map((u) => {
            const nameStr = u && u.name != null ? String(u.name) : ''
            const userStr = u && u.username != null ? String(u.username) : ''
            const base = nameStr.trim().length > 0 ? nameStr.trim() : userStr.trim()
            return {
              label: base,
              username: userStr
            }
          })
        } else {
          this.workerOptions = []
        }
      } catch (e) {
        this.workerOptions = []
      }
      this.syncSelectionFromDetail()
    },
    syncSelectionFromDetail() {
      if (!this.isIndependentAcceptance()) return
      const type = this.detail && this.detail.projectType ? String(this.detail.projectType) : ''
      const area = this.detail && this.detail.workArea ? String(this.detail.workArea) : ''
      const workerName = this.detail && this.detail.workerName ? String(this.detail.workerName) : ''
      const workerUsername =
        this.detail && this.detail.workerUsername ? String(this.detail.workerUsername) : ''
      this.projectTypeIndex = this.projectTypeOptions.indexOf(type)
      this.workAreaIndex = this.workAreaOptions.indexOf(area)
      const list = Array.isArray(this.workerOptions) ? this.workerOptions : []
      let idx = -1
      if (workerUsername) {
        idx = list.findIndex((w) => w && w.username === workerUsername)
      }
      if (idx < 0 && workerName) {
        idx = list.findIndex((w) => w && w.label === workerName)
      }
      this.workerIndex = idx
    },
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
          if (this.detail && this.detail.judgeInfo) {
            const info = this.detail.judgeInfo
            if (info.remark) {
              this.judgeRemark = String(info.remark)
            }
            if (Array.isArray(info.attachments) && info.attachments.length) {
              this.judgeAttachments = info.attachments.map((att) => ({
                fileID: att.fileID || att.fileId || '',
                filename: att.filename || att.name || '',
                cloudPath: att.cloudPath || att.url || '',
                localPath: '',
                isImage:
                  typeof att.isImage === 'boolean'
                    ? att.isImage
                    : true
              }))
            }
          }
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
          this.detail = rr.data
          const remark =
            this.detail && this.detail.acceptanceRemark
              ? String(this.detail.acceptanceRemark)
              : ''
          if (remark) {
            this.judgeRemark = remark
          }
          const attachmentsRaw =
            this.detail && Array.isArray(this.detail.acceptanceAttachments)
              ? this.detail.acceptanceAttachments
              : []
          if (attachmentsRaw.length) {
            this.judgeAttachments = attachmentsRaw.map((att) => ({
              fileID: att.fileID || att.fileId || '',
              filename: att.filename || att.name || '',
              cloudPath: att.cloudPath || att.url || '',
              localPath: '',
              isImage:
                typeof att.isImage === 'boolean'
                  ? att.isImage
                  : true
            }))
          }
          this.syncSelectionFromDetail()
        } else {
          this.detail = null
        }
      } catch (e) {
        this.detail = null
      } finally {
        this.loading = false
      }
    },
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
    onProjectTypeChange(e) {
      if (!this.isIndependentAcceptance()) return
      const val = e && e.detail && e.detail.value != null ? Number(e.detail.value) : -1
      this.projectTypeIndex = val
      if (this.projectTypeIndex >= 0 && this.projectTypeIndex < this.projectTypeOptions.length) {
        const v = this.projectTypeOptions[this.projectTypeIndex]
        if (this.detail) {
          this.detail.projectType = v
        }
      } else if (this.detail) {
        this.detail.projectType = ''
      }
    },
    onWorkAreaChange(e) {
      if (!this.isIndependentAcceptance()) return
      const val = e && e.detail && e.detail.value != null ? Number(e.detail.value) : -1
      this.workAreaIndex = val
      if (this.workAreaIndex >= 0 && this.workAreaIndex < this.workAreaOptions.length) {
        const v = this.workAreaOptions[this.workAreaIndex]
        if (this.detail) {
          this.detail.workArea = v
        }
      } else if (this.detail) {
        this.detail.workArea = ''
      }
    },
    onWorkerChange(e) {
      if (!this.isIndependentAcceptance()) return
      const val = e && e.detail && e.detail.value != null ? Number(e.detail.value) : -1
      this.workerIndex = val
      const list = Array.isArray(this.workerOptions) ? this.workerOptions : []
      if (this.workerIndex >= 0 && this.workerIndex < list.length) {
        const w = list[this.workerIndex]
        if (this.detail) {
          this.detail.workerName = w && w.label ? String(w.label) : ''
          this.detail.workerUsername = w && w.username ? String(w.username) : ''
        }
      } else if (this.detail) {
        this.detail.workerName = ''
        this.detail.workerUsername = ''
      }
    },
    isImageAttachment(item) {
      if (item && item.isImage === true) {
        return true
      }
      const filename = item && item.filename ? String(item.filename) : ''
      const cloudPath = item && item.cloudPath ? String(item.cloudPath) : ''
      const localPath = item && item.localPath ? String(item.localPath) : ''
      const fileId = item && item.fileID ? String(item.fileID) : ''
      const src = (filename || cloudPath || localPath || fileId).toLowerCase()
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
    handleRemoveJudgeAttachment(index) {
      const list = Array.isArray(this.judgeAttachments) ? this.judgeAttachments.slice() : []
      if (!list.length || index < 0 || index >= list.length) return
      list.splice(index, 1)
      this.judgeAttachments = list
    },
    handlePreviewJudgeImage(item) {
      if (typeof uni === 'undefined' || !uni || typeof uni.previewImage !== 'function') {
        return
      }
      const current = this.getAttachmentThumb(item)
      if (!current) return
      const list = Array.isArray(this.judgeAttachments) ? this.judgeAttachments : []
      const urls = list
        .map((att) => this.getAttachmentThumb(att))
        .filter((u) => u && typeof u === 'string')
      if (!urls.length) return
      uni.previewImage({
        current,
        urls
      })
    },
    async handleChooseJudgeAttachments() {
      if (typeof uni === 'undefined' || !uni || typeof uni.chooseImage !== 'function') {
        return
      }
      const remain = 4 - (this.judgeAttachments ? this.judgeAttachments.length : 0)
      if (remain <= 0) {
        if (typeof uni.showToast === 'function') {
          uni.showToast({
            title: '最多上传4个附件',
            icon: 'none'
          })
        }
        return
      }
      try {
        const chooseRes = await uni.chooseImage({
          count: remain,
          sizeType: ['compressed'],
          sourceType: ['album', 'camera']
        })
        const tempFiles = chooseRes && chooseRes.tempFiles ? chooseRes.tempFiles : []
        if (!tempFiles.length) return
        if (typeof uni.showLoading === 'function') {
          uni.showLoading({
            title: '正在上传...'
          })
        }
        const next = Array.isArray(this.judgeAttachments) ? this.judgeAttachments.slice() : []
        for (let i = 0; i < tempFiles.length; i++) {
          const f = tempFiles[i]
          const filePath = f.path || f.tempFilePath || ''
          if (!filePath) continue
          const dotIndex = filePath.lastIndexOf('.')
          const ext = dotIndex >= 0 ? filePath.slice(dotIndex) : ''
          const upRes = await uniCloud.uploadFile({
            filePath,
            cloudPath: 'acceptance/' + Date.now() + '_' + i + ext
          })
          const fileId = upRes && (upRes.fileID || upRes.fileId || upRes.file_id)
          if (fileId) {
            next.push({
              fileID: fileId,
              filename: `验收单${next.length + 1}${ext}`,
              cloudPath: '',
              localPath: filePath,
              isImage: true
            })
          }
        }
        this.judgeAttachments = next
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '上传失败',
            icon: 'none'
          })
        }
      } finally {
        if (typeof uni !== 'undefined' && uni && typeof uni.hideLoading === 'function') {
          uni.hideLoading()
        }
      }
    },
    handleBack() {
      if (typeof uni !== 'undefined' && uni && typeof uni.navigateBack === 'function') {
        uni.navigateBack()
      }
    },
    async handleSubmitJudgeInfo() {
      const remark = String(this.judgeRemark || '').trim()
      const finalRemark = remark || '已验收'
      const attachmentsForSave = (this.judgeAttachments || []).map((att) => ({
        fileID: att.fileID || att.fileId || '',
        filename: att.filename || '',
        cloudPath: att.cloudPath || '',
        localPath: '',
        isImage: att && att.isImage === true
      }))
      const now = Date.now()
      if (this.mode === 'acceptance') {
        if (!this.acceptanceId) return
        const extra = {}
        if (this.isIndependentAcceptance()) {
          extra.projectType = this.detail && this.detail.projectType ? this.detail.projectType : ''
          extra.workArea = this.detail && this.detail.workArea ? this.detail.workArea : ''
          extra.workerName = this.detail && this.detail.workerName ? this.detail.workerName : ''
          extra.workerUsername =
            this.detail && this.detail.workerUsername ? this.detail.workerUsername : ''
        }
        try {
          const res = await uniCloud.callFunction({
            name: 'work-order',
            data: {
              action: 'acceptanceUpdate',
              data: {
                id: this.acceptanceId,
                remark: finalRemark,
                attachments: attachmentsForSave,
                time: now,
                ...extra
              }
            }
          })
          const rr = res && res.result ? res.result : null
          if (!rr || rr.code !== 200) {
            const msg = rr && rr.message ? String(rr.message) : '提交失败'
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
              title: '验收信息已提交',
              icon: 'success'
            })
          }
          if (typeof uni !== 'undefined' && uni && typeof uni.navigateBack === 'function') {
            uni.navigateBack()
          }
        } catch (e) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '提交失败',
              icon: 'none'
            })
          }
        }
        return
      }
      if (!this.id) return
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'judge',
            data: {
              id: this.id,
              remark: finalRemark,
              attachments: attachmentsForSave,
              time: now
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (!rr || rr.code !== 200) {
          const msg = rr && rr.message ? String(rr.message) : '提交失败'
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
            title: '验收信息已提交',
            icon: 'success'
          })
        }
        if (typeof uni !== 'undefined' && uni && typeof uni.navigateBack === 'function') {
          uni.navigateBack()
        }
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '提交失败',
            icon: 'none'
          })
        }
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
    margin-bottom: 20px;
  }

  .card {
    background-color: #ffffff;
    border-radius: 8px;
    padding: 12px;
    border: 1px solid #ddd;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
  }

  /* #ifdef H5 */
  .card {
    background-color: #fffcf6;
  }
  /* #endif */

  .section-title {
    font-size: 16px;
    font-weight: 600;
    margin-bottom: 8px;
    color: #333;
    text-align: center;
    display: block;
    width: 100%;
  }

  .basic-title {
    margin-bottom: 10px;
    text-align: center;
    display: block;
    width: 100%;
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

  .info-inline {
    flex-direction: row;
    display: flex;
    align-items: center;
  }

  .info-label {
    margin-right: 4px;
  }

  .picker-wrapper {
    position: relative;
    width: 90px;
    display: inline-block;
  }

  .picker-display {
    height: 20px;
    line-height: 20px;
    padding: 0 20px 0 6px;
    border-radius: 4px;
    border: 1px solid #ddd;
    font-size: 14px;
    background-color: #f5f5f5;
  }

  .picker-placeholder {
    color: #ff0000;
  }

  .picker-arrow {
    position: absolute;
    right: 10px;
    top: 50%;
    transform: translateY(-50%);
    width: 0;
    height: 0;
    border-left: 5px solid transparent;
    border-right: 5px solid transparent;
    border-top: 6px solid #999;
  }

  /* #ifdef APP-PLUS */
  .basic-card .info-text {
    font-size: 9px;
  }

  .basic-card .picker-display {
    font-size: 9px;
  }

  .basic-card .picker-placeholder {
    font-size: 9px;
  }
  /* #endif */

  .edit-textarea {
    width: 100%;
    min-height: 80px;
    padding: 8px;
    border-radius: 4px;
    border: 1px solid #ddd;
    font-size: 14px;
    box-sizing: border-box;
    margin-bottom: 10px;
  }

  .attachment-block {
    margin-top: 8px;
  }

  .finish-upload-row {
    margin-bottom: 4px;
  }

  .finish-upload-header {
    flex-direction: row;
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 4px;
  }

  .finish-upload-label {
    font-size: 14px;
  color: #333;
  }

/* #ifdef H5 */
.finish-upload-label {
  color: #007bff;
}
/* #endif */

  .finish-upload-count {
    font-size: 12px;
    color: #666;
  }

  .finish-upload-icon-wrapper {
    margin-bottom: 6px;
  }

  .finish-upload-icon {
    width: 60px;
    height: 60px;
    border-radius: 6px;
    border: 1px dashed #999;
    align-items: center;
    justify-content: center;
    display: flex;
  }

  .finish-upload-icon-plus {
    font-size: 30px;
    color: #666;
  }

  .finish-upload-grid {
    flex-direction: row;
    display: flex;
    flex-wrap: wrap;
  }

  .finish-upload-item {
    width: 70px;
    margin-right: 10px;
    margin-bottom: 10px;
  }

  .finish-attach-thumb-wrapper {
    width: 70px;
    height: 70px;
    border-radius: 4px;
    overflow: hidden;
    position: relative;
    background-color: #f5f5f5;
  }

  .attach-thumb-image {
    width: 70px;
    height: 70px;
  }

  .finish-attach-delete-badge {
    position: absolute;
    top: 0;
    right: 0;
    width: 18px;
    height: 18px;
    border-bottom-left-radius: 10px;
    background-color: rgba(0, 0, 0, 0.6);
    align-items: center;
    justify-content: center;
    display: flex;
  }

  .finish-attach-delete-icon {
    font-size: 14px;
    color: #fff;
  }

  .attachment-name {
    font-size: 10px;
    margin-top: 2px;
    color: #333;
  }

  .attach-icon {
    width: 70px;
    height: 70px;
    align-items: center;
    justify-content: center;
    display: flex;
    background-color: #e9ecef;
  }

  .attach-icon-text {
    font-size: 12px;
    color: #555;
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

  .btn.submit {
    background-color: #4e73df;
    color: #ffffff;
  }
</style>
