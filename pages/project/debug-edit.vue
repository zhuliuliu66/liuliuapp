<template>
  <view class="container">
    <view class="system-header">
      <view class="title-container">
        <text class="system-title">编辑调试信息</text>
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
        </view>

        <view class="section card">
          <text class="section-title">跳纤信息</text>
          <textarea
            class="edit-textarea"
            v-model="jumpInfo"
            placeholder="请输入跳纤信息（必填）"
            :maxlength="500"
          />
        </view>

        <view class="section card">
          <text class="section-title">调试附件</text>
          <view class="attachment-block">
            <view class="finish-upload-row">
              <view class="finish-upload-header">
                <text class="finish-upload-label">测试照片</text>
                <text class="finish-upload-desc">说明：上传测试相关照片</text>
              </view>
              <view class="finish-upload-icon-wrapper">
                <view
                  class="finish-upload-icon"
                  @click="handleUploadDebugAttachment(0)"
                >
                  <text class="finish-upload-icon-plus">+</text>
                </view>
              </view>
              <view
                v-if="debugAttachments[0] && debugAttachments[0].length"
                class="finish-upload-grid"
              >
                <view
                  v-for="(att, idx) in debugAttachments[0]"
                  :key="att.fileID || idx"
                  class="finish-upload-item"
                >
                  <view class="finish-attach-thumb-wrapper">
                    <image
                      v-if="getAttachmentThumb(att)"
                      class="attach-thumb-image"
                      :src="getAttachmentThumb(att)"
                      mode="aspectFill"
                      @click="handlePreviewDebugImage(0, att)"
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
                      @click.stop="handleRemoveDebugAttachment(0, idx)"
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

            <view class="finish-upload-row">
              <view class="finish-upload-header">
                <text class="finish-upload-label">成端照片</text>
                <text class="finish-upload-desc">说明：上传成端相关照片</text>
              </view>
              <view class="finish-upload-icon-wrapper">
                <view
                  class="finish-upload-icon"
                  @click="handleUploadDebugAttachment(1)"
                >
                  <text class="finish-upload-icon-plus">+</text>
                </view>
              </view>
              <view
                v-if="debugAttachments[1] && debugAttachments[1].length"
                class="finish-upload-grid"
              >
                <view
                  v-for="(att, idx) in debugAttachments[1]"
                  :key="att.fileID || idx"
                  class="finish-upload-item"
                >
                  <view class="finish-attach-thumb-wrapper">
                    <image
                      v-if="getAttachmentThumb(att)"
                      class="attach-thumb-image"
                      :src="getAttachmentThumb(att)"
                      mode="aspectFill"
                      @click="handlePreviewDebugImage(1, att)"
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
                      @click.stop="handleRemoveDebugAttachment(1, idx)"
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

            <view class="finish-upload-row">
              <view class="finish-upload-header">
                <text class="finish-upload-label">其他照片</text>
                <text class="finish-upload-desc">说明：上传其他相关照片</text>
              </view>
              <view class="finish-upload-icon-wrapper">
                <view
                  class="finish-upload-icon"
                  @click="handleUploadDebugAttachment(2)"
                >
                  <text class="finish-upload-icon-plus">+</text>
                </view>
              </view>
              <view
                v-if="debugAttachments[2] && debugAttachments[2].length"
                class="finish-upload-grid"
              >
                <view
                  v-for="(att, idx) in debugAttachments[2]"
                  :key="att.fileID || idx"
                  class="finish-upload-item"
                >
                  <view class="finish-attach-thumb-wrapper">
                    <image
                      v-if="getAttachmentThumb(att)"
                      class="attach-thumb-image"
                      :src="getAttachmentThumb(att)"
                      mode="aspectFill"
                      @click="handlePreviewDebugImage(2, att)"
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
                      @click.stop="handleRemoveDebugAttachment(2, idx)"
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

        <view class="bottom-actions">
          <button class="btn cancel" @click="handleCancel">取消</button>
          <button class="btn submit" @click="handleSubmitDebug">提交</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
// #ifdef APP-PLUS
import { chooseFileFromModule } from '../../uni_modules/sr-file-choose'
// #endif
// #ifndef APP-PLUS
const chooseFileFromModule = null
// #endif
export default {
  data() {
    return {
      id: '',
      loading: false,
      detail: null,
      currentUser: null,
      currentRoles: [],
      jumpInfo: '',
      debugAttachments: [[], [], []]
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
    async loadDetail() {
      if (!this.id) return
      try {
        this.loading = true
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'detail',
            data: {
              id: this.id
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && rr.data) {
          this.detail = rr.data
          const s = String(this.detail.status || '').toLowerCase()
          if (s === 'cancelled') {
            if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
              uni.showToast({
                title: '工单已撤销，无法编辑调试信息',
                icon: 'none'
              })
            }
            if (typeof uni !== 'undefined' && uni && typeof uni.navigateBack === 'function') {
              uni.navigateBack()
            }
          }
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
    getAttachmentThumb(att) {
      if (!att) return ''
      if (att.thumbUrl) return att.thumbUrl
      if (att.tempFileURL) return att.tempFileURL
      if (att.url) return att.url
      return ''
    },
    isImageAttachment(att) {
      if (!att) return false
      const name = att.filename || att.name || ''
      const lower = String(name).toLowerCase()
      return (
        lower.endsWith('.png') ||
        lower.endsWith('.jpg') ||
        lower.endsWith('.jpeg') ||
        lower.endsWith('.bmp') ||
        lower.endsWith('.gif') ||
        lower.endsWith('.webp')
      )
    },
    formatAttachmentName(att, idx) {
      const base = att && att.filename ? String(att.filename) : '附件' + (idx + 1)
      const max = 30
      if (base.length <= max) return base
      return base.slice(0, max) + '...'
    },
    getAttachmentIconClass(att) {
      if (!att || !att.filename) return 'attach-icon-file'
      const lower = String(att.filename).toLowerCase()
      if (lower.endsWith('.pdf')) return 'attach-icon-pdf'
      if (lower.endsWith('.doc') || lower.endsWith('.docx')) return 'attach-icon-word'
      if (lower.endsWith('.xls') || lower.endsWith('.xlsx')) return 'attach-icon-excel'
      if (lower.endsWith('.ppt') || lower.endsWith('.pptx')) return 'attach-icon-ppt'
      return 'attach-icon-file'
    },
    getAttachmentIconText(att) {
      if (!att || !att.filename) return '文'
      const lower = String(att.filename).toLowerCase()
      if (lower.endsWith('.pdf')) return 'PDF'
      if (lower.endsWith('.doc') || lower.endsWith('.docx')) return 'W'
      if (lower.endsWith('.xls') || lower.endsWith('.xlsx')) return 'X'
      if (lower.endsWith('.ppt') || lower.endsWith('.pptx')) return 'P'
      return '文'
    },
    handlePreviewDebugImage(slotIndex, att) {
      const index = typeof slotIndex === 'number' ? slotIndex : 0
      const list = Array.isArray(this.debugAttachments[index])
        ? this.debugAttachments[index]
        : []
      if (!list.length) return
      const urls = list
        .map((it) => this.getAttachmentThumb(it))
        .filter((v) => !!v)
      if (!urls.length) return
      const current = this.getAttachmentThumb(att) || urls[0]
      if (typeof uni !== 'undefined' && uni && typeof uni.previewImage === 'function') {
        uni.previewImage({
          current,
          urls
        })
      }
    },
    handleRemoveDebugAttachment(slotIndex, idx) {
      const index = typeof slotIndex === 'number' ? slotIndex : 0
      const list = Array.isArray(this.debugAttachments[index])
        ? this.debugAttachments[index].slice()
        : []
      if (idx >= 0 && idx < list.length) {
        list.splice(idx, 1)
        const next = this.debugAttachments.slice()
        next[index] = list
        this.debugAttachments = next
      }
    },
    async handleUploadDebugAttachment(slotIndex) {
      const index = typeof slotIndex === 'number' ? slotIndex : 0
      const currentList = Array.isArray(this.debugAttachments[index])
        ? this.debugAttachments[index]
        : []
      const remain = 8 - currentList.length
      if (remain <= 0) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '该项最多8个附件',
            icon: 'none'
          })
        }
        return
      }
      const maxCount = remain
      const that = this
      function validateFile(file) {
        if (!file || !file.name) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '请选择文件',
              icon: 'none'
            })
          }
          return false
        }
        const name = String(file.name)
        const lower = name.toLowerCase()
        const allow =
          lower.endsWith('.jpg') ||
          lower.endsWith('.jpeg') ||
          lower.endsWith('.png') ||
          lower.endsWith('.bmp') ||
          lower.endsWith('.gif') ||
          lower.endsWith('.webp')
        if (!allow) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '仅支持上传图片文件',
              icon: 'none'
            })
          }
          return false
        }
        return true
      }
      async function uploadFile(file) {
        let filename = file && file.name ? String(file.name) : ''
        let fileID = ''
        let cloudPath = ''
        if (typeof uniCloud !== 'undefined' && uniCloud && typeof uniCloud.uploadFile === 'function') {
          const res = await uniCloud.uploadFile({
            filePath: file.path || file.tempFilePath,
            cloudPath: filename
          })
          fileID = res && res.fileID ? String(res.fileID) : ''
          cloudPath = res && res.cloudPath ? String(res.cloudPath) : ''
        } else if (typeof uniCloud !== 'undefined' && uniCloud && typeof uniCloud.callFunction === 'function') {
          const fs = uni.getFileSystemManager && uni.getFileSystemManager()
          if (!fs || !file.path) {
            if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
              uni.showToast({
                title: '当前端暂不支持文件上传',
                icon: 'none'
              })
            }
            return
          }
          const arrayBuffer = fs.readFileSync(file.path)
          const base64 = uni.arrayBufferToBase64(arrayBuffer)
          const res = await uniCloud.callFunction({
            name: 'project-info',
            data: {
              action: 'uploadAttachment',
              data: {
                filename: filename || (file && file.name) || 'file',
                fileBase64: base64
              }
            }
          })
          const rr = res && res.result ? res.result : null
          if (!rr || rr.code !== 200 || !rr.data) {
            const msg = rr && rr.message ? String(rr.message) : '上传失败'
            if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
              uni.showToast({
                title: msg,
                icon: 'none'
              })
            }
            return
          }
          filename = rr.data.filename || filename || (file && file.name) || 'file'
          fileID = rr.data.fileID || ''
          cloudPath = rr.data.cloudPath || ''
        } else {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '当前端暂不支持文件上传',
              icon: 'none'
            })
          }
          return
        }
        if (!fileID) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '上传失败',
              icon: 'none'
            })
          }
          return
        }
        const thumbUrl = file && (file.tempFilePath || file.path) ? file.tempFilePath || file.path : ''
        const list = Array.isArray(that.debugAttachments[index])
          ? that.debugAttachments[index].slice()
          : []
        list.push({
          fileID,
          filename,
          cloudPath,
          thumbUrl
        })
        const next = that.debugAttachments.slice()
        next[index] = list
        that.debugAttachments = next
      }
      const maxCount2 = maxCount
      if (typeof uni !== 'undefined' && uni && typeof uni.chooseImage === 'function') {
        uni.chooseImage({
          count: maxCount2,
          sizeType: ['compressed'],
          sourceType: ['album', 'camera'],
          success: async (res) => {
            const paths =
              res &&
              (res.tempFilePaths || (res.tempFiles && res.tempFiles.map((f) => f.path)))
                ? res.tempFilePaths || res.tempFiles.map((f) => f.path)
                : []
            if (!paths || !paths.length) return
            for (let i = 0; i < paths.length; i++) {
              const p = paths[i]
              if (!p) continue
              const parts = String(p).split('/')
              const nameFromPath = parts[parts.length - 1] || 'image.jpg'
              const fakeFile = {
                name: nameFromPath,
                path: p,
                tempFilePath: p
              }
              await uploadFile(fakeFile)
            }
          }
        })
      } else if (
        typeof plus !== 'undefined' &&
        plus &&
        plus.os &&
        plus.os.name === 'Android' &&
        typeof chooseFileFromModule === 'function'
      ) {
        const picked = await new Promise((resolve) => {
          let finished = false
          try {
            chooseFileFromModule({
              complete: (res) => {
                if (finished) return
                finished = true
                if (!res || !res.path) {
                  resolve(null)
                  return
                }
                let path = res.path
                let name = res.name || ''
                if (!name) {
                  const lastIndex = path.lastIndexOf('/')
                  if (lastIndex !== -1) {
                    name = path.substring(lastIndex + 1)
                  } else {
                    name = String(Date.now())
                  }
                }
                let fileType = ''
                const lastDotIndex = name.lastIndexOf('.')
                if (lastDotIndex !== -1) {
                  fileType = name.substring(lastDotIndex + 1)
                }
                const file = {
                  size: res.size,
                  path,
                  tempFilePath: path,
                  fileType,
                  name
                }
                resolve(file)
              }
            })
          } catch (e) {
            resolve(null)
          }
        })
        if (picked) {
          if (!validateFile(picked)) {
            return
          }
          await uploadFile(picked)
        }
      } else {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '当前端暂不支持文件选择',
            icon: 'none'
          })
        }
      }
    },
    handleCancel() {
      const targetUrl = '/pages/project/index'
      if (typeof uni !== 'undefined' && uni) {
        if (typeof uni.navigateBack === 'function') {
          uni.navigateBack()
        } else if (typeof uni.redirectTo === 'function') {
          uni.redirectTo({ url: targetUrl })
        }
      }
    },
    async handleSubmitDebug() {
      if (!this.id) return
      const remark = String(this.jumpInfo || '').trim()
      if (!remark) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请先填写跳纤信息',
            icon: 'none'
          })
        }
        return
      }
      const lists = this.debugAttachments || []
      if (!lists[0] || !lists[0].length || !lists[1] || !lists[1].length || !lists[2] || !lists[2].length) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请上传测试、成端及其他照片',
            icon: 'none'
          })
        }
        return
      }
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
      const attachmentsForSave =
        Array.isArray(this.debugAttachments)
          ? this.debugAttachments
              .reduce((acc, group, groupIndex) => {
                const arr = Array.isArray(group) ? group : []
                const categoryKeys = ['test', 'end', 'other']
                const category = categoryKeys[groupIndex] || 'other'
                arr.forEach((it) => {
                  if (it && it.fileID) {
                    acc.push({
                      fileID: it.fileID,
                      filename: it.filename,
                      cloudPath: it.cloudPath || '',
                      category
                    })
                  }
                })
                return acc
              }, [])
              .slice(0, 32)
          : []
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'submitDebug',
            data: {
              id: this.id,
              operatorUsername: uname,
              remark,
              attachments: attachmentsForSave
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
            title: '调试信息已提交',
            icon: 'success'
          })
        }
        if (typeof uni !== 'undefined' && uni) {
          if (typeof uni.redirectTo === 'function') {
            uni.redirectTo({
              url: '/pages/project/debug-detail?id=' + encodeURIComponent(this.id)
            })
          } else if (typeof uni.navigateBack === 'function') {
            uni.navigateBack()
          }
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
    width: 80px;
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

  .edit-textarea {
    width: 100%;
    min-height: 80px;
    padding: 8px 10px;
    border-radius: 4px;
    border: 1px solid #ddd;
    font-size: 14px;
    box-sizing: border-box;
    background-color: #fff;
  }

  .attachment-block {
    margin-top: 8px;
  }

  .finish-upload-row {
    margin-bottom: 12px;
  }

  .finish-upload-header {
    margin-bottom: 6px;
  }

  .finish-upload-label {
    font-size: 13px;
    font-weight: 600;
    color: #333;
  }

  .finish-upload-desc {
    font-size: 11px;
    color: #777;
    margin-left: 4px;
  }

  .finish-upload-icon-wrapper {
    margin-bottom: 6px;
  }

  .finish-upload-icon {
    width: 32px;
    height: 32px;
    border-radius: 4px;
    border: 1px dashed #4e73df;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .finish-upload-icon-plus {
    font-size: 20px;
    color: #4e73df;
  }

  .finish-upload-grid {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
  }

  .finish-attach-thumb-wrapper {
    position: relative;
    border-radius: 6px;
    overflow: hidden;
    background-color: #e9ecef;
  }

  .attach-thumb-image {
    width: 100%;
    height: 100%;
  }

  .attach-icon {
    position: relative;
    border-radius: 6px;
    background-color: #e9ecef;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* #ifdef APP-PLUS */
  .finish-upload-item {
    width: calc((100% - 3 * 8px) / 4);
    margin-bottom: 8px;
  }

  .finish-attach-thumb-wrapper,
  .attach-icon {
    width: 100%;
    height: 65px;
  }
  /* #endif */

  /* #ifdef H5 */
  .finish-upload-item {
    width: calc((100% - 5 * 8px) / 6);
    margin-bottom: 8px;
  }

  .finish-attach-thumb-wrapper,
  .attach-icon {
    width: 100%;
    height: 90px;
  }
  /* #endif */

  .attach-icon-text {
    font-size: 16px;
    font-weight: 700;
    color: #555;
  }

  .finish-attach-delete-badge {
    position: absolute;
    top: 2px;
    right: 2px;
    width: 18px;
    height: 18px;
    border-radius: 9px;
    background-color: rgba(0, 0, 0, 0.6);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .finish-attach-delete-icon {
    font-size: 14px;
    color: #fff;
  }

  .attachment-name {
    font-size: 11px;
    color: #555;
    margin-top: 4px;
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

  .empty-text {
    font-size: 12px;
    color: #999;
  }
</style>
