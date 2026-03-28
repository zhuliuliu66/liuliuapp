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
          <view class="info-row single">
            <text class="info-text">隐患名称：{{ detail.projectName || '-' }}</text>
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
        </view>

        <view class="section card">
          <text class="section-title">{{ cardTitle }}</text>
          <view class="form-row">
            <text class="form-label">{{ remarkLabel }}</text>
            <textarea class="form-textarea" v-model="form.remark" maxlength="500" auto-height :placeholder="remarkPlaceholder"></textarea>
          </view>

          <view v-for="(cfg, gidx) in finishGroups" :key="cfg.key" class="finish-group">
            <view class="group-header">
              <text class="group-title">{{ cfg.label }}</text>
            </view>
            <view class="attachment-actions">
              <button class="attach-btn" type="default" size="mini" @click="handleAddFinishAttachment(gidx)">上传附件</button>
            </view>
            <view v-if="form.finishAttachments[gidx] && form.finishAttachments[gidx].length" class="attachment-grid">
              <view
                v-for="(att, idx) in form.finishAttachments[gidx]"
                :key="att.fileID || att.cloudPath || idx"
                class="attachment-item"
                @click="handleAttachmentDownload(att)"
              >
                <view v-if="getAttachmentThumb(att)" class="attach-thumb-wrap">
                  <image class="attach-thumb" :src="getAttachmentThumb(att)" mode="aspectFill" @error="handleThumbError(att)"></image>
                  <view class="attach-remove-badge" @click.stop="handleRemoveFinishAttachment(gidx, idx)">
                    <text class="attach-remove-icon">×</text>
                  </view>
                </view>
                <view v-else :class="['attach-icon', getAttachmentIconClass(att)]">
                  <text class="attach-icon-text">{{ getAttachmentIconText(att) }}</text>
                  <view class="attach-remove-badge" @click.stop="handleRemoveFinishAttachment(gidx, idx)">
                    <text class="attach-remove-icon">×</text>
                  </view>
                </view>
              </view>
            </view>
            <view v-else class="empty-text attachment-empty">暂无附件</view>
          </view>

          <view class="form-row">
            <text class="form-label">{{ reviewerLabel }}</text>
            <picker mode="selector" :value="form.archiveIndex >= 0 ? form.archiveIndex : 0" :range="archiveOptions" range-key="label" @change="onArchiveChange">
              <view class="picker-wrapper">
                <text v-if="form.archiveIndex < 0" class="picker-placeholder">{{ reviewerPlaceholder }}</text>
                <text v-else>{{ archiveOptions[form.archiveIndex].label }}</text>
              </view>
            </picker>
          </view>
        </view>
      </view>
    </view>

    <view class="bottom-actions">
      <button class="btn cancel" @click="handleBack">返回</button>
      <button class="btn submit" @click="handleSubmit">提交</button>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      id: '',
      mode: '',
      loading: false,
      detail: null,
      currentUsername: '',
      currentCompany: '',
      currentUserDepartment: '',
      currentUserDepartments: [],
      currentRoles: [],
      archiveOptions: [],
      attachmentImageUrls: {},
      thumbErrorMap: {},
      form: {
        remark: '',
        archiveIndex: -1,
        finishAttachments: [[], [], [], []]
      }
    }
  },
  computed: {
    isDrawingMode() {
      return String(this.mode || '') === 'drawing'
    },
    pageTitle() {
      return this.isDrawingMode ? '上传图纸' : '上传完工资料'
    },
    cardTitle() {
      return this.isDrawingMode ? '图纸资料卡片' : '完工资料卡片'
    },
    remarkLabel() {
      return this.isDrawingMode ? '图纸说明' : '完工说明'
    },
    remarkPlaceholder() {
      return this.isDrawingMode ? '请输入图纸说明' : '请输入完工说明'
    },
    reviewerLabel() {
      return this.isDrawingMode ? '选择图纸审核人员' : '选择归档人员'
    },
    reviewerPlaceholder() {
      return this.isDrawingMode ? '请选择图纸审核人员' : '请选择归档人员'
    },
    finishGroups() {
      if (this.isDrawingMode) {
        return [
          { key: 'finish', label: '竣工图纸', category: 'finish' }
        ]
      }
      return [
        { key: 'construction', label: '施工照片', category: 'construction' },
        { key: 'finish', label: '完工照片', category: 'finish' },
        { key: 'other', label: '其他照片', category: 'other' }
      ]
    },
    canSubmit() {
      if (!this.detail) return false
      const status = String(this.detail.status || '')
      if (this.isDrawingMode) {
        if (status !== 'upload_drawing') return false
      } else if (!(status === 'relocation_construction' || status === 'preparing')) {
        return false
      }
      const roles = Array.isArray(this.currentRoles) ? this.currentRoles : []
      if (roles.includes('developer')) return true
      if (roles.includes('manger')) return true
      if (roles.includes('admin_3')) return true
      if (roles.includes('admin_2')) return true
      const isWorker = roles.includes('worker')
      const isOwner = String(this.detail.workerUsername || '') === String(this.currentUsername || '')
      return isWorker && isOwner
    }
  },
  onLoad(options) {
    if (options && options.id) {
      this.id = String(options.id)
    }
    this.mode = options && options.mode ? String(options.mode) : ''
    if (typeof uni !== 'undefined' && uni && typeof uni.setNavigationBarTitle === 'function') {
      uni.setNavigationBarTitle({ title: this.isDrawingMode ? '上传图纸' : '上传完工资料' })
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
    normalizeRole(role) {
      const r = String(role || '').toLowerCase()
      if (r === 'approver' || r === 'approve') return 'approve'
      if (r === 'manager' || r === 'manger') return 'manger'
      if (r === 'developer' || r === 'develop' || r === 'admin') return 'developer'
      if (r === 'admin_2' || r === 'admin_3') return 'developer'
      if (r === 'achive' || r === 'archive') return 'achive'
      if (r === 'record' || r === 'recorder') return 'recorder'
      if (r === 'worker') return 'worker'
      return r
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
          const roles = []
          if (Array.isArray(cur && cur.roles)) {
            cur.roles.forEach((it) => {
              const nr = this.normalizeRole(it)
              if (nr && !roles.includes(nr)) roles.push(nr)
            })
          }
          if (cur && cur.role != null) {
            const nr = this.normalizeRole(cur.role)
            if (nr && !roles.includes(nr)) roles.push(nr)
          }
          this.currentRoles = roles
        }
      } catch (e) {
        this.currentUsername = ''
        this.currentCompany = ''
        this.currentUserDepartment = ''
        this.currentUserDepartments = []
        this.currentRoles = []
      }
    },
    async loadAll() {
      this.loading = true
      try {
        await Promise.all([this.loadDetail(), this.loadArchivers()])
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
        if (!(rr && rr.code === 200 && rr.data)) {
          this.detail = null
          return
        }
        this.detail = rr.data
        this.thumbErrorMap = {}
        const fi = this.isDrawingMode
          ? (rr.data && rr.data.drawingInfo ? rr.data.drawingInfo : null)
          : (rr.data && rr.data.finishInfo ? rr.data.finishInfo : null)
        this.form.remark = fi && fi.remark != null ? String(fi.remark) : ''
        const groupDefs = Array.isArray(this.finishGroups) ? this.finishGroups : []
        const groups = groupDefs.map(() => [])
        const categoryIndexMap = {}
        groupDefs.forEach((it, idx) => {
          const key = it && it.category != null ? String(it.category).toLowerCase() : ''
          if (key) categoryIndexMap[key] = idx
        })
        const list = fi && Array.isArray(fi.attachments) ? fi.attachments : []
        list.forEach((att) => {
          const item = this.normalizeAttachmentItem(att)
          if (!item) return
          const c = att && att.category != null ? String(att.category).toLowerCase() : ''
          const normalizedCategory =
            c === 'test'
              ? 'construction'
              : (c === 'end' ? 'finish' : c)
          let idx = typeof categoryIndexMap[normalizedCategory] === 'number' ? categoryIndexMap[normalizedCategory] : -1
          if (idx < 0) idx = groups.length > 0 ? groups.length - 1 : 0
          if (idx < 0 || idx >= groups.length) return
          groups[idx].push(item)
        })
        for (let i = 0; i < groups.length; i++) {
          groups[i] = await this.resolveAttachmentPreviewUrls(groups[i])
        }
        this.form.finishAttachments = groups.map((g) => g.slice(0, 32))
      } catch (e) {
        this.detail = null
      }
    },
    async loadArchivers() {
      try {
        const res = await uniCloud.callFunction({
          name: 'users',
          data: {
            action: 'getByRole',
            data: {
              role: 'achive',
              company: this.currentCompany || ''
            }
          }
        })
        const rr = res && res.result ? res.result : null
        const list = rr && rr.code === 200 && Array.isArray(rr.data) ? rr.data : []
        this.archiveOptions = list.filter((it) => {
          const departments = this.normalizeDepartmentList(
            it && it.departments != null ? it.departments : null,
            it && it.department != null ? String(it.department) : ''
          )
          return departments.includes('维护部')
        }).map((it) => {
          const username = it && it.username != null ? String(it.username) : ''
          const name = it && it.name != null ? String(it.name) : ''
          return {
            label: name || username,
            username
          }
        }).filter((it) => !!it.username)
      } catch (e) {
        this.archiveOptions = []
      }
    },
    onArchiveChange(e) {
      const idx = Number((e && e.detail && e.detail.value) || 0)
      if (!isNaN(idx)) this.form.archiveIndex = idx
    },
    normalizeAttachmentItem(att) {
      const fid = att && att.fileID != null ? String(att.fileID) : ''
      if (!fid) return null
      const rawName = att && att.filename != null ? String(att.filename) : ''
      const cloudPath = att && att.cloudPath != null ? String(att.cloudPath) : ''
      const localPath = att && att.localPath != null ? String(att.localPath) : ''
      const filename = rawName || this.getNameFromPath(cloudPath) || this.getNameFromPath(fid) || '附件'
      const typeRaw = att && att.type != null ? String(att.type) : ''
      const type = typeRaw || this.inferAttachmentType({ filename, cloudPath, localPath, type: typeRaw })
      const size = Number(att && att.size ? att.size : 0)
      return {
        fileID: fid,
        filename,
        cloudPath,
        localPath,
        previewUrl: '',
        type,
        size: isNaN(size) ? 0 : size
      }
    },
    getNameFromPath(path) {
      const p = String(path || '')
      if (!p) return ''
      const seg = p.split(/[\\/]/)
      return seg.length ? String(seg[seg.length - 1] || '') : ''
    },
    normalizePreviewUrl(value) {
      const src = String(value || '')
      if (!src) return ''
      const s = src.toLowerCase()
      if (s.indexOf('http://') === 0 || s.indexOf('https://') === 0) return src
      if (s.indexOf('data:image/') === 0) return src
      if (s.indexOf('blob:') === 0) return src
      if (s.indexOf('file://') === 0) return src
      if (s.indexOf('wxfile://') === 0) return src
      if (s.indexOf('unifile://') === 0) return src
      if (s.indexOf('/') === 0) return src
      return ''
    },
    inferAttachmentType(item) {
      const type = item && item.type ? String(item.type).toLowerCase() : ''
      if (type) return type
      const name = item && item.filename ? String(item.filename).toLowerCase() : ''
      const cloudPath = item && item.cloudPath ? String(item.cloudPath).toLowerCase() : ''
      const localPath = item && item.localPath ? String(item.localPath).toLowerCase() : ''
      const previewUrl = item && item.previewUrl ? String(item.previewUrl).toLowerCase() : ''
      const candidates = [name, cloudPath, localPath, previewUrl]
      for (let i = 0; i < candidates.length; i++) {
        const source = candidates[i] || ''
        if (!source) continue
        if (/\.(png|jpe?g|bmp|gif|webp|heic|heif)(\?.*)?(#.*)?$/.test(source)) return 'image/*'
        if (source.indexOf('image') >= 0) return 'image/*'
      }
      return ''
    },
    isImageAttachment(item) {
      if (!item) return false
      const name = item && item.filename ? String(item.filename).toLowerCase() : ''
      const type = item && item.type ? String(item.type).toLowerCase() : ''
      if (type.indexOf('image/') === 0 || type === 'image') return true
      return /\.(png|jpe?g|bmp|gif|webp)(\?.*)?$/i.test(name)
    },
    isKnownDocAttachment(item) {
      const name = item && item.filename ? String(item.filename).toLowerCase() : ''
      return /\.(pdf|doc|docx|xls|xlsx|csv|zip|rar|7z|txt)(\?.*)?$/.test(name)
    },
    getAttachmentPreviewUrl(item) {
      const previewUrl = this.normalizePreviewUrl(item && item.previewUrl ? String(item.previewUrl) : '')
      if (previewUrl) return previewUrl
      const localPath = this.normalizePreviewUrl(item && item.localPath ? String(item.localPath) : '')
      if (localPath) return localPath
      const cloudPath = this.normalizePreviewUrl(item && item.cloudPath ? String(item.cloudPath) : '')
      if (cloudPath) return cloudPath
      const fid = item && item.fileID ? String(item.fileID) : ''
      const map = this.attachmentImageUrls || {}
      const mapped = this.normalizePreviewUrl(fid ? map[fid] || '' : '')
      if (mapped) return mapped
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
    async resolveAttachmentPreviewUrls(list) {
      const base = Array.isArray(list)
        ? list.map((it) => ({
            ...it,
            previewUrl:
              this.normalizePreviewUrl(it && it.previewUrl ? String(it.previewUrl) : '') ||
              this.normalizePreviewUrl(it && it.localPath ? String(it.localPath) : '') ||
              this.normalizePreviewUrl(it && it.cloudPath ? String(it.cloudPath) : '')
          }))
        : []
      const fileIds = []
      base.forEach((it) => {
        if (it && it.previewUrl) return
        const fid = it && it.fileID ? String(it.fileID) : ''
        if (!fid) return
        if (fileIds.includes(fid)) return
        fileIds.push(fid)
      })
      if (!fileIds.length || typeof uniCloud === 'undefined' || !uniCloud || typeof uniCloud.getTempFileURL !== 'function') return base
      try {
        const res = await uniCloud.getTempFileURL({ fileList: fileIds })
        const payload = res && res.result ? res.result : res
        const files = payload && Array.isArray(payload.fileList) ? payload.fileList : []
        const map = {}
        files.forEach((it, index) => {
          const fid = it && it.fileID ? String(it.fileID) : fileIds[index] || ''
          const url =
            it && it.tempFileURL != null
              ? String(it.tempFileURL)
              : (it && it.download_url != null ? String(it.download_url) : (it && it.url != null ? String(it.url) : ''))
          if (fid && url) map[fid] = url
        })
        this.attachmentImageUrls = Object.assign({}, this.attachmentImageUrls || {}, map)
        return base.map((it) => {
          if (!it || it.previewUrl) return it
          const fid = it.fileID ? String(it.fileID) : ''
          const previewUrl = fid && map[fid] ? String(map[fid]) : ''
          return {
            ...it,
            previewUrl
          }
        })
      } catch (e) {
        return base
      }
    },
    handleRemoveFinishAttachment(groupIndex, itemIndex) {
      const gidx = Number(groupIndex)
      const iidx = Number(itemIndex)
      const fallbackLength = Math.max((this.finishGroups || []).length, 1)
      const fallback = Array.from({ length: fallbackLength }, () => [])
      const groups = Array.isArray(this.form.finishAttachments) ? this.form.finishAttachments.map((g) => (Array.isArray(g) ? g.slice(0) : [])) : fallback
      if (isNaN(gidx) || gidx < 0 || gidx >= groups.length) return
      const list = groups[gidx] || []
      if (isNaN(iidx) || iidx < 0 || iidx >= list.length) return
      list.splice(iidx, 1)
      groups[gidx] = list
      this.form.finishAttachments = groups
    },
    async handleAddFinishAttachment(groupIndex) {
      const gidx = Number(groupIndex)
      const maxIndex = Math.max((this.finishGroups || []).length - 1, 0)
      if (isNaN(gidx) || gidx < 0 || gidx > maxIndex) return
      const chooseFromFile = () => {
        if (typeof uni === 'undefined' || !uni || typeof uni.chooseFile !== 'function') return false
        uni.chooseFile({
          count: 9,
          type: 'all',
          success: async (res) => {
            const files = res && res.tempFiles ? res.tempFiles : []
            await this.uploadPickedFiles(files, gidx)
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
            await this.uploadPickedFiles(files, gidx)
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
            const files = paths.map((path, i) => {
              const p = String(path || '')
              const tf = tempFiles[i] || {}
              return {
                name: this.getNameFromPath(p) || `图片${i + 1}.jpg`,
                path: p,
                tempFilePath: p,
                type: 'image/*',
                size: Number(tf && tf.size ? tf.size : 0)
              }
            })
            await this.uploadPickedFiles(files, gidx)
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
    async uploadPickedFiles(files, groupIndex) {
      const list = Array.isArray(files) ? files : []
      for (let i = 0; i < list.length; i++) {
        await this.uploadSingleFile(list[i], groupIndex)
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
    async uploadSingleFile(file, groupIndex) {
      const gidx = Number(groupIndex)
      const maxIndex = Math.max((this.finishGroups || []).length - 1, 0)
      if (isNaN(gidx) || gidx < 0 || gidx > maxIndex) return
      const fallbackLength = Math.max((this.finishGroups || []).length, 1)
      const fallback = Array.from({ length: fallbackLength }, () => [])
      const groups = Array.isArray(this.form.finishAttachments) ? this.form.finishAttachments.map((g) => (Array.isArray(g) ? g.slice(0) : [])) : fallback
      const current = groups[gidx] || []
      if (current.length >= 32) {
        uni.showToast({ title: '单组最多上传32个附件', icon: 'none' })
        return
      }
      const meta = this.buildFileMeta(file)
      if (!this.isAllowedAttachment(meta)) {
        uni.showToast({ title: '仅支持图片/Word/PDF/表格', icon: 'none' })
        return
      }
      if (meta.size > 2 * 1024 * 1024) {
        uni.showToast({ title: '单个附件不能超过2M', icon: 'none' })
        return
      }
      const allSize = groups.flat().reduce((sum, it) => {
        const s = Number(it && it.size ? it.size : 0)
        return sum + (isNaN(s) ? 0 : s)
      }, 0)
      if (allSize + Number(meta.size || 0) > 10 * 1024 * 1024) {
        uni.showToast({ title: '附件总大小不能超过10M', icon: 'none' })
        return
      }
      try {
        if (typeof uni !== 'undefined' && uni && typeof uni.showLoading === 'function') {
          uni.showLoading({ title: '正在上传附件...', mask: true })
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
            uni.showToast({ title: rr && rr.message ? String(rr.message) : '上传失败', icon: 'none' })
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
          const cloudPath = `${this.isDrawingMode ? 'relocation/upload-drawing' : 'relocation/finish'}/${Date.now()}_${this.randomSuffix()}_${fileName}`
          const upRes = await uniCloud.uploadFile({ filePath, cloudPath })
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
        const tmpUrl = await this.getAttachmentTempUrlByFileId(item.fileID)
        if (tmpUrl) {
          item.previewUrl = tmpUrl
          this.attachmentImageUrls = Object.assign({}, this.attachmentImageUrls || {}, {
            [item.fileID]: tmpUrl
          })
        }
        current.push(item)
        groups[gidx] = current
        this.form.finishAttachments = groups
        uni.showToast({ title: '上传成功', icon: 'success' })
      } catch (e) {
        uni.showToast({ title: '上传失败', icon: 'none' })
      } finally {
        if (typeof uni !== 'undefined' && uni && typeof uni.hideLoading === 'function') {
          uni.hideLoading()
        }
      }
    },
    async getAttachmentTempUrlByFileId(fileId) {
      if (!fileId) return ''
      if (typeof uniCloud === 'undefined' || !uniCloud || typeof uniCloud.getTempFileURL !== 'function') return ''
      try {
        const res = await uniCloud.getTempFileURL({ fileList: [fileId] })
        const payload = res && res.result ? res.result : res
        const list = payload && Array.isArray(payload.fileList) ? payload.fileList : []
        const first = list && list.length ? list[0] : null
        const u1 = first && first.tempFileURL ? String(first.tempFileURL) : ''
        const u2 = first && first.download_url ? String(first.download_url) : ''
        const u3 = first && first.url ? String(first.url) : ''
        return this.normalizePreviewUrl(u1) || this.normalizePreviewUrl(u2) || this.normalizePreviewUrl(u3)
      } catch (e) {
        return ''
      }
    },
    async resolveAttachmentDownloadUrl(att) {
      const u1 = this.normalizePreviewUrl(att && att.previewUrl ? String(att.previewUrl) : '')
      if (u1) return u1
      const u2 = this.normalizePreviewUrl(att && att.localPath ? String(att.localPath) : '')
      if (u2) return u2
      const u3 = this.normalizePreviewUrl(att && att.cloudPath ? String(att.cloudPath) : '')
      if (u3) return u3
      const fid = att && att.fileID ? String(att.fileID) : ''
      const mapped = this.attachmentImageUrls && this.attachmentImageUrls[fid] ? this.normalizePreviewUrl(this.attachmentImageUrls[fid]) : ''
      if (mapped) return mapped
      return await this.getAttachmentTempUrlByFileId(fid)
    },
    getOpenDocType(filename) {
      const name = String(filename || '').toLowerCase()
      if (name.endsWith('.pdf')) return 'pdf'
      if (name.endsWith('.doc') || name.endsWith('.docx')) return 'doc'
      if (name.endsWith('.xls') || name.endsWith('.xlsx') || name.endsWith('.csv')) return 'xls'
      if (name.endsWith('.ppt') || name.endsWith('.pptx')) return 'ppt'
      return ''
    },
    async handleAttachmentDownload(att) {
      if (!att) return
      const url = await this.resolveAttachmentDownloadUrl(att)
      const filename = att && att.filename ? String(att.filename) : '附件'
      if (!url) {
        uni.showToast({ title: '获取文件地址失败', icon: 'none' })
        return
      }
      try {
        if (typeof window !== 'undefined' && window && typeof window.open === 'function') {
          window.open(url, '_blank')
          return
        }
      } catch (e) {}
      if (typeof uni !== 'undefined' && uni && typeof uni.downloadFile === 'function' && typeof uni.openDocument === 'function') {
        await new Promise((resolve) => {
          uni.downloadFile({
            url,
            success: (dlRes) => {
              if (dlRes && dlRes.statusCode === 200 && dlRes.tempFilePath) {
                uni.openDocument({
                  filePath: dlRes.tempFilePath,
                  showMenu: true,
                  fileType: this.getOpenDocType(filename),
                  complete: () => resolve(true)
                })
                return
              }
              resolve(false)
            },
            fail: () => resolve(false)
          })
        })
      }
    },
    collectSubmitAttachments() {
      const groups = Array.isArray(this.form.finishAttachments) ? this.form.finishAttachments : []
      const categories = (this.finishGroups || []).map((it) => String((it && it.category) || 'other'))
      const list = []
      const seen = {}
      for (let i = 0; i < categories.length; i++) {
        const arr = Array.isArray(groups[i]) ? groups[i] : []
        for (let j = 0; j < arr.length; j++) {
          const it = arr[j] || {}
          const fid = it && it.fileID ? String(it.fileID) : ''
          if (!fid || seen[fid]) continue
          seen[fid] = true
          const filename =
            it && it.filename
              ? String(it.filename)
              : this.getNameFromPath(it && it.cloudPath ? String(it.cloudPath) : '') || this.getNameFromPath(fid) || '附件'
          const cloudPath = it && it.cloudPath ? String(it.cloudPath) : ''
          const type = this.inferAttachmentType({
            filename,
            cloudPath,
            localPath: it && it.localPath ? String(it.localPath) : '',
            previewUrl: it && it.previewUrl ? String(it.previewUrl) : '',
            type: it && it.type ? String(it.type) : ''
          })
          list.push({
            fileID: fid,
            filename,
            cloudPath,
            size: Number(it && it.size ? it.size : 0),
            type,
            category: categories[i] || 'other'
          })
        }
      }
      return list
    },
    async handleSubmit() {
      if (!this.canSubmit) {
        uni.showToast({ title: this.isDrawingMode ? '当前状态不可提交图纸资料' : '当前状态不可提交完工资料', icon: 'none' })
        return
      }
      const idx = Number(this.form.archiveIndex)
      const receiver = idx >= 0 && idx < this.archiveOptions.length ? this.archiveOptions[idx] : null
      if (!receiver || !receiver.username) {
        uni.showToast({ title: this.isDrawingMode ? '请选择图纸审核人员' : '请选择归档人员', icon: 'none' })
        return
      }
      const attachments = this.collectSubmitAttachments()
      if (!attachments.length) {
        uni.showToast({ title: this.isDrawingMode ? '请至少上传一个图纸附件' : '请至少上传一个完工附件', icon: 'none' })
        return
      }
      try {
        const action = this.isDrawingMode ? 'submitDrawing' : 'submitFinish'
        const submitData = this.isDrawingMode
          ? {
              id: this.id,
              operatorUsername: this.currentUsername,
              remark: String(this.form.remark || '').trim(),
              attachments,
              reviewerUsername: receiver.username,
              reviewerName: receiver.label
            }
          : {
              id: this.id,
              operatorUsername: this.currentUsername,
              remark: String(this.form.remark || '').trim(),
              attachments,
              archiveUsername: receiver.username,
              archiveName: receiver.label
            }
        const res = await uniCloud.callFunction({
          name: 'relocation-work-order',
          data: {
            action,
            data: submitData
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
        uni.showToast({ title: this.isDrawingMode ? '图纸资料提交成功' : '完工资料提交成功', icon: 'success' })
        setTimeout(() => {
          uni.redirectTo({
            url: '/pages/project/relocation/detail?id=' + encodeURIComponent(this.id)
          })
        }, 500)
      } catch (e) {
        uni.showToast({ title: '提交失败', icon: 'none' })
      }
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
    handleBack() {
      if (typeof uni !== 'undefined' && uni) {
        if (typeof uni.navigateBack === 'function') {
          uni.navigateBack({
            fail: () => {
              if (typeof uni.redirectTo === 'function') {
                uni.redirectTo({ url: '/pages/project/relocation/detail?id=' + encodeURIComponent(this.id) })
              }
            }
          })
        } else if (typeof uni.redirectTo === 'function') {
          uni.redirectTo({ url: '/pages/project/relocation/detail?id=' + encodeURIComponent(this.id) })
        }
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
.form-textarea,
.picker-wrapper {
  width: 100%;
  border: 1px solid #dee2e6;
  border-radius: 8px;
  padding: 10px;
  box-sizing: border-box;
  font-size: 14px;
  color: #495057;
  background: #fff;
}
.picker-placeholder {
  color: #adb5bd;
}
.info-row {
  display: flex;
  gap: 10px;
  margin-bottom: 2px;
}
.info-row.single {
  display: block;
}
.info-col.half {
  width: 50%;
}
.info-text {
  font-size: 12px;
  color: #495057;
  line-height: 1.6;
}
.finish-group {
  border: 1px solid #edf2f7;
  border-radius: 8px;
  padding: 10px;
  margin-bottom: 10px;
  background: #fafcff;
}
.group-title {
  font-size: 14px;
  font-weight: 700;
  color: #2c3e50;
}
.attachment-actions {
  margin: 8px 0;
}
.attach-btn {
  border-radius: 6px;
  border: 1px solid #b8c6db;
  color: #2f80ed;
}
.attachment-grid {
  display: flex;
  flex-wrap: wrap;
  margin: 0 -4px;
}
.attachment-item {
  width: 25%;
  padding: 8px 4px;
  box-sizing: border-box;
}
.attach-thumb-wrap {
  width: 100%;
  padding-top: 75%;
  height: 0;
  border-radius: 4px;
  overflow: hidden;
  position: relative;
}
.attach-thumb {
  width: 100%;
  height: 100%;
  position: absolute;
  left: 0;
  top: 0;
}
/* #ifdef H5 */
.attach-thumb-wrap {
  width: 100px;
  height: 100px;
  padding-top: 0;
}
.attach-icon {
  width: 100px;
  height: 100px;
  padding-top: 0;
}
/* #endif */
.attach-icon {
  width: 100%;
  padding-top: 75%;
  height: 0;
  border-radius: 4px;
  border: 1px solid #4a90e2;
  background-color: #f0f6ff;
  color: #4a90e2;
  margin: 0 0 4px;
  position: relative;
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
.attach-icon-text {
  font-size: 10px;
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}
.attach-remove-badge {
  position: absolute;
  top: -6px;
  right: -6px;
  width: 18px;
  height: 18px;
  border-radius: 9px;
  background: #ff4d4f;
  display: flex;
  align-items: center;
  justify-content: center;
}
.attach-remove-icon {
  color: #fff;
  line-height: 1;
  font-size: 12px;
}
.attachment-empty {
  padding: 8px 0;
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
