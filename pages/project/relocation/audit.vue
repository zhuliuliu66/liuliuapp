<template>
  <view class="container">
    <view class="system-header">
      <view class="title-container">
        <text class="system-title">{{ pageTitle }}</text>
        <view class="title-underline"></view>
      </view>
    </view>
    <view class="content">
      <view v-if="loading" class="loading-text">正在加载...</view>
      <view v-else-if="!detail" class="empty-text">未找到工单数据</view>
      <view v-else>
        <view class="section card">
          <text class="section-title">基本信息</text>
          <view class="form-row">
            <text class="form-label">隐患名称</text>
            <input class="form-input" v-model="form.projectName" :disabled="isRegisterMode" placeholder="请输入隐患名称" />
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">隐患区域：{{ detail.workArea || '-' }}</text>
            </view>
            <view class="info-col half">
              <text class="info-text">隐患类别：{{ detail.projectType || '-' }}</text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">创建人员：{{ detail.creator || detail.creatorUsername || '-' }}</text>
            </view>
            <view class="info-col half">
              <text class="info-text">创建时间：{{ formatDateTime(detail.createTime) }}</text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">施工人员：{{ detail.workerName || '-' }}</text>
            </view>
            <view class="info-col half">
              <text class="info-text">施工时间：{{ formatDateTime(detail.workTime) }}</text>
            </view>
          </view>
          <view class="info-row single">
            <text class="info-text">工单状态：{{ getStatusText(detail.status) }}</text>
          </view>
        </view>

        <view class="section card">
          <text class="section-title">隐患工单卡片</text>
          <view class="form-row">
            <text class="form-label">涉及业务</text>
            <textarea class="form-textarea hazard-textarea" v-model="form.businessImpact" :disabled="isRegisterMode" maxlength="300" auto-height placeholder="请输入涉及业务"></textarea>
          </view>
          <view class="form-row">
            <text class="form-label">隐患原因</text>
            <textarea class="form-textarea hazard-textarea" v-model="form.relocationReason" :disabled="isRegisterMode" maxlength="300" auto-height placeholder="请输入隐患原因"></textarea>
          </view>
          <view class="form-row">
            <text class="form-label">主要工程量</text>
            <textarea class="form-textarea hazard-textarea" v-model="form.mainWorkload" :disabled="isRegisterMode" maxlength="300" auto-height placeholder="请输入主要工程量"></textarea>
          </view>
          <view class="form-row">
            <text class="form-label">隐患附件</text>
            <view v-if="!isRegisterMode" class="attachment-actions">
              <button class="attach-btn" type="default" size="mini" @click="handleAddAttachment">上传附件</button>
            </view>
            <view v-if="form.attachments.length" class="attachment-list">
              <view
                v-for="(att, idx) in form.attachments"
                :key="att.fileID || att.cloudPath || idx"
                class="attachment-item"
                @click="isRegisterMode ? handleAttachmentDownload(att) : null"
              >
                <view v-if="getAttachmentThumb(att)" class="attach-thumb-wrap">
                  <image class="attach-thumb" :src="getAttachmentThumb(att)" mode="aspectFill" @error="handleThumbError(att)"></image>
                  <view v-if="!isRegisterMode" class="attach-remove-badge" @click.stop="handleRemoveAttachment(idx, 'attachments')">
                    <text class="attach-remove-icon">×</text>
                  </view>
                </view>
                <view v-else :class="['attach-icon', getAttachmentIconClass(att)]">
                  <text class="attach-icon-text">{{ getAttachmentIconText(att) }}</text>
                  <view v-if="!isRegisterMode" class="attach-remove-badge" @click.stop="handleRemoveAttachment(idx, 'attachments')">
                    <text class="attach-remove-icon">×</text>
                  </view>
                </view>
              </view>
            </view>
            <view v-else class="empty-text attachment-empty">暂无附件</view>
          </view>
        </view>

        <view class="section card">
          <text class="section-title">审批意见</text>
          <view v-if="isRegisterMode" class="form-row">
            <text class="form-label">钉钉审批单号</text>
            <input class="form-input" v-model="form.dingTalkApprovalNo" placeholder="请输入钉钉审批单号" />
          </view>
          <textarea class="form-textarea" v-model="form.opinion" maxlength="300" auto-height placeholder="请输入审批意见"></textarea>
          <view v-if="isRegisterMode" class="form-row opinion-attachments">
            <text class="form-label">审批附件</text>
            <view class="attachment-actions">
              <button class="attach-btn" type="default" size="mini" @click="handleAddRegisterAttachment">上传附件</button>
            </view>
            <view v-if="form.registerAttachments.length" class="attachment-list">
              <view
                v-for="(att, idx) in form.registerAttachments"
                :key="att.fileID || att.cloudPath || idx"
                class="attachment-item"
                @click="handleAttachmentDownload(att)"
              >
                <view v-if="getAttachmentThumb(att)" class="attach-thumb-wrap">
                  <image class="attach-thumb" :src="getAttachmentThumb(att)" mode="aspectFill" @error="handleThumbError(att)"></image>
                  <view class="attach-remove-badge" @click.stop="handleRemoveAttachment(idx, 'registerAttachments')">
                    <text class="attach-remove-icon">×</text>
                  </view>
                </view>
                <view v-else :class="['attach-icon', getAttachmentIconClass(att)]">
                  <text class="attach-icon-text">{{ getAttachmentIconText(att) }}</text>
                  <view class="attach-remove-badge" @click.stop="handleRemoveAttachment(idx, 'registerAttachments')">
                    <text class="attach-remove-icon">×</text>
                  </view>
                </view>
              </view>
            </view>
            <view v-else class="empty-text attachment-empty">暂无审批附件</view>
          </view>
        </view>

        <view class="section card">
          <text class="section-title">选择{{ submitterTitle }}</text>
          <picker mode="selector" :value="form.recorderIndex >= 0 ? form.recorderIndex : 0" :range="recorderOptions" range-key="label" @change="onRecorderChange">
            <view class="picker-wrapper">
              <text v-if="form.recorderIndex < 0" class="picker-placeholder">{{ submitterPlaceholder }}</text>
              <text v-else>{{ recorderOptions[form.recorderIndex].label }}</text>
            </view>
          </picker>
        </view>
      </view>
    </view>
    <view class="bottom-actions">
      <button v-if="isRegisterMode" class="btn cancel" @click="handleRegisterCancel">取消工单</button>
      <button v-if="isRegisterMode" class="btn cancel" @click="handleRegisterReject">驳回</button>
      <button v-else class="btn cancel" @click="handleCancelAction">退回</button>
      <button class="btn submit" @click="handleSubmit">提交</button>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      id: '',
      mode: 'audit',
      loading: false,
      detail: null,
      currentUsername: '',
      currentCompany: '',
      currentUserDepartment: '',
      currentUserDepartments: [],
      recorderOptions: [],
      attachmentImageUrls: {},
      thumbErrorMap: {},
      form: {
        projectName: '',
        businessImpact: '',
        relocationReason: '',
        mainWorkload: '',
        dingTalkApprovalNo: '',
        opinion: '',
        recorderIndex: -1,
        attachments: [],
        registerAttachments: []
      }
    }
  },
  computed: {
    isRegisterMode() {
      return this.mode === 'register'
    },
    pageTitle() {
      return this.isRegisterMode ? '隐患工单登记审批' : '隐患工单审核'
    },
    submitterTitle() {
      return this.isRegisterMode ? '施工人员' : '录入人员'
    },
    submitterPlaceholder() {
      return this.isRegisterMode ? '请选择施工人员' : '请选择录入人员'
    }
  },
  onLoad(options) {
    if (options && options.id) {
      this.id = String(options.id)
    }
    if (options && options.mode) {
      this.mode = String(options.mode)
    }
    this.initCurrentUser()
    if (!this.isEngineeringDepartment()) {
      this.handleDepartmentDenied()
      return
    }
    this.loadAll()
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
            if (!result.includes(it)) result.push(it)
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
      return list.includes('维护部')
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
    initCurrentUser() {
      try {
        if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
          const cur = uni.getStorageSync('current_user') || {}
          this.currentUsername = cur && cur.username ? String(cur.username) : ''
          this.currentCompany = cur && cur.company ? String(cur.company) : ''
          const department = cur && cur.department ? String(cur.department) : ''
          const departments = this.normalizeDepartmentList(
            cur && cur.departments ? cur.departments : null,
            department
          )
          this.currentUserDepartment = department
          this.currentUserDepartments = departments
        }
      } catch (e) {
        this.currentUsername = ''
        this.currentCompany = ''
        this.currentUserDepartment = ''
        this.currentUserDepartments = []
      }
    },
    async loadAll() {
      this.loading = true
      try {
        await Promise.all([this.loadDetail(), this.loadReceivers()])
      } finally {
        this.loading = false
      }
    },
    async loadDetail() {
      if (!this.id) return
      try {
        const res = await uniCloud.callFunction({
          name: 'relocation-work-order',
          data: {
            action: 'detail',
            data: {
              id: this.id,
              username: this.currentUsername || ''
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && rr.data) {
          this.detail = rr.data
          this.attachmentImageUrls = {}
          this.thumbErrorMap = {}
          const meta = this.normalizeMeta(rr.data)
          this.form.projectName = rr.data && rr.data.projectName ? String(rr.data.projectName) : ''
          this.form.businessImpact = meta.businessImpact
          this.form.relocationReason = meta.relocationReason
          this.form.mainWorkload = meta.mainWorkload
          const step = rr.data && rr.data.step && typeof rr.data.step === 'object' ? rr.data.step : {}
          const step2 = step && step.step2 && typeof step.step2 === 'object' ? step.step2 : {}
          this.form.dingTalkApprovalNo =
            step2 && step2.dingTalkApprovalNo != null ? String(step2.dingTalkApprovalNo) : ''
          const normalized = this.normalizeAttachments(rr.data && rr.data.attachments)
          this.form.attachments = await this.resolveAttachmentPreviewUrls(normalized)
        } else {
          this.detail = null
          this.attachmentImageUrls = {}
          this.thumbErrorMap = {}
        }
      } catch (e) {
        this.detail = null
        this.attachmentImageUrls = {}
        this.thumbErrorMap = {}
      }
    },
    async loadReceivers() {
      if (this.isRegisterMode) {
        await this.loadUsersByRoles(['worker'], { maintenanceOnly: true })
        return
      }
      await this.loadUsersByRoles(['recorder'])
    },
    async loadUsersByRoles(roles, options) {
      const roleList = Array.isArray(roles) ? roles.filter((it) => !!it) : []
      const maintenanceOnly = !!(options && options.maintenanceOnly)
      if (!roleList.length) {
        this.recorderOptions = []
        return
      }
      try {
        const requestList = roleList.map((role) =>
          uniCloud.callFunction({
            name: 'users',
            data: {
              action: 'getByRole',
              data: {
                role,
                company: this.currentCompany || ''
              }
            }
          })
        )
        const results = await Promise.all(requestList)
        const mergedMap = {}
        const mergedList = []
        results.forEach((res) => {
          const rr = res && res.result ? res.result : null
          const rows = rr && rr.code === 200 && Array.isArray(rr.data) ? rr.data : []
          rows.forEach((it) => {
            const username = it && it.username != null ? String(it.username) : ''
            if (!username || mergedMap[username]) return
            if (maintenanceOnly) {
              const departments = this.normalizeDepartmentList(
                it && it.departments != null ? it.departments : null,
                it && it.department != null ? String(it.department) : ''
              )
              if (!departments.includes('维护部')) return
            }
            mergedMap[username] = true
            const name = it && it.name != null ? String(it.name) : ''
            mergedList.push({
              label: name || username,
              username
            })
          })
        })
        this.recorderOptions = mergedList
      } catch (e) {
        this.recorderOptions = []
      }
    },
    normalizeMeta(detail) {
      const raw = detail && detail.relocationMeta ? detail.relocationMeta : null
      if (raw && typeof raw === 'object') {
        return {
          businessImpact: raw.businessImpact ? String(raw.businessImpact) : '',
          relocationReason: raw.relocationReason ? String(raw.relocationReason) : '',
          mainWorkload: raw.mainWorkload ? String(raw.mainWorkload) : ''
        }
      }
      const content = detail && detail.content ? String(detail.content) : ''
      const lines = content.split('\n')
      const parseLine = (prefix) => {
        const row = lines.find((it) => String(it || '').startsWith(prefix))
        return row ? String(row).replace(prefix, '').trim() : ''
      }
      return {
        businessImpact: parseLine('涉及业务：'),
        relocationReason: parseLine('迁改原因：'),
        mainWorkload: parseLine('主要工程量：')
      }
    },
    normalizeAttachments(list) {
      const arr = Array.isArray(list) ? list : []
      return arr
        .map((it) => {
          const fid = it && it.fileID != null ? String(it.fileID) : ''
          const filename = it && it.filename != null ? String(it.filename) : ''
          const cloudPath = it && it.cloudPath != null ? String(it.cloudPath) : ''
          const localPath = it && it.localPath != null ? String(it.localPath) : ''
          const type = it && it.type != null ? String(it.type) : ''
          const size = Number(it && it.size ? it.size : 0)
          if (!fid) return null
          return {
            fileID: fid,
            filename: filename || this.getNameFromPath(localPath) || '附件',
            cloudPath,
            localPath,
            previewUrl: '',
            type,
            size: isNaN(size) ? 0 : size
          }
        })
        .filter((it) => !!it)
        .slice(0, 32)
    },
    getNameFromPath(path) {
      const p = String(path || '')
      if (!p) return ''
      const seg = p.split(/[\\/]/)
      return seg.length ? String(seg[seg.length - 1] || '') : ''
    },
    isImageAttachment(item) {
      if (!item) return false
      const name = item && item.filename ? String(item.filename).toLowerCase() : ''
      const type = item && item.type ? String(item.type).toLowerCase() : ''
      const mimeType = item && item.mimeType ? String(item.mimeType).toLowerCase() : ''
      const contentType = item && item.contentType ? String(item.contentType).toLowerCase() : ''
      const fileType = item && item.fileType ? String(item.fileType).toLowerCase() : ''
      if (type.indexOf('image/') === 0 || mimeType.indexOf('image/') === 0 || contentType.indexOf('image/') === 0 || fileType.indexOf('image/') === 0) return true
      if (type === 'image' || mimeType === 'image' || contentType === 'image' || fileType === 'image') return true
      if (/\.(png|jpe?g|bmp|gif|webp)(\?.*)?$/i.test(name)) return true
      const localPath = item && item.localPath ? String(item.localPath) : ''
      const cloudPath = item && item.cloudPath ? String(item.cloudPath) : ''
      const fileID = item && item.fileID ? String(item.fileID) : ''
      if (/\.(png|jpe?g|bmp|gif|webp)(\?.*)?$/i.test(localPath)) return true
      if (/\.(png|jpe?g|bmp|gif|webp)(\?.*)?$/i.test(cloudPath)) return true
      if (/\.(png|jpe?g|bmp|gif|webp)(\?.*)?$/i.test(fileID)) return true
      return false
    },
    normalizePreviewUrl(value) {
      const src = String(value || '')
      if (!src) return ''
      const s = src.toLowerCase()
      if (s.indexOf('http://') === 0 || s.indexOf('https://') === 0) return src
      if (s.indexOf('data:image/') === 0) return src
      return ''
    },
    getAttachmentPreviewUrl(item) {
      const previewUrl = item && item.previewUrl ? String(item.previewUrl) : ''
      const localPath = item && item.localPath ? String(item.localPath) : ''
      const fileID = item && item.fileID ? String(item.fileID) : ''
      const cloudPath = item && item.cloudPath ? String(item.cloudPath) : ''
      const urlMap = this.attachmentImageUrls || {}
      const mapped = fileID && urlMap[fileID] ? String(urlMap[fileID]) : ''
      if (this.normalizePreviewUrl(previewUrl)) return previewUrl
      if (this.normalizePreviewUrl(localPath)) return localPath
      if (this.normalizePreviewUrl(mapped)) return mapped
      if (this.isHttpUrl(fileID)) return fileID
      if (this.isHttpUrl(cloudPath)) return cloudPath
      return ''
    },
    getAttachmentThumb(item) {
      const fid = item && item.fileID ? String(item.fileID) : ''
      if (fid && this.thumbErrorMap && this.thumbErrorMap[fid]) return ''
      const url = this.getAttachmentPreviewUrl(item)
      if (!url) return ''
      if (this.isKnownDocAttachment(item)) return ''
      return url
    },
    handleThumbError(item) {
      const fid = item && item.fileID ? String(item.fileID) : ''
      if (!fid) return
      this.$set(this.thumbErrorMap, fid, true)
    },
    isHttpUrl(value) {
      const s = String(value || '')
      return /^https?:\/\//i.test(s)
    },
    isKnownDocAttachment(item) {
      const name = item && item.filename ? String(item.filename).toLowerCase() : ''
      const extDoc = /\.(pdf|doc|docx|xls|xlsx|csv|zip|rar|7z|txt)(\?.*)?$/.test(name)
      if (extDoc) return true
      const typeList = [
        item && item.type ? String(item.type).toLowerCase() : '',
        item && item.mimeType ? String(item.mimeType).toLowerCase() : '',
        item && item.contentType ? String(item.contentType).toLowerCase() : '',
        item && item.fileType ? String(item.fileType).toLowerCase() : ''
      ]
      return typeList.some((mt) => {
        if (!mt) return false
        if (mt.indexOf('pdf') >= 0) return true
        if (mt.indexOf('word') >= 0) return true
        if (mt.indexOf('excel') >= 0) return true
        if (mt.indexOf('sheet') >= 0) return true
        if (mt.indexOf('csv') >= 0) return true
        if (mt.indexOf('zip') >= 0) return true
        if (mt.indexOf('rar') >= 0) return true
        if (mt.indexOf('7z') >= 0) return true
        if (mt.indexOf('text') >= 0) return true
        return false
      })
    },
    async resolveAttachmentPreviewUrls(list) {
      const base = Array.isArray(list)
        ? list.map((it) => ({
            ...it,
            previewUrl:
              this.normalizePreviewUrl(it && it.previewUrl ? String(it.previewUrl) : '') ||
              this.normalizePreviewUrl(it && it.localPath ? String(it.localPath) : '') ||
              this.normalizePreviewUrl(it && it.cloudPath ? String(it.cloudPath) : '') ||
              this.normalizePreviewUrl(it && it.fileID ? String(it.fileID) : '')
          }))
        : []
      const needResolve = []
      for (let i = 0; i < base.length; i++) {
        const item = base[i] || {}
        if (item.previewUrl) continue
        const fid = item.fileID ? String(item.fileID) : ''
        if (!fid) continue
        if (needResolve.indexOf(fid) >= 0) continue
        needResolve.push(fid)
      }
      if (!needResolve.length || typeof uniCloud === 'undefined' || !uniCloud || typeof uniCloud.getTempFileURL !== 'function') {
        this.attachmentImageUrls = {}
        return base
      }
      try {
        const res = await uniCloud.getTempFileURL({
          fileList: needResolve
        })
        const payload = res && res.result ? res.result : res
        const files = payload && Array.isArray(payload.fileList) ? payload.fileList : []
        if (!files.length) return base
        const urlMap = {}
        for (let i = 0; i < files.length; i++) {
          const it = files[i] || {}
          const fid = it.fileID != null ? String(it.fileID) : ''
          const url =
            it.tempFileURL != null
              ? String(it.tempFileURL)
              : (it.download_url != null ? String(it.download_url) : (it.url != null ? String(it.url) : ''))
          if (fid && url) {
            urlMap[fid] = url
          }
        }
        this.attachmentImageUrls = urlMap
        return base.map((it) => {
          const fid = it && it.fileID ? String(it.fileID) : ''
          if (it.previewUrl) return it
          const url = fid && urlMap[fid] ? String(urlMap[fid]) : ''
          return {
            ...it,
            previewUrl: url
          }
        })
      } catch (e) {
        this.attachmentImageUrls = {}
        return base
      }
    },
    getAttachmentIconText(item) {
      const name = item && item.filename ? String(item.filename).toLowerCase() : ''
      if (!name) return 'FILE'
      if (name.endsWith('.pdf')) return 'PDF'
      if (name.endsWith('.xls') || name.endsWith('.xlsx') || name.endsWith('.csv')) return 'EXCL'
      if (name.endsWith('.zip') || name.endsWith('.rar') || name.endsWith('.7z')) return 'ZIP'
      if (name.endsWith('.doc') || name.endsWith('.docx')) return 'WORD'
      if (name.endsWith('.jpg') || name.endsWith('.jpeg') || name.endsWith('.png') || name.endsWith('.bmp') || name.endsWith('.gif') || name.endsWith('.webp')) return 'IMG'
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
    handleRemoveAttachment(index, bucket) {
      const idx = Number(index)
      const key = bucket === 'registerAttachments' ? 'registerAttachments' : 'attachments'
      const list = Array.isArray(this.form[key]) ? this.form[key].slice(0) : []
      if (isNaN(idx) || idx < 0 || idx >= list.length) return
      list.splice(idx, 1)
      this.form[key] = list
    },
    handleAddRegisterAttachment() {
      this.handleAddAttachment('registerAttachments')
    },
    async handleAddAttachment(targetField) {
      const target = targetField === 'registerAttachments' ? 'registerAttachments' : 'attachments'
      const chooseFromFile = () => {
        if (typeof uni === 'undefined' || !uni || typeof uni.chooseFile !== 'function') return false
        uni.chooseFile({
          count: 9,
          type: 'all',
          success: async (res) => {
            const files = res && res.tempFiles ? res.tempFiles : []
            if (!files.length) return
            await this.uploadPickedFiles(files, target)
          }
        })
        return true
      }
      const chooseFromMessageFile = () => {
        if (typeof uni === 'undefined' || !uni || typeof uni.chooseMessageFile !== 'function') return false
        uni.chooseMessageFile({
          count: 9,
          type: 'file',
          success: async (res) => {
            const files = res && res.tempFiles ? res.tempFiles : []
            if (!files.length) return
            await this.uploadPickedFiles(files, target)
          }
        })
        return true
      }
      const chooseFromImage = () => {
        if (typeof uni === 'undefined' || !uni || typeof uni.chooseImage !== 'function') return false
        uni.chooseImage({
          count: 9,
          sizeType: ['compressed'],
          sourceType: ['camera', 'album'],
          success: async (res) => {
            const paths = res && Array.isArray(res.tempFilePaths) ? res.tempFilePaths : []
            const tempFiles = res && Array.isArray(res.tempFiles) ? res.tempFiles : []
            if (!paths.length) return
            const files = paths.map((p, i) => {
              const path = String(p || '')
              const tf = tempFiles[i] || {}
              return {
                name: this.getNameFromPath(path) || `图片${i + 1}.jpg`,
                path,
                tempFilePath: path,
                type: 'image/*',
                size: Number(tf && tf.size ? tf.size : 0)
              }
            })
            await this.uploadPickedFiles(files, target)
          }
        })
        return true
      }
      const isH5 = typeof window !== 'undefined' && typeof document !== 'undefined'
      if (isH5 && typeof uni !== 'undefined' && uni && typeof uni.showActionSheet === 'function') {
        uni.showActionSheet({
          itemList: ['上传图片', '上传文件'],
          success: (res) => {
            const tapIndex = Number(res && res.tapIndex)
            if (tapIndex === 0) {
              if (!chooseFromImage() && !chooseFromFile() && !chooseFromMessageFile()) {
                uni.showToast({ title: '当前端暂不支持文件选择', icon: 'none' })
              }
              return
            }
            if (!chooseFromFile() && !chooseFromMessageFile() && !chooseFromImage()) {
              uni.showToast({ title: '当前端暂不支持文件选择', icon: 'none' })
            }
          }
        })
        return
      }
      if (chooseFromFile()) return
      if (chooseFromMessageFile()) return
      if (chooseFromImage()) return
      uni.showToast({ title: '当前端暂不支持文件选择', icon: 'none' })
    },
    async uploadPickedFiles(files, targetField) {
      const list = Array.isArray(files) ? files : []
      for (let i = 0; i < list.length; i++) {
        await this.uploadSingleFile(list[i], targetField)
      }
    },
    buildFileMeta(file) {
      const path = file && (file.path || file.tempFilePath || file.filePath) ? String(file.path || file.tempFilePath || file.filePath) : ''
      const nameRaw = file && file.name ? String(file.name) : ''
      const name = nameRaw || this.getNameFromPath(path) || '附件'
      const size = Number(file && file.size ? file.size : 0)
      const type = file && file.type ? String(file.type) : ''
      return {
        raw: file,
        path,
        name,
        size: isNaN(size) ? 0 : size,
        type
      }
    },
    isAllowedAttachment(meta) {
      const name = String(meta && meta.name ? meta.name : '').toLowerCase()
      const type = String(meta && meta.type ? meta.type : '').toLowerCase()
      const isImageType = type.indexOf('image/') === 0 || ['image', 'jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(type)
      if (isImageType) return true
      return /\.(png|jpe?g|bmp|gif|webp|xls|xlsx|csv|doc|docx|pdf)(\?.*)?$/i.test(name)
    },
    arrayBufferToBase64(buffer) {
      if (!buffer) return ''
      let binary = ''
      const bytes = new Uint8Array(buffer)
      const chunk = 0x8000
      for (let i = 0; i < bytes.length; i += chunk) {
        const sub = bytes.subarray(i, i + chunk)
        binary += String.fromCharCode.apply(null, sub)
      }
      return btoa(binary)
    },
    randomSuffix() {
      return Math.random().toString(36).slice(2, 10)
    },
    async uploadSingleFile(file, targetField) {
      const target = targetField === 'registerAttachments' ? 'registerAttachments' : 'attachments'
      const maxSingle = 2 * 1024 * 1024
      const maxTotal = 10 * 1024 * 1024
      const current = Array.isArray(this.form[target]) ? this.form[target].slice(0, 32) : []
      if (current.length >= 32) {
        uni.showToast({ title: '最多上传32个附件', icon: 'none' })
        return
      }
      const meta = this.buildFileMeta(file)
      if (!this.isAllowedAttachment(meta)) {
        uni.showToast({ title: '仅支持图片/Word/PDF/表格', icon: 'none' })
        return
      }
      if (meta.size > maxSingle) {
        uni.showToast({ title: '单个附件不能超过2M', icon: 'none' })
        return
      }
      const currentSize = current.reduce((sum, it) => {
        const s = Number(it && it.size ? it.size : 0)
        return sum + (isNaN(s) ? 0 : s)
      }, 0)
      if (currentSize + Number(meta.size || 0) > maxTotal) {
        uni.showToast({ title: '附件总大小不能超过10M', icon: 'none' })
        return
      }
      try {
        if (typeof uni !== 'undefined' && uni && typeof uni.showLoading === 'function') {
          uni.showLoading({
            title: '正在上传附件...',
            mask: true
          })
        }
        const filePath = meta.path
        const fileName = String(meta.name || '附件')
        const realFile = meta.raw
        let item = null
        const canUseFileReader =
          typeof FileReader !== 'undefined' &&
          typeof btoa === 'function' &&
          realFile &&
          typeof realFile === 'object' &&
          (
            typeof realFile.arrayBuffer === 'function' ||
            typeof realFile.slice === 'function' ||
            Object.prototype.toString.call(realFile) === '[object File]' ||
            Object.prototype.toString.call(realFile) === '[object Blob]'
          )
        if (canUseFileReader) {
          let arrayBuffer = null
          try {
            arrayBuffer = await new Promise((resolve, reject) => {
              const reader = new FileReader()
              reader.onload = (e) => resolve(e.target.result)
              reader.onerror = () => reject(new Error('文件读取失败'))
              reader.readAsArrayBuffer(realFile)
            })
          } catch (e) {
            if (filePath && typeof fetch === 'function') {
              const resp = await fetch(filePath)
              arrayBuffer = await resp.arrayBuffer()
            } else {
              throw e
            }
          }
          const base64 = this.arrayBufferToBase64(arrayBuffer)
          const res = await uniCloud.callFunction({
            name: 'project-info',
            data: {
              action: 'uploadAttachment',
              data: {
                filename: fileName,
                fileBase64: base64
              }
            }
          })
          const rr = res && res.result ? res.result : null
          if (!rr || rr.code !== 200 || !rr.data) {
            const msg = rr && rr.message ? String(rr.message) : '上传失败'
            uni.showToast({ title: msg, icon: 'none' })
            return
          }
          item = {
            filename: rr.data.filename || fileName,
            fileID: rr.data.fileID || '',
            cloudPath: rr.data.cloudPath || '',
            localPath: filePath || '',
            previewUrl: filePath || '',
            size: Number(meta.size || 0),
            type: meta.type || ''
          }
        } else if (filePath && typeof uniCloud !== 'undefined' && uniCloud && typeof uniCloud.uploadFile === 'function') {
          const cloudPath = `relocation/${Date.now()}_${this.randomSuffix()}_${fileName}`
          const upRes = await uniCloud.uploadFile({
            filePath,
            cloudPath
          })
          const fileID =
            upRes && (upRes.fileID || upRes.fileId || upRes.file_id)
              ? String(upRes.fileID || upRes.fileId || upRes.file_id)
              : ''
          if (!fileID) {
            uni.showToast({ title: '上传失败', icon: 'none' })
            return
          }
          item = {
            filename: fileName,
            fileID,
            cloudPath,
            localPath: filePath || '',
            previewUrl: filePath || '',
            size: Number(meta.size || 0),
            type: meta.type || ''
          }
        } else {
          uni.showToast({ title: '当前端暂不支持上传', icon: 'none' })
          return
        }
        if (!item || !item.fileID) {
          uni.showToast({ title: '上传失败', icon: 'none' })
          return
        }
        const next = Array.isArray(this.form[target]) ? this.form[target].slice(0, 32) : []
        next.push(item)
        this.form[target] = next
        uni.showToast({ title: '上传成功', icon: 'success' })
      } catch (e) {
        uni.showToast({ title: '上传失败', icon: 'none' })
      } finally {
        if (typeof uni !== 'undefined' && uni && typeof uni.hideLoading === 'function') {
          uni.hideLoading()
        }
      }
    },
    onRecorderChange(e) {
      const idx = Number((e && e.detail && e.detail.value) || 0)
      if (!isNaN(idx)) {
        this.form.recorderIndex = idx
      }
    },
    getStatusText(status) {
      const map = {
        hazard_reported: '隐患上报',
        internal_review: '内部审核',
        unicom_approval: '联通审批',
        relocation_construction: '迁改施工',
        completion_review: '完工审核',
        archived: '工单归档',
        cancelled: '已取消',
        rejected: '已驳回'
      }
      return map[String(status || '')] || '-'
    },
    formatDateTime(ts) {
      const n = typeof ts === 'number' ? ts : 0
      if (!n) return '-'
      const d = new Date(n)
      if (isNaN(d.getTime())) return '-'
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      const hh = String(d.getHours()).padStart(2, '0')
      const mm = String(d.getMinutes()).padStart(2, '0')
      return `${y}-${m}-${day} ${hh}:${mm}`
    },
    async getAttachmentTempUrlByFileId(fileId) {
      if (!fileId) return ''
      if (typeof uniCloud === 'undefined' || !uniCloud || typeof uniCloud.getTempFileURL !== 'function') return ''
      try {
        const res = await uniCloud.getTempFileURL({ fileList: [fileId] })
        const payload = res && res.result ? res.result : res
        const dataList = payload && Array.isArray(payload.fileList) ? payload.fileList : []
        const first = dataList && dataList.length ? dataList[0] : null
        const u1 = first && first.tempFileURL ? String(first.tempFileURL) : ''
        const u2 = first && first.download_url ? String(first.download_url) : ''
        const u3 = first && first.url ? String(first.url) : ''
        return this.normalizePreviewUrl(u1) || this.normalizePreviewUrl(u2) || this.normalizePreviewUrl(u3)
      } catch (e) {
        return ''
      }
    },
    async resolveAttachmentDownloadUrl(att) {
      const localPath = this.normalizePreviewUrl(att && att.localPath ? String(att.localPath) : '')
      if (localPath) return localPath
      const cloudPath = this.normalizePreviewUrl(att && att.cloudPath ? String(att.cloudPath) : '')
      if (cloudPath) return cloudPath
      const fid = att && att.fileID ? String(att.fileID) : ''
      const map = this.attachmentImageUrls || {}
      const tempUrl = this.normalizePreviewUrl(fid ? map[fid] || '' : '')
      if (tempUrl) return tempUrl
      const directIdUrl = this.normalizePreviewUrl(fid)
      if (directIdUrl) return directIdUrl
      const fetchedUrl = await this.getAttachmentTempUrlByFileId(fid)
      if (fetchedUrl) return fetchedUrl
      return ''
    },
    async handleAttachmentDownload(att) {
      if (!att) return
      const fileId = att && att.fileID ? String(att.fileID) : ''
      const filename = att && att.filename ? String(att.filename) : '附件'
      const url = await this.resolveAttachmentDownloadUrl(att)
      if (!url) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({ title: '获取文件地址失败', icon: 'none' })
        }
        return
      }
      try {
        if (typeof window !== 'undefined' && window && typeof window.open === 'function') {
          window.open(url, '_blank')
          return
        }
      } catch (e) {}
      if (
        typeof uni !== 'undefined' &&
        uni &&
        typeof uni.downloadFile === 'function' &&
        typeof uni.openDocument === 'function'
      ) {
        if (typeof uni.showToast === 'function') {
          uni.showToast({ title: '正在下载附件...', icon: 'none' })
        }
        await new Promise((resolve) => {
          uni.downloadFile({
            url,
            success: (dlRes) => {
              if (dlRes && dlRes.statusCode === 200 && dlRes.tempFilePath) {
                uni.openDocument({
                  filePath: dlRes.tempFilePath,
                  showMenu: true,
                  fileType: this.getOpenDocType(filename),
                  fail: () => {
                    if (typeof uni.showToast === 'function') {
                      uni.showToast({ title: '打开附件失败', icon: 'none' })
                    }
                  },
                  complete: () => resolve(true)
                })
                return
              }
              if (typeof uni.showToast === 'function') {
                uni.showToast({ title: '下载失败', icon: 'none' })
              }
              resolve(false)
            },
            fail: () => {
              if (typeof uni.showToast === 'function') {
                uni.showToast({ title: '下载失败', icon: 'none' })
              }
              resolve(false)
            }
          })
        })
        return
      }
      if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
        uni.showToast({ title: fileId ? '当前端暂不支持下载，请在H5或APP端使用' : '附件不可下载', icon: 'none' })
      }
    },
    getOpenDocType(filename) {
      const name = String(filename || '').toLowerCase()
      if (name.endsWith('.pdf')) return 'pdf'
      if (name.endsWith('.doc') || name.endsWith('.docx')) return 'doc'
      if (name.endsWith('.xls') || name.endsWith('.xlsx') || name.endsWith('.csv')) return 'xls'
      if (name.endsWith('.ppt') || name.endsWith('.pptx')) return 'ppt'
      return ''
    },
    async handleSubmit() {
      const projectName = String(this.form.projectName || '').trim()
      const opinion = String(this.form.opinion || '').trim()
      if (!projectName) {
        uni.showToast({ title: '请填写隐患名称', icon: 'none' })
        return
      }
      if (!opinion) {
        uni.showToast({ title: '请填写审批意见', icon: 'none' })
        return
      }
      const idx = Number(this.form.recorderIndex)
      const receiver = idx >= 0 && idx < this.recorderOptions.length ? this.recorderOptions[idx] : null
      if (!receiver || !receiver.username) {
        uni.showToast({ title: '请选择提交人', icon: 'none' })
        return
      }
      const baseAttachments = this.normalizeAttachments(this.form.attachments).map((it) => ({
        fileID: it.fileID,
        filename: it.filename,
        cloudPath: it.cloudPath,
        size: Number(it.size || 0)
      }))
      const registerAttachments = this.normalizeAttachments(this.form.registerAttachments).map((it) => ({
        fileID: it.fileID,
        filename: it.filename,
        cloudPath: it.cloudPath,
        size: Number(it.size || 0)
      }))
      const map = {}
      const attachments = []
      baseAttachments.concat(this.isRegisterMode ? registerAttachments : []).forEach((it) => {
        const fid = it && it.fileID ? String(it.fileID) : ''
        if (!fid || map[fid]) return
        map[fid] = true
        attachments.push(it)
      })
      try {
        const res = await uniCloud.callFunction({
          name: 'relocation-work-order',
          data: {
            action: 'hazardAudit',
            data: {
              id: this.id,
              mode: this.isRegisterMode ? 'register' : 'submit',
              operatorUsername: this.currentUsername,
              opinion,
              dingTalkApprovalNo: String(this.form.dingTalkApprovalNo || '').trim(),
              nextReceiverUsername: receiver.username,
              nextReceiverName: receiver.label,
              projectName,
              relocationMeta: {
                businessImpact: String(this.form.businessImpact || '').trim(),
                relocationReason: String(this.form.relocationReason || '').trim(),
                mainWorkload: String(this.form.mainWorkload || '').trim()
              },
              attachments
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (!rr || rr.code !== 200) {
          uni.showToast({
            title: rr && rr.message ? String(rr.message) : '提交失败',
            icon: 'none'
          })
          return
        }
        uni.showToast({ title: '提交成功', icon: 'success' })
        setTimeout(() => {
          uni.redirectTo({
            url: '/pages/project/relocation/detail?id=' + encodeURIComponent(this.id)
          })
        }, 500)
      } catch (e) {
        uni.showToast({ title: '提交失败', icon: 'none' })
      }
    },
    handleCancelAction() {
      if (this.isRegisterMode) {
        if (typeof uni !== 'undefined' && uni && typeof uni.navigateBack === 'function') {
          uni.navigateBack()
        }
        return
      }
      this.handleReturn()
    },
    async promptReasonInput(title, placeholderText) {
      if (!(typeof uni !== 'undefined' && uni && typeof uni.showModal === 'function')) {
        return null
      }
      const res = await new Promise((resolve) => {
        uni.showModal({
          title,
          editable: true,
          placeholderText,
          success: (r) => resolve(r),
          fail: () => resolve(null)
        })
      })
      if (!res || !res.confirm) {
        return null
      }
      const text = res.content != null ? String(res.content).trim() : ''
      if (!text) {
        uni.showToast({ title: '请输入原因', icon: 'none' })
        return ''
      }
      return text
    },
    async handleRegisterReject() {
      if (!this.isRegisterMode) return
      const reason = await this.promptReasonInput('驳回工单', '请输入驳回原因，便于上一步修改后重新提交')
      if (reason == null || reason === '') {
        return
      }
      const projectName = String(this.form.projectName || '').trim()
      if (!projectName) {
        uni.showToast({ title: '请填写隐患名称', icon: 'none' })
        return
      }
      const attachments = this.normalizeAttachments(this.form.attachments).map((it) => ({
        fileID: it.fileID,
        filename: it.filename,
        cloudPath: it.cloudPath,
        size: Number(it.size || 0)
      }))
      try {
        const res = await uniCloud.callFunction({
          name: 'relocation-work-order',
          data: {
            action: 'hazardAudit',
            data: {
              id: this.id,
              mode: 'register_return',
              operatorUsername: this.currentUsername,
              opinion: reason,
              dingTalkApprovalNo: String(this.form.dingTalkApprovalNo || '').trim(),
              projectName,
              relocationMeta: {
                businessImpact: String(this.form.businessImpact || '').trim(),
                relocationReason: String(this.form.relocationReason || '').trim(),
                mainWorkload: String(this.form.mainWorkload || '').trim()
              },
              attachments
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (!rr || rr.code !== 200) {
          uni.showToast({
            title: rr && rr.message ? String(rr.message) : '驳回失败',
            icon: 'none'
          })
          return
        }
        uni.showToast({ title: '驳回成功', icon: 'success' })
        setTimeout(() => {
          uni.redirectTo({
            url: '/pages/project/relocation/detail?id=' + encodeURIComponent(this.id)
          })
        }, 500)
      } catch (e) {
        uni.showToast({ title: '驳回失败', icon: 'none' })
      }
    },
    async handleRegisterCancel() {
      if (!this.isRegisterMode) return
      const reason = await this.promptReasonInput('取消工单', '请输入取消原因')
      if (reason == null || reason === '') {
        return
      }
      const baseAttachments = this.normalizeAttachments(this.form.attachments).map((it) => ({
        fileID: it.fileID,
        filename: it.filename,
        cloudPath: it.cloudPath,
        size: Number(it.size || 0)
      }))
      const registerAttachments = this.normalizeAttachments(this.form.registerAttachments).map((it) => ({
        fileID: it.fileID,
        filename: it.filename,
        cloudPath: it.cloudPath,
        size: Number(it.size || 0)
      }))
      const attachmentMap = {}
      const cancelAttachments = []
      baseAttachments.concat(registerAttachments).forEach((it) => {
        const fid = it && it.fileID ? String(it.fileID) : ''
        if (!fid || attachmentMap[fid]) return
        attachmentMap[fid] = true
        cancelAttachments.push(it)
      })
      try {
        const res = await uniCloud.callFunction({
          name: 'relocation-work-order',
          data: {
            action: 'cancelOrderByCreator',
            data: {
              id: this.id,
              operatorUsername: this.currentUsername,
              reason,
              attachments: cancelAttachments
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (!rr || rr.code !== 200) {
          uni.showToast({
            title: rr && rr.message ? String(rr.message) : '取消失败',
            icon: 'none'
          })
          return
        }
        uni.showToast({ title: '工单已取消', icon: 'success' })
        setTimeout(() => {
          uni.redirectTo({
            url: '/pages/project/relocation/detail?id=' + encodeURIComponent(this.id)
          })
        }, 500)
      } catch (e) {
        uni.showToast({ title: '取消失败', icon: 'none' })
      }
    },
    async handleReturn() {
      const projectName = String(this.form.projectName || '').trim()
      const opinion = String(this.form.opinion || '').trim()
      if (!opinion) {
        uni.showToast({ title: '请填写审批意见', icon: 'none' })
        return
      }
      if (!projectName) {
        uni.showToast({ title: '请填写隐患名称', icon: 'none' })
        return
      }
      const attachments = this.normalizeAttachments(this.form.attachments).map((it) => ({
        fileID: it.fileID,
        filename: it.filename,
        cloudPath: it.cloudPath,
        size: Number(it.size || 0)
      }))
      try {
        const res = await uniCloud.callFunction({
          name: 'relocation-work-order',
          data: {
            action: 'hazardAudit',
            data: {
              id: this.id,
              mode: 'return',
              operatorUsername: this.currentUsername,
              opinion,
              projectName,
              relocationMeta: {
                businessImpact: String(this.form.businessImpact || '').trim(),
                relocationReason: String(this.form.relocationReason || '').trim(),
                mainWorkload: String(this.form.mainWorkload || '').trim()
              },
              attachments
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (!rr || rr.code !== 200) {
          uni.showToast({
            title: rr && rr.message ? String(rr.message) : '退回失败',
            icon: 'none'
          })
          return
        }
        uni.showToast({ title: '退回成功', icon: 'success' })
        setTimeout(() => {
          uni.redirectTo({
            url: '/pages/project/relocation/detail?id=' + encodeURIComponent(this.id)
          })
        }, 500)
      } catch (e) {
        uni.showToast({ title: '退回失败', icon: 'none' })
      }
    }
  }
}
</script>

<style>
text {
  user-select: text;
  -webkit-user-select: text;
}
.container {
  background-color: #ffffff;
  padding: 0 20px 20px;
  min-height: 100vh;
  box-sizing: border-box;
}
/* #ifdef H5 */
.container {
  width: 100%;
  max-width: 100%;
  margin: 0 auto;
}
@media screen and (min-width: 768px) {
  .container {
    width: 85vw;
    max-width: 85vw;
  }
}
@media screen and (min-width: 1200px) {
  .container {
    width: 70vw;
    max-width: 70vw;
  }
}
/* #endif */
.system-header {
  background-color: #f8f9fa;
  padding: 12px 0 16px;
  border-bottom: 1px solid #e9ecef;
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
}
.title-underline {
  width: 110px;
  height: 4px;
  background: linear-gradient(90deg, #4e73df, #00b4d8);
  border-radius: 2px;
  margin-top: 4px;
}
.content {
  padding: 16px 0 88px;
}
.loading-text,
.empty-text {
  text-align: center;
  color: #6c757d;
  padding: 24px 0;
}
.card {
  background: #ffffff;
  border: 1px solid #e9ecef;
  border-radius: 10px;
  padding: 14px;
  margin-bottom: 12px;
}
.section-title {
  display: block;
  text-align: center;
  font-size: 16px;
  font-weight: 700;
  color: #2c3e50;
  margin-bottom: 8px;
}
.form-row {
  margin-bottom: 10px;
}
.form-label {
  display: block;
  font-size: 13px;
  color: #6c757d;
  margin-bottom: 5px;
}
.form-input,
.form-textarea,
.picker-wrapper {
  width: 100%;
  border: 1px solid #dee2e6;
  border-radius: 8px;
  box-sizing: border-box;
  font-size: 14px;
  color: #495057;
  background: #fff;
}
.form-input {
  height: 40px;
  line-height: 40px;
  padding: 0 10px;
  caret-color: #2f80ed;
}
.form-textarea {
  min-height: 88px;
  padding: 10px;
}
.hazard-textarea {
  min-height: 30px;
}
.picker-wrapper {
  padding: 10px;
}
.picker-placeholder {
  color: #adb5bd;
}
.info-row {
  display: flex;
  gap: 10px;
  margin-bottom: 8px;
}
.info-row.single {
  display: block;
}
.info-col.half {
  width: 50%;
}
.info-text {
  font-size: 14px;
  color: #495057;
  line-height: 1.6;
}
.attachment-actions {
  margin-bottom: 8px;
}
.attach-btn {
  border-radius: 6px;
  font-size: 12px;
}
.attachment-list {
  display: flex;
  flex-wrap: wrap;
  margin: 0 -4px;
}
.attachment-item {
  width: 25%;
  padding: 8px 4px;
  box-sizing: border-box;
}
.attach-icon {
  width: 36px;
  height: 36px;
  border-radius: 4px;
  border: 1px solid #4a90e2;
  background-color: #f0f6ff;
  color: #4a90e2;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}
.attach-thumb-wrap {
  width: 36px;
  height: 36px;
  margin: 0 auto;
  position: relative;
}
.attach-thumb {
  width: 36px;
  height: 36px;
  border-radius: 4px;
  border: 1px solid #dee2e6;
}
/* #ifdef H5 */
.attach-thumb-wrap {
  width: 100px;
  height: 100px;
}
.attach-thumb {
  width: 100px;
  height: 100px;
}
.attach-icon {
  width: 100px;
  height: 100px;
}
/* #endif */
.attach-icon-text {
  font-size: 10px;
}
.attach-remove-badge {
  position: absolute;
  top: -6px;
  right: -6px;
  width: 16px;
  height: 16px;
  border-radius: 8px;
  background-color: rgba(231, 76, 60, 0.95);
  display: flex;
  align-items: center;
  justify-content: center;
}
.attach-remove-icon {
  font-size: 12px;
  color: #ffffff;
  line-height: 16px;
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
.attachment-empty {
  padding: 4px 0;
}
.bottom-actions {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  background: #fff;
  border-top: 1px solid #e9ecef;
  padding: 10px 20px;
  display: flex;
  gap: 10px;
}
.btn {
  flex: 1;
  border-radius: 8px;
  font-size: 15px;
}
.btn.cancel {
  background: #f1f3f5;
  color: #495057;
}
.btn.submit {
  background: #2f80ed;
  color: #fff;
}
</style>
