<template>
	<view class="container">
		<view class="header">
			<text class="page-title">工程物料信息导入模板</text>
		</view>
		
		<view class="content">
			<!-- 搜索和操作区 -->
			<view class="toolbar">
				<view class="search-bar toolbar-item">
					<view class="search-container">
						<input
							class="search-input"
							v-model="pendingSearchKeyword"
							placeholder="输入关键字搜索工程..."
						/>
					</view>
					<view class="search-button-container">
						<button class="search-btn" @click="handleSearch">🔍</button>
					</view>
				</view>
				<view class="action-buttons toolbar-item">
					<button class="edit-btn btn" @click="toggleEditMode" v-if="!isEditMode">
						编辑
					</button>
					<button class="export-btn btn" @click="exportCurrentList" v-if="!isEditMode">
						导出
					</button>
					<template v-if="isEditMode">
						<button class="select-all-btn btn" @click="toggleSelectAll">
							{{ allSelected ? '取消全选' : '全选' }}
						</button>
						<button class="delete-btn btn" @click="deleteSelected" :disabled="isDeleteDisabled">
							删除选中
						</button>
						<button class="cancel-btn btn" @click="cancelEditMode">
							取消
						</button>
						<button class="complete-btn btn" @click="completeEdit">
							完成
						</button>
					</template>
				</view>
			</view>
			
			<!-- 表格容器 -->
			<scroll-view class="table-container" :class="{ 'editing-mode': isEditMode }" scroll-x="true">
				<!-- 表格头部 -->
					<view class="table-header">
						<view class="header-cell col-select" v-if="isEditMode">
							<checkbox @change="selectAll" :checked="allSelected"></checkbox>
						</view>
						<view class="header-cell col-index">序号</view>
						<view class="header-cell col-project">工程名称</view>
						<view class="header-cell col-creator">修改人</view>
						<view class="header-cell col-status">完工状态</view>
						<view class="header-cell col-worker">施工人员</view>
						<view class="header-cell col-create-time">修改时间</view>
						<view class="header-cell col-import">查看详情</view>
					</view>
				
				<!-- 表格内容 -->
				<scroll-view class="table-content" scroll-y="true">
					<view class="table-row" v-for="(project, index) in filteredProjects" :key="project.projectName">
						<view class="table-cell col-select" v-if="isEditMode">
							<checkbox 
								:checked="selectedItems.includes(index)" 
								@click="selectRow(index)">
							</checkbox>
						</view>
						<view class="table-cell col-index">{{ index + 1 }}</view>
						<view class="table-cell project-name-cell col-project" @click="viewDetails(project)">
							<text class="project-name-text" :class="{ 'expanded': expandedProjects.includes(index) }" :lines="expandedProjects.includes(index) ? 0 : 2">{{ project.projectName }}</text>
						</view>
						<view class="table-cell col-creator">
							<text>{{ project.modifier && project.modifier.length > 0 ? project.modifier : '--' }}</text>
						</view>
						<view class="table-cell col-status">
							<text :class="project.isCompleted ? 'status-completed' : 'status-pending'">
								{{ project.isCompleted ? '已完工' : '未完工' }}
							</text>
						</view>
						<view class="table-cell col-worker">
							<text>
								{{ project.isCompleted ? (project.workerName || project.workerUsername || '') : '' }}
							</text>
						</view>
						<view class="table-cell col-create-time">
							<text class="create-time">{{ project.modifyTime }}</text>
						</view>
						<view class="table-cell col-import">
							<button class="btn-detail" @click="viewDetails(project)">
								查看详情
							</button>
						</view>
					</view>
					
					<!-- 空状态 -->
					<view class="empty-state" v-if="filteredProjects.length === 0">
						<text class="empty-text">{{ searchKeyword ? '未找到匹配的工程' : '暂无工程数据' }}</text>
					</view>
				</scroll-view>
			</scroll-view>
			
			<!-- 翻页组件 -->
			<view class="pagination" v-if="totalPages > 1">
				<button class="page-btn" :disabled="currentPage === 1" @click="prevPage">上一页</button>
				<view class="page-info">
					<text
						v-for="page in totalPages"
						:key="page"
						class="page-number"
						:class="{ active: page === currentPage }"
						@click="goToPage(page)"
					>
						{{ page }}
					</text>
				</view>
				<button class="page-btn" :disabled="currentPage === totalPages" @click="nextPage">下一页</button>
			</view>
		</view>
		
		<!-- 详情查看模态框 -->
		<view v-if="showDetailModal" class="modal-overlay" @click="closeDetailModal" @touchmove.stop>
			<view class="modal-content detail-modal" @click.stop>
				<view class="modal-header">
					<text class="modal-title">工程物料信息导入模板</text>
				</view>
				<view class="modal-body">
					<view class="project-info-detail">
						<view class="project-name-container">
							<text class="project-label">工程名称</text>
							<text class="project-name">{{ selectedProject && selectedProject.projectName }}</text>
						</view>
						<view
							v-if="selectedProject && (selectedProject.workerName || selectedProject.workerUsername)"
							class="project-worker-row"
						>
							<text class="stats-text">
								施工人员：{{ selectedProject.workerName || selectedProject.workerUsername }}
							</text>
						</view>
						<view class="project-stats">
							<text class="stats-text">物料种类：{{ selectedProject && selectedProject.totalMaterials }} 种</text>
							<text class="stats-text">修改时间：{{ selectedProject && selectedProject.modifyTime }}</text>
						</view>
						<view v-if="!isDetailModalInEditMode" class="project-warehouse-row">
							<text class="stats-text">仓库：{{ selectedProject && selectedProject.warehouse ? selectedProject.warehouse : '--' }}</text>
						</view>
						<view v-else class="project-warehouse-select">
							<text class="project-label">仓库</text>
							<view class="warehouse-picker-wrapper">
								<view class="warehouse-picker-display" @click="openWarehouseSelector">
									{{ selectedWarehouse && selectedWarehouse.length > 0 ? getWarehouseLabel(selectedWarehouse) : '请选择仓库' }}
								</view>
								<view v-if="showWarehouseSelector" class="warehouse-options">
									<scroll-view scroll-y="true" class="warehouse-options-scroll">
										<view
											class="warehouse-option-item"
											v-for="(option, index) in warehouseOptions"
											:key="option && option.value ? option.value : index"
											@click="selectWarehouseOption(option, index)"
										>
											<text class="warehouse-option-text">
												{{ option && option.label ? option.label : (option && option.value ? option.value : '') }}
											</text>
										</view>
									</scroll-view>
								</view>
							</view>
						</view>
					</view>

					<view v-if="isDetailModalInEditMode" class="worker-select-container">
						<view class="worker-select-header">
							<text class="project-label">施工人员</text>
							<input
								class="worker-search-input"
								v-model="workerSearchKeyword"
								placeholder="输入姓名或用户名搜索施工人员"
							/>
						</view>
						<scroll-view
							v-if="workerSearchKeyword && workerSearchKeyword.trim().length > 0"
							class="worker-list"
							scroll-y="true"
						>
							<view
								class="worker-item"
								v-for="(worker, index) in filteredWorkers"
								:key="worker.username || worker.name || index"
								@click="selectWorker(worker, index)"
							>
								<text class="worker-name">
									{{ worker.displayName || worker.name || worker.username }}
								</text>
								<text
									v-if="worker.username"
									class="worker-username"
								>
									（{{ worker.username }}）
								</text>
							</view>
							<view
								class="worker-empty"
								v-if="filteredWorkers.length === 0"
							>
								<text>暂无匹配的施工人员</text>
							</view>
						</scroll-view>
					</view>
					
					<view class="material-table-container">
						<view class="material-table-detail">
							<view class="table-header">
								<view class="header-cell">序号</view>
								<view class="header-cell">物料编码</view>
								<view class="header-cell">物料名称</view>
								<view class="header-cell">规格型号</view>
								<view class="header-cell">单位</view>
								<view class="header-cell">设计数量</view>
								<view class="header-cell">竣工数量</view>
							</view>
							<scroll-view class="material-list" scroll-y="true" style="height: calc(400px - 50px);">
								<view class="table-row" v-for="(material, index) in selectedProject.materials" :key="index">
									<view class="table-cell">{{ index + 1 }}</view>
									<view class="table-cell">{{ material.materialCode }}</view>
									<view class="table-cell">{{ material.materialName }}</view>
									<view class="table-cell">{{ material.specification }}</view>
									<view class="table-cell">{{ material.unit }}</view>
									<view class="table-cell">
										<input 
											v-if="isDetailModalInEditMode" 
											class="quantity-input" 
											type="number" 
											v-model="material.quantity"
										/>
										<span v-else>{{ material.quantity }}</span>
									</view>
									<view class="table-cell">
										<input 
											v-if="isDetailModalInEditMode" 
											class="quantity-input" 
											type="number" 
											v-model="material.completedQuantity"
										/>
										<span v-else>{{ material.completedQuantity || '--' }}</span>
									</view>
								</view>
							</scroll-view>
						</view>
					</view>
				</view>
				
				<!-- 操作按钮 - 移出 modal-body -->
				<view class="detail-actions" style="width: 100%; display: flex; justify-content: center; padding: 0; margin-top: 10px; margin-bottom: 10px;">
					<button 
						v-if="!isDetailModalInEditMode" 
						class="btn-edit-detail" 
						@click="editCurrentProject"
						style="margin: 0 10px; display: inline-block;"
					>编辑</button>
					<button 
						v-if="isDetailModalInEditMode" 
						class="btn-cancel-detail" 
						@click="cancelEdit"
						style="margin: 0 10px; display: inline-block;"
					>取消</button>
					<button 
						v-if="isDetailModalInEditMode" 
						class="btn-save-detail" 
						@click="saveDetailEdit"
						style="margin: 0 10px; display: inline-block;"
					>保存</button>
					<button 
						class="btn-close-detail" 
						@click="closeDetailModal"
						style="margin: 0 10px; display: inline-block; background: #d32f2f; color: white; border: none; width: 90px; height: 30px; border-radius: 6rpx; font-size: 14px;"
					>关闭</button>
				</view>
			</view>
		</view>
		
		<!-- 导入预览弹窗 -->
		<view
			class="modal-overlay"
			v-if="showImportPreviewModal"
			@click="cancelImportPreview"
			@touchmove.stop
		>
			<view class="modal-content import-preview-modal" @click.stop>
				<view class="modal-header">
					<text class="modal-title">物料导入数据情况</text>
				</view>
				<view class="modal-body">
					<view class="import-preview-title">
						<text>工程：{{ importPreviewProjectName || '--' }}</text>
					</view>
					<scroll-view class="import-preview-table" scroll-y="true">
						<view class="import-preview-header">
							<text class="import-col index">序号</text>
							<text class="import-col name">物料名称</text>
							<text class="import-col spec">规格型号</text>
							<text class="import-col unit">单位</text>
							<text class="import-col old">原有数量</text>
							<text class="import-col now">导入后数量</text>
							<text class="import-col remark">备注</text>
							<text class="import-col delete">删除</text>
						</view>
						<view
							class="import-preview-row"
							v-for="(row, idx) in importPreviewRows"
							:key="idx"
						>
							<text class="import-col index">{{ idx + 1 }}</text>
							<text class="import-col name">{{ row.materialName }}</text>
							<text class="import-col spec">{{ row.specification }}</text>
							<text class="import-col unit">{{ row.unit }}</text>
							<text class="import-col old">{{ row.oldQuantity > 0 ? row.oldQuantity : '无' }}</text>
							<text class="import-col now">{{ row.newQuantity }}</text>
							<text
								class="import-col remark"
								:class="{
									'import-remark-new': row.remarkType === 'new',
									'import-remark-cover': row.remarkType === 'cover',
									'import-remark-keep': row.remarkType === 'keep'
								}"
							>
								{{
									row.remarkType === 'new'
										? '新增数据'
										: (row.remarkType === 'keep'
											? '保持原有数据'
											: '覆盖原有数据')
								}}
							</text>
							<text
								class="import-col delete delete-link"
								@click.stop="removeImportPreviewRow(idx)"
							>
								删除
							</text>
						</view>
						<view v-if="!importPreviewRows || !importPreviewRows.length" class="empty-state">
							<text class="empty-text">没有变化的数据</text>
						</view>
					</scroll-view>
				</view>
				<view class="modal-footer import-preview-footer">
					<button class="btn btn-cancel" @click="cancelImportPreview">取消</button>
					<button class="btn btn-save" @click="confirmImportPreview">确认导入</button>
				</view>
			</view>
		</view>
		
		<!-- 编辑弹窗 -->
		<view class="modal" v-if="showEditModal" @click="closeEditModal">
			<view class="modal-content" @click.stop>
				<view class="modal-header">
					<text class="modal-title">编辑工程</text>
					<text class="modal-close" @click="closeEditModal">×</text>
				</view>
				<view class="modal-body">
					<view class="form-item">
						<text class="form-label">工程名称</text>
						<input class="form-input" v-model="editingProject.projectName" />
					</view>
					<view class="form-item">
						<text class="form-label">物料编码</text>
						<input class="form-input" v-model="editingProject.materialCode" />
					</view>
					<view class="form-item">
						<text class="form-label">物料名称</text>
						<input class="form-input" v-model="editingProject.materialName" />
					</view>
					<view class="form-item">
						<text class="form-label">规格型号</text>
						<input class="form-input" v-model="editingProject.specification" />
					</view>
					<view class="form-item">
						<text class="form-label">单位</text>
						<input class="form-input" v-model="editingProject.unit" />
					</view>
					<view class="form-item">
						<text class="form-label">设计数量</text>
						<input class="form-input" v-model="editingProject.quantity" type="number" />
					</view>
					<view class="form-item">
						<text class="form-label">竣工数量</text>
						<input class="form-input" v-model="editingProject.completedQuantity" type="number" />
					</view>
				</view>
				<view class="modal-footer">
					<button class="btn btn-cancel" @click="closeEditModal">取消</button>
					<button class="btn btn-save" @click="saveEdit">保存</button>
				</view>
			</view>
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
				searchKeyword: '',
				pendingSearchKeyword: '',
				selectedItems: [],
				currentProject: '某单位光缆建设工程',
				allSelected: false,
				isEditMode: false,
				showDetailModal: false,
				showEditModal: false,
				currentOrder: null,
				selectedProject: null,
				editingProject: null,
				editingIndex: -1,
				workers: [],
				workerSearchKeyword: '',
				workerSelectedIndex: -1,
				selectedWorkerName: '',
				selectedWorkerUsername: '',
				isDetailModalInEditMode: false,
				expandedProjects: [],
				currentUser: {},
				currentPage: 1,
				pageSize: 15,
				projects: [],
				projectMetaList: [],
				warehouseOptions: [],
				warehouseSelectedIndex: -1,
				selectedWarehouse: '',
				showWarehouseSelector: false,
				showImportPreviewModal: false,
				importPreviewProjectName: '',
				importPreviewRows: [],
				pendingImportData: null
			}
		},
		computed: {
			groupedProjects() {
				const grouped = {}
				const metaList = Array.isArray(this.projectMetaList) ? this.projectMetaList : []
				const metaMap = {}
				metaList.forEach(item => {
					if (!item || !item.projectName) {
						return
					}
					const name = String(item.projectName)
					if (!name) {
						return
					}
					if (!metaMap[name]) {
						metaMap[name] = item
					}
				})
				this.projects.forEach(project => {
					const projectName = project.projectName
					if (!projectName) {
						return
					}
					if (!grouped[projectName]) {
						const today = new Date().toISOString().split('T')[0]
						const company = project.company && project.company !== '' ? project.company : ''
						const worker = project.worker && project.worker !== '' ? project.worker : ''
						const workerName = project.workerName && project.workerName !== '' ? project.workerName : ''
						const workerUsername = project.workerUsername && project.workerUsername !== '' ? project.workerUsername : ''
						const warehouse = project.warehouse && project.warehouse !== '' ? project.warehouse : ''
						const createTime = project.createTime && project.createTime !== '' ? project.createTime : today
						const modifyTime = project.modifyTime && project.modifyTime !== '' ? project.modifyTime : today
						const modifier = project.modifier && project.modifier !== '' ? project.modifier : ''
						const meta = metaMap[projectName] || {}
						grouped[projectName] = {
							projectName: projectName,
							projectId: meta.projectId || '',
							company: company,
							worker: worker,
							workerName: workerName,
							workerUsername: workerUsername,
							warehouse: warehouse,
							materials: [],
							totalMaterials: 0,
							createTime: createTime,
							modifyTime: modifyTime,
							modifier: modifier
						}
					}
					const group = grouped[projectName]
					const material = {
						projectName: project.projectName,
						materialCode: project.materialCode,
						materialName: project.materialName,
						specification: project.specification,
						unit: project.unit,
						quantity: project.quantity,
						completedQuantity: project.completedQuantity != null ? project.completedQuantity : 0
					}
					if (project.workerName && project.workerName !== '') {
						group.workerName = project.workerName
					}
					if (project.workerUsername && project.workerUsername !== '') {
						group.workerUsername = project.workerUsername
					}
					if (project.worker && project.worker !== '') {
						group.worker = project.worker
					}
					if (project.warehouse && project.warehouse !== '') {
						if (!group.warehouse || group.warehouse === '') {
							group.warehouse = project.warehouse
						}
					}
					group.materials.push(material)
					group.totalMaterials = group.materials.length
				})
				metaList.forEach(item => {
					if (!item || !item.projectName) {
						return
					}
					const name = String(item.projectName)
					if (!name || grouped[name]) {
						return
					}
					const createTime = item.latestCreateTime ? String(item.latestCreateTime) : ''
					const modifyTime = item.latestCreateTime ? String(item.latestCreateTime) : ''
					grouped[name] = {
						projectName: name,
						projectId: item.projectId || '',
						company: '',
						worker: '',
						workerName: '',
						workerUsername: '',
						warehouse: '',
						materials: [],
						totalMaterials: 0,
						createTime: createTime,
						modifyTime: modifyTime,
						modifier: ''
					}
				})
				const result = Object.values(grouped).map(group => {
					const hasCompleted = Array.isArray(group.materials)
						? group.materials.some(m => {
								const val = m && m.completedQuantity != null ? Number(m.completedQuantity) : 0
								return !isNaN(val) && val > 0
						  })
						: false
					return Object.assign({}, group, {
						isCompleted: hasCompleted
					})
				})
				return result.sort((a, b) => {
					const aTime = a && a.createTime ? new Date(a.createTime).getTime() : 0
					const bTime = b && b.createTime ? new Date(b.createTime).getTime() : 0
					return bTime - aTime
				})
			},
			
			filteredProjects() {
				let filtered = this.groupedProjects
				const kw = this.searchKeyword
				if (kw != null && kw.length > 0) {
					const lowerKw = kw.toLowerCase()
					filtered = this.groupedProjects.filter(project => {
						// 搜索工程名称
						if (project.projectName.toLowerCase().includes(lowerKw)) {
							return true
						}
						// 搜索工程下的物料信息
						return project.materials.some(material => 
							material.materialName.toLowerCase().includes(lowerKw) ||
							material.materialCode.toLowerCase().includes(lowerKw) ||
							material.specification.toLowerCase().includes(lowerKw)
						)
					})
				}
				
				// 翻页逻辑
				const startIndex = (this.currentPage - 1) * this.pageSize
				const endIndex = startIndex + this.pageSize
				return filtered.slice(startIndex, endIndex)
			},
			
			totalProjects() {
				const kw = this.searchKeyword
				if (kw == null || kw.length === 0) {
					return this.groupedProjects.length
				}
				const lowerKw = kw.toLowerCase()
				return this.groupedProjects.filter(project => {
					// 搜索工程名称
					if (project.projectName.toLowerCase().includes(lowerKw)) {
						return true
					}
					// 搜索工程下的物料信息
					return project.materials.some(material => 
						material.materialName.toLowerCase().includes(lowerKw) ||
						material.materialCode.toLowerCase().includes(lowerKw) ||
						material.specification.toLowerCase().includes(lowerKw)
					)
				}).length
			},
			// 删除按钮是否禁用
			isDeleteDisabled() {
				const items = Array.isArray(this.selectedItems) ? this.selectedItems : []
				const disabled = !this.isEditMode || items.length === 0
				console.log('Delete button disabled:', disabled, 'isEditMode:', this.isEditMode, 'selectedItems.length:', items.length)
				return disabled
			},
			totalPages() {
				return Math.ceil(this.totalProjects / this.pageSize)
			},
				currentProjectMaterials() {
					const project = this.projects.find(project => project.projectName === this.currentProject)
					return project ? [project] : []
				},
				filteredWorkers() {
					const list = Array.isArray(this.workers) ? this.workers : []
					const kw = this.workerSearchKeyword != null ? String(this.workerSearchKeyword).trim().toLowerCase() : ''
					if (kw.length === 0) {
						return []
					}
					return list.filter(worker => {
						if (!worker) return false
						const name = worker.name != null ? String(worker.name).toLowerCase() : ''
						const username = worker.username != null ? String(worker.username).toLowerCase() : ''
						const displayName = worker.displayName != null ? String(worker.displayName).toLowerCase() : ''
						return name.includes(kw) || username.includes(kw) || displayName.includes(kw)
					})
				}
		},
		onLoad() {
			const raw = uni.getStorageSync('current_user')
			if (raw != null) {
				this.currentUser = raw
			} else {
				this.currentUser = {}
			}
			this.pageSize = 25
			this.loadProjectMaterialsFromCloud()
			this.loadProjectMetaFromCloud()
		},
		onShow() {
			this.loadProjectMaterialsFromCloud()
			this.loadProjectMetaFromCloud()
		},
		methods: {
			async exportCurrentList() {
				try {
					const list = Array.isArray(this.filteredProjects) ? this.filteredProjects : []
					if (!list.length) {
						uni.showToast({
							title: '当前列表没有数据可导出',
							icon: 'none'
						})
						return
					}
					const headers = ['序号', '工程名称', '修改人', '完工状态', '施工人员', '修改时间']
					const rows = list.map((project, idx) => {
						const modifier = project && project.modifier ? String(project.modifier) : ''
						const status = project && project.isCompleted ? '已完工' : '未完工'
						const worker =
							project && project.workerName
								? String(project.workerName)
								: project && project.workerUsername
									? String(project.workerUsername)
									: ''
						const modifyTime = project && project.modifyTime ? String(project.modifyTime) : ''
						return [
							String(idx + 1),
							project && project.projectName ? String(project.projectName) : '',
							modifier,
							status,
							worker,
							modifyTime
						]
					})
					const esc = (val) => {
						const s = val != null ? String(val) : ''
						if (s.includes('"') || s.includes(',') || s.includes('\n')) {
							return `"${s.replace(/"/g, '""')}"`
						}
						return s
					}
					const csvLines = []
					csvLines.push(headers.map(esc).join(','))
					rows.forEach(row => {
						csvLines.push(row.map(esc).join(','))
					})
					const csvContent = '\ufeff' + csvLines.join('\n')
					// #ifdef H5
					const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
					const url = window.URL.createObjectURL(blob)
					const link = document.createElement('a')
					const now = new Date()
					const y = now.getFullYear()
					const m = String(now.getMonth() + 1).padStart(2, '0')
					const d = String(now.getDate()).padStart(2, '0')
					const hh = String(now.getHours()).padStart(2, '0')
					const mm = String(now.getMinutes()).padStart(2, '0')
					const ss = String(now.getSeconds()).padStart(2, '0')
					link.href = url
					link.download = `物料库工程明细表_${y}${m}${d}${hh}${mm}${ss}.csv`
					document.body.appendChild(link)
					link.click()
					document.body.removeChild(link)
					window.URL.revokeObjectURL(url)
					// #endif
					// #ifndef H5
					uni.showToast({
						title: '请在H5端使用导出功能',
						icon: 'none'
					})
					// #endif
				} catch (e) {
					console.error('导出当前列表失败', e)
					uni.showToast({
						title: '导出失败，请稍后重试',
						icon: 'none'
					})
				}
			},
			// 工程名称展开/收起控制
			toggleProjectName(index) {
				const expandedIndex = this.expandedProjects.indexOf(index)
				if (expandedIndex > -1) {
					// 如果已展开，则收起
					this.expandedProjects.splice(expandedIndex, 1)
				} else {
					// 如果未展开，则展开
					this.expandedProjects.push(index)
				}
			},
			
			// 编辑模式控制
			toggleEditMode() {
				this.isEditMode = true
				this.selectedItems = []
				this.allSelected = false
			},
			
			cancelEditMode() {
				this.isEditMode = false
				this.selectedItems = []
				this.allSelected = false
			},
			
			completeEdit() {
				this.isEditMode = false
				this.selectedItems = []
				this.allSelected = false
				uni.showToast({
					title: '编辑完成',
					icon: 'success'
				})
			},
			
			handleSearch() {
				// 将待搜索关键字应用到搜索关键字
				this.searchKeyword = this.pendingSearchKeyword
				this.selectedItems = []
				this.allSelected = false
				// 搜索时重置到第一页
				this.currentPage = 1
			},
			
			selectAll() {
				this.allSelected = !this.allSelected
				if (this.allSelected) {
					this.selectedItems = this.filteredProjects.map((_, index) => index)
				} else {
					this.selectedItems = []
				}
			},
			
			toggleSelectAll() {
				this.selectAll()
			},
			
			selectRow(index) {
				console.log('selectRow called with index:', index)
				console.log('selectedItems before:', this.selectedItems)
				
				const selectedIndex = this.selectedItems.indexOf(index)
				
				if (selectedIndex > -1) {
					// 如果已选中，则取消选中
					this.selectedItems.splice(selectedIndex, 1)
					console.log('Removed index', index)
				} else {
					// 如果未选中，则选中
					this.selectedItems.push(index)
					console.log('Added index', index)
				}
				
				console.log('selectedItems after:', this.selectedItems)
				this.allSelected = this.selectedItems.length === this.filteredProjects.length
			},
			
			deleteSelected() {
				if (this.selectedItems.length === 0) return
				
				const projectsToDelete = this.selectedItems.map(index => this.filteredProjects[index].projectName)
				
				uni.showModal({
					title: '确认删除',
					content: `确定要删除选中的 ${this.selectedItems.length} 个工程吗？这将删除工程下的所有物料信息。`,
					success: (res) => {
						if (res.confirm) {
							this.projects = this.projects.filter(project => 
								!projectsToDelete.includes(project.projectName)
							)
							this.projectMetaList = (Array.isArray(this.projectMetaList) ? this.projectMetaList : []).filter(item => {
								return !projectsToDelete.includes(item.projectName)
							})
							
							this.selectedItems = []
							this.allSelected = false
							this.saveData()
							this.deleteProjectsFromCloud(projectsToDelete)
						}
					}
				})
			},
			// 查看详情
			viewDetails(project) {
				this.selectedProject = project
				this.showDetailModal = true
			},
			
			// 编辑当前查看的工程
			editCurrentProject() {
				// 切换到编辑模式
				this.editingProject = { ...this.selectedProject }
				this.editingIndex = this.projects.findIndex(p => p.projectName === this.selectedProject.projectName)
				this.isDetailModalInEditMode = true
				this.initWorkerSelection()
				this.initWarehouseSelection()
			},
			
			// 取消编辑
			cancelEdit() {
				// 退出编辑模式
				this.isDetailModalInEditMode = false
				// 恢复原始数据
				this.selectedProject = JSON.parse(JSON.stringify(this.editingProject))
			},
			
			// 保存编辑
			saveDetailEdit() {
				const projectName = this.selectedProject && this.selectedProject.projectName ? String(this.selectedProject.projectName) : ''
				if (!projectName) {
					this.isDetailModalInEditMode = false
					return
				}
				const workerName = this.selectedWorkerName != null ? String(this.selectedWorkerName).trim() : ''
				const workerUsername = this.selectedWorkerUsername != null ? String(this.selectedWorkerUsername).trim() : ''
				if (workerName.length === 0 && workerUsername.length === 0) {
					uni.showToast({
						title: '请选择施工人员',
						icon: 'none'
					})
					return
				}
				const warehouse = this.selectedWarehouse != null ? String(this.selectedWarehouse).trim() : ''
				if (warehouse.length === 0) {
					uni.showToast({
						title: '请选择仓库',
						icon: 'none'
					})
					return
				}
				const materials = Array.isArray(this.selectedProject.materials) ? this.selectedProject.materials : []
				let materialIndex = 0
				const modifier = this.currentUser && this.currentUser.username ? this.currentUser.username : ''
				const today = new Date().toISOString().split('T')[0]
				const company = this.currentUser && this.currentUser.company ? String(this.currentUser.company) : ''
				this.projects = (Array.isArray(this.projects) ? this.projects : []).map(item => {
					if (!item || item.projectName !== projectName) {
						return item
					}
					const currentMaterial = materials[materialIndex]
					materialIndex++
					if (!currentMaterial) {
						return item
					}
					const quantityRaw = currentMaterial.quantity != null && currentMaterial.quantity !== '' ? Number(currentMaterial.quantity) : 0
					const completedQuantityRaw = currentMaterial.completedQuantity != null && currentMaterial.completedQuantity !== '' ? Number(currentMaterial.completedQuantity) : 0
					const quantity = isNaN(quantityRaw) ? 0 : quantityRaw
					const completedQuantity = isNaN(completedQuantityRaw) ? 0 : completedQuantityRaw
					return {
						...item,
						modifier,
						modifyTime: today,
						company: company || item.company || '',
						warehouse: warehouse || item.warehouse || '',
						worker: workerUsername || item.worker || '',
						workerName: workerName || item.workerName || '',
						workerUsername: workerUsername || item.workerUsername || '',
						quantity,
						completedQuantity
					}
				})
				this.saveData()
				this.saveSingleProjectToCloud(projectName)
				const updatedGroup = (Array.isArray(this.groupedProjects) ? this.groupedProjects : []).find(g => g && g.projectName === projectName)
				if (updatedGroup) {
					this.selectedProject = JSON.parse(JSON.stringify(updatedGroup))
				}
				this.isDetailModalInEditMode = false
				uni.showToast({
					title: '保存成功',
					icon: 'success'
				})
			},
			
			// 删除当前查看的工程
			deleteCurrentProject() {
				uni.showModal({
					title: '确认删除',
					content: `确定要删除工程 "${this.selectedProject.projectName}" 吗？这将删除该工程下的所有 ${this.selectedProject.totalMaterials} 种物料信息。`,
					success: (res) => {
						if (res.confirm) {
							this.projects = this.projects.filter(project => 
								project.projectName !== this.selectedProject.projectName
							)
							this.projectMetaList = (Array.isArray(this.projectMetaList) ? this.projectMetaList : []).filter(item => {
								return item.projectName !== this.selectedProject.projectName
							})
							
							this.showDetailModal = false
							this.saveData()
							this.deleteProjectsFromCloud([this.selectedProject.projectName])
						}
					}
				})
			},
			
			closeDetailModal() {
				this.showDetailModal = false
				this.selectedProject = {}
				this.isDetailModalInEditMode = false
				this.selectedWarehouse = ''
				this.warehouseSelectedIndex = -1
			},
			
			async initWarehouseSelection() {
				const current = this.selectedProject || {}
				const existing = current.warehouse != null ? String(current.warehouse).trim() : ''
				if (!Array.isArray(this.warehouseOptions) || this.warehouseOptions.length === 0) {
					await this.loadWarehouseOptions()
				}
				const list = Array.isArray(this.warehouseOptions) ? this.warehouseOptions : []
				if (existing.length > 0) {
					const idx = list.findIndex(o => o && o.value === existing)
					this.warehouseSelectedIndex = idx >= 0 ? idx : -1
					this.selectedWarehouse = existing
				} else {
					this.warehouseSelectedIndex = -1
					this.selectedWarehouse = ''
				}
			},
			
			async loadWarehouseOptions() {
				try {
					const curRaw = uni.getStorageSync('current_user')
					const current = curRaw != null ? curRaw : {}
					const company = current && current.company ? String(current.company) : ''
					const params = company.length > 0 ? { action: 'warehouses', company } : { action: 'warehouses' }
					const res = await uniCloud.callFunction({ name: 'inventory', data: params })
					let options = []
					const rr = res && res.result ? res.result : null
					if (rr && rr.code === 200 && rr.data && Array.isArray(rr.data.warehouses)) {
						options = rr.data.warehouses.map(w => {
							const s = `${w}`
							return { value: s, label: s }
						})
					}
					this.warehouseOptions = options
				} catch (e) {
					console.error('加载仓库列表失败', e)
					this.warehouseOptions = []
				}
			},
			
			editProject(project, index) {
				this.editingProject = JSON.parse(JSON.stringify(project))
				this.editingIndex = index
				this.showEditModal = true
			},
			
			closeEditModal() {
				this.showEditModal = false
				this.editingProject = {}
				this.editingIndex = -1
			},
			
			saveEdit() {
				const projectName = this.editingProject.projectName
				const materialCode = this.editingProject.materialCode
				const invalidProjectName = projectName == null || projectName.length === 0
				const invalidMaterialCode = materialCode == null || materialCode.length === 0
				if (invalidProjectName || invalidMaterialCode) {
					uni.showToast({
						title: '请填写必要信息',
						icon: 'none'
					})
					return
				}
				
				this.projects[this.editingIndex] = JSON.parse(JSON.stringify(this.editingProject))
				this.saveData()
				this.saveProjectMaterialsToCloud() // 同步到云端
				this.closeEditModal()
				uni.showToast({
					title: '保存成功',
					icon: 'success'
				})
			},
			
			importData() {
				uni.showToast({
					title: '导入功能开发中',
					icon: 'none'
				})
			},
			
			chooseImportFile(onFileSelected) {
				const canPlusChooseFile = typeof plus !== 'undefined' && plus && plus.io && typeof plus.io.chooseFile === 'function'
				const hasChooseFile = typeof uni !== 'undefined' && typeof uni.chooseFile === 'function'
				const hasChooseMessageFile = typeof uni !== 'undefined' && typeof uni.chooseMessageFile === 'function'
				
				if (canPlusChooseFile) {
					plus.io.chooseFile({
						title: '选择工程文件（Excel/CSV）',
						filetypes: ['xlsx', 'xls', 'csv'],
						multiple: false
					}, (res) => {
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
						} else {
							uni.showToast({
								title: '未选择文件',
								icon: 'none'
							})
						}
					}, (err) => {
						console.error('选择文件失败', err)
						uni.showToast({
							title: '选择文件失败',
							icon: 'none'
						})
					})
					return
				}
				
				if (hasChooseFile) {
					uni.chooseFile({
						count: 1,
						extension: ['.xlsx', '.xls', '.csv'],
						success: (res) => {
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
						fail: (err) => {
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
						success: (res) => {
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
						fail: (err) => {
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
					
					input.onchange = (event) => {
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
				
				uni.showToast({
					title: '当前环境不支持文件导入，请在支持文件选择的终端（如PC浏览器）导入',
					icon: 'none'
				})
			},
			
			importWorkOrders() {
				this.chooseImportFile((file) => {
					if (!file) return
					this.handleFileImport(file)
				})
			},
			
			importMaterialsForProject(project) {
				if (!project || !project.projectName) {
					uni.showToast({
						title: '工程信息有误',
						icon: 'none'
					})
					return
				}
				this.chooseImportFile((file) => {
					if (!file) return
					this.handleFileImportForProject(project, file)
				})
			},

			removeImportPreviewRow(index) {
				const list = Array.isArray(this.importPreviewRows) ? this.importPreviewRows : []
				if (index < 0 || index >= list.length) return
				this.importPreviewRows.splice(index, 1)
			},

			cancelImportPreview() {
				this.showImportPreviewModal = false
				this.importPreviewProjectName = ''
				this.importPreviewRows = []
				this.pendingImportData = null
			},

			async confirmImportPreview() {
				const payload = this.pendingImportData
				if (!payload || payload.type !== 'project') {
					this.cancelImportPreview()
					return
				}
				const name = payload.projectName
				const rows = Array.isArray(this.importPreviewRows) ? this.importPreviewRows : []
				const meta = payload.meta || {}
				if (!name || rows.length === 0) {
					this.cancelImportPreview()
					return
				}
				const currentList = Array.isArray(this.projects) ? this.projects : []
				const others = currentList.filter(row => row && row.projectName !== name)
				const today = new Date().toISOString().split('T')[0]
				const modifier = meta.modifier || (this.currentUser && this.currentUser.username ? this.currentUser.username : '')
				const company = meta.company || (this.currentUser && this.currentUser.company ? String(this.currentUser.company) : '')
				const warehouse = meta.warehouse || ''
				const worker = meta.worker || ''
				const workerName = meta.workerName || ''
				const workerUsername = meta.workerUsername || ''
				const createTime = meta.createTime || today
				const newRows = rows.map(item => ({
					projectName: name,
					materialCode: item.materialCode,
					materialName: item.materialName,
					specification: item.specification,
					unit: item.unit,
					quantity: item.newQuantity,
					completedQuantity: 0,
					modifier,
					company,
					warehouse,
					worker,
					workerName,
					workerUsername,
					createTime,
					modifyTime: today
				}))
				this.projects = others.concat(newRows)
				this.saveData()
				this.cancelImportPreview()
				try {
					await this.saveImportedDataToCloud(newRows)
					uni.showToast({
						title: `工程“${name}”导入${newRows.length}条物料`,
						icon: 'success',
						duration: 3000
					})
				} catch (e) {
					uni.showToast({
						title: '云端保存失败，但本地已更新',
						icon: 'none',
						duration: 3000
					})
				}
			},
			
			// 处理文件导入
			async handleFileImport(file) {
				console.log('开始处理文件导入', file.name, '大小:', file.size, 'bytes')
				
				uni.showLoading({
					title: '正在导入文件...'
				})
				
				try {
					// 检查文件大小（限制 5MB）
					if (file.size > 5 * 1024 * 1024) {
						uni.showToast({
							title: '文件过大，请选择小于 5MB 的文件',
							icon: 'none'
						})
						return
					}
					
					const fileExtension = file.name.split('.').pop().toLowerCase()
					let importedData = []
					
					console.log('文件扩展名', fileExtension)
					
					if (fileExtension === 'csv') {
						try {
							importedData = await this.parseCSVFile(file)

							// 导入前重复校验
							if (importedData && importedData.length > 0) {
								const checkResult = await this.checkImportDuplicate(importedData)
								if (checkResult === 'block') {
									// 已提示并阻止导入
									return
								}
								if (checkResult === 'cancel') {
									// 用户取消导入
									return
								}
							}
						} catch (parseError) {
							console.error('CSV解析失败:', parseError)
							uni.showToast({
								title: 'CSV 文件解析失败，请检查文件格式',
								icon: 'none',
								duration: 3000
							})
							return
						}
					} else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
						try {
							importedData = await this.parseExcelFile(file)
							if (importedData && importedData.length > 0) {
								const checkResult = await this.checkImportDuplicate(importedData)
								if (checkResult === 'block') {
									return
								}
								if (checkResult === 'cancel') {
									return
								}
							}
						} catch (e) {
							console.error('Excel解析失败:', e)
							const msg = e && e.message ? String(e.message) : 'Excel 文件解析失败，请检查文件格式'
							uni.showToast({
								title: msg,
								icon: 'none',
								duration: 3000
							})
							return
						}
					} else {
						uni.showToast({
							title: '仅支持 Excel(.xlsx, .xls) 或 CSV(.csv) 文件',
							icon: 'none',
							duration: 3000
						})
						return
					}
					
					console.log('解析完成，有效数据条数', importedData.length)
					
					if (importedData.length > 0) {
						// 显示导入预览信息
						const projectNames = [...new Set(importedData.map(item => item.projectName))]
						console.log('包含的工程', projectNames)
						
						// 更新本地数据
						this.projects = importedData
						this.saveData()
						
						// 更新加载提示
						uni.showLoading({
							title: '正在保存到云端...'
						})
						
						// 自动保存到云端
						await this.saveImportedDataToCloud(importedData)
						
						// 显示成功信息
						const message = `成功导入${importedData.length}条物料数据，包含${projectNames.length}个工程`
						uni.showToast({
							title: message,
							icon: 'success',
							duration: 3000
						})
						
						console.log('导入完成:', message)
					} else {
						uni.showToast({
							title: '文件中没有有效数据，请检查 CSV 格式和内容',
							icon: 'none',
							duration: 3000
						})
					}
				} catch (error) {
					console.error('文件导入失败:', error)
					uni.showToast({
						title: `文件导入失败: ${((error && error.message) ? error.message : '未知错误')}`,
						icon: 'none',
						duration: 3000
					})
				} finally {
					uni.hideLoading()
				}
			},

			async handleFileImportForProject(project, file) {
				const name = project && project.projectName ? String(project.projectName).trim() : ''
				if (!name) {
					uni.showToast({
						title: '工程名称为空，无法导入',
						icon: 'none'
					})
					return
				}
				uni.showLoading({
					title: '正在导入物料...'
				})
				try {
					if (file.size > 5 * 1024 * 1024) {
						uni.showToast({
							title: '文件过大，请选择小于 5MB 的文件',
							icon: 'none'
						})
						return
					}
					const fileExtension = file.name.split('.').pop().toLowerCase()
					let importedData = []
					if (fileExtension === 'csv') {
						importedData = await this.parseCSVFile(file)
					} else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
						importedData = await this.parseExcelFile(file)
					} else {
						uni.showToast({
							title: '仅支持 Excel(.xlsx, .xls) 或 CSV(.csv) 文件',
							icon: 'none',
							duration: 3000
						})
						return
					}
					if (!Array.isArray(importedData) || importedData.length === 0) {
						uni.showToast({
							title: '文件中没有有效数据，请检查格式',
							icon: 'none',
							duration: 3000
						})
						return
					}
					const normalized = importedData
						.map(item => {
							const materialCode = item && item.materialCode != null ? String(item.materialCode).trim() : ''
							const materialName = item && item.materialName != null ? String(item.materialName).trim() : ''
							const specification = item && item.specification != null ? String(item.specification).trim() : ''
							const unit = item && item.unit != null ? String(item.unit).trim() : ''
							const rawQty = item && item.quantity != null ? item.quantity : item && item.design_quantity != null ? item.design_quantity : 0
							const num = rawQty != null && rawQty !== '' ? Number(rawQty) : 0
							const quantity = isNaN(num) ? 0 : num
							return {
								projectName: name,
								materialCode,
								materialName,
								specification,
								unit,
								quantity
							}
						})
						.filter(item => item.materialCode && item.materialName)
					if (normalized.length === 0) {
						uni.showToast({
							title: '文件中没有有效的物料数据',
							icon: 'none',
							duration: 3000
						})
						return
					}
					const currentList = Array.isArray(this.projects) ? this.projects : []
					const existingRows = currentList.filter(row => row && row.projectName === name)
					const base = project || {}
					const today = new Date().toISOString().split('T')[0]
					const company = base.company || (this.currentUser && this.currentUser.company ? String(this.currentUser.company) : '')
					const warehouse = base.warehouse || ''
					const workerName = base.workerName || ''
					const workerUsername = base.workerUsername || ''
					const worker = base.worker || workerUsername
					const modifier = this.currentUser && this.currentUser.username ? this.currentUser.username : (base.modifier || '')
					const createTime = base.createTime || today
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
						const key = [
							item.materialCode,
							item.materialName,
							item.specification,
							item.unit
						].join('|')
						if (!key) return
						importMap[key] = (importMap[key] || 0) + (item.quantity || 0)
					})
					const allKeys = {}
					Object.keys(existingMap).forEach(k => { allKeys[k] = true })
					Object.keys(importMap).forEach(k => { allKeys[k] = true })
					const previewRows = []
					Object.keys(allKeys).forEach(key => {
						const parts = key.split('|')
						const materialCode = parts[0] || ''
						const materialName = parts[1] || ''
						const specification = parts[2] || ''
						const unit = parts[3] || ''
						const oldQuantity = existingMap[key] || 0
						const importedQuantity = importMap[key] != null ? importMap[key] : 0
						const newQuantity = importedQuantity > 0 ? importedQuantity : oldQuantity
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
							newQuantity,
							remarkType
						})
					})
					this.importPreviewProjectName = name
					this.importPreviewRows = previewRows
					this.pendingImportData = {
						type: 'project',
						projectName: name,
						meta: {
							company,
							warehouse,
							worker,
							workerName,
							workerUsername,
							modifier,
							createTime
						}
					}
					this.showImportPreviewModal = true
				} catch (error) {
					console.error('工程物料导入失败:', error)
					uni.showToast({
						title: '物料导入失败，请检查文件',
						icon: 'none',
						duration: 3000
					})
				} finally {
					uni.hideLoading()
				}
			},

			// 导入重复校验
			async checkImportDuplicate(importedData) {
				try {
					if (!Array.isArray(importedData) || importedData.length === 0) {
						return null
					}
					
					const importedProjectName = (importedData[0].projectName != null ? `${importedData[0].projectName}` : '').trim()
					if (importedProjectName.length === 0) {
						return null
					}
					
					const existingGroups = Array.isArray(this.groupedProjects) ? this.groupedProjects : []
					if (existingGroups.length === 0) {
						return null
					}
					
					let bestGroup = null
					let bestSimilarity = 0
					
					existingGroups.forEach(group => {
						const name = group && group.projectName ? `${group.projectName}` : ''
						if (name.length === 0) return
						const sim = this.computeNameSimilarity(importedProjectName, name)
						if (sim > bestSimilarity) {
							bestSimilarity = sim
							bestGroup = group
						}
					})
					
					if (!bestGroup || bestSimilarity <= 0) {
						return null
					}
					
					const existingMaterials = Array.isArray(bestGroup.materials) ? bestGroup.materials : []
					const importedMaterials = importedData
					const materialsFullyDuplicate = this.isMaterialsFullyDuplicate(importedMaterials, existingMaterials)
					
					if (materialsFullyDuplicate) {
						const percent = Math.round(bestSimilarity * 100)
						if (bestSimilarity < 0.95) {
							return await new Promise((resolve) => {
								uni.showModal({
									title: '导入确认',
									content: `检测到当前文件中的物料数据与工程“${bestGroup.projectName}”完全相同，且工程名称重复率约 ${percent}% ，是否确认导入？`,
									success: (res) => {
										if (res.confirm) {
											resolve('continue')
										} else {
											resolve('cancel')
										}
									},
									fail: () => {
										resolve('cancel')
									}
								})
							})
						}
						
						uni.showModal({
							title: '导入重复',
							content: `检测到当前文件中的物料数据与工程“${bestGroup.projectName}”完全相同，已判定为重复导入，禁止导入。`,
							showCancel: false
						})
						return 'block'
					}
					
					if (bestSimilarity >= 0.95) {
						const percent = Math.round(bestSimilarity * 100)
						uni.showModal({
							title: '导入重复',
							content: `检测到工程名称与已有工程“${bestGroup.projectName}”重复率约 ${percent}% ，已判定为重复导入，禁止导入。`,
							showCancel: false
						})
						return 'block'
					}
					
					if (bestSimilarity >= 0.7) {
						const percent = Math.round(bestSimilarity * 100)
						return await new Promise((resolve) => {
							uni.showModal({
								title: '导入确认',
								content: `检测到工程名称与已有工程“${bestGroup.projectName}”重复率约 ${percent}% ，可能为重复导入，是否继续？`,
								success: (res) => {
									if (res.confirm) {
										resolve('continue')
									} else {
										resolve('cancel')
									}
								},
								fail: () => {
									resolve('cancel')
								}
							})
						})
					}
					
					return null
				} catch (e) {
					console.error('导入重复校验失败:', e)
					return null
				}
			},

			// 从云端删除工程物料数据
			async deleteProjectsFromCloud(projectNames) {
				try {
					if (typeof uniCloud === 'undefined') {
						uni.showToast({
							title: '本地已删除，云端同步需在支持uniCloud的环境执行',
							icon: 'none'
						})
						return
					}
					const names = Array.isArray(projectNames) ? projectNames.filter(n => n != null && `${n}`.trim().length > 0) : []
					if (names.length === 0) {
						return
					}
					for (let i = 0; i < names.length; i++) {
						const name = `${names[i]}`.trim()
						if (!name) continue
						try {
							const res = await uniCloud.callFunction({
								name: 'project-materials',
								data: {
									action: 'clearProject',
									projectName: name
								}
							})
							const result = res && res.result ? res.result : {}
							const code = typeof result.code === 'number' ? result.code : 500
							if (code !== 200) {
								console.error('云端删除工程失败', name, result)
							}
						} catch (err) {
							console.error('调用云函数删除工程失败', name, err)
						}
					}
					uni.showToast({
						title: '删除成功',
						icon: 'success'
					})
					try {
						await this.loadProjectMaterialsFromCloud()
					} catch (e) {
						console.error('重新加载工程数据失败:', e)
					}
				} catch (e) {
					console.error('云端删除工程物料异常:', e)
					uni.showToast({
						title: '删除已同步本地，云端同步可能失败',
						icon: 'none'
					})
				}
			},
			
			async parseCSVFile(file) {
				return new Promise((resolve, reject) => {
					const isPlusFile = typeof plus !== 'undefined' && plus && plus.io && file && typeof file.path === 'string'
					
					if (isPlusFile) {
						const localPath = file.path
						plus.io.resolveLocalFileSystemURL(localPath, (entry) => {
							entry.file((plusFile) => {
								const reader = new plus.io.FileReader()
								reader.onloadend = (e) => {
									try {
										let csv = e.target && e.target.result ? String(e.target.result) : ''
										if (csv && csv.charCodeAt(0) === 0xFEFF) {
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
							}, (err) => {
								reject(err)
							})
						}, (err) => {
							reject(err)
						})
						return
					}
					
					const reader = new FileReader()
					reader.onload = (e) => {
						try {
							const arrayBuffer = e.target.result
							let csv = ''
							const encodings = ['utf-8', 'gbk', 'gb2312', 'big5']
							let decoded = false
							
							for (const encoding of encodings) {
								try {
									const decoder = new TextDecoder()
									csv = decoder.decode(arrayBuffer)
									if (!csv.includes('�') && csv.length > 0) {
										console.log(`成功使用 ${encoding} 编码解析文件`)
										decoded = true
										break
									}
								} catch (e2) {
									console.log(`${encoding} 编码解析失败:`, e2.message)
									continue
								}
							}
							
							if (!decoded) {
								console.log('使用默认UTF-8编码')
								const decoder = new TextDecoder()
								csv = decoder.decode(arrayBuffer)
							}
							
							if (csv && csv.charCodeAt(0) === 0xFEFF) {
								csv = csv.slice(1)
							}
							
							console.log('文件内容预览:', csv.substring(0, 200))
							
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
					const isPlusFile = typeof plus !== 'undefined' && plus && plus.io && file && typeof file.path === 'string'
					const convertToBase64AndRequest = async (arrayBuffer) => {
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
							const data = result.data && Array.isArray(result.data.materials) ? result.data.materials : []
							resolve(data)
						} catch (err) {
							reject(err)
						}
					}
					if (isPlusFile) {
						const localPath = file.path
						plus.io.resolveLocalFileSystemURL(localPath, (entry) => {
							entry.file((plusFile) => {
								const reader = new plus.io.FileReader()
								reader.onloadend = (e) => {
									if (!e.target || !e.target.result) {
										reject(new Error('文件读取失败'))
										return
									}
									convertToBase64AndRequest(e.target.result)
								}
								reader.onerror = () => reject(new Error('文件读取失败'))
								reader.readAsArrayBuffer(plusFile)
							}, (err) => {
								reject(err)
							})
						}, (err) => {
							reject(err)
						})
						return
					}
					const reader = new FileReader()
					reader.onload = (e) => {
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
					console.log('文件行数不足，至少需要 3 行（工程名称、表头、数据）')
					return []
				}
				
				console.log('解析的 CSV 行数:', lines.length)
				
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
				
				// 如果第一行全部为空，使用默认工程名
				if (projectName == null || projectName.length === 0) {
					projectName = '未命名工程'
				}
				
				console.log('提取的工程名称:', projectName)
				console.log('第二行（表头）:', lines[1])
				
				const data = []
				for (let i = 2; i < lines.length; i++) {
					const values = lines[i]
					if (!values || values.length < 5) {
						console.log(`第 ${i} 行列数不足，跳过:`, values)
						continue
					}
					
					let materialCode, materialName, specification, unit, quantity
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
					
					console.log(`第 ${i} 行数据`, item)
					
					if (item.materialCode && item.materialName) {
						data.push(item)
					} else {
						console.log(`第 ${i} 行数据不完整，跳过`, values)
					}
				}
				
				console.log('解析完成，有效数据条数', data.length)
				return data
			},

			// 计算工程名称相似度（基于编辑距离）
			computeNameSimilarity(a, b) {
				const normalize = (s) => {
					if (s == null) return ''
					return String(s).toLowerCase().replace(/\s+/g, '')
				}
				const s1 = normalize(a)
				const s2 = normalize(b)
				const len1 = s1.length
				const len2 = s2.length
				if (len1 === 0 && len2 === 0) return 1
				if (len1 === 0 || len2 === 0) return 0
				
				const dp = []
				for (let i = 0; i <= len1; i++) {
					dp[i] = []
					dp[i][0] = i
				}
				for (let j = 0; j <= len2; j++) {
					dp[0][j] = j
				}
				
				for (let i = 1; i <= len1; i++) {
					for (let j = 1; j <= len2; j++) {
						const cost = s1[i - 1] === s2[j - 1] ? 0 : 1
						dp[i][j] = Math.min(
							dp[i - 1][j] + 1,
							dp[i][j - 1] + 1,
							dp[i - 1][j - 1] + cost
						)
					}
				}
				
				const distance = dp[len1][len2]
				const maxLen = Math.max(len1, len2)
				return 1 - distance / maxLen
			},

			// 判断物料数据是否完全重复
			isMaterialsFullyDuplicate(importedMaterials, existingMaterials) {
				if (!Array.isArray(importedMaterials) || !Array.isArray(existingMaterials)) {
					return false
				}
				if (importedMaterials.length === 0 && existingMaterials.length === 0) {
					return true
				}
				if (importedMaterials.length !== existingMaterials.length) {
					return false
				}
				
				const buildKey = (m) => {
					const code = (m.materialCode != null ? `${m.materialCode}` : '').trim()
					const name = (m.materialName != null ? `${m.materialName}` : '').trim()
					const spec = (m.specification != null ? `${m.specification}` : '').trim()
					const unit = (m.unit != null ? `${m.unit}` : '').trim()
					const qtyRaw = m.quantity != null ? m.quantity : m.design_quantity
					const qtyNum = qtyRaw != null && qtyRaw !== '' ? Number(qtyRaw) : 0
					const qty = isNaN(qtyNum) ? 0 : qtyNum
					return `${code}|${name}|${spec}|${unit}|${qty}`
				}
				
				const mapExisting = {}
				existingMaterials.forEach(m => {
					const key = buildKey(m)
					if (!key) return
					mapExisting[key] = (mapExisting[key] || 0) + 1
				})
				
				const mapImported = {}
				importedMaterials.forEach(m => {
					const key = buildKey(m)
					if (!key) return
					mapImported[key] = (mapImported[key] || 0) + 1
				})
				
				const existingKeys = Object.keys(mapExisting)
				const importedKeys = Object.keys(mapImported)
				
				if (existingKeys.length !== importedKeys.length) {
					return false
				}
				
				for (const key of existingKeys) {
					if (!(key in mapImported)) {
						return false
					}
					if (mapImported[key] !== mapExisting[key]) {
						return false
					}
				}
				
				return true
			},
			
			// 解析CSV行，处理引号和逗号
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
							// 处理双引号转�?""
							if (inQuotes && nextChar === '"') {
								current += '"'
								i++ // 跳过下一个引号
							} else {
								inQuotes = !inQuotes
							}
						} else if ((char === ',' || char === ';') && !inQuotes) {
							// 支持逗号和分号作为分隔符
							values.push(this.cleanCSVValue(current))
							current = ''
						} else {
							current += char
						}
					}
					
					// 添加最后一个值
					values.push(this.cleanCSVValue(current))
					
					// 过滤掉空行和只有空值的行
					if (values.some(val => val.length > 0)) {
						console.log(`第 ${rowIndex} 行解析结果`, values)
						lines.push(values)
					}
				}
				
				return lines
			},
			
			// 清理 CSV 值
			cleanCSVValue(value) {
				if (value == null || value.length === 0) return ''
				
				// 去除首尾空格
				value = value.trim()
				
				// 去除首尾引号
				if ((value.startsWith('"') && value.endsWith('"')) ||
					(value.startsWith("'") && value.endsWith("'"))) {
					value = value.slice(1, -1)
				}
				
				// 处理转义字符
				value = value.replace(/\\"/g, '"').replace(/\\'/g, "'").replace(/\\\\/g, '\\')
				
				return value.trim()
			},

			async loadWorkers() {
				try {
					const raw = uni.getStorageSync('current_user')
					const current = raw !== null && raw !== undefined ? raw : {}
					const company = current && current.company != null ? String(current.company) : ''
					const res = await uniCloud.callFunction({
						name: 'users',
						data: {
							action: 'getByRole',
							data: {
								role: 'worker',
								company: company
							}
						}
					})
					const list = res && res.result && res.result.code === 200 && Array.isArray(res.result.data) ? res.result.data : []
					this.workers = list.map(u => {
						const nameStr = u && u.name != null ? String(u.name) : ''
						const userStr = u && u.username != null ? String(u.username) : ''
						const base = nameStr.trim().length > 0 ? nameStr.trim() : userStr.trim()
						return Object.assign({}, u, { displayName: base })
					})
					const baseName = this.selectedWorkerName != null ? String(this.selectedWorkerName).trim() : ''
					const baseUsername = this.selectedWorkerUsername != null ? String(this.selectedWorkerUsername).trim() : ''
					if (baseName.length > 0 || baseUsername.length > 0) {
						const idx = this.workers.findIndex(w => {
							if (!w) return false
							const wn = w.name != null ? String(w.name).trim() : ''
							const un = w.username != null ? String(w.username).trim() : ''
							if (baseUsername.length > 0) {
								return un === baseUsername
							}
							return wn === baseName
						})
						if (idx >= 0) {
							this.workerSelectedIndex = idx
							const w = this.workers[idx]
							const display = w && w.displayName ? w.displayName : (baseName || baseUsername)
							this.workerSearchKeyword = display
						}
					}
				} catch (e) {
					this.workers = []
					uni.showToast({
						title: '获取施工人员失败',
						icon: 'none'
					})
				}
			},

			initWorkerSelection() {
				const sp = this.selectedProject || {}
				const workerName = sp && sp.workerName ? String(sp.workerName).trim() : ''
				const workerUsername = sp && sp.workerUsername ? String(sp.workerUsername).trim() : ''
				this.selectedWorkerName = workerName
				this.selectedWorkerUsername = workerUsername
				this.workerSelectedIndex = -1
				this.workerSearchKeyword = workerName || workerUsername || ''
				this.loadWorkers()
			},

			selectWorker(worker, index) {
				if (!worker) {
					return
				}
				this.workerSelectedIndex = index
				const nameStr = worker && worker.name != null ? String(worker.name) : ''
				const userStr = worker && worker.username != null ? String(worker.username) : ''
				this.selectedWorkerName = nameStr.trim()
				this.selectedWorkerUsername = userStr.trim()
				const displayName = worker.displayName != null && String(worker.displayName).trim().length > 0
					? String(worker.displayName).trim()
					: (this.selectedWorkerName || this.selectedWorkerUsername)
				this.workerSearchKeyword = displayName
			},
			
			// 保存导入的数据到云端
			async saveImportedDataToCloud(importedData) {
				try {
					// 检查uniCloud是否可用
					if (typeof uniCloud === 'undefined') {
						console.warn('uniCloud不可用，跳过云端保存')
						uni.showToast({
							title: '数据已保存到本地，云端同步功能在浏览器中不可用',
							icon: 'none',
							duration: 3000
						})
						return
					}
					
					console.log('开始保存到云端，数据条数', importedData.length)
					
					const modifier = this.currentUser && this.currentUser.username ? this.currentUser.username : ''
					const company = this.currentUser && this.currentUser.company ? String(this.currentUser.company) : ''
					const projectGroups = {}
					importedData.forEach(item => {
						if (projectGroups[item.projectName] == null) {
							projectGroups[item.projectName] = []
						}
						projectGroups[item.projectName].push({
							materialCode: item.materialCode,
							materialName: item.materialName,
							specification: item.specification,
							unit: item.unit,
							quantity: item.quantity,
							completedQuantity: item.completedQuantity || 0,
							modifier: modifier
						})
					})
					
					console.log('分组后的工程数量:', Object.keys(projectGroups).length)
					
					// 逐个工程保存到云端
					for (const projectName in projectGroups) {
						const materials = projectGroups[projectName]
						
						console.log(`正在保存工程: ${projectName}, 物料数量: ${materials.length}`)
						
						try {
							const result = await uniCloud.callFunction({
								name: 'project-materials',
								data: {
									action: 'importProject',
									projectName: projectName,
									materials: materials,
									company: company
								}
							})
							
							console.log(`工程 ${projectName} 保存结果:`, result)
							
							if (result.result && result.result.code !== 200) {
								throw new Error(`保存工程 ${projectName} 失败: ${result.result.message}`)
							}
						} catch (funcError) {
							console.error(`保存工程 ${projectName} 时出错`, funcError)
							const funcErrorAny = funcError || {}
							const funcErrorMessage = funcErrorAny && funcErrorAny.message ? funcErrorAny.message : ''
							throw new Error(`保存工程 ${projectName} 失败: ${funcErrorMessage}`)
						}
					}
					
					console.log('所有工程保存完成，开始重新加载数据')
					
					// 重新从云端加载数据以确保同步
					try {
						await this.loadProjectMaterialsFromCloud()
					} catch (loadError) {
						console.warn('重新加载云端数据失败:', loadError)
						// 即使重新加载失败，也不影响导入成功的提示
					}
					
				} catch (error) {
					console.error('保存到云端失败', error)
					// 不抛出错误，让导入流程继续，只是云端保存失败
					uni.showToast({
						title: '数据已保存到本地，云端同步失败',
						icon: 'none',
						duration: 3000
					})
				}
			},
			
			// 保存工程物料到云端
			async saveProjectMaterialsToCloud() {
					uni.showLoading({
						title: '正在保存到云端...'
					})
				
				try {
					const modifier = this.currentUser && this.currentUser.username ? this.currentUser.username : ''
					const company = this.currentUser && this.currentUser.company ? String(this.currentUser.company) : ''
					const projectGroups = {}
					this.projects.forEach(item => {
						if (projectGroups[item.projectName] == null) {
							projectGroups[item.projectName] = []
						}
						projectGroups[item.projectName].push({
							materialCode: item.materialCode,
							materialName: item.materialName,
							specification: item.specification,
							unit: item.unit,
							quantity: item.quantity,
							completedQuantity: item.completedQuantity || 0,
							modifier: modifier,
							warehouse: item.warehouse || ''
						})
					})
					
					// 逐个工程保存到云端
					let successCount = 0
					for (const [projectName, materials] of Object.entries(projectGroups)) {
						const result = await uniCloud.callFunction({
							name: 'project-materials',
							data: {
								action: 'importProject',
								projectName: projectName,
								materials: materials,
								company: company
							}
						})
						
						if (result.result.code === 200) {
							successCount++
						}
					}
					
					uni.hideLoading()
					uni.showToast({
						title: `成功保存${successCount}个工程到云端`,
						icon: 'success'
					})
					
					// 刷新数据
					this.loadProjectMaterialsFromCloud()
					
				} catch (error) {
					uni.hideLoading()
					console.error('保存到云端失败', error)
					uni.showToast({
						title: '保存失败，请重试',
						icon: 'error'
					})
				}
			},
			
			async saveSingleProjectToCloud(projectName) {
				if (!projectName) {
					return
				}
				const name = String(projectName)
				const modifier = this.currentUser && this.currentUser.username ? this.currentUser.username : ''
				const company = this.currentUser && this.currentUser.company ? String(this.currentUser.company) : ''
				const workerName = this.selectedWorkerName != null ? String(this.selectedWorkerName).trim() : ''
				const workerUsername = this.selectedWorkerUsername != null ? String(this.selectedWorkerUsername).trim() : ''
				const warehouse = this.selectedWarehouse != null ? String(this.selectedWarehouse).trim() : ''
				const all = Array.isArray(this.projects) ? this.projects : []
				const materials = all
					.filter(item => item && item.projectName === name)
					.map(item => ({
						materialCode: item.materialCode,
						materialName: item.materialName,
						specification: item.specification,
						unit: item.unit,
						quantity: item.quantity,
						completedQuantity: item.completedQuantity || 0,
						modifier: modifier,
						warehouse: item.warehouse || warehouse || ''
					}))
				if (materials.length === 0) {
					return
				}
				try {
					uni.showLoading({
						title: '正在保存到云端...'
					})
					const result = await uniCloud.callFunction({
						name: 'project-materials',
						data: {
							action: 'importProject',
							projectName: name,
							materials: materials,
							company: company,
							warehouse: warehouse,
							worker: workerUsername,
							workerName: workerName,
							workerUsername: workerUsername
						}
					})
					uni.hideLoading()
					if (result && result.result && result.result.code === 200) {
						this.loadProjectMaterialsFromCloud()
					} else {
						uni.showToast({
							title: '云端保存失败',
							icon: 'none'
						})
					}
				} catch (error) {
					uni.hideLoading()
					console.error('保存单个工程到云端失败', error)
					uni.showToast({
						title: '保存失败，请重试',
						icon: 'error'
					})
				}
			},
			
			// 从云端加载工程物料数据
			async loadProjectMaterialsFromCloud() {
				try {
					const raw = uni.getStorageSync('current_user')
					const current = raw != null ? raw : {}
					const roleRaw = current && current.role ? String(current.role).toLowerCase() : ''
					const isDev = roleRaw === 'developer' || roleRaw === 'admin'
					const company = current && current.company != null ? String(current.company) : ''
					const dataPayload = {
						action: 'list',
						page: 1,
						pageSize: 1000
					}
					if (!isDev && company) {
						dataPayload.company = company
					}
					const result = await uniCloud.callFunction({
						name: 'project-materials',
						data: dataPayload
					})
					
					if (result.result.code === 200) {
						this.projects = result.result.data.list.map(item => ({
							projectName: item.projectName,
							company: item.company || '',
							materialCode: item.materialCode,
							materialName: item.materialName,
							specification: item.specification,
							unit: item.unit,
							quantity: item.quantity,
							completedQuantity: item.completedQuantity != null ? item.completedQuantity : 0,
							modifier: item.modifier || '',
							worker: item.worker || '',
							workerName: item.workerName || '',
							workerUsername: item.workerUsername || '',
							modifyTime: item.updateTime ? new Date(item.updateTime).toISOString().split('T')[0] : ''
						}))
						this.saveData()
					}
				} catch (error) {
					console.error('从云端加载数据失败', error)
					this.loadSavedData()
				}
			},
			
			async loadProjectMetaFromCloud() {
				try {
					const res = await uniCloud.callFunction({
						name: 'project-materials',
						data: {
							action: 'getProjectList',
							keyword: '',
							page: 1,
							pageSize: 1000
						}
					})
					const rr = res && res.result ? res.result : null
					if (rr && rr.code === 200 && Array.isArray(rr.data)) {
						this.projectMetaList = rr.data.map(item => ({
							projectName: item.projectName,
							projectId: item.projectId || '',
							materialCount: item.materialCount || 0,
							latestCreateTime: item.latestCreateTime || ''
						}))
					} else {
						this.projectMetaList = []
					}
				} catch (e) {
					console.error('从云端加载工程元数据失败', e)
					this.projectMetaList = []
				}
			},
			
			saveData() {
				try {
					uni.setStorageSync('project_data', JSON.stringify(this.projects))
					uni.setStorageSync('project_backup', JSON.stringify(this.projects))
				} catch (e) {
					console.error('保存数据失败:', e)
				}
			},
			
			loadSavedData() {
				try {
					const savedData = uni.getStorageSync('project_data')
					if (savedData) {
						const parsedData = JSON.parse(savedData)
						if (Array.isArray(parsedData) && parsedData.length > 0) {
							this.projects = parsedData
							return
						}
					}
					
					// 尝试加载备份数据
					const backupData = uni.getStorageSync('project_backup')
					if (backupData) {
						const parsedBackup = JSON.parse(backupData)
						if (Array.isArray(parsedBackup) && parsedBackup.length > 0) {
							this.projects = parsedBackup
						}
					}
				} catch (e) {
					console.error('加载数据失败:', e)
				}
			},
			
			// 翻页相关方法
			goToPage(page) {
				if (page >= 1 && page <= this.totalPages) {
					this.currentPage = page
					this.selectedItems = []
					this.allSelected = false
				}
			},
			
			prevPage() {
				if (this.currentPage > 1) {
					this.currentPage--
					this.selectedItems = []
					this.allSelected = false
				}
			},
			
			nextPage() {
				if (this.currentPage < this.totalPages) {
					this.currentPage++
					this.selectedItems = []
					this.allSelected = false
				}
			},
			
			async openWarehouseSelector() {
				if (!Array.isArray(this.warehouseOptions) || this.warehouseOptions.length === 0) {
					await this.loadWarehouseOptions()
				}
				const list = Array.isArray(this.warehouseOptions) ? this.warehouseOptions : []
				if (list.length === 0) {
					uni.showToast({
						title: '暂无可选仓库',
						icon: 'none'
					})
					return
				}
				this.showWarehouseSelector = !this.showWarehouseSelector
			},
			
			selectWarehouseOption(option, index) {
				const list = Array.isArray(this.warehouseOptions) ? this.warehouseOptions : []
				const idx = typeof index === 'number' ? index : -1
				if (idx < 0 || idx >= list.length) {
					return
				}
				this.warehouseSelectedIndex = idx
				const val = option && option.value != null ? String(option.value) : ''
				this.selectedWarehouse = val
				if (this.selectedProject) {
					this.selectedProject.warehouse = val
				}
				this.showWarehouseSelector = false
			},
			
			getWarehouseLabel(value) {
				const v = value != null ? String(value) : ''
				const list = Array.isArray(this.warehouseOptions) ? this.warehouseOptions : []
				const found = list.find(o => o && o.value === v)
				return found && found.label != null ? String(found.label) : v
			}
		}
	}
</script>

<style>
	.container {
		background: #ffffff;
		padding: 0;
	}
	
	.header {
		background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
		padding: 40rpx 30rpx;
		text-align: center;
	}
	
	.page-title {
		color: white;
		font-size: 36rpx;
		font-weight: bold;
	}
	
	.content {
		padding: 0 0 80px;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
	}
	
	.toolbar {
		display: flex;
		flex-direction: column;
		margin-bottom: 30rpx;
	}
	.toolbar-item { margin-bottom: 20rpx; }
	
	.search-bar {
		display: flex;
		flex-direction: row;
		align-items: center;
		margin-top: 6px;
	}
 
	.search-container {
		position: relative;
		flex: 1;
		margin-right: 0;
	}
	
	.search-input {
		width: 100%;
		height: 68rpx;
		padding: 0 20rpx;
		border: 2rpx solid #ddd;
		border-radius: 8rpx;
		font-size: 28rpx;
		background: #ffffff;
		box-sizing: border-box;
		display: flex;
		align-items: center;
	}
	
	.search-button-container {
		flex-shrink: 0;
	}
	
	.search-btn {
		width: 40px !important;
		height: 68rpx !important;
		padding: 0 !important;
		border: 2rpx solid #ddd;
		border-radius: 8rpx;
		background: #ffffff;
		font-size: 24rpx;
		color: #999;
		display: flex !important;
		align-items: center;
		justify-content: center;
		line-height: 1;
		margin-left: 5px;
		flex-shrink: 0;
	}
	
	.search-icon {
		font-size: 24rpx;
		color: #999;
	}

	/* #ifdef H5 */
	.search-container {
		flex: 0 0 300px;
		width: 300px;
	}
	
	.search-input {
		width: 300px;
	}
	
	.action-buttons {
		justify-content: center;
	}
	
	.edit-btn,
	.import-btn,
	.export-btn {
		width: 100px;
	}
	
	.action-buttons .btn {
		margin-right: 10px;
	}
	
	.action-buttons .btn:last-child {
		margin-right: 0;
	}
	/* #endif */
 	
	.action-buttons {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: center;
		flex-wrap: nowrap;
	}
	.btn { margin-right: 10px; }
	
	.btn {
		padding: 16rpx 24rpx;
		border-radius: 8rpx;
		border: none;
		font-size: 28rpx;
		color: #ffffff;
		transition: all 0.3s ease;
	}
	
	.btn-delete {
		background: #e74c3c;
		flex: 1;
	}
	
	
	/* 伪类选择器不支持，移�?hover 规则 */
	
	.btn-import {
		background: #27ae60;
		flex: 1;
	}
	
	/* 伪类选择器不支持，移�?hover 规则 */
	
	/* 表格容器样式 */
	.table-container {
		flex: 1;
		margin: 8px 3px;
		border: none;
		border-radius: 8px;
		overflow: hidden;
		background: white;
		box-shadow: 0 2px 4px rgba(0,0,0,0.1);
		max-width: 100%;
		min-width: 100%;
		height: 520px;
	}
	
	.table-header {
		display: flex;
		flex-direction: row;
		flex-wrap: nowrap;
		background: #f8f9fa;
		min-width: 825px;
	}
	
	.header-cell {
		flex: 1 0 auto;
		flex-shrink: 0;
		padding: 4px 6px;
		text-align: center;
		background: #f8f9fa;
		border: 1px solid #e0e0e0;
		font-weight: bold;
		color: #495057;
		height: 40px;
		min-height: 40px;
		display: flex;
		align-items: center;
		justify-content: center;
		letter-spacing: 2px;
		font-size: 12px;
		white-space: normal;
		min-width: 50px;
		max-width: 50px;
		width: 50px;
		box-sizing: border-box;
	}
	
	
	.table-content {
		height: 450px;
		min-width: 825px;
		width: auto;
	}

	/* #ifdef H5 */
	.table-container {
		height: 900px;
		min-width: 1530px;
		max-width: 1530px;
		width: 1530px;
		margin: 20px auto;
	}
	
	.table-content {
		height: 780px;
		min-width: 1530px;
		width: 1530px;
	}

	.table-header {
		min-width: 1530px;
		width: 1530px;
	}
	
	.table-row {
		min-width: 1530px;
		width: 1530px;
	}
	/* #endif */
	
	.table-row {
		display: flex;
		flex-direction: row;
		flex-wrap: nowrap;
		min-width: 825px;
		align-items: flex-start;
		/* H5端兼容性 */
		-webkit-align-items: flex-start;
		height: auto;
		min-height: 9px;
	}
	
	
	
	.table-cell {
		flex: 1 0 auto;
		flex-shrink: 0;
		padding: 4px 6px;
		text-align: center;
		border: 1px solid #e0e0e0;
		font-size: 10px;
		color: #495057;
		height: 35px;
		min-height: 35px;
		min-width: 50px;
		max-width: 50px;
		width: 50px;
		display: flex;
		align-items: center;
		justify-content: center;
		white-space: normal;
		overflow: hidden;
		/* H5端兼容性 */
		-webkit-flex-shrink: 0;
		-webkit-flex: 1 0 auto;
		box-sizing: border-box;
	}

	/* #ifdef H5 */
	.header-cell,
	.table-cell {
		height: 32px;
		min-height: 32px;
	}
	
	.table-cell {
		font-size: 11px;
	}
	/* #endif */
	
	/* 各列宽度设置 - 默认(APP等非H5端) */
	.header-cell.col-select,
	.table-cell.col-select {
		min-width: 50px;
		max-width: 50px;
		width: 50px;
	}
	
	.header-cell.col-index,
	.table-cell.col-index {
		min-width: 55px;
		max-width: 55px;
		width: 55px;
	}
	
	.header-cell.col-project,
	.table-cell.col-project {
		min-width: 280px;
		max-width: 280px;
		width: 280px;
		display: flex !important;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		text-align: center;
		display: -webkit-flex !important;
		-webkit-flex-direction: column;
		-webkit-justify-content: center;
		-webkit-align-items: center;
	}
	
	.header-cell.col-creator,
	.table-cell.col-creator,
	.header-cell.col-status,
	.table-cell.col-status,
	.header-cell.col-worker,
	.table-cell.col-worker,
	.header-cell.col-create-time,
	.table-cell.col-create-time {
		min-width: 85px;
		max-width: 85px;
		width: 85px;
	}
	
	.header-cell.col-import,
	.table-cell.col-import {
		min-width: 100px;
		max-width: 100px;
		width: 100px;
		text-align: center;
	}
	
	/* H5 端列宽: 工程名称 800px，序号 80px，其余 120px */
	/* #ifdef H5 */
	.header-cell.col-project,
	.table-cell.col-project {
		min-width: 800px;
		max-width: 800px;
		width: 800px;
	}
	
	.header-cell.col-index,
	.table-cell.col-index {
		min-width: 80px;
		max-width: 80px;
		width: 80px;
	}
	
	.header-cell.col-creator,
	.table-cell.col-creator,
	.header-cell.col-status,
	.table-cell.col-status,
	.header-cell.col-worker,
	.table-cell.col-worker,
	.header-cell.col-create-time,
	.table-cell.col-create-time,
	.header-cell.col-import,
	.table-cell.col-import {
		min-width: 120px;
		max-width: 120px;
		width: 120px;
	}
	
	.table-cell.col-project {
		justify-content: flex-start;
		align-items: flex-start;
		text-align: left;
	}
	/* #endif */

	.table-cell.col-import .btn-detail {
		width: 80px;
		min-width: 80px;
		max-width: 80px;
		height: 25px;
		line-height: 25px;
		padding: 0;
		font-size: 10px;
	}

	.import-preview-title {
		margin-bottom: 8px;
		font-size: 14px;
		color: #333;
	}
	
	.import-preview-table {
		max-height: 320px;
		border: 1px solid #e0e0e0;
		border-radius: 4px;
	}
	
	.import-preview-header,
	.import-preview-row {
		display: flex;
		flex-direction: row;
		align-items: center;
		padding: 4px 8px;
	}
	
	.import-preview-header {
		background-color: #f5f5f5;
		font-weight: 600;
	}
	
	.import-preview-row:nth-child(2n) {
		background-color: #fafafa;
	}
	
	.import-col {
		font-size: 12px;
		padding: 0 4px;
	}
	
	.import-col.index {
		width: 40px;
		text-align: center;
	}
	
	.import-col.name {
		flex: 1.5;
	}
	
	.import-col.spec {
		flex: 1.5;
	}
	
	.import-col.unit {
		width: 40px;
		text-align: center;
	}
	
	.import-col.old,
	.import-col.now {
		width: 80px;
		text-align: right;
	}
	
	.import-col.remark {
		width: 90px;
		text-align: center;
	}
	
	.import-col.delete {
		width: 60px;
		text-align: center;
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
	
	.delete-link {
		color: #d32f2f;
		text-decoration: underline;
	}
	
	.import-preview-footer {
		display: flex;
		justify-content: flex-end;
	}
	
	.status-completed {
		color: #28a745;
	}
	
	.status-pending {
		color: #ff9800;
	}
	
	
	.btn-detail {
		border: 1px solid #ced4da;
		border-radius: 4px;
		padding: 6px 12px;
		font-size: 12px;
		text-align: center;
		background: #17a2b8;
		color: white;
		transition: background-color 0.2s;
		white-space: nowrap;
		flex-shrink: 0;
		width: auto;
		min-width: 80px;
		max-width: 100px;
	}
	
	
	
	/* 移动端专用样�?*/
	
	
	.empty-state {
		padding: 80rpx 20rpx;
		text-align: center;
	}
	
	.empty-text {
		color: #999;
		font-size: 28rpx;
	}
	
	.pagination {
		margin: 10px 0 20px;
		display: flex;
		flex-direction: row;
		justify-content: center;
		align-items: center;
	}
	
	.page-info {
		display: flex;
		flex-direction: row;
		align-items: center;
		margin: 0 10px;
		flex-wrap: wrap;
	}
	
	.page-number {
		margin: 0 4px;
		padding: 4px 8px;
		font-size: 12px;
		color: #007bff;
		border-radius: 4px;
		border: 1px solid transparent;
	}
	
	.page-number.active {
		background-color: #007bff;
		color: #ffffff;
		border-color: #007bff;
	}
	
	/* 工程名称完整显示样式 */
	.project-name-cell {
		position: relative;
		min-height: 7px;
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: flex-start;
		word-break: break-all;
		word-wrap: break-word;
		padding: 2px 4px;
		max-height: none;
		overflow: hidden;
		/* Webkit兼容性 */
		display: -webkit-flex !important;
		-webkit-flex-direction: column;
		-webkit-justify-content: center;
		-webkit-align-items: flex-start;
	}
	
	.project-name-text {
		line-height: 1.4;
		color: #2c5aa0;
		word-break: break-all;
		word-wrap: break-word;
		white-space: normal;
		text-align: left;
		/* H5端兼容性处理 */
		-ms-word-break: break-all;
		overflow-wrap: break-word;
		-webkit-word-break: break-all;
		-webkit-word-wrap: break-word;
		/* 防止文本溢出 */
		hyphens: auto;
	}
	
	
	/* 模态框样式 */
	.modal-overlay {
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		background: rgba(0, 0, 0, 0.5);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 1000;
	}
	
	/* 弹窗样式 */
	.modal {
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		background: rgba(0, 0, 0, 0.5);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 1000;
	}
	
	.modal-content {
		background: #ffffff;
		border-radius: 12rpx;
		width: 90%;
		max-width: 600rpx;
		max-height: 600px;
		overflow: hidden;
		box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.3);
	}
	
	.detail-modal {
		width: 90%;
		max-width: 800rpx;
		max-height: 90vh;
		overflow: hidden;
		display: flex;
		flex-direction: column;
	}

	.import-preview-modal {
		max-width: 800px;
		width: 90%;
	}
	
	/* #ifdef H5 */
	.detail-modal {
		width: 700px;
		max-width: 700px;
		height: 500px;
		max-height: 500px;
	}
	
	.import-preview-modal {
		width: 700px;
		max-width: 700px;
		height: 500px;
		max-height: 500px;
	}
	
	.detail-modal .modal-body,
	.import-preview-modal .modal-body {
		max-height: calc(500px - 120px);
	}
	/* #endif */
	
	.modal-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 30rpx;
		border-bottom: 1rpx solid #eee;
		background: #f8f9fa;
	}
	
	.modal-title {
		font-size: 32rpx;
		font-weight: bold;
		color: #333;
	}
	
	.modal-close {
		font-size: 30rpx;
		color: #999;
		width: 40rpx;
		height: 40rpx;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	
	
	.close-btn {
	background: transparent;
	border: 1px solid rgba(0, 0, 0, 0.2);
	font-size: 24rpx;
	color: #333;
	width: 32rpx;
	height: 32rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	border-radius: 50%;
	transition: all 0.2s ease;
	position: relative;
	z-index: 100; /* 提升z-index确保在最上层 */
}
.close-btn:hover {
	background-color: rgba(255, 0, 0, 0.1);
	color: #d32f2f;
	border-color: rgba(255, 0, 0, 0.4);
}
.close-btn:active {
	background-color: rgba(255, 0, 0, 0.15);
	transform: scale(0.95);
}
.close-btn::before, .close-btn::after {
	content: "";
	position: absolute;
	width: 16rpx;
	height: 3rpx;
	background-color: #d32f2f; /* 改为红色 */
	transition: all 0.2s ease;
}
.close-btn::before {
	transform: rotate(45deg);
}
.close-btn::after {
	transform: rotate(-45deg);
}
	
	
	.modal-body {
	padding: 20rpx;
	overflow-y: auto;
	overflow-x: hidden;
	max-height: calc(90vh - 120rpx);
	flex: 1;
}
	
	.detail-item {
		display: flex;
		margin-bottom: 20rpx;
		align-items: center;
	}
	
	.detail-label {
		font-weight: bold;
		color: #333;
		min-width: 160rpx;
		font-size: 24rpx;
	}
	
	.detail-value {
		color: #666;
		font-size: 26rpx;
	}
	
	.form-item {
		display: flex;
		flex-direction: column;
		margin-bottom: 30rpx;
	}
	
	.form-label {
		font-weight: bold;
		color: #333;
		margin-bottom: 10rpx;
		font-size: 26rpx;
	}
	
	.form-input {
		padding: 20rpx;
		border: 2rpx solid #ddd;
		border-radius: 6rpx;
		font-size: 26rpx;
		background: #ffffff;
	}
	
	.form-input {
		border-color: #3498db;
	}
	
	.modal-footer {
		display: flex;
		padding: 30rpx;
		border-top: 1rpx solid #eee;
		background: #f8f9fa;
	}
	.btn-cancel, .btn-save { margin-right: 20rpx; }
	
	.btn-cancel {
		background: #95a5a6;
		flex: 1;
	}
	
	
	.btn-save {
		background: #27ae60;
		flex: 1;
	}
	
	
	.import-btn {
		background: #28a745;
		color: white;
		border: none;
		width: 90px;
		height: 35px;
		border-radius: 8rpx;
		font-size: 14px;
		margin: 0;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	
	.edit-btn {
		background: #007bff;
		color: white;
		border: none;
		width: 90px;
		height: 35px;
		border-radius: 8rpx;
		font-size: 14px;
		margin: 0;
		margin-right: 10px;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	
	.export-btn {
		background: #007bff;
		color: white;
		border: none;
		width: 90px;
		height: 35px;
		border-radius: 8rpx;
		font-size: 14px;
		margin: 0;
		margin-right: 10px;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	
	/* #ifdef H5 */
	.export-btn {
		background: #dc3545;
	}
	/* #endif */
	
	.select-all-btn {
		background: #17a2b8;
		color: white;
		border: none;
		width: 60px;
		height: 40px;
		border-radius: 8rpx;
		font-size: 12px;
		margin: 0;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	
	.delete-btn {
		background: #dc3545;
		color: white;
		border: none;
		width: 60px;
		height: 40px;
		border-radius: 8rpx;
		font-size: 12px;
		margin: 0;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	
	
	.cancel-btn {
		background: #6c757d;
		color: white;
		border: none;
		width: 60px;
		height: 40px;
		border-radius: 8rpx;
		font-size: 12px;
		margin: 0;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	
	.complete-btn {
		background: #28a745;
		color: white;
		border: none;
		width: 60px;
		height: 40px;
		border-radius: 8rpx;
		font-size: 12px;
		margin: 0;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	
	.project-info-detail {
		background: #f8f9fa;
		padding: 30rpx;
		margin-bottom: 30rpx;
		border-radius: 12rpx;
		border: 1rpx solid #e9ecef;
	}
	
	.project-worker-row {
		margin-top: 8rpx;
	}
	
	.project-name-container {
		display: flex;
		align-items: center;
		justify-content: flex-start;
		margin-bottom: 20rpx;
	}
	
	.project-label {
		color: #495057;
		font-size: 28rpx;
		margin-right: 20rpx;
		font-weight: bold;
	}
	
	.project-name {
		color: #2c5aa0;
		font-size: 24rpx;
		font-weight: bold;
	}
	
	.project-stats {
		display: flex;
		flex-direction: column;
	}
	.stats-text { margin-bottom: 10rpx; }
	
	.stats-text {
		color: #6c757d;
		font-size: 24rpx;
		line-height: 1.4;
	}
	
	.project-warehouse-row {
		margin-top: 10rpx;
	}
	
	.project-warehouse-select {
		margin-top: 10rpx;
		display: flex;
		flex-direction: row;
		align-items: center;
	}
	
	.warehouse-picker-wrapper {
		flex: 1;
		display: flex;
		flex-direction: column;
	}
	
	.warehouse-picker-display {
		flex: 1;
		min-height: 60rpx;
		padding: 0 20rpx;
		border: 2rpx solid #ddd;
		border-radius: 8rpx;
		font-size: 26rpx;
		color: #333;
		display: flex;
		align-items: center;
	}
	
	.warehouse-options {
		margin-top: 10rpx;
		max-height: 200rpx;
		border: 2rpx solid #f0f0f0;
		border-radius: 8rpx;
		background: #ffffff;
	}
	
	.warehouse-options-scroll {
		max-height: 200rpx;
	}
	
	.warehouse-option-item {
		padding: 12rpx 20rpx;
		border-bottom: 1rpx solid #f5f5f5;
	}
	
	.warehouse-option-item:last-child {
		border-bottom-width: 0;
	}
	
	.warehouse-option-text {
		font-size: 26rpx;
		color: #333;
	}
	
	.material-count {
		color: #28a745;
		font-size: 28rpx;
		font-weight: 400;
	}
	
	.create-time {
	color: #6c757d;
	font-size: 10px;
}
	
	.material-list {
		height: 400px;
	}
	
	/* 横向滚动容器 */
	.material-table-container {
		width: 100%;
		height: 300px;
		overflow-x: auto;
		overflow-y: hidden;
		margin-bottom: 30rpx;
		border-radius: 12rpx;
		box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.1);
	}

	.worker-select-container {
		margin-top: 10rpx;
		margin-bottom: 10rpx;
	}

	.worker-select-header {
		display: flex;
		flex-direction: row;
		align-items: center;
		margin-bottom: 10rpx;
	}

	.worker-search-input {
		flex: 1;
		height: 60rpx;
		margin-left: 10rpx;
		padding: 0 16rpx;
		border: 2rpx solid #ddd;
		border-radius: 8rpx;
		font-size: 26rpx;
		box-sizing: border-box;
	}

	.worker-list {
		max-height: 200rpx;
		border: 2rpx solid #f0f0f0;
		border-radius: 8rpx;
	}

	.worker-item {
		padding: 10rpx 16rpx;
		display: flex;
		flex-direction: row;
		align-items: center;
		border-bottom: 1rpx solid #f5f5f5;
	}

	.worker-item:last-child {
		border-bottom-width: 0;
	}

	.worker-name {
		font-size: 26rpx;
		color: #333;
	}

	.worker-username {
		font-size: 24rpx;
		color: #999;
		margin-left: 10rpx;
	}

	.worker-empty {
		padding: 10rpx 16rpx;
		font-size: 24rpx;
		color: #999;
	}

.material-table-detail {
	background: white;
	min-width: 510px; /* 设置最小宽度为实际内容宽度 */
	overflow: hidden;
	display: flex;
	flex-direction: column;
	height: 100%;
}

.table-header {
	display: flex;
	background: #e3f2fd;
	border-bottom: 2rpx solid #bbdefb;
	border-top: 2rpx solid #bbdefb;
	border-left: 2rpx solid #bbdefb;
	position: sticky;
	top: 0;
	z-index: 10;
}
	
	
	
	
	.material-table-detail .table-header {
	display: flex;
	background: #e3f2fd;
	border-bottom: 2rpx solid #bbdefb;
	border-top: 2rpx solid #bbdefb;
	border-left: 2rpx solid #bbdefb;
}

.material-table-detail .header-cell:first-child,
.material-table-detail .table-cell:first-child {
	width: 25px; /* 序号列宽度改为25px */
	min-width: 25px;
}

.material-table-detail .header-cell:nth-child(2),
.material-table-detail .table-cell:nth-child(2) {
	width: 60px; /* 物料编码列宽度保持60px */
	min-width: 60px;
}

.material-table-detail .header-cell:nth-child(3),
.material-table-detail .table-cell:nth-child(3) {
	width: 75px; /* 物料名称列宽度改为75px */
	min-width: 75px;
}

.material-table-detail .header-cell:nth-child(4),
.material-table-detail .table-cell:nth-child(4) {
	width: 95px; /* 规格型号列宽度改为95px */
	min-width: 95px;
}

.material-table-detail .header-cell:nth-child(5),
.material-table-detail .table-cell:nth-child(5) {
	width: 40px; /* 单位列宽度保持40px */
	min-width: 40px;
}

.material-table-detail .header-cell:nth-child(6),
.material-table-detail .table-cell:nth-child(6) {
	width: 50px; /* 设计数量列宽度改为50px */
	min-width: 50px;
}

.material-table-detail .header-cell:nth-child(7),
.material-table-detail .table-cell:nth-child(7) {
	width: 50px; /* 竣工数量列宽度改为50px */
	min-width: 50px;
}
	
	/* #ifdef H5 */
	.material-table-detail .header-cell:first-child,
	.material-table-detail .table-cell:first-child {
		width: 55px;
		min-width: 55px;
	}
	
	.material-table-detail .header-cell:nth-child(2),
	.material-table-detail .table-cell:nth-child(2) {
		width: 90px;
		min-width: 90px;
	}
	
	.material-table-detail .header-cell:nth-child(3),
	.material-table-detail .table-cell:nth-child(3) {
		width: 105px;
		min-width: 105px;
	}
	
	.material-table-detail .header-cell:nth-child(4),
	.material-table-detail .table-cell:nth-child(4) {
		width: 125px;
		min-width: 125px;
	}
	
	.material-table-detail .header-cell:nth-child(5),
	.material-table-detail .table-cell:nth-child(5) {
		width: 70px;
		min-width: 70px;
	}
	
	.material-table-detail .header-cell:nth-child(6),
	.material-table-detail .table-cell:nth-child(6) {
		width: 80px;
		min-width: 80px;
	}
	
	.material-table-detail .header-cell:nth-child(7),
	.material-table-detail .table-cell:nth-child(7) {
		width: 80px;
		min-width: 80px;
	}
	/* #endif */
	
	
	.material-table-detail .table-row {
	display: flex;
	border-bottom: 2rpx solid #e0e0e0;
	border-left: 2rpx solid #e0e0e0;
}

.material-table-detail .header-cell {
	flex: none;
	padding: 7.5rpx 16rpx;
	text-align: center;
	font-weight: bold;
	color: #1976d2;
	font-size: 12px;
	border-right: 2rpx solid #bbdefb;
	border-bottom: 2rpx solid #bbdefb;
	white-space: normal;
	line-height: 1.2;
	background: #e3f2fd;
	height: 15px;
	display: flex;
	align-items: center;
	justify-content: center;
}

.material-table-detail .table-cell {
	flex: none;
	padding: 10rpx 16rpx;
	text-align: center;
	color: #333;
	font-size: 10px;
	border-right: 2rpx solid #e0e0e0;
	border-bottom: 2rpx solid #e0e0e0;
	white-space: normal;
	line-height: 0.8;
	overflow: visible;
	height: 18px;
	display: flex;
	align-items: center;
	justify-content: center;
}
	
	
	.quantity-input {
	width: 100%;
	height: 100%;
	font-size: 10px;
	text-align: center;
	border: 1px solid #ccc;
	border-radius: 4px;
	padding: 0;
}

.detail-actions {
	display: flex;
	justify-content: center;
	align-items: center;
	margin-top: 10px;
	margin-left: 0;
	margin-right: 0;
	width: 100%;
	text-align: center;
	padding: 0;
}

/* 按钮样式 */
.btn-edit-detail, .btn-cancel-detail, .btn-save-detail { 
	margin: 0 10px; /* 在按钮之间添加间距 */
}

.btn-edit-detail {
	background: #007bff;
	color: white;
	border: none;
	width: 90px; /* 固定宽度90px */
	height: 30px; /* 固定高度30px */
	border-radius: 6rpx;
	font-size: 14px;
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0; /* 防止按钮缩小 */
}

.btn-delete-detail {
	background: #dc3545;
	color: white;
	border: none;
	width: 90px; /* 固定宽度90px */
	height: 30px; /* 固定高度30px */
	border-radius: 6rpx;
	font-size: 14px;
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0; /* 防止按钮缩小 */
}

.btn-cancel-detail {
	background: #6c757d;
	color: white;
	border: none;
	width: 90px; /* 固定宽度90px */
	height: 30px; /* 固定高度30px */
	border-radius: 6rpx;
	font-size: 14px;
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0; /* 防止按钮缩小 */
}

.btn-save-detail {
	background: #28a745;
	color: white;
	border: none;
	width: 90px; /* 固定宽度90px */
	height: 30px; /* 固定高度30px */
	border-radius: 6rpx;
	font-size: 14px;
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0; /* 防止按钮缩小 */
}
	
	.pagination {
		display: flex;
		justify-content: center;
		align-items: center;
		width: 100%;
		padding: 10px 0;
		margin-top: 10px;
		background: transparent;
		border-radius: 0;
		box-shadow: none;
		flex-wrap: nowrap;
	}
	
	.page-btn {
		background: #007bff;
		color: white;
		border: none;
		padding: 8px 16px;
		border-radius: 6px;
		font-size: 14px;
		min-width: 80px;
		height: 35px;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	
	
	.page-info {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: center;
		margin: 0 12px;
	}
	.page-text { margin-bottom: 4px; }

	/* #ifdef H5 */
	.pagination {
		width: 100%;
		margin: 10px auto 0;
	}
	/* #endif */
	
	.page-text {
		font-size: 14px;
		color: #495057;
		font-weight: 400;
	}
	
	.total-text {
		font-size: 12px;
		color: #6c757d;
	}
	
	
</style>
