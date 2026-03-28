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
          <text class="section-title">{{ sectionTitle }}</text>
          <textarea
            class="edit-textarea"
            v-model="judgeRemark"
            :placeholder="remarkPlaceholder"
            :maxlength="500"
          />
          <textarea
            v-if="!isArchiveReviewMode"
            class="address-textarea"
            v-model="judgeAddress"
            placeholder="请输入标准化地址信息"
            auto-height="true"
            :maxlength="500"
          />
        </view>
      </view>
    </view>

    <view class="bottom-actions">
      <button class="btn cancel" @click="handleBack">返回</button>
      <template v-if="isArchiveReviewMode">
        <button class="btn cancel" @click="handleRejectArchiveReview">驳回</button>
        <button class="btn submit" @click="handleSubmitArchiveReview">提交</button>
      </template>
      <template v-else>
        <button class="btn submit" @click="handleSubmitJudgeInfo">提交</button>
      </template>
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
      judgeRemark: '',
      judgeAddress: ''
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
    },
    isArchiveReviewMode() {
      const d = this.detail
      if (!d) return false
      const status = String(d.status || '').toLowerCase()
      return status === 'archive_review'
    },
    pageTitle() {
      return this.isArchiveReviewMode ? '归档审核' : '填写稽核意见'
    },
    sectionTitle() {
      return this.isArchiveReviewMode ? '审核意见' : '稽核意见'
    },
    remarkPlaceholder() {
      return this.isArchiveReviewMode ? '请输入归档审核意见' : '请输入稽核处理意见'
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
    canEditJudge() {
      if (!this.detail) return false
      const status = this.detail.status || ''
      if (status !== 'in_progress') return false
      const roles = this.currentRoles || []
      if (roles.includes('developer') || roles.includes('manger') || roles.includes('judge')) {
        return true
      }
      return false
    },
    canEditArchiveReview() {
      if (!this.detail) return false
      const status = this.detail.status || ''
      if (status !== 'archive_review') return false
      const roles = this.currentRoles || []
      if (roles.includes('developer') || roles.includes('manger') || roles.includes('achive')) {
        return true
      }
      return false
    },
    async handleSubmitJudgeInfo() {
      if (!this.canEditJudge()) return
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
      const remark = String(this.judgeRemark || '').trim()
      if (!remark) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请先填写稽核意见',
            icon: 'none'
          })
        }
        return
      }
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'submitJudge',
            data: {
              id: this.id,
              operatorUsername: uname,
              remark,
              addressInfo: this.judgeAddress || ''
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
            title: '稽核意见已提交',
            icon: 'success'
          })
        }
        this.judgeRemark = ''
        this.judgeAddress = ''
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
    },
    async handleSubmitArchiveReview() {
      if (!this.canEditArchiveReview()) return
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
      const remark = String(this.judgeRemark || '').trim()
      if (!remark) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请先填写审核意见',
            icon: 'none'
          })
        }
        return
      }
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'archive',
            data: {
              id: this.id,
              operatorUsername: uname,
              remark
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
            title: '归档审核已通过',
            icon: 'success'
          })
        }
        this.judgeRemark = ''
        this.handleBack()
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '提交失败',
            icon: 'none'
          })
        }
      }
    },
    async handleRejectArchiveReview() {
      if (!this.canEditArchiveReview()) return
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
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'rejectArchive',
            data: {
              id: this.id,
              operatorUsername: uname,
              remark: this.judgeRemark || ''
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (!rr || rr.code !== 200) {
          const msg = rr && rr.message ? String(rr.message) : '操作失败'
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
            title: '归档审核已驳回',
            icon: 'none'
          })
        }
        this.judgeRemark = ''
        this.handleBack()
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '操作失败',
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
    min-height: 40px;
    padding: 6px 8px;
    border-radius: 4px;
    border: 1px solid #ddd;
    font-size: 13px;
    box-sizing: border-box;
    background-color: #fff;
    margin-bottom: 8px;
  }

  .address-textarea {
    width: 100%;
    min-height: 60px;
    padding: 6px 8px;
    border-radius: 4px;
    border: 1px solid #ddd;
    font-size: 13px;
    box-sizing: border-box;
    background-color: #fff;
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
