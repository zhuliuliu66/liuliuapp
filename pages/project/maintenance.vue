<template>
  <view class="container">
    <view class="system-header">
      <view class="title-container">
        <text class="system-title">工程信息库</text>
        <view class="title-underline"></view>
      </view>
    </view>

    <view class="content">
      <view class="toolbar">
        <view class="search-container">
          <input
            class="search-input"
            v-model="searchKeyword"
            placeholder="输入工程名称或附件信息搜索..."
            @confirm="handleSearch"
            confirm-type="search"
          />
          <view class="search-icon" @click="handleSearch">🔍</view>
        </view>
        <view class="dispatch-filter">
          <text class="dispatch-filter-label">派单情况：</text>
          <picker
            class="dispatch-filter-picker"
            :range="dispatchFilterOptions"
            range-key="label"
            :value="dispatchFilterIndex"
            @change="handleDispatchFilterChange"
          >
            <view class="dispatch-filter-value">
              <text>{{ dispatchFilterLabel }}</text>
              <text class="dispatch-filter-arrow">▼</text>
            </view>
          </picker>
        </view>
        <!-- #ifdef H5 -->
        <view v-if="canEdit" class="toolbar-actions">
          <button class="primary-btn" @click="handleAdd">添加</button>
          <button class="secondary-btn" @click="handleEdit">
            {{ maintenanceMode ? '退出维护' : '维护' }}
          </button>
          <button class="secondary-btn" @click="handleBatchImportZip">导入压缩包</button>
        </view>
        <!-- #endif -->
      </view>

      <view v-if="maintenanceMode" class="maint-ops">
        <button class="maint-op-btn" @click="selectAllVisible">全选</button>
        <button class="maint-op-btn" @click="invertSelection">反选</button>
        <button class="maint-op-btn danger" @click="handleBatchDelete">批量删除</button>
        <button class="maint-op-btn" @click="handleBatchExport">导出工程明细</button>
      </view>

      <view class="table-container">
        <scroll-view class="table-scroll" scroll-x="true" scroll-y="true">
          <view class="table-inner">
            <view class="table-header">
              <view v-if="maintenanceMode" class="header-cell col-select">选择</view>
              <view class="header-cell col-serial">序号</view>
              <view class="header-cell col-name">工程名称</view>
              <view class="header-cell col-dispatch">派单情况</view>
              <view class="header-cell col-dispatcher">派单人员</view>
              <view class="header-cell col-dispatch-time">派单时间</view>
              <view class="header-cell col-worker">施工人员</view>
              <view class="header-cell col-debugger">调试人员</view>
              <view class="header-cell col-date">创建日期</view>
              <view class="header-cell col-date">修改日期</view>
              <view v-if="canEdit" class="header-cell col-edit">编辑</view>
              <view v-if="canEdit" class="header-cell col-import">导入物料</view>
            </view>

            <view
              v-for="(project, index) in pagedProjects"
              :key="project.id || index"
              :class="['table-row', activeRowIndex === (effectiveCurrentPage - 1) * pageSize + index ? 'row-active' : '']"
              @click="setActiveRow((effectiveCurrentPage - 1) * pageSize + index)"
            >
              <view v-if="maintenanceMode" class="table-cell col-select">
                <view
                  class="select-toggle"
                  :class="isProjectSelected(project) ? 'selected' : ''"
                  @click.stop="toggleSelectProject(project)"
                >
                  {{ isProjectSelected(project) ? '✓' : '' }}
                </view>
              </view>
              <view class="table-cell col-serial">{{ (effectiveCurrentPage - 1) * pageSize + index + 1 }}</view>
              <view class="table-cell col-name">
                <text
                  class="project-name-text attach-link"
                  @click.stop="openAttachmentDialog(project)"
                >
                  {{ project.name }}
                </text>
              </view>
              <view class="table-cell col-dispatch">
                <text :class="getProjectDispatchClass(project)">
                  {{ getProjectDispatchText(project) }}
                </text>
              </view>
              <view class="table-cell col-dispatcher">
                <text>{{ getProjectDispatcherName(project) }}</text>
              </view>
              <view class="table-cell col-dispatch-time">
                <text>{{ getProjectDispatchTime(project) }}</text>
              </view>
              <view class="table-cell col-worker">
                <text>{{ getProjectWorkerName(project) }}</text>
              </view>
              <view class="table-cell col-debugger">
                <text>{{ getProjectDebuggerName(project) }}</text>
              </view>
              <view class="table-cell col-date">
                <text>{{ formatDate(project.createTime) }}</text>
              </view>
              <view class="table-cell col-date">
                <text>{{ formatDate(project.updateTime) }}</text>
              </view>
              <view v-if="canEdit" class="table-cell col-edit">
                <button class="row-edit-btn" @click.stop="openEditDialog(project)">编辑</button>
              </view>
              <view v-if="canEdit" class="table-cell col-import">
                <button class="row-edit-btn" @click.stop="handleImportMaterials(project)">导入物料</button>
              </view>
            </view>

            <view class="empty-state" v-if="filteredProjects.length === 0">
              <text class="empty-text">
                {{ hasProjectFilterActive ? '未找到匹配的工程信息' : '暂无工程信息' }}
              </text>
            </view>
          </view>
        </scroll-view>
      </view>
      <view
        class="pager"
        v-if="filteredProjects && filteredProjects.length"
      >
        <button
          class="pager-btn"
          :disabled="effectiveCurrentPage <= 1"
          @click="goPrevPage"
        >
          上一页
        </button>
        <text class="pager-info">
          第 {{ effectiveCurrentPage }} / {{ totalPages }} 页
        </text>
        <button
          class="pager-btn"
          :disabled="effectiveCurrentPage >= totalPages"
          @click="goNextPage"
        >
          下一页
        </button>
      </view>
    </view>

    <view v-if="showAddDialog" class="dialog-mask">
      <view class="dialog-panel">
        <view class="dialog-title">添加工程信息</view>
        <view class="dialog-row">
          <view class="dialog-label">工程名称</view>
          <input
            class="dialog-input"
            v-model="newProjectName"
            placeholder="请输入工程名称"
          />
        </view>
        <view class="dialog-row">
          <view class="dialog-label">附件信息</view>
          <view class="dialog-attach-row">
            <button class="attach-btn" @click="handleChooseAttachment">添加附件</button>
            <text class="attach-info">
              {{ newAttachmentText || ('已选择' + (newAttachments.length || 0) + '个附件（最多4个）') }}
            </text>
          </view>
          <view v-if="newAttachments && newAttachments.length" class="dialog-attach-list">
            <view
              v-for="(item, idx) in newAttachments"
              :key="idx"
              class="dialog-attach-item"
            >
              <view class="attach-card">
                <view class="attach-delete" @click.stop="removeAttachment(idx)">×</view>
                <view :class="['attach-icon', getAttachmentIconClass(item)]">
                  <text class="attach-icon-text">{{ getAttachmentIconText(item) }}</text>
                </view>
                <text class="attach-file-name">{{ formatDialogAttachmentName(item, idx) }}</text>
              </view>
            </view>
          </view>
        </view>
        <view class="dialog-footer">
          <button class="dialog-btn dialog-cancel" @click="handleAddCancel">取消</button>
          <button class="dialog-btn dialog-confirm" @click="handleAddConfirm">确定</button>
        </view>
      </view>
    </view>

    <view v-if="showEditDialog" class="dialog-mask">
      <view class="dialog-panel">
        <view class="dialog-title">编辑工程信息</view>
        <view class="dialog-row">
          <view class="dialog-label">工程名称</view>
          <input
            class="dialog-input"
            v-model="editProjectName"
            placeholder="请输入工程名称"
          />
        </view>
        <view class="dialog-row">
          <view class="dialog-label">附件信息</view>
          <view class="dialog-attach-row">
            <button class="attach-btn" @click="handleEditChooseAttachment">添加附件</button>
            <text class="attach-info">
              {{ '已选择' + (editAttachments.length || 0) + '个附件（最多4个）' }}
            </text>
          </view>
          <view v-if="editAttachments && editAttachments.length" class="dialog-attach-list">
            <view
              v-for="(item, idx) in editAttachments"
              :key="idx"
              class="dialog-attach-item"
            >
              <view class="attach-card">
                <view class="attach-delete" @click.stop="removeEditAttachment(idx)">×</view>
                <view :class="['attach-icon', getAttachmentIconClass(item)]">
                  <text class="attach-icon-text">{{ getAttachmentIconText(item) }}</text>
                </view>
                <text class="attach-file-name">{{ formatDialogAttachmentName(item, idx) }}</text>
              </view>
            </view>
          </view>
        </view>
        <view class="dialog-footer">
          <button class="dialog-btn dialog-cancel" @click="handleEditCancel">取消</button>
          <button class="dialog-btn dialog-confirm" @click="handleEditConfirm">确定</button>
        </view>
      </view>
    </view>

    <view v-if="showAttachmentDialog" class="dialog-mask">
      <view class="dialog-panel">
        <view class="dialog-title">附件查看</view>
        <view class="dialog-row">
          <view class="dialog-label">工程名称</view>
          <text class="attach-project-name">{{ attachmentDialogProjectName }}</text>
        </view>
        <view class="dialog-row">
          <view class="dialog-label">附件列表</view>
          <view v-if="attachmentDialogFiles && attachmentDialogFiles.length" class="dialog-attach-list">
            <view
              v-for="(item, idx) in attachmentDialogFiles"
              :key="idx"
              class="dialog-attach-item"
            >
              <view class="attach-card" @click.stop="downloadAttachmentFromDialog(item)">
                <view :class="['attach-icon', getAttachmentIconClass(item)]">
                  <text class="attach-icon-text">{{ getAttachmentIconText(item) }}</text>
                </view>
                <text class="attach-file-name">{{ formatDialogAttachmentName(item, idx) }}</text>
              </view>
            </view>
          </view>
          <view v-else class="empty-state">
            <text class="empty-text">暂无附件</text>
          </view>
        </view>
        <view class="dialog-footer dialog-footer-center">
          <button class="dialog-btn dialog-confirm" @click="closeAttachmentDialog">关闭</button>
        </view>
      </view>
    </view>

    <view
      v-if="showImportPreviewModal"
      class="dialog-mask"
      @click="cancelImportPreview"
      @touchmove.stop
    >
      <view
        class="dialog-panel import-preview-panel"
        @click.stop
        :style="importPreviewPanelStyle"
      >
        <view class="dialog-title">物料导入数据情况</view>
        <view class="dialog-row">
          <view class="dialog-label">工程名称</view>
          <text class="attach-project-name">{{ importPreviewProjectName || '--' }}</text>
        </view>
        <view class="dialog-row import-preview-table-row">
          <scroll-view class="table-scroll import-preview-scroll" scroll-x="true" scroll-y="true">
            <view class="table-inner">
              <view class="table-header">
                <view class="header-cell col-serial">序号</view>
                <view class="header-cell col-name">物料名称</view>
                <view class="header-cell col-attach">规格型号</view>
                <view class="header-cell col-unit">单位</view>
                <view class="header-cell col-old-qty">原有数量</view>
                <view class="header-cell col-import-qty">导入数量</view>
                <view class="header-cell col-final-qty">最终数量</view>
                <view class="header-cell col-op">备注</view>
              </view>
              <view
                class="table-row"
                v-for="(row, idx) in importPreviewRows"
                :key="idx"
              >
                <view class="table-cell col-serial">{{ idx + 1 }}</view>
                <view class="table-cell col-name">
                  <text class="project-name-text">{{ row.materialName }}</text>
                </view>
                <view class="table-cell col-attach">
                  <text class="attach-text">{{ row.specification }}</text>
                </view>
                <view class="table-cell col-unit">
                  <text>{{ row.unit }}</text>
                </view>
                <view class="table-cell col-old-qty">
                  <text>{{ row.oldQuantity > 0 ? row.oldQuantity : '无' }}</text>
                </view>
                <view class="table-cell col-import-qty">
                  <text>{{ row.importedQuantity > 0 ? row.importedQuantity : '无' }}</text>
                </view>
                <view class="table-cell col-final-qty">
                  <text>{{ row.finalQuantity }}</text>
                </view>
                <view class="table-cell col-op">
                  <text
                    :class="[
                      row.remarkType === 'new'
                        ? 'import-remark-new'
                        : row.remarkType === 'keep'
                          ? 'import-remark-keep'
                          : 'import-remark-cover'
                    ]"
                  >
                    {{
                      row.remarkType === 'new'
                        ? '新增数据'
                        : row.remarkType === 'keep'
                          ? '保持原有数据'
                          : '覆盖原有数据'
                    }}
                  </text>
                </view>
              </view>
              <view class="empty-state" v-if="!importPreviewRows || !importPreviewRows.length">
                <text class="empty-text">没有变化的数据</text>
              </view>
            </view>
          </scroll-view>
        </view>
        <view class="dialog-footer dialog-footer-center">
          <button class="dialog-btn dialog-cancel" @click="cancelImportPreview">取消</button>
          <button class="dialog-btn dialog-confirm" @click="confirmImportPreview">确认导入</button>
        </view>
      </view>
    </view>

    <!-- #ifndef H5 -->
    <view v-if="canEdit" class="bottom-actions">
      <view class="bottom-actions-inner">
        <button class="primary-btn" @click="handleAdd">添加</button>
        <button class="secondary-btn" @click="handleEdit">
          {{ maintenanceMode ? '退出维护' : '维护' }}
        </button>
        <button class="secondary-btn" @click="handleBatchImportZip">导入压缩包</button>
      </view>
    </view>
    <!-- #endif -->

    <bottom-nav />
  </view>
</template>

<script>
import BottomNav from '../../components/bottom-nav.vue'

export default {
  components: { BottomNav },
  data() {
    return {
      title: '工程信息库',
      searchKeyword: '',
      dispatchFilterIndex: 0,
      dispatchFilterOptions: [
        { label: '全部', value: '' },
        { label: '已派单', value: 'assigned' },
        { label: '未派单', value: 'unassigned' }
      ],
      activeRowIndex: -1,
      showAddDialog: false,
      showEditDialog: false,
      showAttachmentDialog: false,
      newProjectName: '',
      newAttachmentText: '',
      newAttachmentFileId: '',
      newAttachmentCloudPath: '',
      newAttachments: [],
      editProjectId: '',
      editProjectName: '',
      editAttachments: [],
      attachmentDialogProjectName: '',
      attachmentDialogFiles: [],
      currentUserUsername: '',
      currentUserCompany: '',
      currentUserDepartment: '',
      currentUserDepartments: [],
      projects: [],
      maintenanceMode: false,
      selectedProjectIds: [],
      showImportPreviewModal: false,
      importPreviewProjectName: '',
      importPreviewRows: [],
      pendingImportData: null,
      currentRole: '',
      currentRoles: [],
      canEdit: false,
      pageSize: 30,
      currentPage: 1
    }
  },
  computed: {
    filteredProjects() {
      const kw = (this.searchKeyword || '').trim().toLowerCase()
      const dispatchValue = this.currentDispatchFilterValue
      return (this.projects || []).filter(p => {
        const name = String(p.name || '').toLowerCase()
        const attach = String(this.formatAttachmentInfo(p) || '').toLowerCase()
        const keywordMatched = !kw || name.includes(kw) || attach.includes(kw)
        if (!keywordMatched) {
          return false
        }
        if (!dispatchValue) {
          return true
        }
        const hasOrder = this.getProjectHasOrder(p)
        return dispatchValue === 'assigned' ? hasOrder : !hasOrder
      })
    },
    currentDispatchFilterValue() {
      const options = Array.isArray(this.dispatchFilterOptions) ? this.dispatchFilterOptions : []
      const option = options[this.dispatchFilterIndex] || options[0] || {}
      return option && option.value ? String(option.value) : ''
    },
    dispatchFilterLabel() {
      const options = Array.isArray(this.dispatchFilterOptions) ? this.dispatchFilterOptions : []
      const option = options[this.dispatchFilterIndex] || options[0] || {}
      return option && option.label ? String(option.label) : '全部'
    },
    effectiveCurrentPage() {
      return Math.min(Math.max(this.currentPage, 1), this.totalPages)
    },
    pagedProjects() {
      const list = Array.isArray(this.filteredProjects) ? this.filteredProjects : []
      const size = this.pageSize > 0 ? this.pageSize : 30
      const page = this.effectiveCurrentPage
      const start = (page - 1) * size
      return list.slice(start, start + size)
    },
    totalPages() {
      const list = Array.isArray(this.filteredProjects) ? this.filteredProjects : []
      const size = this.pageSize > 0 ? this.pageSize : 30
      return Math.max(1, Math.ceil(list.length / size))
    },
    hasProjectFilterActive() {
      return !!(this.searchKeyword || '').trim() || !!this.currentDispatchFilterValue
    },
    importPreviewPanelStyle() {
      return {
        width: '700px',
        maxWidth: '100%',
        height: '500px',
        maxHeight: '500px'
      }
    }
  },
  onLoad() {
    this.initUserAndProjects()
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
    isMaintenanceDepartment() {
      const list = this.normalizeDepartmentList(
        this.currentUserDepartments,
        this.currentUserDepartment
      )
      return list.includes('维护部')
    },
    hasManagerRole(rawUser) {
      const cur = rawUser || {}
      const roleList = []
      const appendRole = (value) => {
        const r = this.normalizeRole(value)
        if (!r || roleList.includes(r)) return
        roleList.push(r)
      }
      appendRole(cur.role)
      if (Array.isArray(cur.roles)) {
        cur.roles.forEach((it) => appendRole(it))
      }
      return roleList.includes('manger')
    },
    hasAdmin2Role(rawUser) {
      const cur = rawUser || {}
      const roleList = []
      const appendRole = (value) => {
        const r = this.normalizeRole(value)
        if (!r || roleList.includes(r)) return
        roleList.push(r)
      }
      appendRole(cur.role)
      if (Array.isArray(cur.roles)) {
        cur.roles.forEach((it) => appendRole(it))
      }
      return roleList.includes('admin_2')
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
      if (r === 'admin_2') return 'admin_2'
      if (r === 'in_house') return 'in_house'
      if (r === 'out_house') return 'out_house'
      if (r === 'worker') return 'worker'
      if (r === 'debugger') return 'debugger'
      if (r === 'judge') return 'judge'
      if (r === 'achive' || r === 'archive') return 'achive'
      return r
    },
    initCurrentUserRole(rawUser) {
      try {
        const cur = rawUser || {}
        const r0 = this.normalizeRole(cur.role || '')
        const rolesRaw = Array.isArray(cur.roles) ? cur.roles : []
        const roles = []
        rolesRaw.forEach(it => {
          if (!it) return
          const v = this.normalizeRole(it)
          if (!v || roles.includes(v)) return
          roles.push(v)
        })
        const primary = r0 || (roles.length ? roles[0] : '')
        this.currentRole = primary
        this.currentRoles = roles
        this.canEdit = primary === 'developer' || primary === 'admin_2' || roles.includes('developer') || roles.includes('admin_2')
      } catch (e) {
        this.currentRole = ''
        this.currentRoles = []
        this.canEdit = false
      }
    },
    async initUserAndProjects() {
      try {
        let cur = {}
        if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
          const raw = uni.getStorageSync('current_user')
          cur = raw != null ? raw : {}
        }
        const username = cur && cur.username ? String(cur.username) : ''
        const company = cur && cur.company ? String(cur.company) : ''
        const department = cur && cur.department ? String(cur.department) : ''
        const departments = this.normalizeDepartmentList(
          cur && cur.departments ? cur.departments : null,
          department
        )
        this.currentUserUsername = username
        this.currentUserCompany = company
        this.currentUserDepartment = department
        this.currentUserDepartments = departments
        const allowAccess = this.isMaintenanceDepartment() || this.hasManagerRole(cur) || this.hasAdmin2Role(cur)
        if (!allowAccess) {
          this.projects = []
          this.handleDepartmentDenied()
          return
        }
        this.initCurrentUserRole(cur)
        await this.loadProjectsFromCloud()
      } catch (e) {
        this.projects = []
      }
    },
    async loadProjectsFromCloud() {
      try {
        const res = await uniCloud.callFunction({
          name: 'project-info',
          data: {
            action: 'list',
            data: {
              company: this.currentUserCompany,
              page: 1,
              pageSize: 100
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && Array.isArray(rr.data)) {
          this.projects = rr.data
          this.currentPage = 1
        }
      } catch (e) {}
    },
    handleSearch() {
      this.activeRowIndex = -1
      this.currentPage = 1
    },
    handleDispatchFilterChange(e) {
      const idx = Number(e && e.detail && e.detail.value != null ? e.detail.value : 0)
      if (isNaN(idx)) {
        this.dispatchFilterIndex = 0
        return
      }
      const options = Array.isArray(this.dispatchFilterOptions) ? this.dispatchFilterOptions : []
      if (!options.length) {
        this.dispatchFilterIndex = 0
        return
      }
      if (idx < 0) {
        this.dispatchFilterIndex = 0
        return
      }
      if (idx >= options.length) {
        this.dispatchFilterIndex = options.length - 1
        this.currentPage = 1
        return
      }
      this.dispatchFilterIndex = idx
      this.currentPage = 1
    },
    getProjectHasOrder(project) {
      if (!project) return false
      const raw = project.hasOrder
      if (raw === true) return true
      if (raw === false || raw == null) return false
      const text = String(raw).trim().toLowerCase()
      return text === 'true' || text === '1' || text === 'yes'
    },
    getProjectDispatchState(project) {
      if (!project) return 'unassigned'
      const statusText = project.orderStatus != null ? String(project.orderStatus).trim().toLowerCase() : ''
      if (statusText === 'paused') return 'paused'
      if (statusText === 'cancelled') return 'cancelled'
      return this.getProjectHasOrder(project) ? 'assigned' : 'unassigned'
    },
    getProjectDispatchText(project) {
      const state = this.getProjectDispatchState(project)
      if (state === 'paused') return '已暂停'
      if (state === 'cancelled') return '已取消'
      if (state === 'assigned') return '已派单'
      return '未派单'
    },
    getProjectDispatchClass(project) {
      const state = this.getProjectDispatchState(project)
      if (state === 'paused') return 'dispatch-status-paused'
      if (state === 'cancelled') return 'dispatch-status-cancelled'
      if (state === 'assigned') return 'dispatch-status-assigned'
      return 'dispatch-status-unassigned'
    },
    getProjectDispatcherName(project) {
      if (!project) return '-'
      const name = project.dispatcherName != null ? String(project.dispatcherName).trim() : ''
      if (name) return name
      const username = project.dispatcherUsername != null ? String(project.dispatcherUsername).trim() : ''
      if (username) return username
      return '-'
    },
    getProjectDispatchTime(project) {
      if (!project) return '-'
      const raw = project.dispatchTime
      if (typeof raw === 'number' && raw > 0) {
        const d = new Date(raw)
        const y = d.getFullYear()
        const m = String(d.getMonth() + 1).padStart(2, '0')
        const day = String(d.getDate()).padStart(2, '0')
        const h = String(d.getHours()).padStart(2, '0')
        const mm = String(d.getMinutes()).padStart(2, '0')
        return `${y}-${m}-${day} ${h}:${mm}`
      }
      if (raw != null) {
        const text = String(raw).trim()
        if (text) return text
      }
      return '-'
    },
    getProjectWorkerName(project) {
      if (!project) return '-'
      const name = project.workerName != null ? String(project.workerName).trim() : ''
      if (name) return name
      const username = project.workerUsername != null ? String(project.workerUsername).trim() : ''
      if (username) return username
      return '-'
    },
    getProjectDebuggerName(project) {
      if (!project) return '-'
      const name = project.debuggername != null ? String(project.debuggername).trim() : ''
      if (name) return name
      const username = project.debuggerUsername != null ? String(project.debuggerUsername).trim() : ''
      if (username) return username
      return '-'
    },
    handleAdd() {
      if (!this.canEdit) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '无权限编辑',
            icon: 'none'
          })
        }
        return
      }
      this.showAddDialog = true
      this.newProjectName = ''
      this.newAttachmentText = ''
      this.newAttachmentFileId = ''
      this.newAttachmentCloudPath = ''
      this.newAttachments = []
    },
    handleEdit() {
      if (!this.canEdit) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '无权限维护',
            icon: 'none'
          })
        }
        return
      }
      this.maintenanceMode = !this.maintenanceMode
      if (!this.maintenanceMode) {
        this.selectedProjectIds = []
      } else {
        this.activeRowIndex = -1
      }
    },
    setActiveRow(index) {
      this.activeRowIndex = index
    },
    isProjectSelected(project) {
      if (!project || !project.id) return false
      return this.selectedProjectIds.includes(project.id)
    },
    toggleSelectProject(project) {
      if (!this.maintenanceMode || !project || !project.id) return
      const id = project.id
      const list = Array.isArray(this.selectedProjectIds) ? this.selectedProjectIds.slice() : []
      const idx = list.indexOf(id)
      if (idx >= 0) {
        list.splice(idx, 1)
      } else {
        list.push(id)
      }
      this.selectedProjectIds = list
    },
    selectAllVisible() {
      const ids = (this.pagedProjects || [])
        .map(p => (p && p.id ? String(p.id) : ''))
        .filter(v => !!v)
      this.selectedProjectIds = ids
    },
    invertSelection() {
      const ids = (this.pagedProjects || [])
        .map(p => (p && p.id ? String(p.id) : ''))
        .filter(v => !!v)
      if (!ids.length) return
      const current = Array.isArray(this.selectedProjectIds) ? this.selectedProjectIds : []
      const next = ids.filter(id => !current.includes(id))
      this.selectedProjectIds = next
    },
    goPrevPage() {
      if (this.effectiveCurrentPage > 1) {
        this.currentPage = this.effectiveCurrentPage - 1
        this.activeRowIndex = -1
      }
    },
    goNextPage() {
      if (this.effectiveCurrentPage < this.totalPages) {
        this.currentPage = this.effectiveCurrentPage + 1
        this.activeRowIndex = -1
      }
    },
    handleBatchDelete() {
      if (!this.canEdit) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '无权限删除',
            icon: 'none'
          })
        }
        return
      }
      const ids = Array.isArray(this.selectedProjectIds) ? this.selectedProjectIds.slice() : []
      if (!ids.length) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请先选择要删除的工程',
            icon: 'none'
          })
        }
        return
      }
      const doDelete = async () => {
        try {
          const resp = await uniCloud.callFunction({
            name: 'project-info',
            data: {
              action: 'batchDelete',
              data: {
                ids,
                company: this.currentUserCompany || ''
              }
            }
          })
          const rr = resp && resp.result ? resp.result : null
          if (rr && rr.code === 200) {
            if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
              uni.showToast({
                title: '批量删除成功',
                icon: 'success'
              })
            }
            this.selectedProjectIds = []
            await this.loadProjectsFromCloud()
          } else {
            const msg = (rr && rr.message) || '批量删除失败'
            if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
              uni.showToast({
                title: msg,
                icon: 'none'
              })
            }
          }
        } catch (e) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '批量删除失败',
              icon: 'none'
            })
          }
        }
      }
      if (typeof uni !== 'undefined' && uni && typeof uni.showModal === 'function') {
        uni.showModal({
          title: '确认删除',
          content: `确定删除选中的 ${ids.length} 条工程信息吗？删除后不可恢复`,
          confirmColor: '#e74c3c',
          success: res => {
            if (res && res.confirm) {
              doDelete()
            }
          }
        })
      } else {
        doDelete()
      }
    },
    handleImportMaterials(project) {
      if (!project || !project.name) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '工程信息有误',
            icon: 'none'
          })
        }
        return
      }
      this.chooseImportFile(async file => {
        if (!file) return
        await this.handleImportFileForProject(project, file)
      })
    },
    chooseImportFile(onFileSelected) {
      const canPlusChooseFile = typeof plus !== 'undefined' && plus && plus.io && typeof plus.io.chooseFile === 'function'
      const hasChooseFile = typeof uni !== 'undefined' && typeof uni.chooseFile === 'function'
      const hasChooseMessageFile = typeof uni !== 'undefined' && typeof uni.chooseMessageFile === 'function'
      if (canPlusChooseFile) {
        plus.io.chooseFile(
          {
            title: '选择工程文件（Excel/CSV）',
            filetypes: ['xlsx', 'xls', 'csv'],
            multiple: false
          },
          res => {
            const files = res && res.files ? res.files : []
            const fileInfo = files && files.length > 0 ? files[0] : null
            if (fileInfo && fileInfo.path) {
              const name = fileInfo.name || fileInfo.path.split('/').pop() || '工程导入.csv'
              const pseudoFile = {
                name,
                path: fileInfo.path,
                size: fileInfo.size || 0
              }
              if (typeof onFileSelected === 'function') {
                onFileSelected(pseudoFile)
              }
            } else if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
              uni.showToast({
                title: '未选择文件',
                icon: 'none'
              })
            }
          },
          err => {
            console.error('选择文件失败', err)
            if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
              uni.showToast({
                title: '选择文件失败',
                icon: 'none'
              })
            }
          }
        )
        return
      }
      if (hasChooseFile) {
        uni.chooseFile({
          count: 1,
          extension: ['.xlsx', '.xls', '.csv'],
          success: res => {
            const fileList = res && res.tempFiles ? res.tempFiles : []
            const file = fileList && fileList.length > 0 ? fileList[0] : null
            if (file) {
              if (typeof onFileSelected === 'function') {
                onFileSelected(file)
              }
            } else {
              uni.showToast({
                title: '未选择文件',
                icon: 'none'
              })
            }
          },
          fail: err => {
            console.error('选择文件失败', err)
            uni.showToast({
              title: '选择文件失败',
              icon: 'none'
            })
          }
        })
        return
      }
      if (hasChooseMessageFile) {
        uni.chooseMessageFile({
          count: 1,
          type: 'file',
          success: res => {
            const fileList = res && res.tempFiles ? res.tempFiles : []
            const file = fileList && fileList.length > 0 ? fileList[0] : null
            if (file && file.name) {
              const lower = String(file.name).toLowerCase()
              const isSupported = lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv')
              if (isSupported) {
                if (typeof onFileSelected === 'function') {
                  onFileSelected(file)
                }
              } else {
                uni.showToast({
                  title: '仅支持 Excel(.xlsx, .xls) 或 CSV(.csv) 文件',
                  icon: 'none'
                })
              }
            } else {
              uni.showToast({
                title: '未选择文件',
                icon: 'none'
              })
            }
          },
          fail: err => {
            console.error('选择文件失败', err)
            uni.showToast({
              title: '选择文件失败',
              icon: 'none'
            })
          }
        })
        return
      }
      if (typeof document !== 'undefined') {
        const input = document.createElement('input')
        input.type = 'file'
        input.accept = '.xlsx,.xls,.csv'
        input.style.display = 'none'
        input.onchange = event => {
          const file = event.target.files[0]
          if (file && typeof onFileSelected === 'function') {
            onFileSelected(file)
          }
        }
        document.body.appendChild(input)
        input.click()
        document.body.removeChild(input)
        return
      }
      if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
        uni.showToast({
          title: '当前环境不支持文件导入，请在支持文件选择的终端（如PC浏览器）导入',
          icon: 'none'
        })
      }
    },
    async handleImportFileForProject(project, file) {
      const name = project && project.name ? String(project.name).trim() : ''
      if (!name) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '工程名称为空，无法导入',
            icon: 'none'
          })
        }
        return
      }
      if (typeof uni !== 'undefined' && uni && typeof uni.showLoading === 'function') {
        uni.showLoading({
          title: '正在导入物料...'
        })
      }
      try {
        if (file.size > 5 * 1024 * 1024) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '文件过大，请选择小于 5MB 的文件',
              icon: 'none'
            })
          }
          return
        }
        const fileExtension = file.name.split('.').pop().toLowerCase()
        let importedData = []
        if (fileExtension === 'csv') {
          importedData = await this.parseCSVFile(file)
        } else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
          importedData = await this.parseExcelFile(file)
        } else {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '仅支持 Excel(.xlsx, .xls) 或 CSV(.csv) 文件',
              icon: 'none',
              duration: 3000
            })
          }
          return
        }
        if (!Array.isArray(importedData) || importedData.length === 0) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '文件中没有有效数据，请检查格式',
              icon: 'none',
              duration: 3000
            })
          }
          return
        }
        let normalized = importedData
          .map(item => {
            const materialCode = item && item.materialCode != null ? String(item.materialCode).trim() : ''
            const materialName = item && item.materialName != null ? String(item.materialName).trim() : ''
            const specification = item && item.specification != null ? String(item.specification).trim() : ''
            const unit = item && item.unit != null ? String(item.unit).trim() : ''
            const rawQty =
              item && item.quantity != null ? item.quantity : item && item.design_quantity != null ? item.design_quantity : 0
            const num = rawQty != null && rawQty !== '' ? Number(rawQty) : 0
            const quantity = isNaN(num) ? 0 : num
            return {
              materialCode,
              materialName,
              specification,
              unit,
              quantity
            }
          })
          .filter(item => item.materialCode && item.materialName)
        if (normalized.length === 0) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '文件中没有有效的物料数据',
              icon: 'none',
              duration: 3000
            })
          }
          return
        }
        let existingRows = []
        try {
          const res = await uniCloud.callFunction({
            name: 'project-materials',
            data: {
              action: 'getByProject',
              projectName: name
            }
          })
          const rr = res && res.result ? res.result : {}
          if (rr && rr.success && Array.isArray(rr.data)) {
            existingRows = rr.data
          }
        } catch (e) {}
        const existingMap = {}
        existingRows.forEach(row => {
          if (!row) return
          const key = [
            row.materialCode != null ? String(row.materialCode).trim() : '',
            row.materialName != null ? String(row.materialName).trim() : '',
            row.specification != null ? String(row.specification).trim() : '',
            row.unit != null ? String(row.unit).trim() : ''
          ].join('|')
          if (!key) return
          const qtyRaw = row.quantity != null ? row.quantity : 0
          const qty = !isNaN(Number(qtyRaw)) ? Number(qtyRaw) : 0
          existingMap[key] = (existingMap[key] || 0) + qty
        })
        const importMap = {}
        normalized.forEach(item => {
          const key = [item.materialCode, item.materialName, item.specification, item.unit].join('|')
          if (!key) return
          importMap[key] = (importMap[key] || 0) + (item.quantity || 0)
        })
        const allKeys = {}
        Object.keys(existingMap).forEach(k => {
          allKeys[k] = true
        })
        Object.keys(importMap).forEach(k => {
          allKeys[k] = true
        })
        const previewRows = []
        Object.keys(allKeys).forEach(key => {
          const parts = key.split('|')
          const materialCode = parts[0] || ''
          const materialName = parts[1] || ''
          const specification = parts[2] || ''
          const unit = parts[3] || ''
          const oldQuantity = existingMap[key] || 0
          const importedQuantity = importMap[key] != null ? importMap[key] : 0
          const finalQuantity = importedQuantity > 0 ? importedQuantity : oldQuantity
          let remarkType = 'new'
          if (oldQuantity > 0 && importedQuantity > 0) {
            remarkType = 'cover'
          } else if (oldQuantity > 0 && importedQuantity === 0) {
            remarkType = 'keep'
          } else if (oldQuantity === 0 && importedQuantity > 0) {
            remarkType = 'new'
          }
          previewRows.push({
            materialCode,
            materialName,
            specification,
            unit,
            oldQuantity,
            importedQuantity,
            finalQuantity,
            remarkType
          })
        })
        this.importPreviewProjectName = name
        this.importPreviewRows = previewRows
        this.pendingImportData = {
          type: 'project-materials',
          projectName: name
        }
        this.showImportPreviewModal = true
      } finally {
        if (typeof uni !== 'undefined' && uni && typeof uni.hideLoading === 'function') {
          uni.hideLoading()
        }
      }
    },
    cancelImportPreview() {
      this.showImportPreviewModal = false
      this.importPreviewProjectName = ''
      this.importPreviewRows = []
      this.pendingImportData = null
    },
    async confirmImportPreview() {
      const payload = this.pendingImportData
      if (!payload || payload.type !== 'project-materials') {
        this.cancelImportPreview()
        return
      }
      const name = payload.projectName
      const rows = Array.isArray(this.importPreviewRows) ? this.importPreviewRows : []
      if (!name || rows.length === 0) {
        this.cancelImportPreview()
        return
      }
      const company =
        this.currentUserCompany != null ? String(this.currentUserCompany) : ''
      const materials = rows.map(item => ({
        materialCode: item.materialCode,
        materialName: item.materialName,
        specification: item.specification,
        unit: item.unit,
        quantity:
          item && typeof item.finalQuantity === 'number'
            ? item.finalQuantity
            : item && typeof item.newQuantity === 'number'
              ? item.newQuantity
              : item && typeof item.importedQuantity === 'number'
                ? item.importedQuantity
                : item && typeof item.oldQuantity === 'number'
                  ? item.oldQuantity
                  : 0
      }))
      try {
        const res = await uniCloud.callFunction({
          name: 'project-materials',
          data: {
            action: 'importProject',
            projectName: name,
            materials,
            company
          }
        })
        const rr = res && res.result ? res.result : {}
        const code = typeof rr.code === 'number' ? rr.code : 500
        if (code === 200) {
          const count = Array.isArray(materials) ? materials.length : 0
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: `工程“${name}”导入${count}条物料`,
              icon: 'success',
              duration: 3000
            })
          }
        } else if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: rr.message || '物料导入失败，请检查文件',
            icon: 'none'
          })
        }
      } catch (error) {
        console.error('工程物料导入失败:', error)
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '物料导入失败，请检查文件',
            icon: 'none'
          })
        }
      } finally {
        this.cancelImportPreview()
      }
    },
    async parseCSVFile(file) {
      return new Promise((resolve, reject) => {
        const isPlusFile =
          typeof plus !== 'undefined' && plus && plus.io && file && typeof file.path === 'string'
        if (isPlusFile) {
          const localPath = file.path
          plus.io.resolveLocalFileSystemURL(
            localPath,
            entry => {
              entry.file(
                plusFile => {
                  const reader = new plus.io.FileReader()
                  reader.onloadend = e => {
                    try {
                      let csv = e.target && e.target.result ? String(e.target.result) : ''
                      if (csv && csv.charCodeAt(0) === 0xfeff) {
                        csv = csv.slice(1)
                      }
                      const data = this.parseCSVContent(csv)
                      resolve(data)
                    } catch (err) {
                      console.error('CSV解析错误:', err)
                      reject(err)
                    }
                  }
                  reader.onerror = () => reject(new Error('文件读取失败'))
                  reader.readAsText(plusFile, 'utf-8')
                },
                err => {
                  reject(err)
                }
              )
            },
            err => {
              reject(err)
            }
          )
          return
        }
        const reader = new FileReader()
        reader.onload = e => {
          try {
            const arrayBuffer = e.target.result
            let csv = ''
            const encodings = ['utf-8', 'gbk', 'gb2312', 'big5']
            let decoded = false
            for (let i = 0; i < encodings.length; i++) {
              try {
                const decoder = new TextDecoder()
                csv = decoder.decode(arrayBuffer)
                if (!csv.includes('�') && csv.length > 0) {
                  decoded = true
                  break
                }
              } catch (e2) {
                continue
              }
            }
            if (!decoded) {
              const decoder = new TextDecoder()
              csv = decoder.decode(arrayBuffer)
            }
            if (csv && csv.charCodeAt(0) === 0xfeff) {
              csv = csv.slice(1)
            }
            const data = this.parseCSVContent(csv)
            resolve(data)
          } catch (error) {
            console.error('CSV解析错误:', error)
            reject(error)
          }
        }
        reader.onerror = () => reject(new Error('文件读取失败'))
        reader.readAsArrayBuffer(file)
      })
    },
    async parseExcelFile(file) {
      if (typeof uniCloud === 'undefined') {
        throw new Error('当前环境不支持Excel解析，请在支持uniCloud的环境导入或使用CSV')
      }
      return new Promise((resolve, reject) => {
        const isPlusFile =
          typeof plus !== 'undefined' && plus && plus.io && file && typeof file.path === 'string'
        const convertToBase64AndRequest = async arrayBuffer => {
          try {
            const bytes = new Uint8Array(arrayBuffer)
            let binary = ''
            for (let i = 0; i < bytes.byteLength; i++) {
              binary += String.fromCharCode(bytes[i])
            }
            let base64 = ''
            if (typeof btoa === 'function') {
              base64 = btoa(binary)
            } else if (typeof Buffer !== 'undefined') {
              base64 = Buffer.from(bytes).toString('base64')
            }
            const res = await uniCloud.callFunction({
              name: 'project-materials',
              data: {
                action: 'parseProjectExcel',
                fileBase64: base64,
                filename: file && file.name ? String(file.name) : '工程导入.xlsx'
              }
            })
            const result = res && res.result ? res.result : {}
            if (result.code !== 200) {
              const msg = result && result.message ? String(result.message) : 'Excel解析失败'
              reject(new Error(msg))
              return
            }
            const data =
              result.data && Array.isArray(result.data.materials) ? result.data.materials : []
            resolve(data)
          } catch (err) {
            reject(err)
          }
        }
        if (isPlusFile) {
          const localPath = file.path
          plus.io.resolveLocalFileSystemURL(
            localPath,
            entry => {
              entry.file(
                plusFile => {
                  const reader = new plus.io.FileReader()
                  reader.onloadend = e => {
                    if (!e.target || !e.target.result) {
                      reject(new Error('文件读取失败'))
                      return
                    }
                    convertToBase64AndRequest(e.target.result)
                  }
                  reader.onerror = () => reject(new Error('文件读取失败'))
                  reader.readAsArrayBuffer(plusFile)
                },
                err => {
                  reject(err)
                }
              )
            },
            err => {
              reject(err)
            }
          )
          return
        }
        const reader = new FileReader()
        reader.onload = e => {
          if (!e.target || !e.target.result) {
            reject(new Error('文件读取失败'))
            return
          }
          convertToBase64AndRequest(e.target.result)
        }
        reader.onerror = () => reject(new Error('文件读取失败'))
        reader.readAsArrayBuffer(file)
      })
    },
    parseCSVContent(csv) {
      const lines = this.parseCSVLines(csv)
      if (!lines || lines.length < 3) {
        return []
      }
      const projectNameLine = lines[0]
      let projectName = ''
      if (projectNameLine && projectNameLine.length > 0) {
        const parts = projectNameLine
          .map(col => (col != null ? `${col}`.trim() : ''))
          .filter(col => col.length > 0)
        if (parts.length > 0) {
          projectName = parts.join(' ')
        }
      }
      if (projectName == null || projectName.length === 0) {
        projectName = '未命名工程'
      }
      const data = []
      for (let i = 2; i < lines.length; i++) {
        const values = lines[i]
        if (!values || values.length < 5) {
          continue
        }
        let materialCode
        let materialName
        let specification
        let unit
        let quantity
        if (values.length >= 6) {
          materialCode = (values[1] ?? '').trim()
          materialName = (values[2] ?? '').trim()
          specification = (values[3] ?? '').trim()
          unit = (values[4] ?? '').trim()
          const parsedQuantityWithSeq = parseFloat(values[5])
          quantity = isNaN(parsedQuantityWithSeq) ? 0 : parsedQuantityWithSeq
        } else {
          materialCode = (values[0] ?? '').trim()
          materialName = (values[1] ?? '').trim()
          specification = (values[2] ?? '').trim()
          unit = (values[3] ?? '').trim()
          const parsedQuantityNoSeq = parseFloat(values[4])
          quantity = isNaN(parsedQuantityNoSeq) ? 0 : parsedQuantityNoSeq
        }
        const item = {
          projectName: projectName,
          materialCode: materialCode,
          materialName: materialName,
          specification: specification,
          unit: unit,
          quantity: quantity
        }
        if (item.materialCode && item.materialName) {
          data.push(item)
        }
      }
      return data
    },
    parseCSVLines(csv) {
      const lines = []
      const rows = csv.split(/\r?\n/)
      for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
        let row = rows[rowIndex].trim()
        if (row == null || row.length === 0) continue
        const values = []
        let current = ''
        let inQuotes = false
        let escapeNext = false
        for (let i = 0; i < row.length; i++) {
          const char = row[i]
          const nextChar = i < row.length - 1 ? row[i + 1] : null
          if (escapeNext) {
            current += char
            escapeNext = false
          } else if (char === '\\') {
            escapeNext = true
          } else if (char === '"') {
            if (inQuotes && nextChar === '"') {
              current += '"'
              i++
            } else {
              inQuotes = !inQuotes
            }
          } else if ((char === ',' || char === ';') && !inQuotes) {
            values.push(this.cleanCSVValue(current))
            current = ''
          } else {
            current += char
          }
        }
        values.push(this.cleanCSVValue(current))
        if (values.some(val => val.length > 0)) {
          lines.push(values)
        }
      }
      return lines
    },
    cleanCSVValue(value) {
      if (value == null || value.length === 0) return ''
      let v = value.trim()
      if (
        (v.startsWith('"') && v.endsWith('"')) ||
        (v.startsWith("'") && v.endsWith("'"))
      ) {
        v = v.slice(1, -1)
      }
      v = v.replace(/\\"/g, '"').replace(/\\'/g, "'").replace(/\\\\/g, '\\')
      return v.trim()
    },
    async handleBatchExport() {
      const ids = Array.isArray(this.selectedProjectIds) ? this.selectedProjectIds.slice() : []
      if (!ids.length) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请先选择要导出的工程',
            icon: 'none'
          })
        }
        return
      }
      const list = (this.filteredProjects || []).filter(
        p => p && p.id && ids.includes(p.id)
      )
      if (!list.length) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '未找到可导出的工程',
            icon: 'none'
          })
        }
        return
      }
      if (typeof uni !== 'undefined' && uni && typeof uni.showLoading === 'function') {
        uni.showLoading({
          title: '正在生成导出文件...'
        })
      }
      const enriched = []
      for (let i = 0; i < list.length; i++) {
        const item = list[i]
        if (!item) continue
        const attText = this.formatAttachmentInfo(item)
        let downloadUrl = ''
        let fileId = ''
        if (Array.isArray(item.attachments) && item.attachments.length > 0) {
          const first = item.attachments[0] || {}
          fileId = first.fileID || ''
        } else if (item.fileID) {
          fileId = item.fileID
        }
        if (fileId && typeof uniCloud !== 'undefined' && uniCloud && typeof uniCloud.getTempFileURL === 'function') {
          try {
            const urlRes = await uniCloud.getTempFileURL({ fileList: [fileId] })
            if (urlRes && urlRes.fileList && urlRes.fileList.length > 0) {
              const it = urlRes.fileList[0]
              downloadUrl = it.tempFileURL || it.url || ''
            }
          } catch (e) {}
        }
        enriched.push({
          index: i + 1,
          name: item.name || '',
          createTime: item.createTime || '',
          updateTime: item.updateTime || '',
          attachmentInfo: attText || '',
          downloadUrl
        })
      }
      if (typeof uni !== 'undefined' && uni && typeof uni.hideLoading === 'function') {
        uni.hideLoading()
      }
      if (!enriched.length) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '未获取到可导出的工程',
            icon: 'none'
          })
        }
        return
      }
      const csv = this.buildProjectCsv(enriched)
      const filename = '工程明细_' + this.formatDateForFilename(Date.now()) + '.csv'
      this.downloadCsv(csv, filename)
    },
    buildProjectCsv(list) {
      const rows = []
      const head = ['序号', '工程名称', '创建日期', '修改日期', '附件信息', '附件下载链接']
      rows.push(head.join(','))
      const safe = val => {
        const v = val == null ? '' : String(val)
        if (v.includes('"') || v.includes(',') || v.includes('\n') || v.includes('\r')) {
          return '"' + v.replace(/"/g, '""') + '"'
        }
        return v
      }
      ;(list || []).forEach((item, index) => {
        if (!item) return
        const row = [
          safe(item.index != null ? item.index : index + 1),
          safe(item.name || ''),
          safe(item.createTime || ''),
          safe(item.updateTime || ''),
          safe(item.attachmentInfo || ''),
          safe(item.downloadUrl || '')
        ]
        rows.push(row.join(','))
      })
      return rows.join('\r\n')
    },
    formatDateForFilename(ts) {
      const n = typeof ts === 'number' ? ts : 0
      if (!n) return ''
      const d = new Date(n)
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}${m}${day}`
    },
    downloadCsv(csvContent, filename) {
      const hasWindow = typeof window !== 'undefined'
      const hasDocument = typeof document !== 'undefined'
      if (!hasWindow || !hasDocument) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '导出仅支持H5端',
            icon: 'none'
          })
        }
        return
      }
      try {
        const blob = new Blob([csvContent], {
          type: 'text/csv;charset=utf-8;'
        })
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = filename || 'projects.csv'
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        window.URL.revokeObjectURL(url)
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '导出失败',
            icon: 'none'
          })
        }
      }
    },
    formatDate(v) {
      if (!v) return '-'
      return String(v)
    },
    normalizeProjectName(name) {
      if (name == null) return ''
      return String(name).replace(/\s+/g, '').toLowerCase()
    },
    levenshteinDistance(a, b) {
      const s = a == null ? '' : String(a)
      const t = b == null ? '' : String(b)
      const n = s.length
      const m = t.length
      if (!n) return m
      if (!m) return n
      const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
      for (let i = 0; i <= n; i++) dp[i][0] = i
      for (let j = 0; j <= m; j++) dp[0][j] = j
      for (let i = 1; i <= n; i++) {
        for (let j = 1; j <= m; j++) {
          const cost = s[i - 1] === t[j - 1] ? 0 : 1
          const del = dp[i - 1][j] + 1
          const ins = dp[i][j - 1] + 1
          const sub = dp[i - 1][j - 1] + cost
          dp[i][j] = Math.min(del, ins, sub)
        }
      }
      return dp[n][m]
    },
    computeNameSimilarity(a, b) {
      const s = this.normalizeProjectName(a)
      const t = this.normalizeProjectName(b)
      if (!s && !t) return 1
      if (!s || !t) return 0
      const maxLen = Math.max(s.length, t.length)
      if (!maxLen) return 1
      const dist = this.levenshteinDistance(s, t)
      const score = 1 - dist / maxLen
      if (score < 0) return 0
      if (score > 1) return 1
      return score
    },
    extractProjectNameFromFilename(filename) {
      const fullName = filename == null ? '' : String(filename).trim()
      if (!fullName) return ''
      const dotIndex = fullName.lastIndexOf('.')
      if (dotIndex > 0) {
        return fullName.slice(0, dotIndex).trim()
      }
      return fullName
    },
    findBestProjectNameMatch(targetName, options = {}) {
      const candidates = Array.isArray(options.existingNames) ? options.existingNames : []
      const targetNormalized = this.normalizeProjectName(targetName)
      let bestName = ''
      let bestSimilarity = 0
      let exactMatched = false
      for (let i = 0; i < candidates.length; i++) {
        const current = candidates[i]
        const currentName = current == null ? '' : String(current).trim()
        if (!currentName) continue
        const currentNormalized = this.normalizeProjectName(currentName)
        if (!currentNormalized) continue
        if (targetNormalized && currentNormalized === targetNormalized) {
          bestName = currentName
          bestSimilarity = 1
          exactMatched = true
          break
        }
        const sim = this.computeNameSimilarity(targetNormalized, currentNormalized)
        if (sim > bestSimilarity) {
          bestSimilarity = sim
          bestName = currentName
        }
      }
      if (!exactMatched && options.extraNormalizedNames instanceof Set) {
        const values = Array.from(options.extraNormalizedNames)
        for (let i = 0; i < values.length; i++) {
          const normalized = values[i] == null ? '' : String(values[i]).trim()
          if (!normalized) continue
          if (targetNormalized && normalized === targetNormalized) {
            bestName = targetName
            bestSimilarity = 1
            exactMatched = true
            break
          }
          const sim = this.computeNameSimilarity(targetNormalized, normalized)
          if (sim > bestSimilarity) {
            bestSimilarity = sim
            bestName = normalized
          }
        }
      }
      return {
        similarity: bestSimilarity,
        matchedName: bestName,
        exactMatched
      }
    },
    confirmPossibleDuplicateImport(name, matchedName, similarity) {
      return new Promise(resolve => {
        if (typeof uni === 'undefined' || !uni || typeof uni.showModal !== 'function') {
          resolve(true)
          return
        }
        const percent = Math.round(similarity * 100)
        uni.showModal({
          title: '可能重复',
          content: `工程名称“${name}”与“${matchedName || '已有工程'}”重复率约${percent}%，是否继续导入？`,
          confirmText: '继续导入',
          cancelText: '取消',
          success: res => {
            resolve(!!(res && res.confirm))
          },
          fail: () => resolve(false)
        })
      })
    },
    async checkDuplicateProjectNameBeforeImport(name, options = {}) {
      const projectName = name == null ? '' : String(name).trim()
      const normalized = this.normalizeProjectName(projectName)
      if (!normalized) {
        return {
          blocked: true,
          reason: '工程名称为空'
        }
      }
      const existingNames = Array.isArray(options.existingNames)
        ? options.existingNames
        : (this.projects || []).map(p => (p && p.name ? String(p.name) : '')).filter(v => !!v)
      const match = this.findBestProjectNameMatch(projectName, {
        existingNames,
        extraNormalizedNames: options.extraNormalizedNames
      })
      const forbidThreshold =
        options && typeof options.similarityForbid === 'number'
          ? options.similarityForbid
          : 1
      const confirmThreshold =
        options && typeof options.similarityConfirm === 'number'
          ? options.similarityConfirm
          : 0.9
      if (match.exactMatched || match.similarity >= forbidThreshold) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showModal === 'function') {
          uni.showModal({
            title: '禁止导入',
            content: `工程名称“${projectName}”与已有工程“${match.matchedName || projectName}”重复率100%，禁止导入。`,
            showCancel: false
          })
        }
        return {
          blocked: true,
          reason: '工程名称重复率100%，禁止导入'
        }
      }
      if (match.similarity > confirmThreshold && match.similarity < forbidThreshold) {
        const confirmed = await this.confirmPossibleDuplicateImport(
          projectName,
          match.matchedName || '已有工程',
          match.similarity
        )
        if (!confirmed) {
          return {
            blocked: true,
            reason: `工程名称重复率${Math.round(match.similarity * 100)}%，已取消导入`
          }
        }
      }
      return {
        blocked: false,
        reason: ''
      }
    },
    buildImportFailureLogText(list) {
      const rows = Array.isArray(list) ? list : []
      const lines = ['导入失败日志', `失败总数：${rows.length}`, '未导入工程：']
      rows.forEach((item, idx) => {
        const name = item && item.projectName ? String(item.projectName) : '未命名工程'
        const reason = item && item.reason ? String(item.reason) : '导入失败'
        lines.push(`${idx + 1}. ${name}（${reason}）`)
      })
      return lines.join('\n')
    },
    showImportFailureLog(logText) {
      const text = logText ? String(logText) : ''
      if (!text) return
      if (typeof uni !== 'undefined' && uni && typeof uni.showModal === 'function') {
        uni.showModal({
          title: '导入失败日志',
          content: text,
          showCancel: true,
          cancelText: '关闭',
          confirmText: '复制日志',
          success: res => {
            if (res && res.confirm) {
              this.copyImportFailureLog(text)
            }
          }
        })
      }
    },
    copyImportFailureLog(text) {
      const content = text ? String(text) : ''
      if (!content) return
      if (typeof uni !== 'undefined' && uni && typeof uni.setClipboardData === 'function') {
        uni.setClipboardData({
          data: content,
          success: () => {
            if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
              uni.showToast({
                title: '日志已复制',
                icon: 'success'
              })
            }
          },
          fail: () => {
            if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
              uni.showToast({
                title: '复制失败',
                icon: 'none'
              })
            }
          }
        })
      }
    },
    async handleBatchImportZip() {
      if (!this.canEdit) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '无权限导入',
            icon: 'none'
          })
        }
        return
      }
      const that = this
      function validateZipFile(file) {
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
          lower.endsWith('.zip') ||
          lower.endsWith('.rar') ||
          lower.endsWith('.7z')
        if (!ok) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: '仅支持zip/rar/7z压缩包',
              icon: 'none'
            })
          }
          return false
        }
        return true
      }
      async function importOneZip(file, forcedProjectName) {
        try {
          const realFile = file && file.file ? file.file : file
          const arrayBuffer = await new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = e => resolve(e.target.result)
            reader.onerror = () => reject(new Error('文件读取失败'))
            reader.readAsArrayBuffer(realFile)
          })
          const uint8Array = new Uint8Array(arrayBuffer)
          let binary = ''
          for (let i = 0; i < uint8Array.length; i++) {
            binary += String.fromCharCode(uint8Array[i])
          }
          const base64 = typeof btoa === 'function' ? btoa(binary) : ''
          const uploadRes = await uniCloud.callFunction({
            name: 'project-info',
            data: {
              action: 'uploadAttachment',
              data: {
                filename: file.name,
                fileBase64: base64,
                uploaderUsername: that.currentUserUsername,
                uploaderCompany: that.currentUserCompany
              }
            }
          })
          const ur = uploadRes && uploadRes.result ? uploadRes.result : null
          if (!ur || ur.code !== 200 || !ur.data) {
            return false
          }
          const attachment = {
            filename: ur.data.filename || file.name,
            fileID: ur.data.fileID || '',
            cloudPath: ur.data.cloudPath || ''
          }
          if (!attachment.fileID) {
            return false
          }
          let projectName = forcedProjectName == null ? '' : String(forcedProjectName).trim()
          if (!projectName) {
            projectName = that.extractProjectNameFromFilename(file && file.name ? file.name : '') || '未命名工程'
          }
          const addRes = await uniCloud.callFunction({
            name: 'project-info',
            data: {
              action: 'add',
              data: {
                projectName,
                projectType: '',
                workArea: '',
                company: that.currentUserCompany || '',
                attachment,
                attachments: [attachment],
                uploaderUsername: that.currentUserUsername || '',
                uploaderCompany: that.currentUserCompany || ''
              }
            }
          })
          const ar = addRes && addRes.result ? addRes.result : null
          if (!ar || ar.code !== 200) {
            return false
          }
          return true
        } catch (e) {
          return false
        }
      }
      if (typeof uni === 'undefined' || !uni) {
        return
      }
      const choose = (opts) => {
        if (typeof uni.chooseFile === 'function') {
          uni.chooseFile(opts)
        } else if (typeof uni.chooseMessageFile === 'function') {
          uni.chooseMessageFile(Object.assign({}, opts, { type: 'file' }))
        } else if (typeof uni.showToast === 'function') {
          uni.showToast({
            title: '当前端暂不支持文件选择',
            icon: 'none'
          })
        }
      }
      choose({
        count: 20,
        type: 'all',
        success: async res => {
          const files = res && res.tempFiles ? res.tempFiles : []
          if (!files.length) return
          if (typeof uni.showLoading === 'function') {
            uni.showLoading({
              title: '正在导入工程...',
              mask: true
            })
          }
          let successCount = 0
          let failCount = 0
          const failLogs = []
          const existingNames = (that.projects || [])
            .map(p => (p && p.name ? String(p.name) : ''))
            .filter(v => !!v)
          const importedNameSet = new Set()
          for (let i = 0; i < files.length; i++) {
            const file = files[i]
            const projectName =
              that.extractProjectNameFromFilename(file && file.name ? file.name : '') ||
              `未命名工程${i + 1}`
            if (!validateZipFile(file)) {
              failCount++
              failLogs.push({
                projectName,
                reason: '文件格式不支持'
              })
              continue
            }
            const duplicateCheck = await that.checkDuplicateProjectNameBeforeImport(projectName, {
              existingNames,
              extraNormalizedNames: importedNameSet
            })
            if (duplicateCheck.blocked) {
              failCount++
              failLogs.push({
                projectName,
                reason: duplicateCheck.reason || '工程名称重复，未导入'
              })
              continue
            }
            const ok = await importOneZip(file, projectName)
            if (ok) {
              successCount++
              const normalized = that.normalizeProjectName(projectName)
              if (normalized) {
                importedNameSet.add(normalized)
              }
              existingNames.push(projectName)
            } else {
              failCount++
              failLogs.push({
                projectName,
                reason: '导入失败，请检查压缩包'
              })
            }
          }
          if (typeof uni.hideLoading === 'function') {
            uni.hideLoading()
          }
          await that.loadProjectsFromCloud()
          if (typeof uni.showToast === 'function') {
            let msg = ''
            let icon = 'success'
            if (successCount && !failCount) {
              msg = '导入成功' + successCount + '个工程'
            } else if (successCount && failCount) {
              msg = '导入完成，成功' + successCount + '个，失败' + failCount + '个'
              icon = 'none'
            } else {
              msg = '导入失败，请检查文件'
              icon = 'none'
            }
            uni.showToast({
              title: msg,
              icon
            })
          }
          if (failLogs.length > 0) {
            const failureLogText = that.buildImportFailureLogText(failLogs)
            that.showImportFailureLog(failureLogText)
          }
        }
      })
    },
    async handleChooseAttachment() {
      const that = this
      function validateFile(file) {
        if (!file || !file.name) {
          uni.showToast({
            title: '请选择文件',
            icon: 'none'
          })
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
          lower.endsWith('.7z')
        if (!ok) {
          uni.showToast({
            title: '仅支持表格、Word、PDF、压缩包',
            icon: 'none'
          })
          return false
        }
        return true
      }
      async function uploadFile(file) {
        if (Array.isArray(that.newAttachments) && that.newAttachments.length >= 4) {
          uni.showToast({
            title: '每个工程最多支持4个附件',
            icon: 'none'
          })
          return
        }
        try {
          uni.showLoading({
            title: '正在上传附件...',
            mask: true
          })
          const realFile = file && file.file ? file.file : file
          const arrayBuffer = await new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = e => resolve(e.target.result)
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
                filename: file.name,
                fileBase64: base64,
                uploaderUsername: that.currentUserUsername,
                uploaderCompany: that.currentUserCompany
              }
            }
          })
          const rr = res && res.result ? res.result : null
          if (!rr || rr.code !== 200 || !rr.data) {
            const msg = rr && rr.message ? String(rr.message) : '上传失败'
            uni.showToast({
              title: msg,
              icon: 'none'
            })
            return
          }
          const item = {
            filename: rr.data.filename || file.name,
            fileID: rr.data.fileID || '',
            cloudPath: rr.data.cloudPath || ''
          }
          const list = Array.isArray(that.newAttachments) ? that.newAttachments.slice(0, 4) : []
          if (list.length >= 4) {
            uni.showToast({
              title: '每个工程最多支持4个附件',
              icon: 'none'
            })
            return
          }
          list.push(item)
          that.newAttachments = list
          const count = list.length
          that.newAttachmentText = count > 0 ? ('已选择' + count + '个附件') : ''
          const first = list[0]
          that.newAttachmentFileId = first && first.fileID ? first.fileID : ''
          that.newAttachmentCloudPath = first && first.cloudPath ? first.cloudPath : ''
          uni.showToast({
            title: '上传成功',
            icon: 'success'
          })
        } catch (e) {
          uni.showToast({
            title: '上传失败',
            icon: 'none'
          })
        } finally {
          uni.hideLoading()
        }
      }
      const remain = Array.isArray(this.newAttachments) ? Math.max(0, 4 - this.newAttachments.length) : 4
      if (!remain) {
        uni.showToast({
          title: '每个工程最多支持4个附件',
          icon: 'none'
        })
        return
      }
      if (uni && typeof uni.chooseFile === 'function') {
        uni.chooseFile({
          count: remain,
          type: 'all',
          success: async res => {
            const files = res && res.tempFiles ? res.tempFiles : []
            if (!files.length) return
            for (let i = 0; i < files.length; i++) {
              const file = files[i]
              if (!validateFile(file)) continue
              await uploadFile(file)
            }
          }
        })
      } else if (uni && typeof uni.chooseMessageFile === 'function') {
        uni.chooseMessageFile({
          count: remain,
          type: 'file',
          success: async res => {
            const files = res && res.tempFiles ? res.tempFiles : []
            if (!files.length) return
            for (let i = 0; i < files.length; i++) {
              const file = files[i]
              if (!validateFile(file)) continue
              await uploadFile(file)
            }
          }
        })
      } else {
        uni.showToast({
          title: '当前端暂不支持文件选择',
          icon: 'none'
        })
      }
    },
    handleAddCancel() {
      this.showAddDialog = false
    },
    async handleAddConfirm() {
      const name = (this.newProjectName || '').trim()
      if (!name) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请输入工程名称',
            icon: 'none'
          })
        }
        return
      }
      const duplicateCheck = await this.checkDuplicateProjectNameBeforeImport(name, {
        similarityConfirm: 0.7
      })
      if (duplicateCheck.blocked) {
        return
      }
      const now = new Date()
      const y = now.getFullYear()
      const m = String(now.getMonth() + 1).padStart(2, '0')
      const d = String(now.getDate()).padStart(2, '0')
      const dateStr = y + '-' + m + '-' + d
      let created = null
      const attachmentsForSave = Array.isArray(this.newAttachments)
        ? this.newAttachments
            .filter(it => it && it.fileID)
            .slice(0, 4)
            .map(it => ({
              fileID: it.fileID,
              filename: it.filename,
              cloudPath: it.cloudPath
            }))
        : []
      const firstAttachment =
        attachmentsForSave.length > 0
          ? attachmentsForSave[0]
          : {
              fileID: this.newAttachmentFileId || '',
              filename: this.newAttachmentText || '',
              cloudPath: this.newAttachmentCloudPath || ''
            }
      try {
        const res = await uniCloud.callFunction({
          name: 'project-info',
          data: {
            action: 'add',
            data: {
              projectName: name,
              projectType: '',
              workArea: '',
              company: this.currentUserCompany || '',
              attachment: firstAttachment,
              attachments: attachmentsForSave,
              uploaderUsername: this.currentUserUsername || '',
              uploaderCompany: this.currentUserCompany || ''
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && rr.data) {
          created = rr.data
        }
      } catch (e) {}
      const nextId = this.projects.length > 0 ? Math.max.apply(null, this.projects.map(p => p.id || 0)) + 1 : 1
      const localItem = {
        id: created && created.id ? created.id : nextId,
        name: created && created.name ? created.name : name,
        attachment:
          created && created.attachment != null
            ? created.attachment
            : firstAttachment && firstAttachment.filename
              ? firstAttachment.filename
              : this.newAttachmentText || '',
        attachments:
          created && Array.isArray(created.attachments) && created.attachments.length
            ? created.attachments
            : attachmentsForSave,
        createTime: created && created.createTime ? created.createTime : dateStr,
        updateTime: created && created.updateTime ? created.updateTime : dateStr
      }
      this.projects = this.projects.concat([localItem])
      this.showAddDialog = false
      this.newProjectName = ''
      this.newAttachmentText = ''
      this.newAttachmentFileId = ''
      this.newAttachmentCloudPath = ''
      this.newAttachments = []
      if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
        uni.showToast({
          title: '添加成功',
          icon: 'success'
        })
      }
    },
    openEditDialog(project) {
      if (!this.canEdit) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '无权限编辑',
            icon: 'none'
          })
        }
        return
      }
      if (!project) return
      this.editProjectId = project.id || ''
      this.editProjectName = project.name || ''
      const list = Array.isArray(project.attachments) ? project.attachments : []
      this.editAttachments = list.map(it => {
        const item = it || {}
        return {
          fileID: item.fileID || '',
          filename: item.filename || '',
          cloudPath: item.cloudPath || ''
        }
      })
      this.showEditDialog = true
    },
    handleEditCancel() {
      this.showEditDialog = false
      this.editProjectId = ''
      this.editProjectName = ''
      this.editAttachments = []
    },
    async handleEditConfirm() {
      if (!this.canEdit) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '无权限编辑',
            icon: 'none'
          })
        }
        return
      }
      const id = this.editProjectId || ''
      const name = (this.editProjectName || '').trim()
      if (!id) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '工程信息异常，请刷新后重试',
            icon: 'none'
          })
        }
        return
      }
      if (!name) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请输入工程名称',
            icon: 'none'
          })
        }
        return
      }
      const attachmentsForSave = Array.isArray(this.editAttachments)
        ? this.editAttachments
            .filter(it => it && it.fileID)
            .slice(0, 4)
            .map(it => ({
              fileID: it.fileID,
              filename: it.filename,
              cloudPath: it.cloudPath
            }))
        : []
      try {
        const res = await uniCloud.callFunction({
          name: 'project-info',
          data: {
            action: 'update',
            data: {
              id,
              projectName: name,
              attachments: attachmentsForSave
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (!rr || rr.code !== 200) {
          const msg = (rr && rr.message) || '修改失败'
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: msg,
              icon: 'none'
            })
          }
          return
        }
        await this.loadProjectsFromCloud()
        this.showEditDialog = false
        this.editProjectId = ''
        this.editProjectName = ''
        this.editAttachments = []
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '修改成功',
            icon: 'success'
          })
        }
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '修改失败',
            icon: 'none'
          })
        }
      }
    },
    async handleEditChooseAttachment() {
      const that = this
      function validateFile(file) {
        if (!file || !file.name) {
          uni.showToast({
            title: '请选择文件',
            icon: 'none'
          })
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
          lower.endsWith('.7z')
        if (!ok) {
          uni.showToast({
            title: '仅支持表格、Word、PDF、压缩包',
            icon: 'none'
          })
          return false
        }
        return true
      }
      async function uploadFile(file) {
        if (Array.isArray(that.editAttachments) && that.editAttachments.length >= 4) {
          uni.showToast({
            title: '每个工程最多支持4个附件',
            icon: 'none'
          })
          return
        }
        try {
          uni.showLoading({
            title: '正在上传附件...',
            mask: true
          })
          const realFile = file && file.file ? file.file : file
          const arrayBuffer = await new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = e => resolve(e.target.result)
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
                filename: file.name,
                fileBase64: base64,
                uploaderUsername: that.currentUserUsername,
                uploaderCompany: that.currentUserCompany
              }
            }
          })
          const rr = res && res.result ? res.result : null
          if (!rr || rr.code !== 200 || !rr.data) {
            const msg = rr && rr.message ? String(rr.message) : '上传失败'
            uni.showToast({
              title: msg,
              icon: 'none'
            })
            return
          }
          const item = {
            filename: rr.data.filename || file.name,
            fileID: rr.data.fileID || '',
            cloudPath: rr.data.cloudPath || ''
          }
          const list = Array.isArray(that.editAttachments) ? that.editAttachments.slice(0, 4) : []
          if (list.length >= 4) {
            uni.showToast({
              title: '每个工程最多支持4个附件',
              icon: 'none'
            })
            return
          }
          list.push(item)
          that.editAttachments = list
          uni.showToast({
            title: '上传成功',
            icon: 'success'
          })
        } catch (e) {
          uni.showToast({
            title: '上传失败',
            icon: 'none'
          })
        } finally {
          uni.hideLoading()
        }
      }
      const remain = Array.isArray(this.editAttachments) ? Math.max(0, 4 - this.editAttachments.length) : 4
      if (!remain) {
        uni.showToast({
          title: '每个工程最多支持4个附件',
          icon: 'none'
        })
        return
      }
      if (uni && typeof uni.chooseFile === 'function') {
        uni.chooseFile({
          count: remain,
          type: 'all',
          success: async res => {
            const files = res && res.tempFiles ? res.tempFiles : []
            if (!files.length) return
            for (let i = 0; i < files.length; i++) {
              const file = files[i]
              if (!validateFile(file)) continue
              await uploadFile(file)
            }
          }
        })
      } else if (uni && typeof uni.chooseMessageFile === 'function') {
        uni.chooseMessageFile({
          count: remain,
          type: 'file',
          success: async res => {
            const files = res && res.tempFiles ? res.tempFiles : []
            if (!files.length) return
            for (let i = 0; i < files.length; i++) {
              const file = files[i]
              if (!validateFile(file)) continue
              await uploadFile(file)
            }
          }
        })
      } else {
        uni.showToast({
          title: '当前端暂不支持文件选择',
          icon: 'none'
        })
      }
    },
    removeEditAttachment(index) {
      const list = Array.isArray(this.editAttachments) ? this.editAttachments.slice() : []
      if (index < 0 || index >= list.length) return
      list.splice(index, 1)
      this.editAttachments = list
    },
    formatAttachmentInfo(project) {
      if (!project) return '附件0个'
      const list = Array.isArray(project.attachments) ? project.attachments : []
      if (list.length > 0) {
        const count = list.length
        return '附件' + count + '个'
      }
      const fileId = project.fileID || (project.attachment && project.attachment.fileID)
      const has = fileId && String(fileId).length > 0
      const count = has ? 1 : 0
      return '附件' + count + '个'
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
    formatDialogAttachmentName(item, idx) {
      const fallback = '附件' + (idx + 1)
      const raw = item && item.filename ? String(item.filename) : fallback
      const max = 30
      if (raw.length <= max) return raw
      return raw.slice(0, max) + '...'
    },
    removeAttachment(index) {
      const list = Array.isArray(this.newAttachments) ? this.newAttachments.slice() : []
      if (index < 0 || index >= list.length) return
      list.splice(index, 1)
      this.newAttachments = list
      const count = list.length
      this.newAttachmentText = count > 0 ? '已选择' + count + '个附件' : ''
      if (count > 0) {
        const first = list[0] || {}
        this.newAttachmentFileId = first.fileID || ''
        this.newAttachmentCloudPath = first.cloudPath || ''
      } else {
        this.newAttachmentFileId = ''
        this.newAttachmentCloudPath = ''
      }
    },
    async handleDownloadAttachment(project) {
      if (!project) return
      const list = Array.isArray(project.attachments) ? project.attachments : []
      let files = []
      for (let i = 0; i < list.length; i++) {
        const it = list[i] || {}
        const fid = it.fileID
        if (!fid) continue
        const fname = it.filename || project.attachment || '附件' + (i + 1)
        files.push({
          fileID: fid,
          filename: fname
        })
      }
      if (!files.length) {
        const fid = project.fileID || (project.attachment && project.attachment.fileID)
        if (fid) {
          files.push({
            fileID: fid,
            filename: project.attachment || '附件1'
          })
        }
      }
      if (!files.length) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '暂无可下载的附件',
            icon: 'none'
          })
        }
        return
      }
      if (files.length === 1) {
        await this.downloadSingleAttachment(files[0].fileID, files[0].filename)
        return
      }
      const names = files.map(it => it.filename || '附件')
      uni.showActionSheet({
        itemList: names,
        success: async res => {
          const idx = typeof res.tapIndex === 'number' ? res.tapIndex : -1
          if (idx < 0 || idx >= files.length) return
          const f = files[idx]
          await this.downloadSingleAttachment(f.fileID, f.filename)
        }
      })
    },
    async downloadSingleAttachment(fileId, filename) {
      if (!fileId) return
      // #ifdef H5
      try {
        const urlRes = await uniCloud.getTempFileURL({ fileList: [fileId] })
        let url = ''
        if (urlRes && urlRes.fileList && urlRes.fileList.length > 0) {
          const item = urlRes.fileList[0]
          url = item.tempFileURL || item.url || ''
        }
        if (!url) {
          uni.showToast({ title: '获取文件地址失败', icon: 'none' })
          return
        }
        window.open(url, '_blank')
      } catch (e) {
        uni.showToast({ title: '下载失败', icon: 'none' })
      }
      // #endif
      // #ifdef APP-PLUS
      try {
        uni.showToast({ title: '正在下载附件...', icon: 'none' })
        const urlRes = await uniCloud.getTempFileURL({ fileList: [fileId] })
        let url = ''
        if (urlRes && urlRes.fileList && urlRes.fileList.length > 0) {
          const item = urlRes.fileList[0]
          url = item.tempFileURL || item.url || ''
        }
        if (!url) {
          uni.showToast({ title: '获取文件地址失败', icon: 'none' })
          return
        }
        uni.downloadFile({
          url,
          success: (dlRes) => {
            if (dlRes.statusCode === 200) {
              uni.openDocument({
                filePath: dlRes.tempFilePath,
                showMenu: true,
                fail: () => {
                  uni.showToast({ title: '打开附件失败', icon: 'none' })
                }
              })
            } else {
              uni.showToast({ title: '下载失败', icon: 'none' })
            }
          },
          fail: () => {
            uni.showToast({ title: '下载失败', icon: 'none' })
          }
        })
      } catch (e) {
        uni.showToast({ title: 'APP下载失败', icon: 'none' })
      }
      // #endif
      // #ifndef H5
      // #ifndef APP-PLUS
      if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
        uni.showToast({
          title: '当前端暂不支持下载，请在H5或APP端使用',
          icon: 'none'
        })
      }
      // #endif
      // #endif
    },
    openAttachmentDialog(project) {
      if (!project) return
      const list = Array.isArray(project.attachments) ? project.attachments : []
      let files = []
      for (let i = 0; i < list.length; i++) {
        const it = list[i] || {}
        const fid = it.fileID
        if (!fid) continue
        const fname = it.filename || project.attachment || '附件' + (i + 1)
        files.push({
          fileID: fid,
          filename: fname
        })
      }
      if (!files.length) {
        const fid = project.fileID || (project.attachment && project.attachment.fileID)
        if (fid) {
          files.push({
            fileID: fid,
            filename: project.attachment || '附件1'
          })
        }
      }
      if (!files.length) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '暂无附件',
            icon: 'none'
          })
        }
        return
      }
      this.attachmentDialogProjectName = project.name || ''
      this.attachmentDialogFiles = files
      this.showAttachmentDialog = true
    },
    closeAttachmentDialog() {
      this.showAttachmentDialog = false
      this.attachmentDialogProjectName = ''
      this.attachmentDialogFiles = []
    },
    async downloadAttachmentFromDialog(item) {
      if (!item || !item.fileID) return
      await this.downloadSingleAttachment(item.fileID, item.filename || '')
    }
  }
}
</script>

<style>
  .container {
    background: #ffffff;
    flex: 1;
    padding: 0 20px 80px;
    display: flex;
    flex-direction: column;
  }

  .system-header {
    width: 100%;
    margin-bottom: 20px;
    padding: 20px 0 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .title-container {
    text-align: center;
    position: relative;
    z-index: 2;
  }

  .system-title {
    font-size: 26px;
    color: #333333;
    font-weight: bold;
    text-align: center;
    margin-bottom: 8px;
    position: relative;
    z-index: 3;
  }

  .title-underline {
    width: 135px;
    height: 3px;
    background: linear-gradient(90deg, #4facfe 0%, #00f2fe 100%);
    margin: 0 auto;
    border-radius: 2px;
  }

  .content {
    flex: 1;
    display: flex;
    flex-direction: column;
  }

  .toolbar {
    margin-bottom: 10px;
    display: flex;
    flex-direction: row;
    align-items: center;
    flex-wrap: wrap;
    column-gap: 10px;
    row-gap: 8px;
  }

  .search-container {
    flex: 1;
    min-width: 240px;
    display: flex;
    flex-direction: row;
    align-items: center;
  }

  .dispatch-filter {
    flex: none;
    display: flex;
    flex-direction: row;
    align-items: center;
  }

  .dispatch-filter-label {
    font-size: 13px;
    color: #333;
    margin-right: 4px;
  }

  .dispatch-filter-picker {
    height: 32px;
    min-width: 90px;
    background-color: #f5f5f5;
    border-radius: 16px;
    padding: 0 10px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .dispatch-filter-value {
    display: flex;
    align-items: center;
    font-size: 13px;
    color: #333;
  }

  .dispatch-filter-arrow {
    margin-left: 6px;
    font-size: 10px;
    color: #666;
    line-height: 1;
  }

  /* #ifdef H5 */
  .toolbar {
    flex-wrap: nowrap;
    width: 50vw;
    max-width: 50vw;
    margin: 0 auto 10px;
    column-gap: 0;
  }

  .search-container {
    flex: 0 0 45%;
    max-width: 45%;
    min-width: 0;
  }

  .dispatch-filter {
    margin: 0 30px;
  }

  .dispatch-filter-label {
    white-space: nowrap;
  }

  .dispatch-filter-picker {
    min-width: 78px;
    padding: 0 8px;
  }

  .toolbar-actions {
    flex: none;
    display: flex;
    flex-direction: row;
    align-items: center;
  }

  .toolbar-actions .primary-btn,
  .toolbar-actions .secondary-btn {
    height: 30px;
    line-height: 30px;
    border-radius: 15px;
    padding: 0 10px;
    font-size: 12px;
    margin-right: 30px;
  }

  .toolbar-actions .secondary-btn:last-child {
    margin-right: 0;
  }

  .table-container {
    width: 80vw;
    max-width: 80vw;
    margin: 0 auto;
  }
  /* #endif */

  .maint-ops {
    margin-bottom: 10px;
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
  }

  .maint-op-btn {
    flex: none;
    height: 30px;
    line-height: 30px;
    padding: 0 12px;
    font-size: 12px;
    margin-right: 8px;
    margin-bottom: 6px;
    border-radius: 15px;
    border: 1px solid #ddd;
    background-color: #f8f9fa;
    color: #333;
  }

  .maint-op-btn.danger {
    border-color: #e74c3c;
    color: #e74c3c;
  }

  .pager {
    margin-top: 12px;
    width: 100%;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
  }

  .pager-btn {
    min-width: 80px;
    height: 30px;
    line-height: 30px;
    margin: 0 8px;
    padding: 0 12px;
    border-radius: 4px;
    border: 1px solid #4e73df;
    background-color: #4e73df;
    color: #ffffff;
    font-size: 14px;
  }

  .pager-btn[disabled] {
    border-color: #cccccc;
    background-color: #eaeaea;
    color: #999999;
  }

  .pager-info {
    font-size: 14px;
    color: #333333;
  }

  .search-input {
    flex: 1;
    height: 32px;
    border-radius: 16px;
    padding: 0 30px 0 12px;
    background-color: #f5f5f5;
    font-size: 14px;
  }

  .search-icon {
    margin-left: -26px;
    font-size: 14px;
  }

  .action-buttons {
    display: flex;
    flex-direction: row;
    justify-content: flex-start;
  }

  .primary-btn,
  .secondary-btn {
    flex: none;
    height: 32px;
    line-height: 32px;
    padding: 0 16px;
    font-size: 14px;
    margin-right: 12px;
    border-radius: 16px;
  }

  .primary-btn {
    background-color: #4a90e2;
    color: #ffffff;
  }

  .secondary-btn {
    background-color: #27ae60;
    color: #ffffff;
  }

  .bottom-actions {
    margin: 12px 0 8px;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .bottom-actions-inner {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    width: 100%;
  }

  .bottom-actions-inner .primary-btn,
  .bottom-actions-inner .secondary-btn {
    margin: 0 10px;
  }

  .table-container {
    flex: 1;
    border-radius: 8px;
    border: 1px solid #e5e5e5;
    overflow: hidden;
  }

  .table-scroll {
    width: 100%;
    height: 100%;
  }

  .table-inner {
    min-width: 1260px;
  }

  .table-header {
    display: flex;
    flex-direction: row;
    background-color: #f5f7fa;
    border-bottom: 1px solid #e5e5e5;
  }

  .header-cell {
    padding: 8px 6px;
    font-size: 12px;
    color: #333333;
    font-weight: 600;
    border-right: 1px solid #e5e5e5;
    box-sizing: border-box;
    text-align: center;
  }

  .header-cell:last-child {
    border-right-width: 0;
  }

  .col-serial {
    width: 40px;
  }

  .col-select {
    width: 50px;
  }

  .col-name {
    width: 210px;
  }

  .col-dispatch {
    width: 70px;
  }

  .col-dispatcher {
    width: 100px;
  }

  .col-dispatch-time {
    width: 120px;
  }

  .col-worker,
  .col-debugger {
    width: 100px;
  }

  .col-attach {
    width: 100px;
  }

  .col-date {
    width: 85px;
  }

  .col-op {
    width: 85px;
  }

  .col-edit,
  .col-import {
    width: 80px;
  }

  /* #ifdef H5 */
  .col-name {
    width: 606px;
  }

  .col-dispatcher,
  .col-worker,
  .col-debugger {
    width: 80px;
  }
  /* #endif */

  .import-preview-panel .col-name {
    width: 100px;
  }

  .import-preview-panel .col-unit {
    width: 70px;
  }

  .import-preview-panel .col-old-qty,
  .import-preview-panel .col-import-qty,
  .import-preview-panel .col-final-qty {
    width: 80px;
  }

  .import-preview-panel {
    width: 800px;
    max-width: 100%;
    height: 500px;
    max-height: 500px;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
  }

  .import-preview-panel .dialog-footer {
    justify-content: center;
  }

  .import-preview-panel .dialog-btn {
    margin: 0 12px;
  }

  .import-preview-table-row {
    flex: 1;
    min-height: 0;
  }

  .import-preview-scroll {
    flex: 1;
    width: 100%;
  }

  .import-remark-new {
    color: #28a745;
  }

  .import-remark-cover {
    color: #d32f2f;
  }

  .import-remark-keep {
    color: #007bff;
  }

  .table-row {
    display: flex;
    flex-direction: row;
    border-bottom: 1px solid #f0f0f0;
  }

  .table-cell {
    padding: 8px 6px;
    font-size: 12px;
    color: #333333;
    border-right: 1px solid #f0f0f0;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
  }

  /* #ifdef H5 */
  .table-row .table-cell {
    padding-top: 4px;
    padding-bottom: 4px;
  }
  /* #endif */

  .table-cell.col-serial,
  .table-cell.col-dispatch,
  .table-cell.col-dispatcher,
  .table-cell.col-dispatch-time,
  .table-cell.col-worker,
  .table-cell.col-debugger,
  .table-cell.col-attach {
    text-align: center;
  }

  .table-cell.col-name {
    justify-content: flex-start;
    text-align: left;
  }

  .dispatch-status-assigned {
    color: #27ae60;
  }

  .dispatch-status-unassigned {
    color: #999;
  }

  .dispatch-status-cancelled {
    color: #e74c3c;
  }

  .dispatch-status-paused {
    color: #8e44ad;
  }

  .table-cell:last-child {
    border-right-width: 0;
  }

  .row-active {
    background-color: #e6f7ff;
  }

  .select-toggle {
    width: 18px;
    height: 18px;
    border-radius: 3px;
    border: 1px solid #ccc;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    color: #4e73df;
    box-sizing: border-box;
  }

  .select-toggle.selected {
    background-color: #4e73df;
    color: #fff;
    border-color: #4e73df;
  }

  .project-name-text {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .project-name-text.attach-link {
    text-decoration: none;
  }

  .attach-text {
    display: -webkit-box;
    -webkit-line-clamp: 1;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .attach-link {
    color: #4a90e2;
    text-decoration: underline;
  }

  .row-edit-btn {
    height: 20px;
    line-height: 20px;
    padding: 0 10px;
    font-size: 10px;
    border-radius: 13px;
    background-color: #4a90e2;
    color: #ffffff;
  }

  .empty-state {
    padding: 20px 0;
    text-align: center;
  }

  .empty-text {
    font-size: 12px;
    color: #999999;
  }

  .dialog-mask {
    position: fixed;
    left: 0;
    right: 0;
    top: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.35);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 999;
  }

  .dialog-panel {
    width: 80%;
    max-width: 320px;
    background-color: #ffffff;
    border-radius: 10px;
    padding: 16px 16px 12px;
    box-sizing: border-box;
  }

  .dialog-title {
    font-size: 16px;
    font-weight: 600;
    color: #333333;
    text-align: center;
    margin-bottom: 12px;
  }

  .dialog-row {
    margin-bottom: 10px;
  }

  .dialog-label {
    font-size: 14px;
    color: #333333;
    margin-bottom: 4px;
  }

  .dialog-input {
    width: 100%;
    height: 36px;
    border-radius: 6px;
    padding: 0 10px;
    box-sizing: border-box;
    background-color: #f5f5f5;
    font-size: 14px;
  }

  .dialog-attach-row {
    display: flex;
    flex-direction: row;
    align-items: center;
  }

  .attach-btn {
    flex: none;
    height: 32px;
    line-height: 32px;
    padding: 0 14px;
    border-radius: 16px;
    background-color: #4a90e2;
    color: #ffffff;
    font-size: 14px;
    margin-right: 8px;
  }

  .attach-info {
    flex: 1;
    font-size: 12px;
    color: #666666;
  }

  .dialog-attach-list {
    margin-top: 6px;
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
  }

  .dialog-attach-item {
    width: 50%;
    box-sizing: border-box;
    padding: 4px;
  }

  .attach-card {
    position: relative;
    border-radius: 6px;
    border: 1px solid #e5e5e5;
    padding: 6px 4px;
    display: flex;
    flex-direction: column;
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
    margin-bottom: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .attach-icon-text {
    font-size: 10px;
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

  .attach-delete {
    position: absolute;
    top: -4px;
    right: -4px;
    width: 16px;
    height: 16px;
    border-radius: 8px;
    background-color: #ff4d4f;
    color: #ffffff;
    font-size: 12px;
    line-height: 16px;
    text-align: center;
  }

  .attach-file-name {
    max-width: 100%;
    font-size: 12px;
    color: #666666;
    text-align: center;
    word-break: break-all;
  }

  .dialog-footer {
    margin-top: 12px;
    display: flex;
    flex-direction: row;
    justify-content: flex-end;
  }

  .dialog-footer-center {
    justify-content: center;
  }

  .dialog-btn {
    min-width: 70px;
    height: 32px;
    line-height: 32px;
    font-size: 14px;
    border-radius: 16px;
    margin-left: 10px;
  }

  .dialog-cancel {
    background-color: #f5f5f5;
    color: #333333;
  }

  .dialog-confirm {
    background-color: #4a90e2;
    color: #ffffff;
  }
</style>
