<template>
  <view class="container">
    <view class="system-header">
      <view class="title-container">
        <text class="system-title">提交完工资料</text>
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
          <text class="section-title">完工资料</text>
          <textarea
            class="edit-textarea"
            v-model="finishRemark"
            placeholder="请输入完工说明"
            :maxlength="500"
          />
          <view class="attachment-block">
            <view class="edit-attachment-header">
              <text class="attachment-label">上传完工附件：</text>
            </view>

            <view class="finish-upload-row">
              <view class="finish-upload-header">
                <text class="finish-upload-label">完工图纸</text>
                <text class="finish-upload-desc">说明：务必上传准确清晰且标注了经纬度的图纸</text>
              </view>
              <view class="finish-upload-icon-wrapper">
                <view
                  class="finish-upload-icon"
                  @click="handleUploadFinishAttachment(0)"
                >
                  <text class="finish-upload-icon-plus">+</text>
                </view>
              </view>
              <view
                v-if="finishAttachments[0] && finishAttachments[0].length"
                class="finish-upload-grid"
              >
                <view
                  v-for="(att, idx) in finishAttachments[0]"
                  :key="att.fileID || idx"
                  class="finish-upload-item"
                >
                  <view class="finish-attach-thumb-wrapper">
                    <image
                      v-if="getAttachmentThumb(att)"
                      class="attach-thumb-image"
                      :src="getAttachmentThumb(att)"
                      mode="aspectFill"
                      @click="handlePreviewFinishImage(0, att)"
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
                      @click.stop="handleRemoveFinishAttachment(0, idx)"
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
                <text class="finish-upload-label">测试照片</text>
                <text class="finish-upload-desc">
                  说明：长度＞300上传OTDR测试；＜300上传光功
                </text>
              </view>
              <view class="finish-upload-icon-wrapper">
                <view
                  class="finish-upload-icon"
                  @click="handleUploadFinishAttachment(1)"
                >
                  <text class="finish-upload-icon-plus">+</text>
                </view>
              </view>
              <view
                v-if="finishAttachments[1] && finishAttachments[1].length"
                class="finish-upload-grid"
              >
                <view
                  v-for="(att, idx) in finishAttachments[1]"
                  :key="att.fileID || idx"
                  class="finish-upload-item"
                >
                  <view class="finish-attach-thumb-wrapper">
                    <image
                      v-if="getAttachmentThumb(att)"
                      class="attach-thumb-image"
                      :src="getAttachmentThumb(att)"
                      mode="aspectFill"
                      @click="handlePreviewFinishImage(1, att)"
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
                      @click.stop="handleRemoveFinishAttachment(1, idx)"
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
                <text class="finish-upload-desc">
                  说明：至少2张，远景能看清盘位，近景能看清标签
                </text>
              </view>
              <view class="finish-upload-icon-wrapper">
                <view
                  class="finish-upload-icon"
                  @click="handleUploadFinishAttachment(2)"
                >
                  <text class="finish-upload-icon-plus">+</text>
                </view>
              </view>
              <view
                v-if="finishAttachments[2] && finishAttachments[2].length"
                class="finish-upload-grid"
              >
                <view
                  v-for="(att, idx) in finishAttachments[2]"
                  :key="att.fileID || idx"
                  class="finish-upload-item"
                >
                  <view class="finish-attach-thumb-wrapper">
                    <image
                      v-if="getAttachmentThumb(att)"
                      class="attach-thumb-image"
                      :src="getAttachmentThumb(att)"
                      mode="aspectFill"
                      @click="handlePreviewFinishImage(2, att)"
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
                      @click.stop="handleRemoveFinishAttachment(2, idx)"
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
                <text class="finish-upload-desc">
                  说明：光缆接头，接地，开挖等隐蔽工程在此上传
                </text>
              </view>
              <view class="finish-upload-icon-wrapper">
                <view
                  class="finish-upload-icon"
                  @click="handleUploadFinishAttachment(3)"
                >
                  <text class="finish-upload-icon-plus">+</text>
                </view>
              </view>
              <view
                v-if="finishAttachments[3] && finishAttachments[3].length"
                class="finish-upload-grid"
              >
                <view
                  v-for="(att, idx) in finishAttachments[3]"
                  :key="att.fileID || idx"
                  class="finish-upload-item"
                >
                  <view class="finish-attach-thumb-wrapper">
                    <image
                      v-if="getAttachmentThumb(att)"
                      class="attach-thumb-image"
                      :src="getAttachmentThumb(att)"
                      mode="aspectFill"
                      @click="handlePreviewFinishImage(3, att)"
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
                      @click.stop="handleRemoveFinishAttachment(3, idx)"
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

    <view class="assign-row" v-if="detail">
      <text class="assign-label">提交人：</text>
      <picker
        class="assign-picker"
        mode="selector"
        :range="archiveNames"
        @change="handleArchiveChange"
      >
        <view class="assign-picker-inner">
          <text class="assign-value">
            {{ selectedArchiveDisplayName || '请选择归档人员' }}
          </text>
          <text class="assign-icon">▼</text>
        </view>
      </picker>
    </view>

    <view class="bottom-actions">
      <button class="btn cancel" @click="handleBack">返回</button>
      <button class="btn submit" @click="handleSubmitFinishInfo">提交</button>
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
      currentUserDepartment: '',
      currentUserDepartments: [],
      finishRemark: '',
      finishAttachments: [[], [], [], []],
      archiveList: [],
      archiveNames: [],
      archiveLoaded: false,
      selectedArchiveUsername: '',
      selectedArchiveDisplayName: ''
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
  computed: {
    orderFlowSteps() {
      return [
        { key: 'not_started', label: '未进场' },
        { key: 'in_progress', label: '施工中' },
        { key: 'judge', label: '工单稽核' },
        { key: 'preparing', label: '待交图' },
        { key: 'archive_review', label: '归档审核' },
        { key: 'archived', label: '已归档' }
      ]
    },
    currentOrderFlowLabel() {
      const steps = this.orderFlowSteps || []
      const idx = this.getOrderFlowCurrentIndex()
      const s = steps[idx]
      return s && s.label ? s.label : ''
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
        archive_review: '归档审核',
        archived: '已归档'
      }
      return map[status] || status || '-'
    },
    getStatusClass(status) {
      const map = {
        not_started: 'status-not-started',
        in_progress: 'status-in-progress',
        preparing: 'status-preparing',
        archive_review: 'status-preparing',
        archived: 'status-archived'
      }
      return map[status] || ''
    },
    getOrderFlowCurrentIndex() {
      const d = this.detail
      if (!d) return 0
      const status = String(d.status || '').toLowerCase()
      if (status === 'not_started') return 0
      if (status === 'in_progress') return 2
      if (status === 'preparing') return 3
      if (status === 'archive_review') return 4
      if (status === 'archived') return 5
      return 0
    },
    getOrderFlowStepClass(idx) {
      const cur = this.getOrderFlowCurrentIndex()
      if (idx < cur) return 'order-flow-step-done'
      if (idx === cur) return 'order-flow-step-current'
      return 'order-flow-step-todo'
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
    async prepareFinishAttachmentThumbs() {
      const groups = Array.isArray(this.finishAttachments)
        ? this.finishAttachments
        : [[], [], [], []]
      const fileIds = []
      groups.forEach((group) => {
        const arr = Array.isArray(group) ? group : []
        arr.forEach((att) => {
          const fid = att && att.fileID ? String(att.fileID) : ''
          if (!fid) return
          if (!this.isImageAttachment(att)) return
          if (att.localPath || att.cloudPath) return
          if (fileIds.indexOf(fid) !== -1) return
          fileIds.push(fid)
        })
      })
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
        if (!list.length) return
        const urlMap = {}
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
          urlMap[String(fid)] = url
        })
        const nextGroups = Array.isArray(this.finishAttachments)
          ? this.finishAttachments.map((g) => (Array.isArray(g) ? g.slice() : []))
          : [[], [], [], []]
        nextGroups.forEach((group) => {
          const arr = Array.isArray(group) ? group : []
          arr.forEach((att) => {
            if (!att) return
            if (att.cloudPath) return
            const fid = att && att.fileID ? String(att.fileID) : ''
            if (!fid) return
            const url = urlMap[fid]
            if (!url) return
            att.cloudPath = url
          })
        })
        this.finishAttachments = nextGroups
      } catch (e) {}
    },
    handleRemoveFinishAttachment(groupIndex, itemIndex) {
      const groups = Array.isArray(this.finishAttachments)
        ? this.finishAttachments.map((g) => (Array.isArray(g) ? g.slice() : []))
        : [[], [], [], []]
      const list = Array.isArray(groups[groupIndex]) ? groups[groupIndex] : []
      if (!list.length || itemIndex < 0 || itemIndex >= list.length) return
      list.splice(itemIndex, 1)
      groups[groupIndex] = list
      this.finishAttachments = groups
    },
    handlePreviewFinishImage(groupIndex, item) {
      if (typeof uni === 'undefined' || !uni || typeof uni.previewImage !== 'function') {
        return
      }
      const current = this.getAttachmentThumb(item)
      if (!current) return
      const groups = Array.isArray(this.finishAttachments) ? this.finishAttachments : []
      const list = Array.isArray(groups[groupIndex]) ? groups[groupIndex] : []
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
    canEditFinish() {
      if (!this.detail) return false
      const status = this.detail.status || ''
      if (status !== 'preparing') return false
      const roles = this.currentRoles || []
      if (roles.includes('developer') || roles.includes('manger')) return true
      const uname = this.getCurrentUsername()
      if (!uname) return false
      if (roles.includes('worker') && this.detail.workerUsername === uname) return true
      return false
    },
    async handleUploadFinishAttachment(slotIndex) {
      if (!this.canEditFinish()) return
      const index = typeof slotIndex === 'number' ? slotIndex : 0
      const currentList = Array.isArray(this.finishAttachments[index]) ? this.finishAttachments[index] : []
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
        const lower = String(file.name).toLowerCase()
        const ok =
          lower.endsWith('.xls') ||
          lower.endsWith('.xlsx') ||
          lower.endsWith('.csv') ||
          lower.endsWith('.doc') ||
          lower.endsWith('.docx') ||
          lower.endsWith('.pdf') ||
          lower.endsWith('.zip') ||
          lower.endsWith('.rar') ||
          lower.endsWith('.7z') ||
          lower.endsWith('.jpg') ||
          lower.endsWith('.jpeg') ||
          lower.endsWith('.png') ||
          lower.endsWith('.dwg')
        if (!ok) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '仅支持表格、Word、PDF、压缩包、图片或CAD图纸',
              icon: 'none'
            })
          }
          return false
        }
        return true
      }
      async function uploadFile(file) {
        let filename = file && file.name ? String(file.name) : ''
        const filePath =
          (file && (file.path || file.tempFilePath || file.filePath)) != null
            ? file.path || file.tempFilePath || file.filePath
            : ''
        if (!filename && filePath) {
          const parts = String(filePath).split('/')
          filename = parts[parts.length - 1] || ''
        }
        try {
          if (typeof uni !== 'undefined' && uni && typeof uni.showLoading === 'function') {
            uni.showLoading({
              title: '正在上传附件...',
              mask: true
            })
          }
          let fileID = ''
          let cloudPath = ''
          if (filePath && typeof uniCloud !== 'undefined' && uniCloud && typeof uniCloud.uploadFile === 'function') {
            const uploadRes = await uniCloud.uploadFile({
              filePath,
              cloudPath: `workorder/finish/${Date.now()}_${Math.floor(Math.random() * 100000)}_${filename || 'file'}`
            })
            if (uploadRes != null) {
              const id1 = uploadRes.fileID
              const id2 = uploadRes.fileId
              const raw = id1 != null ? id1 : id2
              if (raw != null) {
                fileID = String(raw)
              }
            }
            cloudPath = ''
          } else if (typeof FileReader === 'function') {
            const realFile = file && file.file ? file.file : file
            const arrayBuffer = await new Promise((resolve, reject) => {
              const reader = new FileReader()
              reader.onload = (e) => resolve(e.target.result)
              reader.onerror = () => reject(new Error('文件读取失败'))
              reader.readAsArrayBuffer(realFile)
            })
            const uint8Array = new Uint8Array(arrayBuffer)
            let binary = ''
            for (let i = 0; i < uint8Array.length; i++) {
              binary += String.fromCharCode(uint8Array[i])
            }
            const base64 = btoa(binary)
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
          const item = {
            filename: filename || (file && file.name) || 'file',
            fileID,
            cloudPath,
            localPath: filePath || ''
          }
          const groups = Array.isArray(that.finishAttachments)
            ? that.finishAttachments.map((g) => (Array.isArray(g) ? g.slice() : []))
            : [[], [], [], []]
          const list = Array.isArray(groups[index]) ? groups[index] : []
          if (list.length >= 8) {
            return
          }
          list.push(item)
          groups[index] = list
          that.finishAttachments = groups
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '上传成功',
              icon: 'success'
            })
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
      const maxCount2 = maxCount
      if (typeof uni !== 'undefined' && uni && typeof uni.chooseFile === 'function') {
        uni.chooseFile({
          count: maxCount2,
          type: 'all',
          success: async (res) => {
            const files = res && res.tempFiles ? res.tempFiles : []
            if (!files.length) return
            for (let i = 0; i < files.length; i++) {
              const file = files[i]
              if (!validateFile(file)) continue
              await uploadFile(file)
            }
          }
        })
      } else if (typeof uni !== 'undefined' && uni && typeof uni.chooseMessageFile === 'function') {
        uni.chooseMessageFile({
          count: maxCount2,
          type: 'file',
          success: async (res) => {
            const files = res && res.tempFiles ? res.tempFiles : []
            if (!files.length) return
            for (let i = 0; i < files.length; i++) {
              const file = files[i]
              if (!validateFile(file)) continue
              await uploadFile(file)
            }
          }
        })
      } else if (typeof uni !== 'undefined' && uni && typeof uni.chooseImage === 'function') {
        uni.chooseImage({
          count: maxCount2,
          sizeType: ['compressed'],
          sourceType: ['album', 'camera'],
          success: async (res) => {
            const paths =
              res &&
              (res.tempFilePaths || (res.tempFiles && res.tempFiles.map((f) => f.path))) ?
                (res.tempFilePaths || res.tempFiles.map((f) => f.path)) :
                []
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
              if (!validateFile(fakeFile)) continue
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
    async handleSubmitFinishInfo() {
      if (!this.canEditFinish()) return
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
      const attachmentsForSave =
        Array.isArray(this.finishAttachments)
          ? this.finishAttachments
              .reduce((acc, group, groupIndex) => {
                const arr = Array.isArray(group) ? group : []
                const categoryKeys = ['plan', 'test', 'end', 'other']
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
        if (!this.selectedArchiveUsername) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '请先选择归档人员',
              icon: 'none'
            })
          }
          return
        }
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'submitFinish',
            data: {
              id: this.id,
              operatorUsername: uname,
              remark: this.finishRemark || '',
              attachments: attachmentsForSave,
              archiveUsername: this.selectedArchiveUsername,
              archiveName: this.selectedArchiveDisplayName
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
            title: '完工资料已提交',
            icon: 'success'
          })
        }
        this.finishAttachments = [[], [], [], []]
        this.finishRemark = ''
        this.selectedArchiveUsername = ''
        this.selectedArchiveDisplayName = ''
        const targetUrl = '/pages/project/index'
        if (typeof uni !== 'undefined' && uni) {
          if (typeof uni.redirectTo === 'function') {
            uni.redirectTo({ url: targetUrl })
          } else if (typeof uni.reLaunch === 'function') {
            uni.reLaunch({ url: targetUrl })
          } else if (typeof uni.navigateTo === 'function') {
            uni.navigateTo({ url: targetUrl })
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
    },
    handleBack() {
      const targetUrl = '/pages/project/index'
      if (typeof uni !== 'undefined' && uni) {
        if (typeof uni.redirectTo === 'function') {
          uni.redirectTo({ url: targetUrl })
        } else if (typeof uni.reLaunch === 'function') {
          uni.reLaunch({ url: targetUrl })
        } else if (typeof uni.navigateTo === 'function') {
          uni.navigateTo({ url: targetUrl })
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
          this.detail = rr.data
          const fi = this.detail && this.detail.finishInfo ? this.detail.finishInfo : null
          if (fi) {
            if (fi.remark != null) {
              this.finishRemark = String(fi.remark)
            }
            const groups = [[], [], [], []]
            if (Array.isArray(fi.attachments)) {
              fi.attachments.forEach((att) => {
                if (!att || !att.fileID) return
                const c = att.category != null ? String(att.category).toLowerCase() : ''
                let idx = 3
                if (c === 'plan') idx = 0
                else if (c === 'test') idx = 1
                else if (c === 'end') idx = 2
                const item = {
                  filename: att.filename || '',
                  fileID: att.fileID,
                  cloudPath: att.cloudPath || '',
                  localPath: ''
                }
                if (!Array.isArray(groups[idx])) {
                  groups[idx] = []
                }
                if (groups[idx].length < 8) {
                  groups[idx].push(item)
                }
              })
            }
            this.finishAttachments = groups
            await this.prepareFinishAttachmentThumbs()
          }
          await this.loadArchiversIfNeeded()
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
    async loadArchiversIfNeeded() {
      if (
        this.archiveLoaded &&
        Array.isArray(this.archiveList) &&
        this.archiveList.length > 0
      ) {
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
        const currentUsername = this.getCurrentUsername()
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'listEngineeringArchivers',
            data: {
              username: currentUsername,
              company,
              role: 'achive'
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && Array.isArray(rr.data)) {
          const list = rr.data.filter((u) => {
            const departments = this.normalizeDepartmentList(
              u && u.departments != null ? u.departments : null,
              u && u.department != null ? String(u.department) : ''
            )
            return departments.includes('工程部')
          })
          const names = list.map((u) => {
            const nameStr = u && u.name != null ? String(u.name) : ''
            const userStr = u && u.username != null ? String(u.username) : ''
            const base = nameStr.trim().length > 0 ? nameStr.trim() : userStr.trim()
            return base || '-'
          })
          this.archiveList = list
          this.archiveNames = names
          const hasSelected = list.some((u) => {
            const uname = u && u.username != null ? String(u.username).trim() : ''
            return uname && uname === this.selectedArchiveUsername
          })
          if (!hasSelected) {
            this.selectedArchiveUsername = ''
            this.selectedArchiveDisplayName = ''
          }
          this.archiveLoaded = true
        } else {
          this.archiveList = []
          this.archiveNames = []
          this.selectedArchiveUsername = ''
          this.selectedArchiveDisplayName = ''
          this.archiveLoaded = true
        }
      } catch (e) {
        this.archiveList = []
        this.archiveNames = []
        this.selectedArchiveUsername = ''
        this.selectedArchiveDisplayName = ''
        this.archiveLoaded = true
      }
    },
    handleArchiveChange(e) {
      const detail = e && e.detail ? e.detail : {}
      const idxRaw =
        typeof detail.value === 'number' || typeof detail.value === 'string'
          ? detail.value
          : -1
      const idx = Number(idxRaw)
      const list = Array.isArray(this.archiveList) ? this.archiveList : []
      const names = Array.isArray(this.archiveNames) ? this.archiveNames : []
      if (idx < 0 || idx >= list.length) return
      const u = list[idx]
      const displayName = names[idx] || ''
      const uname =
        (u && u.username != null ? String(u.username) : '') || ''
      if (!uname) return
      this.selectedArchiveUsername = uname
      this.selectedArchiveDisplayName = displayName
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

  .status-in-progress {
    color: #ff9500;
    font-weight: 700;
  }

  .status-preparing {
    color: #007bff;
  }

  .status-archived {
    color: #28a745;
  }

  .order-flow {
    margin-top: 8px;
    padding-top: 8px;
    border-top: 1px dashed #e0e0e0;
    display: flex;
    flex-direction: row;
    justify-content: space-between;
  }

  .order-flow-step {
    flex: 1;
    padding: 0 2px;
    display: flex;
    flex-direction: row;
    align-items: center;
  }

  .order-flow-pill {
    border-radius: 12px;
    padding: 4px 2px;
    text-align: center;
    flex: 1;
  }

  .order-flow-pill-text {
    font-size: 10px;
  }

  .order-flow-step-done {
    background-color: #a0c2ff;
    color: #ffffff;
  }

  .order-flow-step-current {
    background-color: #4f8dff;
    color: #ffffff;
    font-weight: 700;
  }

  .order-flow-step-todo {
    background-color: #f1f1f1;
    color: #999999;
  }

  .order-flow-arrow {
    width: 14px;
    text-align: center;
  }

  .order-flow-arrow-text {
    font-size: 12px;
    color: #cccccc;
  }

  .order-flow-current {
    margin-top: 4px;
    text-align: center;
  }

  .order-flow-current-text {
    font-size: 11px;
    color: #ff5500;
    font-weight: 700;
  }

  .edit-textarea {
    width: 100%;
    height: 50px;
    min-height: 40px;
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

  .assign-btn {
    padding: 0 12px;
    height: 30px;
    line-height: 30px;
    border-radius: 4px;
    font-size: 13px;
    background-color: #4e73df;
    color: #fff;
    border: none;
  }

  .attachment-block {
    margin-top: 10px;
  }

  .edit-attachment-header {
    display: flex;
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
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

  .finish-upload-tip {
    margin-top: 4px;
    font-size: 11px;
    color: #b0adab;
  }

  .finish-upload-row {
    margin-top: 8px;
    padding-top: 8px;
    border-top: 1px dashed #ddd;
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

  .finish-upload-desc {
    flex: 1;
    font-size: 10px;
    color: #999;
  }

  .finish-upload-icon-wrapper {
    margin-top: 6px;
    display: flex;
    justify-content: flex-start;
  }

  .finish-upload-icon {
    width: 35px;
    height: 35px;
    border-radius: 4px;
    border: 1px dashed #cccccc;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: #ffffff;
  }

  .finish-upload-icon-plus {
    font-size: 26px;
    line-height: 50px;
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

  .attach-thumb-image {
    width: 40px;
    height: 40px;
    border-radius: 4px;
    margin: 0 auto 4px;
    display: block;
  }

  /* #ifdef H5 */
  .attach-thumb-image {
    width: 100px;
    height: 100px;
  }
  /* #endif */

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
