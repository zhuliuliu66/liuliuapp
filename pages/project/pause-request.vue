<template>
  <view class="container">
    <view class="system-header">
      <view class="title-container">
        <text class="system-title">申请暂停/取消</text>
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
                当前状态：{{ getStatusText(detail.status) }}
              </text>
            </view>
          </view>
        </view>

        <view class="section card">
          <text class="section-title">申请信息</text>
          <view class="form-row">
            <text class="form-label">申请类型</text>
            <picker
              class="form-picker"
              mode="selector"
              :range="applyTypeOptions"
              range-key="label"
              @change="onApplyTypeChange"
            >
              <view class="form-picker-inner">
                <text class="form-picker-value">
                  {{ currentApplyTypeLabel }}
                </text>
                <text class="form-picker-icon">▼</text>
              </view>
            </picker>
          </view>
          <view class="form-row">
            <text class="form-label">申请原因</text>
          </view>
          <textarea
            class="edit-textarea"
            v-model="reason"
            placeholder="请输入申请暂停/取消的原因"
            :maxlength="500"
          />
          <view class="form-row">
            <text class="form-label">审批人员</text>
            <text class="form-value">
              {{ approverDisplay }}
            </text>
          </view>
        </view>
      </view>
    </view>

    <view class="bottom-actions">
      <button class="btn cancel" @click="handleBack">返回</button>
      <button class="btn submit" @click="handleSubmit">提交申请</button>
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
      reason: '',
      applyType: 'paused',
      applyTypeOptions: [
        { value: 'paused', label: '暂停工单' },
        { value: 'cancelled', label: '取消工单' }
      ]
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
    currentApplyTypeLabel() {
      const list = this.applyTypeOptions || []
      const t = this.applyType
      const found = list.find((it) => it && it.value === t)
      return (found && found.label) || '请选择申请类型'
    },
    approverDisplay() {
      const d = this.detail
      if (!d) return '-'
      const name = d.creator || d.creatorUsername || ''
      if (!name) return '-'
      return name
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
        archived: '已归档',
        paused: '已暂停',
        cancelled: '已取消'
      }
      return map[status] || status || '-'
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
    canApply() {
      if (!this.detail) return false
      const status = String(this.detail.status || '').toLowerCase()
      if (status === 'archive_review' || status === 'archived' || status === 'cancelled') return false
      const roles = this.currentRoles || []
      if (roles.includes('developer')) return true
      const uname = this.getCurrentUsername()
      if (!uname) return false
      if (roles.includes('worker') && this.detail.workerUsername === uname) return true
      return false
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
    },
    onApplyTypeChange(e) {
      if (!e || typeof e.detail === 'undefined') return
      const idx = typeof e.detail.value === 'number' ? e.detail.value : parseInt(e.detail.value, 10)
      const list = this.applyTypeOptions || []
      if (!list.length) return
      const index = isNaN(idx) ? 0 : idx
      const item = list[index] || list[0]
      this.applyType = item.value
    },
    async handleSubmit() {
      if (!this.id) return
      if (!this.canApply()) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '当前状态不可申请暂停/取消',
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
      const reason = String(this.reason || '').trim()
      if (!reason) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请先填写申请原因',
            icon: 'none'
          })
        }
        return
      }
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'applyPauseOrCancel',
            data: {
              id: this.id,
              operatorUsername: uname,
              applyType: this.applyType,
              reason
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
            title: '申请已提交',
            icon: 'success'
          })
        }
        if (typeof uni !== 'undefined' && uni && typeof uni.navigateBack === 'function') {
          setTimeout(() => {
            uni.navigateBack()
          }, 500)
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
  display: flex;
  flex-direction: column;
  align-items: center;
  box-sizing: border-box;
}

.system-header {
  background-color: #f8f9fa;
  padding: 12px 0 16px;
  border-bottom: 1px solid #e9ecef;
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
  width: 162px;
  height: 4px;
  background: linear-gradient(90deg, #4e73df, #00b4d8);
  border-radius: 2px;
}

.content {
  padding: 10px 0 90px;
  width: 100%;
  max-width: 1200px;
  box-sizing: border-box;
}

.loading-text,
.empty-text {
  text-align: center;
  font-size: 14px;
  color: #666666;
  padding: 20px 0;
}

.section {
  margin-bottom: 12px;
}

.card {
  background-color: #ffffff;
  border-radius: 8px;
  padding: 12px 14px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.basic-card {
  margin-bottom: 10px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #333333;
  margin-bottom: 8px;
}

.basic-title {
  margin-bottom: 6px;
}

.info-row {
  display: flex;
  flex-direction: row;
  margin-bottom: 4px;
}

.info-row.single-row {
  flex-direction: column;
}

.info-col {
  flex: 1;
}

.info-col.half {
  flex: 1;
}

.info-text {
  font-size: 14px;
  color: #333333;
}

.form-row {
  margin-top: 8px;
  margin-bottom: 4px;
}

.form-label {
  font-size: 14px;
  color: #333333;
}

.form-value {
  margin-top: 4px;
  font-size: 14px;
  color: #555555;
}

.form-picker {
  margin-top: 4px;
}

.form-picker-inner {
  height: 32px;
  border-radius: 4px;
  border: 1px solid #dddddd;
  padding: 0 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.form-picker-value {
  font-size: 14px;
  color: #333333;
}

.form-picker-icon {
  font-size: 12px;
  color: #999999;
}

.edit-textarea {
  margin-top: 6px;
  min-height: 100px;
  border-radius: 4px;
  border: 1px solid #dddddd;
  padding: 8px;
  font-size: 14px;
  color: #333333;
  box-sizing: border-box;
}

.bottom-actions {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 8px 16px;
  background-color: #ffffff;
  border-top: 1px solid #e0e0e0;
  display: flex;
  justify-content: space-between;
  box-sizing: border-box;
}

.btn {
  flex: 1;
  margin: 0 4px;
  height: 36px;
  line-height: 36px;
  text-align: center;
  border-radius: 4px;
  font-size: 14px;
}

.btn.cancel {
  background-color: #f5f5f5;
  color: #333333;
  border: 1px solid #dddddd;
}

.btn.submit {
  background-color: #4a90e2;
  color: #ffffff;
  border: 1px solid #4a90e2;
}
</style>
