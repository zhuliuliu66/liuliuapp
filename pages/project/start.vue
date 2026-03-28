<template>
  <view class="container">
    <view class="system-header">
      <view class="title-container">
        <text class="system-title">填写开工信息</text>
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
        </view>

        <view class="section card">
          <text class="section-title">开工信息</text>
          <textarea
            class="edit-textarea"
            v-model="startRemark"
            placeholder="请输入开工说明"
            :maxlength="500"
          />
          <view class="attachment-block">
            <view class="finish-upload-row">
              <view class="finish-upload-header">
                <text class="finish-upload-label">上传开工照片：</text>
                <text class="finish-upload-count">
                  {{ (startAttachments && startAttachments.length) || 0 }}/4
                </text>
              </view>
              <view class="finish-upload-icon-wrapper">
                <view
                  class="finish-upload-icon"
                  @click="handleChooseStartAttachments"
                >
                  <text class="finish-upload-icon-plus">+</text>
                </view>
              </view>
              <view
                v-if="startAttachments && startAttachments.length"
                class="finish-upload-grid"
              >
                <view
                  v-for="(att, idx) in startAttachments"
                  :key="att.fileID || idx"
                  class="finish-upload-item"
                >
                  <view class="finish-attach-thumb-wrapper">
                    <image
                      v-if="getAttachmentThumb(att)"
                      class="attach-thumb-image"
                      :src="getAttachmentThumb(att)"
                      mode="aspectFill"
                      @click="handlePreviewStartImage(att)"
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
                      @click.stop="handleRemoveStartAttachment(idx)"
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

        <view class="assign-row" v-if="detail">
          <text class="assign-label">稽核人员：</text>
          <picker
            class="assign-picker"
            mode="selector"
            :range="judgeNames"
            @change="handleJudgeChange"
          >
            <view class="assign-picker-inner">
              <text class="assign-value">
                {{ selectedJudgeDisplayName || '请选择稽核人员' }}
              </text>
              <text class="assign-icon">▼</text>
            </view>
          </picker>
        </view>
      </view>
    </view>

    <view class="bottom-actions">
      <button class="btn cancel" @click="handleBack">返回</button>
      <button class="btn submit" @click="handleSubmitStartInfo">提交</button>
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
      currentUserDepartment: '',
      currentUserDepartments: [],
      startRemark: '',
      startAttachments: [],
      judgeList: [],
      judgeNames: [],
      judgeLoaded: false,
      selectedJudgeUsername: '',
      selectedJudgeDisplayName: ''
    }
  },
  onLoad(options) {
    if (options && options.id) {
      this.id = String(options.id)
      this.initCurrentUser()
      if (!this.isEngineeringDepartment()) {
        this.handleDepartmentDenied()
        return
      }
      this.loadDetail()
    }
  },
  methods: {
    normalizeDepartmentList(rawDepartments, primaryDepartment) {
      const result = []
      const append = (value) => {
        if (value == null) return
        const text = String(value).trim()
        if (!text) return
        text
          .split(/[，,、/;\s]+/)
          .map((it) => it.trim())
          .filter((it) => !!it)
          .forEach((it) => {
            if (!result.includes(it)) {
              result.push(it)
            }
          })
      }
      if (Array.isArray(rawDepartments)) {
        rawDepartments.forEach((it) => append(it))
      } else {
        append(rawDepartments)
      }
      append(primaryDepartment)
      return result
    },
    isEngineeringDepartment() {
      const list = this.normalizeDepartmentList(
        this.currentUserDepartments,
        this.currentUserDepartment
      )
      return list.includes('工程部')
    },
    handleDepartmentDenied() {
      if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
        uni.showToast({
          title: '您当前的部门或角色无权访问，请切换相应部门或角色',
          icon: 'none'
        })
      }
      setTimeout(() => {
        if (typeof uni !== 'undefined' && uni && typeof uni.navigateBack === 'function') {
          uni.navigateBack({
            fail: () => {
              if (typeof uni !== 'undefined' && uni && typeof uni.reLaunch === 'function') {
                uni.reLaunch({ url: '/pages/project/home' })
              }
            }
          })
        } else if (typeof uni !== 'undefined' && uni && typeof uni.reLaunch === 'function') {
          uni.reLaunch({ url: '/pages/project/home' })
        }
      }, 300)
    },
    getStatusText(status) {
      const map = {
        not_started: '未施工',
        in_progress: '待稽核',
        preparing: '待交图',
        archived: '已归档'
      }
      return map[status] || status || '-'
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
    formatAttachmentName(att, idx) {
      const base = att && att.filename ? String(att.filename) : '附件' + (idx + 1)
      const max = 60
      if (base.length <= max) return base
      return base.slice(0, max) + '...'
    },
    isImageAttachment(item) {
      const name = item && item.filename ? String(item.filename).toLowerCase() : ''
      if (!name) return false
      if (name.endsWith('.jpg')) return true
      if (name.endsWith('.jpeg')) return true
      if (name.endsWith('.png')) return true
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
      return ''
    },
    handleRemoveStartAttachment(index) {
      const list = Array.isArray(this.startAttachments) ? this.startAttachments.slice() : []
      if (!list.length || index < 0 || index >= list.length) return
      list.splice(index, 1)
      this.startAttachments = list
    },
    handlePreviewStartImage(item) {
      if (typeof uni === 'undefined' || !uni || typeof uni.previewImage !== 'function') {
        return
      }
      const current = this.getAttachmentThumb(item)
      if (!current) return
      const list = Array.isArray(this.startAttachments) ? this.startAttachments : []
      const urls = list
        .map((att) => this.getAttachmentThumb(att))
        .filter((u) => u && typeof u === 'string')
      if (!urls.length) return
      uni.previewImage({
        current,
        urls
      })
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
    normalizeRole(role) {
      const r = String(role || '').toLowerCase()
      if (r === 'approver' || r === 'approve') return 'approve'
      if (r === 'manager' || r === 'manger') return 'manger'
      if (r === 'developer' || r === 'develop' || r === 'admin') return 'developer'
      if (r === 'in_house') return 'in_house'
      if (r === 'out_house') return 'out_house'
      if (r === 'worker') return 'worker'
      if (r === 'debugger') return 'debugger'
      if (r === 'judge') return 'judge'
      if (r === 'achive' || r === 'archive') return 'achive'
      return r
    },
    initCurrentUser() {
      try {
        if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
          const raw = uni.getStorageSync('current_user')
          const cur = raw != null ? raw : {}
          this.currentUser = cur
          const department = cur && cur.department ? String(cur.department) : ''
          const departments = this.normalizeDepartmentList(
            cur && cur.departments ? cur.departments : null,
            department
          )
          this.currentUserDepartment = department
          this.currentUserDepartments = departments
          const roles = []
          if (Array.isArray(cur.roles)) {
            cur.roles.forEach((v) => {
              const nr = this.normalizeRole(v)
              if (nr && !roles.includes(nr)) {
                roles.push(nr)
              }
            })
          }
          if (cur.role != null) {
            const nr = this.normalizeRole(cur.role)
            if (nr && !roles.includes(nr)) {
              roles.push(nr)
            }
          }
          this.currentRoles = roles
        }
      } catch (e) {
        this.currentUser = null
        this.currentRoles = []
        this.currentUserDepartment = ''
        this.currentUserDepartments = []
      }
    },
    getCurrentUsername() {
      const u = this.currentUser
      if (!u) return ''
      const v = u.username != null ? String(u.username).trim() : ''
      return v
    },
    canEditStartWork() {
      if (!this.detail) return false
      const status = this.detail.status || ''
      if (status !== 'not_started') return false
      const roles = this.currentRoles || []
      if (roles.includes('developer') || roles.includes('manger')) return true
      const uname = this.getCurrentUsername()
      if (!uname) return false
      if (roles.includes('worker') && this.detail.workerUsername === uname) return true
      return false
    },
    getMaxRemain(count, max) {
      const n = Array.isArray(count) ? count.length : count
      const num = typeof n === 'number' ? n : 0
      const m = typeof max === 'number' ? max : 0
      const remain = m - num
      if (remain < 0) return 0
      return remain
    },
    async handleChooseStartAttachments() {
      if (!this.canEditStartWork()) return
      const list = Array.isArray(this.startAttachments) ? this.startAttachments : []
      const remain = this.getMaxRemain(list.length, 4)
      if (!remain) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '开工照片最多4张',
            icon: 'none'
          })
        }
        return
      }
      if (typeof uni === 'undefined' || !uni || typeof uni.chooseImage !== 'function') return
      uni.chooseImage({
        count: remain,
        sizeType: ['compressed'],
        sourceType: ['camera', 'album'],
        success: async (res) => {
          const tempFilePaths = res && res.tempFilePaths ? res.tempFilePaths : []
          if (!tempFilePaths || !tempFilePaths.length) return
          for (let i = 0; i < tempFilePaths.length; i++) {
            const filePath = tempFilePaths[i]
            try {
              if (typeof uni !== 'undefined' && uni && typeof uni.showLoading === 'function') {
                uni.showLoading({
                  title: '正在上传照片...',
                  mask: true
                })
              }
              const uploadRes = await uniCloud.uploadFile({
                filePath,
                cloudPath: `work-order/start/${Date.now()}_${Math.floor(Math.random() * 100000)}_${i}.jpg`
              })
              let fileId = ''
              if (uploadRes != null) {
                const id1 = uploadRes.fileID
                const id2 = uploadRes.fileId
                const raw = id1 != null ? id1 : id2
                if (raw != null) {
                  fileId = String(raw)
                }
              }
              if (fileId) {
                const next = Array.isArray(this.startAttachments) ? this.startAttachments.slice(0, 4) : []
                if (next.length >= 4) break
                const lowerPath = String(filePath || '').toLowerCase()
                let ext = '.jpg'
                if (lowerPath.endsWith('.jpeg')) ext = '.jpeg'
                else if (lowerPath.endsWith('.png')) ext = '.png'
                next.push({
                  fileID: fileId,
                  filename: `开工照片${next.length + 1}${ext}`,
                  cloudPath: '',
                  localPath: filePath
                })
                this.startAttachments = next
              }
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
          }
        }
      })
    },
    async handleSubmitStartInfo() {
      if (!this.canEditStartWork()) return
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
      const remark = String(this.startRemark || '').trim()
      if (!remark) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请先填写开工信息',
            icon: 'none'
          })
        }
        return
      }
      if (!Array.isArray(this.startAttachments) || this.startAttachments.length === 0) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请先上传开工照片',
            icon: 'none'
          })
        }
        return
      }
      const attachmentsForSave = Array.isArray(this.startAttachments)
        ? this.startAttachments
            .filter((it) => it && it.fileID)
            .slice(0, 4)
            .map((it) => ({
              fileID: it.fileID,
              filename: it.filename,
              cloudPath: it.cloudPath || ''
            }))
        : []
      await this.loadJudgesIfNeeded()
      const list = Array.isArray(this.judgeList) ? this.judgeList : []
      if (!list.length) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '未找到稽核人员，请先在账号管理中配置',
            icon: 'none'
          })
        }
        return
      }
      if (!this.selectedJudgeUsername) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请先选择稽核人员',
            icon: 'none'
          })
        }
        return
      }
      const judgeUser =
        list.find(
          (u) =>
            u &&
            u.username != null &&
            String(u.username) === String(this.selectedJudgeUsername)
        ) || null
      const displayName = this.selectedJudgeDisplayName || ''
      await this.submitStartWithJudge(uname, attachmentsForSave, judgeUser, displayName)
    },
    handleBack() {
      if (typeof uni !== 'undefined' && uni && typeof uni.navigateBack === 'function') {
        uni.navigateBack()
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
          this.detail = rr.data
          await this.loadJudgesIfNeeded()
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
    async loadJudgesIfNeeded() {
      if (this.judgeLoaded && Array.isArray(this.judgeList) && this.judgeList.length > 0) {
        return
      }
      let company = ''
      try {
        const d = this.detail || {}
        if (d && d.creatorCompany != null && String(d.creatorCompany)) {
          company = String(d.creatorCompany)
        } else {
          const cur = this.currentUser || {}
          if (cur && cur.company != null) {
            company = String(cur.company)
          }
        }
      } catch (e) {}
      try {
        const res = await uniCloud.callFunction({
          name: 'users',
          data: {
            action: 'getByRole',
            data: {
              role: 'judge',
              company
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && Array.isArray(rr.data)) {
          const list = rr.data
          const names = list.map((u) => {
            const nameStr = u && u.name != null ? String(u.name) : ''
            const userStr = u && u.username != null ? String(u.username) : ''
            const base = nameStr.trim().length > 0 ? nameStr.trim() : userStr.trim()
            return base || '-'
          })
          this.judgeList = list
          this.judgeNames = names
          this.judgeLoaded = true
        } else {
          this.judgeList = []
          this.judgeNames = []
          this.judgeLoaded = true
        }
      } catch (e) {
        this.judgeList = []
        this.judgeNames = []
        this.judgeLoaded = true
      }
    },
    handleJudgeChange(e) {
      const detail = e && e.detail ? e.detail : {}
      const idxRaw =
        typeof detail.value === 'number' || typeof detail.value === 'string'
          ? detail.value
          : -1
      const idx = Number(idxRaw)
      const list = Array.isArray(this.judgeList) ? this.judgeList : []
      const names = Array.isArray(this.judgeNames) ? this.judgeNames : []
      if (idx < 0 || idx >= list.length) return
      const u = list[idx]
      const displayName = names[idx] || ''
      const uname =
        (u && u.username != null ? String(u.username) : '') || ''
      if (!uname) return
      this.selectedJudgeUsername = uname
      this.selectedJudgeDisplayName = displayName
    },
    async submitStartWithJudge(uname, attachmentsForSave, judgeUser, displayName) {
      if (!judgeUser) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请选择稽核人员',
            icon: 'none'
          })
        }
        return
      }
      const judgeUsername = judgeUser && judgeUser.username ? String(judgeUser.username) : ''
      const judgeName = displayName || (judgeUser && judgeUser.name ? String(judgeUser.name) : '')
      if (!judgeUsername) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '稽核人员信息不完整',
            icon: 'none'
          })
        }
        return
      }
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'startWork',
            data: {
              id: this.id,
              operatorUsername: uname,
              remark: this.startRemark || '',
              attachments: attachmentsForSave,
              judgeUsername,
              judgeName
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
            title: '开工信息已提交',
            icon: 'success'
          })
        }
        this.startAttachments = []
        this.startRemark = ''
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
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }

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

  .info-row {
    display: flex;
    flex-direction: row;
    margin-bottom: 6px;
  }

  .info-row.single-row {
    flex-direction: column;
  }

  .info-text {
    font-size: 12px;
    color: #222;
  }

  .info-col {
    flex: 1;
  }

  .basic-title {
    display: block;
    text-align: center;
    font-weight: 700;
    margin-bottom: 10px;
  }

  .edit-textarea {
    width: 100%;
    min-height: 80px;
    padding: 6px 8px;
    border-radius: 4px;
    border: 1px solid #ddd;
    font-size: 13px;
    box-sizing: border-box;
    background-color: #fff;
    margin-bottom: 8px;
  }

  .assign-row {
    padding: 8px 20px;
    background-color: rgba(255, 255, 255, 0.95);
    display: flex;
    flex-direction: row;
    align-items: center;
    box-sizing: border-box;
  }

  .assign-picker {
    flex: 1;
  }

  .assign-picker-inner {
    width: 100%;
    height: 32px;
    border-radius: 4px;
    border: 1px solid #ddd;
    background-color: #f8f9fa;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 10px;
    box-sizing: border-box;
  }

  /* #ifdef APP-PLUS */
  .assign-picker-inner {
    width: 150px;
  }
  /* #endif */

  .assign-label {
    font-size: 14px;
    color: #333;
    margin-right: 6px;
  }

  .assign-value {
    flex: 1;
    font-size: 14px;
    color: #555;
  }

  .assign-icon {
    font-size: 12px;
    color: #999;
    margin-left: 8px;
  }

  .attachment-block {
    margin-top: 10px;
  }

  .edit-attachment-header {
    margin-bottom: 4px;
  }

  .attachment-label {
    font-size: 14px;
    color: #333;
  }

  .attachment-count {
    font-size: 12px;
    color: #666;
  }

  .attachment-grid {
    display: flex;
    flex-wrap: wrap;
    margin: 0 -4px;
  }

  .attachment-item {
    width: 50%;
    padding: 8px 4px;
    box-sizing: border-box;
    align-items: center;
    justify-content: center;
  }

  .attach-icon {
    width: 24px;
    height: 24px;
    border-radius: 4px;
    border: 1px solid #4a90e2;
    background-color: #f0f6ff;
    color: #4a90e2;
    margin: 0 auto 4px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .attach-icon-text {
    font-size: 10px;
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

  .bottom-actions {
    padding: 8px 20px;
    background-color: rgba(255, 255, 255, 0.95);
    display: flex;
    justify-content: space-between;
    box-sizing: border-box;
  }

  .finish-upload-row {
    margin-top: 8px;
    padding-top: 8px;
  }

  .finish-upload-header {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: flex-start;
    margin-bottom: 4px;
  }

  .finish-upload-label {
    font-size: 13px;
    color: #333;
    margin-right: 8px;
  }

  .finish-upload-count {
    font-size: 12px;
    color: #666;
    margin-right: 12px;
  }

  .finish-upload-icon-wrapper {
    margin-top: 6px;
    display: flex;
    justify-content: flex-start;
  }

  .finish-upload-icon {
    width: 45px;
    height: 45px;
    border-radius: 4px;
    border: 1px dashed #cccccc;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: #ffffff;
  }

  .finish-upload-icon-plus {
    font-size: 22px;
    line-height: 32px;
    color: #4e73df;
  }

  .finish-upload-grid {
    display: flex;
    flex-wrap: wrap;
    margin: 4px -4px 0;
  }

  .finish-upload-item {
    width: 25%;
    padding: 6px 4px;
    box-sizing: border-box;
  }

  .attach-thumb-image {
    width: 50px;
    height: 50px;
    border-radius: 4px;
    margin: 0 auto 4px;
    display: block;
  }

  .finish-attach-thumb-wrapper {
    position: relative;
    display: inline-block;
  }

  .finish-attach-delete-badge {
    position: absolute;
    right: -4px;
    bottom: -4px;
    width: 16px;
    height: 16px;
    border-radius: 8px;
    background-color: rgba(0, 0, 0, 0.6);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .finish-attach-delete-icon {
    font-size: 12px;
    line-height: 16px;
    color: #ffffff;
  }

  .finish-upload-tip {
    font-size: 10px;
    color: #999;
    margin-top: 4px;
  }

  .btn {
    flex: 1;
    height: 36px;
    line-height: 36px;
    text-align: center;
    border-radius: 4px;
    font-size: 14px;
    margin-right: 8px;
  }

  .btn:last-child {
    margin-right: 0;
  }

  .btn.cancel {
    border: 1px solid #ccc;
    background-color: #f1f3f4;
    color: #333;
  }

  .btn.submit {
    border: none;
    background-color: #4e73df;
    color: #fff;
  }

  .empty-text {
    font-size: 14px;
    color: #999;
  }

  .loading-text {
    font-size: 14px;
    color: #666;
  }
</style>
