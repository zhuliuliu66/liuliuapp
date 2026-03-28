<template>
  <view class="container">
    <view class="system-header">
      <view class="title-container">
        <text class="system-title">创建迁改工单</text>
        <view class="title-underline"></view>
      </view>
    </view>

    <view class="form-container">
      <view class="form-row single">
        <text class="form-label">隐患名称</text>
        <input
          class="form-input"
          v-model="form.projectName"
          placeholder="请输入隐患名称"
        />
      </view>

      <view class="form-row">
        <view class="form-item half">
          <text class="form-label">隐患类别</text>
          <picker
            mode="selector"
            :value="form.projectTypeIndex >= 0 ? form.projectTypeIndex : 0"
            :range="projectTypeOptions"
            @change="onProjectTypeChange"
          >
            <view class="picker-wrapper">
              <view class="picker-display">
                <text
                  v-if="form.projectTypeIndex < 0"
                  class="picker-placeholder"
                >请选择</text>
                <text v-else>
                  {{ projectTypeOptions[form.projectTypeIndex] }}
                </text>
              </view>
              <view class="picker-arrow"></view>
            </view>
          </picker>
        </view>
        <view class="form-item half">
          <text class="form-label">隐患区域</text>
          <picker
            mode="selector"
            :value="form.workAreaIndex >= 0 ? form.workAreaIndex : 0"
            :range="workAreaOptions"
            @change="onWorkAreaChange"
          >
            <view class="picker-wrapper">
              <view class="picker-display">
                <text
                  v-if="form.workAreaIndex < 0"
                  class="picker-placeholder"
                >请选择</text>
                <text v-else>
                  {{ workAreaOptions[form.workAreaIndex] }}
                </text>
              </view>
              <view class="picker-arrow"></view>
            </view>
          </picker>
        </view>
      </view>

      <view class="form-row">
        <view class="form-item half">
          <text class="form-label">审核人员</text>
          <picker
            mode="selector"
            :value="form.workerIndex >= 0 ? form.workerIndex : 0"
            :range="workerOptions"
            range-key="label"
            @change="onWorkerChange"
          >
            <view class="picker-wrapper">
              <view class="picker-display">
                <text
                  v-if="form.workerIndex < 0"
                  class="picker-placeholder"
                >请选择</text>
                <text v-else>
                  {{ workerOptions[form.workerIndex].label }}
                </text>
              </view>
              <view class="picker-arrow"></view>
            </view>
          </picker>
        </view>
        <view class="form-item half"></view>
      </view>

      <view class="form-row single">
        <text class="form-label">涉及业务</text>
        <textarea
          class="form-textarea"
          v-model="form.businessImpact"
          placeholder="请输入涉及业务（限300字）"
          :maxlength="300"
          auto-height
        />
      </view>

      <view class="form-row single">
        <text class="form-label">迁改原因</text>
        <textarea
          class="form-textarea"
          v-model="form.relocationReason"
          placeholder="请输入迁改原因（限300字）"
          :maxlength="300"
          auto-height
        />
      </view>

      <view class="form-row single">
        <text class="form-label">主要工程量</text>
        <textarea
          class="form-textarea"
          v-model="form.mainWorkload"
          placeholder="请输入主要工程量（限300字）"
          :maxlength="300"
          auto-height
        />
      </view>

      <view class="form-row single">
        <view class="form-label-row">
          <text class="form-label">附件：</text>
          <button class="attachment-btn upload" @click="handleUploadAttachment">
            上传附件
          </button>
          <text class="attachment-rule">隐患照片不少于四张</text>
        </view>
        <view class="attachment-box">
          <block v-if="selectedProjectAttachments && selectedProjectAttachments.length">
            <text class="attachment-text">
              已选择 {{ selectedProjectAttachments.length }} 个附件
            </text>
            <view class="attachment-list">
              <view
                v-for="(att, idx) in selectedProjectAttachments"
                :key="att.fileID || idx"
                class="attachment-item"
              >
                <view v-if="getAttachmentThumb(att)" class="attach-thumb-wrapper">
                  <image class="attach-thumb" :src="getAttachmentThumb(att)" mode="aspectFill" />
                  <view class="attach-remove-badge" @click.stop="handleRemoveSelectedAttachment(idx)">
                    <text class="attach-remove-icon">×</text>
                  </view>
                </view>
                <view v-else :class="['attach-icon', getAttachmentIconClass(att)]">
                  <text class="attach-icon-text">{{ getAttachmentIconText(att) }}</text>
                  <view class="attach-remove-badge" @click.stop="handleRemoveSelectedAttachment(idx)">
                    <text class="attach-remove-icon">×</text>
                  </view>
                </view>
                <text v-if="!isImageAttachment(att)" class="attachment-name">
                  {{ formatAttachmentName(att, idx) }}
                </text>
              </view>
            </view>
          </block>
          <block v-else>
            <text class="attachment-text">当前暂无附件</text>
          </block>
        </view>
      </view>
    </view>

    <view class="bottom-actions">
      <button class="btn cancel" @click="handleCancel">取消</button>
      <button class="btn submit" @click="handleSubmit">提交</button>
    </view>

    <bottom-nav />
  </view>
</template>

<script>
import BottomNav from '../../../components/bottom-nav.vue'

export default {
  components: { BottomNav },
  data() {
    return {
      form: {
        projectName: '',
        projectInfoId: '',
        projectTypeIndex: -1,
        workAreaIndex: -1,
        businessImpact: '',
        relocationReason: '',
        mainWorkload: '',
        workerIndex: -1
      },
      projectSearchResults: [],
      projectSearchPage: 1,
      projectSearchPageSize: 20,
      projectSearchHasMore: false,
      projectSearchLoading: false,
      projectSearchKeyword: '',
      selectedProjectAttachments: [],
      projectSearchTimer: null,
      currentUserDepartment: '',
      currentUserDepartments: [],
      projectTypeOptions: ['本地', '共性', '汇聚', '干线'],
      workAreaOptions: ['市区', '铜山', '贾汪', '丰县', '沛县', '邳州', '睢宁'],
      workerOptions: []
    }
  },
  onLoad() {
    this.initDepartmentGuard()
    if (!this.isEngineeringDepartment()) {
      this.handleDepartmentDenied()
      return
    }
    this.initAuditors()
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
    initDepartmentGuard() {
      try {
        if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
          const raw = uni.getStorageSync('current_user')
          const cur = raw != null ? raw : {}
          const department = cur && cur.department ? String(cur.department) : ''
          const departments = this.normalizeDepartmentList(
            cur && cur.departments ? cur.departments : null,
            department
          )
          this.currentUserDepartment = department
          this.currentUserDepartments = departments
        }
      } catch (e) {}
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
    async onProjectKeywordConfirm() {
      const kw = String(this.form.projectName || '').trim()
      await this.searchProjectsByKeyword(kw)
    },
    onProjectKeywordInput(e) {
      const value = e && e.detail && e.detail.value != null ? String(e.detail.value) : ''
      this.form.projectName = value
      this.form.projectInfoId = ''
      if (this.projectSearchTimer) {
        clearTimeout(this.projectSearchTimer)
        this.projectSearchTimer = null
      }
      const kw = value.trim()
      this.projectSearchTimer = setTimeout(() => {
        this.searchProjectsByKeyword(kw)
      }, 300)
    },
    async searchProjectsByKeyword(kw, append) {
      const keyword = String(kw || '').trim()
      if (!keyword || keyword.length < 2) {
        this.projectSearchResults = []
        this.selectedProjectAttachments = []
        this.projectSearchPage = 1
        this.projectSearchHasMore = false
        this.projectSearchKeyword = ''
        return
      }
      if (this.projectSearchLoading) {
        return
      }
      try {
        const isAppend = !!append
        if (!isAppend) {
          this.projectSearchPage = 1
          this.projectSearchHasMore = false
          this.projectSearchResults = []
        }
        this.projectSearchLoading = true
        this.projectSearchKeyword = keyword
        const pageSize = this.projectSearchPageSize
        const page = isAppend ? this.projectSearchPage + 1 : 1
        let company = ''
        try {
          if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
            const raw = uni.getStorageSync('current_user')
            const cur = raw != null ? raw : {}
            company = cur && cur.company ? String(cur.company) : ''
          }
        } catch (e) {}
        const res = await uniCloud.callFunction({
          name: 'project-info',
          data: {
            action: 'search',
            data: {
              keyword,
              company,
              limit: pageSize,
              page
            }
          }
        })
        const result = res && res.result ? res.result : {}
        if (result.code === 200 && Array.isArray(result.data)) {
          const list = result.data
          const next = isAppend ? this.projectSearchResults.concat(list) : list
          this.projectSearchResults = next
          this.projectSearchPage = page
          const hasMore =
            typeof result.hasMore !== 'undefined'
              ? !!result.hasMore
              : list.length >= pageSize
          this.projectSearchHasMore = hasMore
        } else {
          this.projectSearchResults = []
          this.projectSearchPage = 1
          this.projectSearchHasMore = false
        }
      } catch (e) {
        this.projectSearchResults = []
        this.projectSearchPage = 1
        this.projectSearchHasMore = false
      } finally {
        this.projectSearchLoading = false
      }
    },
    handleProjectMatchScrollToLower() {
      if (!this.projectSearchHasMore || this.projectSearchLoading) {
        return
      }
      const kw = String(this.projectSearchKeyword || '').trim()
      if (!kw) {
        return
      }
      this.searchProjectsByKeyword(kw, true)
    },
    async handleUploadAttachment() {
      const that = this
      const maxSingleSize = 2 * 1024 * 1024
      const maxTotalSize = 10 * 1024 * 1024
      const randomSuffix = () => Math.floor(Math.random() * 100000)
      const getNameFromPath = (path) => {
        const p = String(path || '')
        if (!p) return ''
        const arr = p.split(/[\\/]/)
        return arr.length ? arr[arr.length - 1] : ''
      }
      const inferExtensionByType = (mimeType) => {
        const mt = String(mimeType || '').toLowerCase()
        if (mt === 'jpg' || mt === 'jpeg') return '.jpg'
        if (mt === 'png') return '.png'
        if (mt === 'gif') return '.gif'
        if (mt === 'webp') return '.webp'
        if (mt === 'bmp') return '.bmp'
        if (mt === 'image') return '.jpg'
        if (mt === 'image/jpeg' || mt === 'image/jpg') return '.jpg'
        if (mt === 'image/png') return '.png'
        if (mt === 'image/gif') return '.gif'
        if (mt === 'image/webp') return '.webp'
        if (mt === 'image/bmp') return '.bmp'
        if (mt === 'application/pdf') return '.pdf'
        if (mt.indexOf('word') >= 0) return '.docx'
        if (mt.indexOf('excel') >= 0 || mt.indexOf('sheet') >= 0) return '.xlsx'
        if (mt.indexOf('csv') >= 0) return '.csv'
        return ''
      }
      const buildFileMeta = (file, index) => {
        const realFile = file && file.file ? file.file : file
        const filePath =
          file && file.path
            ? String(file.path)
            : file && file.tempFilePath
            ? String(file.tempFilePath)
            : ''
        const fileType =
          file && file.type
            ? String(file.type)
            : realFile && realFile.type
            ? String(realFile.type)
            : file && file.fileType
            ? String(file.fileType)
            : file && file.mimeType
            ? String(file.mimeType)
            : ''
        let fileName = file && file.name ? String(file.name) : getNameFromPath(filePath)
        if (!fileName) {
          const ext = inferExtensionByType(fileType)
          fileName = `附件_${Date.now()}_${index + 1}${ext || ''}`
        } else if (fileName.lastIndexOf('.') < 0) {
          const ext = inferExtensionByType(fileType)
          if (ext) fileName += ext
        }
        return {
          path: filePath,
          name: fileName,
          type: fileType,
          size: Number(file && file.size ? file.size : 0),
          raw: realFile
        }
      }
      const arrayBufferToBase64 = (arrayBuffer) => {
        const bytes = new Uint8Array(arrayBuffer || new ArrayBuffer(0))
        const chunkSize = 0x8000
        let binary = ''
        for (let i = 0; i < bytes.length; i += chunkSize) {
          const chunk = bytes.subarray(i, i + chunkSize)
          binary += String.fromCharCode.apply(null, chunk)
        }
        return btoa(binary)
      }
      function validateFile(meta) {
        if (!meta || !meta.name) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '请选择文件',
              icon: 'none'
            })
          }
          return false
        }
        const lower = String(meta.name).toLowerCase()
        const mime = String(meta.type || '').toLowerCase()
        const size = Number(meta.size || 0)
        const ok =
          lower.endsWith('.png') ||
          lower.endsWith('.jpg') ||
          lower.endsWith('.jpeg') ||
          lower.endsWith('.bmp') ||
          lower.endsWith('.gif') ||
          lower.endsWith('.webp') ||
          lower.endsWith('.xls') ||
          lower.endsWith('.xlsx') ||
          lower.endsWith('.csv') ||
          lower.endsWith('.doc') ||
          lower.endsWith('.docx') ||
          lower.endsWith('.pdf') ||
          mime.indexOf('image/') === 0 ||
          mime === 'image' ||
          mime === 'jpg' ||
          mime === 'jpeg' ||
          mime === 'png' ||
          mime === 'gif' ||
          mime === 'bmp' ||
          mime === 'webp'
        if (!ok) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '仅支持图片/Word/PDF/表格',
              icon: 'none'
            })
          }
          return false
        }
        if (size > maxSingleSize) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '单个附件不能超过2M',
              icon: 'none'
            })
          }
          return false
        }
        return true
      }
      async function uploadFile(file) {
        const meta = buildFileMeta(file, 0)
        if (!validateFile(meta)) return
        const list = Array.isArray(that.selectedProjectAttachments)
          ? that.selectedProjectAttachments.slice(0, 32)
          : []
        const currentSize = list.reduce((sum, it) => {
          const size = Number(it && it.size ? it.size : 0)
          return sum + (isNaN(size) ? 0 : size)
        }, 0)
        const nextTotalSize = currentSize + Number(meta.size || 0)
        if (nextTotalSize > maxTotalSize) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '附件总大小不能超过10M',
              icon: 'none'
            })
          }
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
                reader.onload = e => resolve(e.target.result)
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
            const base64 = arrayBufferToBase64(arrayBuffer)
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
              if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
                uni.showToast({
                  title: msg,
                  icon: 'none'
                })
              }
              return
            }
            item = {
              filename: rr.data.filename || fileName,
              fileID: rr.data.fileID || '',
              cloudPath: rr.data.cloudPath || '',
              localPath: filePath || '',
              size: Number(meta.size || 0),
              type: meta.type || '',
              isImage:
                String(meta.type || '').toLowerCase().indexOf('image/') === 0 ||
                String(meta.type || '').toLowerCase() === 'image' ||
                String(meta.type || '').toLowerCase() === 'jpg' ||
                String(meta.type || '').toLowerCase() === 'jpeg' ||
                String(meta.type || '').toLowerCase() === 'png' ||
                String(meta.type || '').toLowerCase() === 'gif' ||
                String(meta.type || '').toLowerCase() === 'bmp' ||
                String(meta.type || '').toLowerCase() === 'webp' ||
                /\.(png|jpe?g|bmp|gif|webp)(\?.*)?$/i.test(String(fileName || ''))
            }
          } else if (filePath && uniCloud && typeof uniCloud.uploadFile === 'function') {
            const cloudPath = `relocation/${Date.now()}_${randomSuffix()}_${fileName}`
            const upRes = await uniCloud.uploadFile({
              filePath,
              cloudPath
            })
            const fileID =
              upRes && (upRes.fileID || upRes.fileId || upRes.file_id)
                ? String(upRes.fileID || upRes.fileId || upRes.file_id)
                : ''
            if (!fileID) {
              if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
                uni.showToast({
                  title: '上传失败',
                  icon: 'none'
                })
              }
              return
            }
            item = {
              filename: fileName,
              fileID,
              cloudPath,
              localPath: filePath || '',
              size: Number(meta.size || 0),
              type: meta.type || '',
              isImage:
                String(meta.type || '').toLowerCase().indexOf('image/') === 0 ||
                String(meta.type || '').toLowerCase() === 'image' ||
                String(meta.type || '').toLowerCase() === 'jpg' ||
                String(meta.type || '').toLowerCase() === 'jpeg' ||
                String(meta.type || '').toLowerCase() === 'png' ||
                String(meta.type || '').toLowerCase() === 'gif' ||
                String(meta.type || '').toLowerCase() === 'bmp' ||
                String(meta.type || '').toLowerCase() === 'webp' ||
                /\.(png|jpe?g|bmp|gif|webp)(\?.*)?$/i.test(String(fileName || ''))
            }
          } else {
            if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
              uni.showToast({
                title: '当前端暂不支持上传',
                icon: 'none'
              })
            }
            return
          }
          const next = Array.isArray(that.selectedProjectAttachments)
            ? that.selectedProjectAttachments.slice(0, 32)
            : []
          const usedSize = next.reduce((sum, it) => {
            const size = Number(it && it.size ? it.size : 0)
            return sum + (isNaN(size) ? 0 : size)
          }, 0)
          if (usedSize + item.size > maxTotalSize) {
            if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
              uni.showToast({
                title: '附件总大小不能超过10M',
                icon: 'none'
              })
            }
            return
          }
          next.push(item || {})
          that.selectedProjectAttachments = next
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
      const chooseFromFile = () => {
        if (typeof uni === 'undefined' || !uni || typeof uni.chooseFile !== 'function') return false
        uni.chooseFile({
          count: 9,
          type: 'all',
          success: async res => {
            const files = res && res.tempFiles ? res.tempFiles : []
            if (!files.length) return
            for (let i = 0; i < files.length; i++) {
              await uploadFile(files[i])
            }
          }
        })
        return true
      }
      const chooseFromMessageFile = () => {
        if (typeof uni === 'undefined' || !uni || typeof uni.chooseMessageFile !== 'function') return false
        uni.chooseMessageFile({
          count: 9,
          type: 'file',
          success: async res => {
            const files = res && res.tempFiles ? res.tempFiles : []
            if (!files.length) return
            for (let i = 0; i < files.length; i++) {
              await uploadFile(files[i])
            }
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
          success: async res => {
            const paths = res && Array.isArray(res.tempFilePaths) ? res.tempFilePaths : []
            const tempFiles = res && Array.isArray(res.tempFiles) ? res.tempFiles : []
            if (!paths.length) return
            for (let i = 0; i < paths.length; i++) {
              const path = String(paths[i] || '')
              if (!path) continue
              const tf = tempFiles[i] || {}
              const name = getNameFromPath(path) || `图片${i + 1}.jpg`
              const file = {
                name,
                path,
                tempFilePath: path,
                type: 'image/*',
                size: Number(tf && tf.size ? tf.size : 0)
              }
              await uploadFile(file)
            }
          }
        })
        return true
      }
      const isH5 =
        typeof window !== 'undefined' &&
        typeof document !== 'undefined' &&
        typeof navigator !== 'undefined'
      if (isH5 && typeof uni !== 'undefined' && uni && typeof uni.showActionSheet === 'function') {
        uni.showActionSheet({
          itemList: ['上传图片', '上传文件'],
          success: res => {
            const tapIndex = Number(res && res.tapIndex)
            if (tapIndex === 0) {
              if (!chooseFromImage()) {
                if (!chooseFromFile() && !chooseFromMessageFile()) {
                  uni.showToast({ title: '当前端暂不支持文件选择', icon: 'none' })
                }
              }
              return
            }
            if (!chooseFromFile() && !chooseFromMessageFile() && !chooseFromImage()) {
              uni.showToast({ title: '当前端暂不支持文件选择', icon: 'none' })
            }
          }
        })
      } else if (chooseFromFile()) {
      } else if (chooseFromMessageFile()) {
      } else if (chooseFromImage()) {
      } else {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '当前端暂不支持文件选择',
            icon: 'none'
          })
        }
      }
    },
    async handleSyncAttachments() {
      const name = String(this.form.projectName || '').trim()
      if (!name) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请先选择工程',
            icon: 'none'
          })
        }
        return
      }
      try {
        const res = await uniCloud.callFunction({
          name: 'project-info',
          data: {
            action: 'search',
            data: {
              keyword: name,
              limit: 1
            }
          }
        })
        const result = res && res.result ? res.result : {}
        if (result.code === 200 && Array.isArray(result.data) && result.data.length > 0) {
          const item = result.data[0]
          const list = Array.isArray(item.attachments) ? item.attachments : []
          this.selectedProjectAttachments = list
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '附件已同步',
              icon: 'success'
            })
          }
        } else {
          this.selectedProjectAttachments = []
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '未找到匹配的工程附件',
              icon: 'none'
            })
          }
        }
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '同步失败',
            icon: 'none'
          })
        }
      }
    },
    handleSelectProject(item) {
      if (!item) return
      this.form.projectName = item.name || ''
      this.form.projectInfoId = item.id || ''
      const list = Array.isArray(item.attachments) ? item.attachments : []
      this.selectedProjectAttachments = list
      this.projectSearchResults = []
    },
    formatAttachmentName(att, idx) {
      const base = att && att.filename ? String(att.filename) : '附件' + (idx + 1)
      const max = 30
      if (base.length <= max) return base
      return base.slice(0, max) + '...'
    },
    isImageName(value) {
      const src = String(value || '').toLowerCase()
      if (!src) return false
      return /\.(png|jpe?g|bmp|gif|webp)(\?.*)?$/.test(src)
    },
    isImageType(value) {
      const mt = String(value || '').toLowerCase()
      if (!mt) return false
      if (mt.indexOf('image/') === 0) return true
      if (mt === 'image') return true
      if (mt === 'jpg' || mt === 'jpeg') return true
      if (mt === 'png' || mt === 'gif') return true
      if (mt === 'bmp' || mt === 'webp') return true
      return false
    },
    handleRemoveSelectedAttachment(index) {
      const idx = Number(index)
      const list = Array.isArray(this.selectedProjectAttachments)
        ? this.selectedProjectAttachments.slice(0)
        : []
      if (isNaN(idx) || idx < 0 || idx >= list.length) return
      list.splice(idx, 1)
      this.selectedProjectAttachments = list
    },
    isImageAttachment(item) {
      if (!item) return false
      if (item.isImage === true) return true
      if (this.isImageType(item.type)) return true
      if (this.isImageType(item.mimeType)) return true
      if (this.isImageType(item.contentType)) return true
      if (this.isImageType(item.fileType)) return true
      if (this.isImageName(item.filename)) return true
      if (this.isImageName(item.localPath)) return true
      if (this.isImageName(item.cloudPath)) return true
      if (this.isImageName(item.fileID)) return true
      return false
    },
    isAllowedAttachment(item) {
      if (!item) return false
      if (this.isImageAttachment(item)) return true
      const extRegex = /\.(xls|xlsx|csv|doc|docx|pdf)(\?.*)?$/i
      const nameList = [
        item.filename,
        item.localPath,
        item.cloudPath,
        item.fileID
      ]
      const hasAllowedExt = nameList.some(v => extRegex.test(String(v || '')))
      if (hasAllowedExt) return true
      const typeList = [item.type, item.mimeType, item.contentType, item.fileType]
      const hasAllowedType = typeList.some(v => {
        const mt = String(v || '').toLowerCase()
        if (!mt) return false
        if (mt.indexOf('pdf') >= 0) return true
        if (mt.indexOf('word') >= 0) return true
        if (mt.indexOf('excel') >= 0) return true
        if (mt.indexOf('sheet') >= 0) return true
        if (mt.indexOf('csv') >= 0) return true
        return false
      })
      return hasAllowedType
    },
    getAttachmentThumb(item) {
      if (!this.isImageAttachment(item)) return ''
      if (item && item.localPath) return String(item.localPath)
      if (item && item.cloudPath) return String(item.cloudPath)
      if (item && item.fileID) return String(item.fileID)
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
    onProjectTypeChange(e) {
      const index = Number((e && e.detail && e.detail.value) || 0)
      if (!isNaN(index)) {
        this.form.projectTypeIndex = index
      }
    },
    onWorkAreaChange(e) {
      const index = Number((e && e.detail && e.detail.value) || 0)
      if (!isNaN(index)) {
        this.form.workAreaIndex = index
      }
    },
    onWorkerChange(e) {
      const index = Number((e && e.detail && e.detail.value) || 0)
      if (!isNaN(index)) {
        this.form.workerIndex = index
      }
    },
    async initAuditors() {
      let company = ''
      try {
        if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
          const raw = uni.getStorageSync('current_user')
          const cur = raw != null ? raw : {}
          company = cur && cur.company ? String(cur.company) : ''
        }
      } catch (e) {}
      try {
        const workerRes = await uniCloud.callFunction({
          name: 'users',
          data: {
            action: 'getByRole',
            data: {
              role: 'auditor',
              company
            }
          }
        })
        const rr = workerRes && workerRes.result ? workerRes.result : null
        if (rr && rr.code === 200 && Array.isArray(rr.data)) {
          this.workerOptions = rr.data.map(u => {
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
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '获取人员信息失败',
            icon: 'none'
          })
        }
      }
    },
    handleCancel() {
      if (typeof uni !== 'undefined' && uni) {
        if (typeof uni.redirectTo === 'function') {
          uni.redirectTo({ url: '/pages/project/relocation/index' })
        } else if (typeof uni.reLaunch === 'function') {
          uni.reLaunch({ url: '/pages/project/relocation/index' })
        } else if (typeof uni.navigateTo === 'function') {
          uni.navigateTo({ url: '/pages/project/relocation/index' })
        }
      }
    },
    async handleSubmit() {
      const name = String(this.form.projectName || '').trim()
      const businessImpact = String(this.form.businessImpact || '').trim()
      const relocationReason = String(this.form.relocationReason || '').trim()
      const mainWorkload = String(this.form.mainWorkload || '').trim()
      if (!name) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请先填写隐患名称',
            icon: 'none'
          })
        }
        return
      }
      if (!businessImpact) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请先填写涉及业务',
            icon: 'none'
          })
        }
        return
      }
      if (businessImpact.length > 300) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '涉及业务最多300字',
            icon: 'none'
          })
        }
        return
      }
      if (!relocationReason) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请先填写迁改原因',
            icon: 'none'
          })
        }
        return
      }
      if (relocationReason.length > 300) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '迁改原因最多300字',
            icon: 'none'
          })
        }
        return
      }
      if (!mainWorkload) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请先填写主要工程量',
            icon: 'none'
          })
        }
        return
      }
      if (mainWorkload.length > 300) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '主要工程量最多300字',
            icon: 'none'
          })
        }
        return
      }
      let projectType = ''
      if (this.form.projectTypeIndex >= 0 && this.form.projectTypeIndex < this.projectTypeOptions.length) {
        projectType = this.projectTypeOptions[this.form.projectTypeIndex]
      }
      if (!projectType) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请选择隐患类别',
            icon: 'none'
          })
        }
        return
      }
      let workArea = ''
      if (this.form.workAreaIndex >= 0 && this.form.workAreaIndex < this.workAreaOptions.length) {
        workArea = this.workAreaOptions[this.form.workAreaIndex]
      }
      if (!workArea) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请选择隐患区域',
            icon: 'none'
          })
        }
        return
      }
      let internalReviewerName = ''
      let internalReviewerUsername = ''
      if (this.form.workerIndex >= 0 && this.form.workerIndex < this.workerOptions.length) {
        const w = this.workerOptions[this.form.workerIndex]
        internalReviewerName = w && w.label ? String(w.label) : ''
        internalReviewerUsername = w && w.username ? String(w.username) : ''
      }
      if (!internalReviewerName || !internalReviewerUsername) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请选择审核人员',
            icon: 'none'
          })
        }
        return
      }
      const selectedAttachments = Array.isArray(this.selectedProjectAttachments)
        ? this.selectedProjectAttachments.filter(it => it && it.fileID).slice(0, 32)
        : []
      const hasInvalidType = selectedAttachments.some(it => !this.isAllowedAttachment(it))
      if (hasInvalidType) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '仅支持图片/Word/PDF/表格',
            icon: 'none'
          })
        }
        return
      }
      const photoCount = selectedAttachments.filter(it => this.isImageAttachment(it)).length
      if (photoCount < 4) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '隐患照片不少于四张',
            icon: 'none'
          })
        }
        return
      }
      const attachmentsForSave = selectedAttachments
        .map(it => ({
          fileID: it.fileID,
          filename: it.filename,
          cloudPath: it.cloudPath,
          size: Number(it.size || 0)
        }))
      const totalSize = attachmentsForSave.reduce((sum, it) => {
        const size = Number(it && it.size ? it.size : 0)
        return sum + (isNaN(size) ? 0 : size)
      }, 0)
      if (totalSize > 10 * 1024 * 1024) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '附件总大小不能超过10M',
            icon: 'none'
          })
        }
        return
      }
      const content = ['涉及业务：' + businessImpact, '迁改原因：' + relocationReason, '主要工程量：' + mainWorkload].join('\n')
      let creatorUsername = ''
      let creatorCompany = ''
      try {
        if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
          const cur = uni.getStorageSync('current_user') || {}
          creatorUsername = cur && cur.username ? String(cur.username) : ''
          creatorCompany = cur && cur.company ? String(cur.company) : ''
        }
      } catch (e) {}
      try {
        const res = await uniCloud.callFunction({
          name: 'relocation-work-order',
          data: {
            action: 'add',
            data: {
              projectName: name,
              projectInfoId: this.form.projectInfoId || '',
              projectType,
              workArea,
              content,
              relocationMeta: {
                businessImpact,
                relocationReason,
                mainWorkload
              },
              orderModule: 'relocation',
              internalReviewerName,
              internalReviewerUsername,
              constructionWorkerName: '',
              constructionWorkerUsername: '',
              skipWork: false,
              attachments: attachmentsForSave,
              creatorUsername,
              creatorCompany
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
            title: '提交成功',
            icon: 'success'
          })
        }
        setTimeout(() => {
          if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
            uni.navigateTo({ url: '/pages/project/relocation/index' })
          }
        }, 600)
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
  text {
    user-select: text;
    -webkit-user-select: text;
  }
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

  .form-container {
    padding: 16px 0 80px;
  }

  .form-row {
    display: flex;
    flex-direction: row;
    margin-bottom: 14px;
  }

  .form-row.single {
    flex-direction: column;
  }

  .form-label-row {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: flex-start;
  }

  .form-label-row .attachment-btn {
    margin-left: 8px;
    margin-right: 0;
  }

  .form-item {
    flex: 1;
  }

  .form-item.half {
    flex: 1;
    margin-right: 8px;
  }

  .form-item.half:last-child {
    margin-right: 0;
  }

  .form-label {
    font-size: 14px;
    color: #333;
    margin-bottom: 6px;
  }

  .form-input {
    width: 100%;
    height: 36px;
    padding: 0 10px;
    border-radius: 4px;
    border: 1px solid #ddd;
    font-size: 14px;
    box-sizing: border-box;
    background-color: #fff;
  }

  .form-textarea {
    width: 100%;
    min-height: 80px;
    padding: 8px 10px;
    border-radius: 4px;
    border: 1px solid #ddd;
    font-size: 14px;
    box-sizing: border-box;
    background-color: #fff;
  }

  .picker-wrapper {
    position: relative;
  }

  .picker-display {
    height: 36px;
    line-height: 36px;
    padding: 0 30px 0 10px;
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

  .attachment-box {
    margin-top: 4px;
    padding: 10px 12px;
    border-radius: 4px;
    border: 1px dashed #bbb;
    background-color: #f9fafb;
  }

  .attachment-text {
    font-size: 12px;
    color: #888;
  }

  .attachment-rule {
    margin-left: 8px;
    font-size: 12px;
    color: #666;
  }

  .attachment-btn {
    flex: none;
    height: 30px;
    line-height: 30px;
    padding: 0 12px;
    margin-right: 8px;
    border-radius: 4px;
    font-size: 12px;
    border: 1px solid #4e73df;
    background-color: #4e73df;
    color: #ffffff;
  }

  .project-match-list {
    margin-top: 6px;
    border-radius: 4px;
    border: 1px solid #e5e5e5;
    max-height: 160px;
    overflow: hidden;
  }

  .project-match-item {
    padding: 6px 10px;
    border-bottom: 1px solid #f2f2f2;
    display: flex;
    flex-direction: row;
    justify-content: space-between;
  }

  .project-match-item:last-child {
    border-bottom-width: 0;
  }

  .project-match-name {
    font-size: 13px;
    color: #333;
  }

  .project-match-attach {
    font-size: 12px;
    color: #999;
  }

  .project-match-main {
    display: flex;
    flex-direction: row;
    align-items: center;
  }

  .project-match-name-used {
    color: #e74c3c;
  }

  .project-match-used-remark {
    margin-left: 4px;
    font-size: 12px;
    color: #e74c3c;
  }

  .attachment-list {
    margin-top: 6px;
    display: flex;
    flex-wrap: wrap;
    margin-left: -4px;
    margin-right: -4px;
  }

  .attachment-item {
    width: 25%;
    padding: 8px 4px;
    box-sizing: border-box;
    align-items: center;
    justify-content: center;
  }

  .attach-thumb-wrapper {
    width: 100%;
    padding-top: 75%;
    height: 0;
    border-radius: 4px;
    overflow: hidden;
    margin: 0 0 4px;
    position: relative;
  }

  .attach-thumb {
    width: 100%;
    height: 100%;
    display: block;
    position: absolute;
    top: 0;
    left: 0;
  }

  /* #ifdef H5 */
  .attach-thumb-wrapper {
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
  /* #ifdef H5 */
  .attach-icon {
    width: 100px;
    height: 100px;
    padding-top: 0;
  }
  /* #endif */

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

  .attach-remove-badge {
    position: absolute;
    top: -4px;
    right: -4px;
    width: 16px;
    height: 16px;
    border-radius: 8px;
    background-color: rgba(0, 0, 0, 0.6);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .attach-remove-icon {
    font-size: 12px;
    line-height: 16px;
    color: #ffffff;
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
    position: fixed;
    left: 0;
    right: 0;
    bottom: 50px;
    padding: 8px 20px;
    background-color: rgba(255, 255, 255, 0.95);
    display: flex;
    justify-content: space-between;
    box-sizing: border-box;
  }

  /* #ifdef H5 */
  .bottom-actions {
    left: 50%;
    right: auto;
    width: 50%;
    max-width: 50%;
    margin: 0;
    transform: translateX(-50%);
  }
  /* #endif */

  .btn {
    flex: 1;
    height: 36px;
    line-height: 36px;
    text-align: center;
    border-radius: 4px;
    font-size: 14px;
  }

  .btn.cancel {
    margin-right: 10px;
    border: 1px solid #ccc;
    background-color: #f1f3f4;
    color: #333;
  }

  .btn.submit {
    border: none;
    background-color: #4e73df;
    color: #fff;
  }
</style>
