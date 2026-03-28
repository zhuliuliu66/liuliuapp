<template>
	<view class="container">
		<!-- 系统标题区域 -->
		<view class="system-header">
			<view class="title-container">
				<text class="system-title">出入库审批</text>
				<view class="title-underline"></view>
			</view>
		</view>
		
		<view class="content">
			<view class="tab-row">
				<button
					class="tab-btn"
					:class="activeTab === 'inbound' ? 'active' : ''"
					@click="switchTab('inbound')"
				>
					入库单列表
				</button>
				<button
					class="tab-btn"
					:class="activeTab === 'outbound' ? 'active' : ''"
					@click="switchTab('outbound')"
				>
					出库单列表
				</button>
				<button
					class="tab-btn"
					:class="activeTab === 'borrow' ? 'active' : ''"
					@click="switchTab('borrow')"
				>
					借料单列表
				</button>
			</view>

			<view class="toolbar">
				<view class="search-container">
					<view class="search-input-wrapper">
						<input
							class="search-input"
							v-model="searchKeyword"
							placeholder="输入单号搜索出入库单..."
							@input="handleSearch"
						/>
						<view class="search-icon">🔍</view>
					</view>
				</view>
				<view class="dev-actions-row" v-if="isDev">
					<view class="dev-clear-panel">
						<view class="dev-clear-header" @click="toggleDevClear">
							<text class="dev-clear-title">清空单据（开发）</text>
							<text class="dev-clear-arrow">
								{{ devClearExpanded ? '▲ 收起' : '▼ 展开' }}
							</text>
						</view>
						<view v-if="devClearExpanded">
							<view class="dev-clear-row">
								<text class="dev-label">单据类型</text>
								<picker
									:value="clearDocTypeIndex"
									:range="clearDocTypeOptions"
									@change="onClearDocTypeChange"
								>
									<view class="dev-picker-text">
										{{ clearDocTypeOptions[clearDocTypeIndex] }}
									</view>
								</picker>
							</view>
							<view class="dev-clear-row">
								<text class="dev-label">公司</text>
								<input
									class="dev-input"
									v-model="clearCompanyInput"
									placeholder="留空则全部公司"
								/>
							</view>
							<view class="dev-clear-row">
								<text class="dev-label">部门</text>
								<input
									class="dev-input"
									v-model="clearDeptInput"
									placeholder="留空则全部部门"
								/>
							</view>
							<button
								class="dev-clear-btn"
								:disabled="clearing"
								@click="onClearOrders"
							>
								{{ clearing ? '清空中...' : '清空单据（开发）' }}
							</button>
						</view>
					</view>
					<view class="batch-toolbar">
						<button
							v-if="!batchMode"
							class="batch-toggle-btn"
							:disabled="batchWorking"
							@click="enableBatchMode"
						>
							{{ batchWorking ? '处理中...' : '启用批量操作模式' }}
						</button>
						<view v-else class="batch-actions">
							<button
								class="batch-export-btn"
								:disabled="batchWorking || selectedDocIds.length === 0"
								@click="onBatchExportPdf"
							>
								导出PDF ZIP({{ selectedDocIds.length }})
							</button>
							<button
								class="batch-export-btn"
								:disabled="batchWorking || selectedDocIds.length === 0"
								@click="onBatchExportExcel"
							>
								导出Excel ZIP({{ selectedDocIds.length }})
							</button>
							<button
								class="batch-delete-btn"
								:disabled="batchWorking || selectedDocIds.length === 0"
								@click="onBatchDelete"
							>
								{{ batchWorking ? '删除中...' : `删除(${selectedDocIds.length})` }}
							</button>
							<button
								class="batch-cancel-btn"
								:disabled="batchWorking"
								@click="cancelBatchMode"
							>
								退出批量
							</button>
						</view>
					</view>
				</view>
			</view>
			<view class="table-container">
				<scroll-view class="table-scroll" scroll-x="true">
					<view class="table-inner">
						<view class="table-header table-row">
							<view class="table-cell header-cell col-select" v-if="isDev && batchMode">
								<checkbox :checked="isAllSelected" @click.stop="toggleSelectAll" />
							</view>
							<view class="table-cell header-cell col-index">序号</view>
							<view
								class="table-cell header-cell status-col status-filter-header"
								@click="toggleStatusDropdown"
							>
								<text>单据状态</text>
								<text class="status-filter-icon">▼</text>
							</view>
							<view class="table-cell header-cell col-name">单据名称</view>
							<view class="table-cell header-cell col-creator">创建人</view>
							<view class="table-cell header-cell col-time">创建时间</view>
						</view>
						<view class="status-filter-panel" v-if="showStatusDropdown">
							<scroll-view class="status-filter-scroll" scroll-y="true">
								<view
									class="status-filter-item"
									v-for="opt in statusFilterOptions"
									:key="opt.value"
									@click.stop="toggleStatusOption(opt.value)"
								>
									<checkbox
										:checked="statusFilterSelected.includes(opt.value)"
									/>
									<text class="status-filter-text">{{ opt.label }}</text>
								</view>
								<view class="status-filter-actions">
									<button class="filter-btn" @click.stop="confirmStatusFilter">
										确定
									</button>
									<button
										class="filter-btn reset"
										@click.stop="resetStatusFilter"
									>
										重置
									</button>
								</view>
							</scroll-view>
						</view>
						<scroll-view class="table-content" scroll-y="true">
							<view
								class="table-row"
								:class="index % 2 === 0 ? 'row-even' : 'row-odd'"
								v-for="(doc, index) in visibleDocs"
								:key="doc.id || index"
							>
								<view class="table-cell col-select" v-if="isDev && batchMode">
									<checkbox
										:checked="selectedDocIds.includes(doc.id)"
										@click.stop="toggleSelectDoc(doc)"
									/>
								</view>
								<view class="table-cell col-index">{{ index + 1 }}</view>
								<view class="table-cell status-col">
									<text
										class="status-tag"
										:class="getApprovalStatusClass(doc.rawStatus, doc)"
									>
										{{ getApprovalStatusText(doc.rawStatus, doc) }}
									</text>
								</view>
								<view class="table-cell col-name doc-name-cell" @click="viewDetails(doc)">
									<text class="doc-name-text clickable">{{ doc.docNo || '-' }}</text>
								</view>
								<view class="table-cell col-creator">
									{{ doc.creator || '-' }}
								</view>
								<view class="table-cell col-time">
									<text class="time-text">{{ formatCreateTime(doc.createTime) || doc.createTime || '-' }}</text>
								</view>
							</view>
							<view
								class="empty-state"
								v-if="!loading && filteredDocs.length === 0"
							>
								<text class="empty-text">
									暂无{{
										activeTab === 'inbound'
											? '入库'
											: activeTab === 'borrow'
												? '借料'
												: '出库'
									}}审批单据
								</text>
							</view>
						</scroll-view>
					</view>
				</scroll-view>
			</view>
			<view class="pagination-container" v-if="filteredDocs.length > 0">
				<view class="pager">
					<button
						class="pager-btn"
						:disabled="currentPage <= 1"
						@click="goPrevPage"
					>
						上一页
					</button>
					<text class="pager-info">
						第 {{ currentPage }} / {{ totalPages }} 页
					</text>
					<button
						class="pager-btn"
						:disabled="currentPage >= totalPages"
						@click="goNextPage"
					>
						下一页
					</button>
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
			title: '出入库审批',
			activeTab: 'inbound',
			searchKeyword: '',
			inboundDocs: [],
			outboundDocs: [],
			borrowDocs: [],
			filteredDocs: [],
			pageSize: 12,
			currentPage: 1,
			loading: false,
			currentRole: '',
			currentUsername: '',
			clearDocTypeOptions: ['全部单据', '仅入库单', '仅出库单', '仅借料单'],
			clearDocTypeIndex: 0,
			clearCompanyInput: '',
			clearDeptInput: '',
			clearing: false,
			devClearExpanded: false,
			statusFilterOptions: [
				{ value: 'pending', label: '待审批' },
				{ value: 'approved', label: '已通过' },
				{ value: 'rejected', label: '已拒绝' },
				{ value: 'completed', label: '已完成' }
			],
			statusFilterSelected: ['pending', 'approved', 'rejected', 'completed'],
			showStatusDropdown: false,
			selectedDocIds: [],
			batchDeleting: false,
			batchMode: false,
			batchWorking: false
		}
	},
	computed: {
		isDev() {
			return this.currentRole === 'developer'
		},
		isAllSelected() {
			const ids = Array.isArray(this.filteredDocs)
				? this.filteredDocs.map((d) => d.id).filter((v) => v)
				: []
			if (ids.length === 0) return false
			return ids.every((id) => this.selectedDocIds.includes(id))
		},
		totalPages() {
			const size = this.pageSize || 1
			const total = Array.isArray(this.filteredDocs) ? this.filteredDocs.length : 0
			if (!size || total === 0) return 0
			return Math.ceil(total / size)
		},
		visibleDocs() {
			if (!Array.isArray(this.filteredDocs)) return []
			const size = this.pageSize || 12
			const page = this.currentPage || 1
			const start = (page - 1) * size
			const end = start + size
			return this.filteredDocs.slice(start, end)
		}
	},
	onShow() {
		const curRaw = uni.getStorageSync('current_user')
		let cur = {}
		if (curRaw != null) { cur = curRaw }
		const r0 = (cur.role || '').toLowerCase()
		const r = r0 === 'approver' || r0 === 'approve'
			? 'approve'
			: (r0 === 'manager' || r0 === 'manger'
				? 'manger'
					: (r0 === 'developer' || r0 === 'admin' || r0 === 'develop'
					? 'developer'
					: r0))
		this.currentRole = r
		this.currentUsername = cur && cur.username ? String(cur.username).trim() : ''
		const companyStr = cur && cur.company != null ? String(cur.company) : ''
		const deptStr = cur && cur.department != null ? String(cur.department) : ''
		if (!this.clearCompanyInput) {
			this.clearCompanyInput = companyStr
		}
		if (!this.clearDeptInput) {
			this.clearDeptInput = deptStr
		}
		this.loadAllData()
	},
	async onPullDownRefresh() {
		try {
			this.currentPage = 1
			await this.loadAllData()
		} catch (e) {
		} finally {
			if (typeof uni !== 'undefined' && uni && typeof uni.stopPullDownRefresh === 'function') {
				uni.stopPullDownRefresh()
			}
		}
	},
	methods: {
		switchTab(tab) {
			if (this.activeTab === tab) return
			this.activeTab = tab
			this.selectedDocIds = []
			this.batchMode = false
			this.applyFilter()
		},
		toggleStatusDropdown() {
			this.showStatusDropdown = !this.showStatusDropdown
		},
		handleSearch() {
			this.applyFilter()
		},
		formatCreateTime(raw) {
			if (raw == null || raw === '') return ''
			let d = null
			if (typeof raw === 'number') {
				d = new Date(raw)
			} else {
				const n = Number(raw)
				if (!Number.isNaN(n) && n > 0) {
					d = new Date(n)
				} else {
					d = new Date(String(raw))
				}
			}
			if (Number.isNaN(d.getTime())) return ''
			const year = d.getFullYear()
			const month = String(d.getMonth() + 1).padStart(2, '0')
			const day = String(d.getDate()).padStart(2, '0')
			const hour = String(d.getHours()).padStart(2, '0')
			const minute = String(d.getMinutes()).padStart(2, '0')
			return `${year}-${month}-${day} ${hour}:${minute}`
		},
		toggleStatusOption(v) {
			const val = `${v}`
			const arr = Array.isArray(this.statusFilterSelected)
				? [...this.statusFilterSelected]
				: []
			const idx = arr.indexOf(val)
			if (idx >= 0) {
				arr.splice(idx, 1)
			} else {
				arr.push(val)
			}
			this.statusFilterSelected = arr
			this.applyFilter()
		},
		confirmStatusFilter() {
			this.showStatusDropdown = false
			this.applyFilter()
		},
		resetStatusFilter() {
			this.statusFilterSelected = this.statusFilterOptions.map((x) => x.value)
			this.applyFilter()
		},
		enableBatchMode() {
			if (!this.isDev) {
				return
			}
			this.batchMode = true
			this.selectedDocIds = []
		},
		cancelBatchMode() {
			if (this.batchWorking) return
			this.batchMode = false
			this.selectedDocIds = []
		},
		toggleSelectDoc(doc) {
			const id = doc && doc.id ? String(doc.id) : ''
			if (!id) return
			const list = Array.isArray(this.selectedDocIds) ? this.selectedDocIds.slice() : []
			const idx = list.indexOf(id)
			if (idx >= 0) {
				list.splice(idx, 1)
			} else {
				list.push(id)
			}
			this.selectedDocIds = list
		},
		toggleSelectAll() {
			const ids = Array.isArray(this.filteredDocs)
				? this.filteredDocs.map((d) => d.id).filter((v) => v)
				: []
			if (ids.length === 0) return
			if (this.isAllSelected) {
				this.selectedDocIds = []
			} else {
				this.selectedDocIds = ids
			}
		},
		applyFilter() {
			let src = this.outboundDocs
			if (this.activeTab === 'inbound') {
				src = this.inboundDocs
			} else if (this.activeTab === 'borrow') {
				src = this.borrowDocs
			}
			let list = src
			const keywordRaw = this.searchKeyword ? this.searchKeyword.trim() : ''
			if (keywordRaw) {
				const kw = keywordRaw.toLowerCase()
				list = src.filter((item) => {
					const base = (item.searchText || item.docNo || '').toLowerCase()
					return base.includes(kw)
				})
			}
			const selected = Array.isArray(this.statusFilterSelected)
				? this.statusFilterSelected
				: []
			const all = Array.isArray(this.statusFilterOptions)
				? this.statusFilterOptions.map((x) => x.value)
				: []
			if (selected.length === 0) {
				list = []
			} else if (selected.length < all.length) {
				list = list.filter((item) => {
					const s = item.rawStatus || ''
					return selected.includes(s)
				})
			}
			if (
				this.currentRole !== 'developer' &&
				this.currentRole !== 'admin_2' &&
				this.currentUsername &&
				this.currentUsername.length > 0
			) {
				const uname = this.currentUsername
				list = list.filter((item) => {
					if (!item) return false
					const creator = item.creator != null ? String(item.creator).trim() : ''
					const recipient = item.recipient != null ? String(item.recipient).trim() : ''
					const approver = item.approver != null ? String(item.approver).trim() : ''
					const wa = item.warehouse_admin != null ? String(item.warehouse_admin).trim() : ''
					return (
						(creator && creator === uname) ||
						(recipient && recipient === uname) ||
						(approver && approver === uname) ||
						(wa && wa === uname)
					)
				})
			}
			this.filteredDocs = list
			this.currentPage = 1
		},
		goPrevPage() {
			if (this.currentPage > 1) {
				this.currentPage -= 1
			}
		},
		goNextPage() {
			if (this.currentPage < this.totalPages) {
				this.currentPage += 1
			}
		},
		goPage(page) {
			const p = Number(page)
			if (Number.isNaN(p)) return
			if (p < 1 || p > this.totalPages) return
			this.currentPage = p
		},
		async loadAllData() {
			this.loading = true
			try {
				await Promise.all([this.loadInboundDocs(), this.loadOutboundDocs()])
				this.applyFilter()
			} finally {
				this.loading = false
			}
		},
		async loadInboundDocs() {
			try {
				const curRaw = uni.getStorageSync('current_user')
				let company = ''
				if (curRaw != null && curRaw.company) {
					company = curRaw.company
				}
				const res = await uniCloud.callFunction({
					name: 'inbound-order',
					data: {
						action: 'list',
						data: {
							page: 1,
							pageSize: 200,
							company
						}
					}
				})
				let listData = []
				const rr = res && res.result
				if (rr != null && rr.code === 200 && rr.data && Array.isArray(rr.data.list)) {
					listData = rr.data.list
				}
				this.inboundDocs = listData
					.filter((item) => {
						const s = item.status || ''
						return s !== 'draft'
					})
					.map((item) => {
						const idVal = item._id || item.id || ''
						const num1 = item.order_number || ''
						const num2 = item.order_no || ''
						const orderNo = num1 && `${num1}`.length > 0 ? `${num1}` : `${num2}`
						const materials = Array.isArray(item.materials) ? item.materials : []
						const firstMaterial = materials.length > 0 ? materials[0] : {}
						const manager = firstMaterial && firstMaterial.remark ? String(firstMaterial.remark) : ''
						const department = item && item.department != null ? String(item.department).trim() : ''
						const supplier = item && item.supplier != null ? String(item.supplier).trim() : ''
						const parts = []
						if (orderNo) parts.push(orderNo)
						if (manager) parts.push(manager)
						const docNo = parts.join(' ')
						const statusVal = item.status || ''
						const creator = item && item.creator != null ? String(item.creator) : ''
						const recipient = item && item.recipient != null ? String(item.recipient) : ''
						const approver = item && item.approver != null ? String(item.approver) : ''
						const warehouseAdmin = item && item.warehouse_admin != null ? String(item.warehouse_admin) : ''
						const createRaw = item && (item.create_time || item.createTime || item.created_at || item.createdAt)
						const createTime = this.formatCreateTime(createRaw)
						const keywords = []
						if (orderNo) keywords.push(orderNo)
						if (manager) keywords.push(manager)
						if (department) keywords.push(department)
						if (supplier) keywords.push(supplier)
						if (creator) keywords.push(creator)
						if (recipient) keywords.push(recipient)
						if (approver) keywords.push(approver)
						if (warehouseAdmin) keywords.push(warehouseAdmin)
						materials.forEach((m) => {
							if (!m) return
							const mc1 = m.material_code != null ? String(m.material_code).trim() : ''
							const mc2 = m.materialCode != null ? String(m.materialCode).trim() : ''
							const codeVal = mc1 || mc2
							const mn1 = m.material_name != null ? String(m.material_name).trim() : ''
							const mn2 = m.materialName != null ? String(m.materialName).trim() : ''
							const nameVal = mn1 || mn2
							const sp1 = m.specification != null ? String(m.specification).trim() : ''
							const sp2 = m.spec != null ? String(m.spec).trim() : ''
							const specVal = sp1 || sp2
							const wh = m.warehouse != null ? String(m.warehouse).trim() : ''
							if (codeVal) keywords.push(codeVal)
							if (nameVal) keywords.push(nameVal)
							if (specVal) keywords.push(specVal)
							if (wh) keywords.push(wh)
						})
						const searchText = keywords.join(' ').toLowerCase()
						return {
							id: idVal,
							docNo: docNo || orderNo,
							rawStatus: statusVal,
							docType: 'inbound',
							creator,
							createTime,
							recipient,
							approver,
							warehouse_admin: warehouseAdmin,
							searchText
						}
					})
			} catch (e) {
				this.inboundDocs = []
			}
		},
		async loadOutboundDocs() {
			try {
				const curRaw = uni.getStorageSync('current_user')
				let company = ''
				if (curRaw != null && curRaw.company) {
					company = curRaw.company
				}
				const params = {
					page: 1,
					pageSize: 200,
					company
				}
				const [outRes, borRes] = await Promise.all([
					uniCloud.callFunction({
						name: 'outbound-order',
						data: { action: 'list', data: params }
					}),
					uniCloud.callFunction({
						name: 'borrow-order',
						data: { action: 'list', data: params }
					})
				])
				let outboundList = []
				if (
					outRes &&
					outRes.result &&
					outRes.result.code === 200 &&
					outRes.result.data &&
					Array.isArray(outRes.result.data.list)
				) {
					outboundList = outRes.result.data.list
				}
				let borrowList = []
				if (
					borRes &&
					borRes.result &&
					borRes.result.code === 200 &&
					borRes.result.data &&
					Array.isArray(borRes.result.data.list)
				) {
					borrowList = borRes.result.data.list
				}
				const isWarehouse = this.currentRole === 'out_house' || this.currentRole === 'approve'
				const outboundDocs = outboundList
					.filter((item) => {
						const s = item.status || ''
						if (s === 'draft') return false
						if (isWarehouse && (s === 'pending' || s === 'rejected')) return false
						return true
					})
					.map((item) => {
						const idVal = item._id || item.id || ''
						const num1 = item.order_number || ''
						const num2 = item.order_no || ''
						const orderNo = num1 && `${num1}`.length > 0 ? `${num1}` : `${num2}`
						const materials = Array.isArray(item.materials) ? item.materials : []
						const warehouseSet = new Set()
						materials.forEach((m) => {
							const w = m && m.warehouse ? String(m.warehouse).trim() : ''
							if (w) warehouseSet.add(w)
						})
						const warehouseNames = Array.from(warehouseSet).join('、')
						const recipient = item && item.recipient != null ? String(item.recipient) : ''
						const purpose = item && item.purpose != null ? String(item.purpose).trim() : ''
						const department = item && item.department != null ? String(item.department).trim() : ''
						const projectName1 = item && item.project_name != null ? String(item.project_name).trim() : ''
						const projectName2 = item && item.projectName != null ? String(item.projectName).trim() : ''
						const projectName = projectName1 || projectName2
						const parts = []
						if (orderNo) parts.push(orderNo)
						if (warehouseNames) parts.push(warehouseNames)
						if (recipient) parts.push(recipient)
						const docNo = parts.join(' ')
						const statusVal = item.status || ''
						const creator = item && item.creator != null ? String(item.creator) : ''
						const approver = item && item.approver != null ? String(item.approver) : ''
						const warehouseAdmin = item.warehouse_admin || ''
						const createRaw = item && (item.create_time || item.createTime || item.created_at || item.createdAt)
						const createTime = this.formatCreateTime(createRaw)
						const keywords = []
						if (orderNo) keywords.push(orderNo)
						if (warehouseNames) keywords.push(warehouseNames)
						if (recipient) keywords.push(recipient)
						if (purpose) keywords.push(purpose)
						if (department) keywords.push(department)
						if (projectName) keywords.push(projectName)
						if (creator) keywords.push(creator)
						if (approver) keywords.push(approver)
						if (warehouseAdmin) keywords.push(warehouseAdmin)
						materials.forEach((m) => {
							if (!m) return
							const mc1 = m && m.material_code != null ? String(m.material_code).trim() : ''
							const mc2 = m && m.materialCode != null ? String(m.materialCode).trim() : ''
							const codeVal = mc1 || mc2
							const mn1 = m && m.material_name != null ? String(m.material_name).trim() : ''
							const mn2 = m && m.materialName != null ? String(m.materialName).trim() : ''
							const nameVal = mn1 || mn2
							const sp1 = m && m.specification != null ? String(m.specification).trim() : ''
							const sp2 = m && m.spec != null ? String(m.spec).trim() : ''
							const specVal = sp1 || sp2
							if (codeVal) keywords.push(codeVal)
							if (nameVal) keywords.push(nameVal)
							if (specVal) keywords.push(specVal)
						})
						const searchText = keywords.join(' ').toLowerCase()
						return {
							id: idVal,
							docNo: docNo || orderNo,
							rawStatus: statusVal,
							docType: 'outbound',
							creator,
							createTime,
							recipient,
							approver,
							warehouse_admin: warehouseAdmin,
							searchText,
							written_off: !!item.written_off
						}
					})
				const borrowDocs = borrowList
					.filter((item) => {
						const s = item.status || ''
						if (s === 'draft') return false
						if (isWarehouse && (s === 'pending' || s === 'rejected')) return false
						return true
					})
					.map((item) => {
						const idVal = item._id || item.id || ''
						const num1 = item.order_number || ''
						const num2 = item.order_no || ''
						const orderNo = num1 && `${num1}`.length > 0 ? `${num1}` : `${num2}`
						const materials = Array.isArray(item.materials) ? item.materials : []
						const warehouseSet = new Set()
						materials.forEach((m) => {
							const w = m && m.warehouse ? String(m.warehouse).trim() : ''
							if (w) warehouseSet.add(w)
						})
						const warehouseNames = Array.from(warehouseSet).join('、')
						const recipient = item && item.recipient != null ? String(item.recipient) : ''
						const purpose = item && item.purpose != null ? String(item.purpose).trim() : ''
						const department = item && item.department != null ? String(item.department).trim() : ''
						const projectName1 = item && item.project_name != null ? String(item.project_name).trim() : ''
						const projectName2 = item && item.projectName != null ? String(item.projectName).trim() : ''
						const projectName = projectName1 || projectName2
						const parts = []
						if (orderNo) parts.push(orderNo)
						if (warehouseNames) parts.push(warehouseNames)
						if (recipient) parts.push(recipient)
						const docNo = parts.join(' ')
						const statusVal = item.status || ''
						const creator = item && item.creator != null ? String(item.creator) : ''
						const approver = item && item.approver != null ? String(item.approver) : ''
						const warehouseAdmin = item.warehouse_admin || ''
						const createRaw = item && (item.create_time || item.createTime || item.created_at || item.createdAt)
						const createTime = this.formatCreateTime(createRaw)
						const keywords = []
						if (orderNo) keywords.push(orderNo)
						if (warehouseNames) keywords.push(warehouseNames)
						if (recipient) keywords.push(recipient)
						if (purpose) keywords.push(purpose)
						if (department) keywords.push(department)
						if (projectName) keywords.push(projectName)
						if (creator) keywords.push(creator)
						if (approver) keywords.push(approver)
						if (warehouseAdmin) keywords.push(warehouseAdmin)
						materials.forEach((m) => {
							if (!m) return
							const mc1 = m && m.material_code != null ? String(m.material_code).trim() : ''
							const mc2 = m && m.materialCode != null ? String(m.materialCode).trim() : ''
							const codeVal = mc1 || mc2
							const mn1 = m && m.material_name != null ? String(m.material_name).trim() : ''
							const mn2 = m && m.materialName != null ? String(m.materialName).trim() : ''
							const nameVal = mn1 || mn2
							const sp1 = m && m.specification != null ? String(m.specification).trim() : ''
							const sp2 = m && m.spec != null ? String(m.spec).trim() : ''
							const specVal = sp1 || sp2
							if (codeVal) keywords.push(codeVal)
							if (nameVal) keywords.push(nameVal)
							if (specVal) keywords.push(specVal)
						})
						const searchText = keywords.join(' ').toLowerCase()
						return {
							id: idVal,
							docNo: docNo || orderNo,
							rawStatus: statusVal,
							docType: 'borrow',
							creator,
							createTime,
							recipient,
							approver,
							warehouse_admin: warehouseAdmin,
							searchText,
							written_off: !!item.written_off
						}
					})
				this.outboundDocs = outboundDocs
				this.borrowDocs = borrowDocs
			} catch (e) {
				this.outboundDocs = []
			}
		},
		getStatusText(status) {
			const map = {
				draft: '草稿',
				pending: '待审批',
				approved: '审批通过',
				rejected: '已拒绝',
				completed: '已完成',
				canceled: '已取消',
				outbounded: '已出库'
			}
			const v = status || ''
			return map[v] || v
		},
		getApprovalStatusText(status, doc) {
			const s = status || ''
			
			// 对于出库单和借料单，当状态为completed时显示为"已出库"
			if (doc && (doc.docType === 'borrow' || doc.docType === 'outbound') && s === 'completed') {
				return '已出库'
			}
			
			if (doc && (doc.docType === 'borrow' || doc.docType === 'outbound') && s === 'approved') {
					try {
						const curRaw = uni.getStorageSync('current_user')
						const cur = curRaw != null ? curRaw : {}
						const username = cur && cur.username ? String(cur.username) : ''
						const wa = doc && doc.warehouse_admin ? String(doc.warehouse_admin) : ''
						const writtenOff = !!doc.written_off
						if (writtenOff) {
							return '已出库'
						}
						if (!writtenOff && username && wa && username === wa) {
							return '待确认'
						}
					} catch (e) {}
				}
			if (s === 'pending') return '待审批'
			if (s === 'approved') return '审批通过'
			if (s === 'rejected') return '已拒绝'
			if (s === 'completed') return '已完成'
			if (s === 'canceled') return '已取消'
			if (s === 'draft') return '草稿'
			return this.getStatusText(s)
		},
		getApprovalStatusClass(status, doc) {
			const s = status || ''
			
			// 对于出库单和借料单，当状态为completed时使用已出库的样式
			if (doc && (doc.docType === 'borrow' || doc.docType === 'outbound') && s === 'completed') {
				return 'status-outbounded'
			}
			
			if (doc && (doc.docType === 'borrow' || doc.docType === 'outbound') && s === 'approved') {
				try {
					const curRaw = uni.getStorageSync('current_user')
					const cur = curRaw != null ? curRaw : {}
					const username = cur && cur.username ? String(cur.username) : ''
					const wa = doc && doc.warehouse_admin ? String(doc.warehouse_admin) : ''
					const writtenOff = !!doc.written_off
					if (writtenOff) {
						return 'status-outbound'
					}
					if (!writtenOff && username && wa && username === wa) {
						return 'status-confirm'
					}
				} catch (e) {}
			}
			if (s === 'pending') return 'status-pending'
			if (s === 'approved') return 'status-approved'
			if (s === 'rejected') return 'status-rejected'
			if (s === 'completed') return 'status-completed'
			if (s === 'draft') return 'status-draft'
			if (s === 'outbounded') return 'status-outbounded'
			return ''
		},
		viewDetails(doc) {
			const id = doc && doc.id ? `${doc.id}` : ''
			if (id.length === 0) return
			if (this.activeTab === 'inbound') {
				uni.navigateTo({ url: `/pages/warehouse/inbound/detail?id=${id}` })
				return
			}
			if (this.activeTab === 'borrow') {
				uni.navigateTo({
					url: `/pages/warehouse/outbound/borrow-order-detail?id=${id}`
				})
				return
			}
			const tp = doc.docType || 'outbound'
			if (tp === 'borrow') {
				uni.navigateTo({
					url: `/pages/warehouse/outbound/borrow-order-detail?id=${id}`
				})
			} else {
				uni.navigateTo({ url: `/pages/warehouse/outbound/detail?id=${id}` })
			}
		},
		toggleDevClear() {
			this.devClearExpanded = !this.devClearExpanded
		},
		onClearDocTypeChange(e) {
			let raw = 0
			if (e && e.detail && e.detail.value != null) {
				raw = e.detail.value
			}
			let idx = typeof raw === 'number' ? raw : Number(raw)
			if (isNaN(idx) || idx < 0 || idx >= this.clearDocTypeOptions.length) {
				idx = 0
			}
			this.clearDocTypeIndex = idx
		},
		onClearOrders() {
			if (!this.isDev) {
				uni.showToast({ title: '仅开发人员可执行此操作', icon: 'none' })
				return
			}
			const that = this
			uni.showModal({
				title: '危险操作确认',
				content: '确认根据所选条件清空单据？此操作不可恢复，请谨慎操作。',
				success(res) {
					if (!res || !res.confirm) return
					that.doClearOrders()
				}
			})
		},
		async doClearOrders() {
			if (this.clearing) return
			this.clearing = true
			try {
				const curRaw = uni.getStorageSync('current_user')
				const cur = curRaw != null ? curRaw : {}
				const operator = cur && cur.username != null ? String(cur.username) : ''
				const idx = this.clearDocTypeIndex
				let docTypes = []
				if (idx === 1) {
					docTypes = ['inbound']
				} else if (idx === 2) {
					docTypes = ['outbound']
				} else if (idx === 3) {
					docTypes = ['borrow']
				}
				const payload = {
					action: 'clearOrders',
					operator
				}
				const companyTrim = (this.clearCompanyInput || '').trim()
				const deptTrim = (this.clearDeptInput || '').trim()
				if (companyTrim.length > 0) {
					payload.company = companyTrim
				}
				if (deptTrim.length > 0) {
					payload.department = deptTrim
				}
				if (Array.isArray(docTypes) && docTypes.length > 0) {
					payload.docTypes = docTypes
				}
				const res = await uniCloud.callFunction({
					name: 'init-database',
					data: payload
				})
				const rr = res && res.result ? res.result : {}
				if (rr.code === 200) {
					uni.showToast({ title: '清空完成', icon: 'success' })
					this.loadAllData()
				} else {
					const msg = rr.message != null ? String(rr.message) : '清空失败'
					uni.showToast({ title: msg, icon: 'none' })
				}
			} catch (e) {
				uni.showToast({ title: '清空失败', icon: 'none' })
			} finally {
				this.clearing = false
			}
		},
		onBatchDelete() {
			if (!this.isDev) {
				uni.showToast({ title: '仅开发人员可执行此操作', icon: 'none' })
				return
			}
			if (!Array.isArray(this.selectedDocIds) || this.selectedDocIds.length === 0) {
				uni.showToast({ title: '请先勾选要删除的单据', icon: 'none' })
				return
			}
			const count = this.selectedDocIds.length
			const that = this
			uni.showModal({
				title: '确认批量删除',
				content: `确定删除选中的 ${count} 条单据并回退库存吗？此操作不可恢复，仅开发人员使用。`,
				success(res) {
					if (!res || !res.confirm) return
					that.doBatchDelete()
				}
			})
		},
		async doBatchDelete() {
			if (this.batchWorking) return
			this.batchWorking = true
			try {
				const ids = Array.isArray(this.selectedDocIds) ? this.selectedDocIds.slice() : []
				if (ids.length === 0) {
					this.batchDeleting = false
					return
				}
				const curRaw = uni.getStorageSync('current_user')
				const cur = curRaw != null ? curRaw : {}
				const operator = cur && cur.username ? String(cur.username) : ''
				if (!operator) {
					uni.showToast({ title: '无法获取当前用户', icon: 'none' })
					this.batchDeleting = false
					return
				}
				let fnName = ''
				let action = 'batchDelete'
				if (this.activeTab === 'inbound') {
					fnName = 'inbound-order'
				} else if (this.activeTab === 'borrow') {
					fnName = 'borrow-order'
				} else {
					fnName = 'outbound-order'
				}
				const res = await uniCloud.callFunction({
					name: fnName,
					data: { action, data: { ids, operator } }
				})
				const rr = res && res.result ? res.result : {}
				if (rr.code === 200) {
					const data = rr.data || {}
					const succ = Array.isArray(data.success) ? data.success.length : 0
					const fail = Array.isArray(data.failed) ? data.failed.length : 0
					let msg = `删除完成，成功 ${succ} 条`
					if (fail > 0) {
						msg += `，失败 ${fail} 条`
					}
					uni.showToast({ title: msg, icon: fail > 0 ? 'none' : 'success' })
					this.selectedDocIds = []
					await this.loadAllData()
				} else {
					const msg = rr.message != null ? String(rr.message) : '删除失败'
					uni.showToast({ title: msg, icon: 'none' })
				}
			} catch (e) {
				uni.showToast({ title: '删除失败', icon: 'none' })
			} finally {
				this.batchMode = false
				this.batchWorking = false
			}
		},
		async onBatchExportPdf() {
			if (!this.isDev) {
				uni.showToast({ title: '仅开发人员可执行此操作', icon: 'none' })
				return
			}
			if (!Array.isArray(this.selectedDocIds) || this.selectedDocIds.length === 0) {
				uni.showToast({ title: '请先勾选要导出的单据', icon: 'none' })
				return
			}
			if (this.batchWorking) return
			this.batchWorking = true
			try {
				const ids = this.selectedDocIds.slice()
				let name = ''
				let action = ''
				if (this.activeTab === 'inbound') {
					name = 'inbound-order'
					action = 'export_zip_pdf'
				} else if (this.activeTab === 'borrow') {
					name = 'borrow-order'
					action = 'export_zip_pdf'
				} else {
					name = 'outbound-order'
					action = 'export_zip_pdf'
				}
				const res = await uniCloud.callFunction({
					name,
					data: { action, data: { ids } }
				})
				const rr = res && res.result ? res.result : {}
				if (!rr || rr.code !== 200) {
					const msg = rr && rr.message ? String(rr.message) : '批量导出失败'
					uni.showToast({ title: msg, icon: 'none' })
					return
				}
				const dataVal = rr.data || {}
				const succ = Array.isArray(dataVal.success) ? dataVal.success.length : 0
				const fail = Array.isArray(dataVal.failed) ? dataVal.failed.length : 0
				let toastMsg = `PDF批量导出完成，成功 ${succ} 条`
				if (fail > 0) {
					toastMsg += `，失败 ${fail} 条`
				}
				uni.showToast({ title: toastMsg, icon: fail > 0 ? 'none' : 'success' })
				let filename = '出入库批量PDF.zip'
				let base64 = ''
				let fileID = ''
				if (dataVal) {
					if (dataVal.filename) filename = String(dataVal.filename)
					if (dataVal.base64) base64 = String(dataVal.base64)
					if (dataVal.fileID) fileID = String(dataVal.fileID)
				}
				if (!base64) {
					uni.showToast({ title: '下载数据为空', icon: 'none' })
					return
				}
				// #ifdef H5
				try {
					const a = document.createElement('a')
					a.href = 'data:application/zip;base64,' + base64
					a.download = filename
					document.body.appendChild(a)
					a.click()
					a.remove()
				} catch (e) {
					window.open('data:application/zip;base64,' + base64, '_blank')
				}
				// #endif
				// #ifdef APP-PLUS
				if (fileID) {
					uni.showToast({ title: '正在下载ZIP...', icon: 'none' })
					try {
						const urlRes = await uniCloud.getTempFileURL({ fileList: [fileID] })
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
											uni.showToast({ title: '打开ZIP失败', icon: 'none' })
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
				} else {
					uni.showToast({ title: 'APP未提供文件ID', icon: 'none' })
				}
				// #endif
				// #ifndef H5
				// #ifndef APP-PLUS
				uni.showToast({ title: '当前端暂不支持下载，请在H5或APP端使用', icon: 'none' })
				// #endif
				// #endif
			} finally {
				this.batchWorking = false
			}
		},
		async onBatchExportExcel() {
			if (!this.isDev) {
				uni.showToast({ title: '仅开发人员可执行此操作', icon: 'none' })
				return
			}
			if (!Array.isArray(this.selectedDocIds) || this.selectedDocIds.length === 0) {
				uni.showToast({ title: '请先勾选要导出的单据', icon: 'none' })
				return
			}
			if (this.batchWorking) return
			this.batchWorking = true
			try {
				const ids = this.selectedDocIds.slice()
				let name = ''
				let action = ''
				if (this.activeTab === 'inbound') {
					name = 'inbound-order'
					action = 'export_zip_excel'
				} else if (this.activeTab === 'borrow') {
					name = 'borrow-order'
					action = 'export_zip_excel'
				} else {
					name = 'outbound-order'
					action = 'export_zip_excel'
				}
				const res = await uniCloud.callFunction({
					name,
					data: { action, data: { ids } }
				})
				const rr = res && res.result ? res.result : {}
				if (!rr || rr.code !== 200) {
					const msg = rr && rr.message ? String(rr.message) : '批量导出失败'
					uni.showToast({ title: msg, icon: 'none' })
					return
				}
				const dataVal = rr.data || {}
				const succ = Array.isArray(dataVal.success) ? dataVal.success.length : 0
				const fail = Array.isArray(dataVal.failed) ? dataVal.failed.length : 0
				let toastMsg = `Excel批量导出完成，成功 ${succ} 条`
				if (fail > 0) {
					toastMsg += `，失败 ${fail} 条`
				}
				uni.showToast({ title: toastMsg, icon: fail > 0 ? 'none' : 'success' })
				let filename = '出入库批量Excel.zip'
				let base64 = ''
				let fileID = ''
				if (dataVal) {
					if (dataVal.filename) filename = String(dataVal.filename)
					if (dataVal.base64) base64 = String(dataVal.base64)
					if (dataVal.fileID) fileID = String(dataVal.fileID)
				}
				if (!base64) {
					uni.showToast({ title: '下载数据为空', icon: 'none' })
					return
				}
				// #ifdef H5
				const binary = atob(base64 || '')
				const len = binary.length
				const bytes = new Uint8Array(len)
				for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i)
				const blob = new Blob([bytes], { type: 'application/zip' })
				const link = document.createElement('a')
				link.href = URL.createObjectURL(blob)
				link.download = filename && filename.length > 0 ? filename : `出入库批量Excel_${Date.now()}.zip`
				document.body.appendChild(link)
				link.click()
				setTimeout(() => { URL.revokeObjectURL(link.href); link.remove() }, 200)
				// #endif
				// #ifdef APP-PLUS
				if (fileID) {
					uni.showToast({ title: '正在下载ZIP...', icon: 'none' })
					try {
						const urlRes = await uniCloud.getTempFileURL({ fileList: [fileID] })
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
											uni.showToast({ title: '打开ZIP失败', icon: 'none' })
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
				} else {
					uni.showToast({ title: 'APP未提供文件ID', icon: 'none' })
				}
				// #endif
				// #ifndef H5
				// #ifndef APP-PLUS
				uni.showToast({ title: '当前端暂不支持下载，请在H5或APP端使用', icon: 'none' })
				// #endif
				// #endif
			} finally {
				this.batchWorking = false
			}
		},
		async exportSingleDoc(kind, id) {
			const docId = id ? String(id) : ''
			if (!docId) return false
			let name = ''
			let action = ''
			let data = {}
			if (this.activeTab === 'inbound') {
				name = 'inbound-order'
				action = kind === 'pdf' ? 'export_pdf' : 'export_excel'
				data = { id: docId }
			} else if (this.activeTab === 'borrow') {
				name = 'borrow-order'
				action = kind === 'pdf' ? 'export_pdf' : 'export_excel'
				data = { id: docId }
			} else {
				name = 'outbound-order'
				action = kind === 'pdf' ? 'export_pdf' : 'export_excel'
				data = { id: docId }
			}
			try {
				const res = await uniCloud.callFunction({
					name,
					data: { action, data }
				})
				if (!res || !res.result || res.result.code !== 200) {
					return false
				}
				return true
			} catch (e) {
				return false
			}
		}
	}
}
</script>

<style>
	.container {
		background: #ffffff;
		min-height: 100vh;
		padding: 0 0 70px;
		display: flex;
		flex-direction: column;
		align-items: center;
		position: relative;
		box-sizing: border-box;
	}
	
	.system-header {
		margin-bottom: 20px;
		margin-top: 10px;
		position: relative;
		background: transparent;
		padding: 10;
		overflow: hidden;
		width: 100%;
		height: 50px;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	
	.title-container {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 100px;
		position: relative;
		z-index: 2;
	}
	
	.system-title {
		font-size: 25px;
		color: #333333;
		font-weight: 700;
		text-align: center;
		margin-bottom: 8px;
		position: relative;
		z-index: 3;
		text-shadow: 0 2px 4px rgba(255, 255, 255, 0.3);
	}
	.title-underline {
	    width: 125px;
	    height: 4px;
	    background: linear-gradient(90deg, #4e73df, #00b4d8);
	    border-radius: 2px;
    }
	.content {
		padding: 4rpx 0 10rpx;
		margin-top: 0;
		width: 100%;
	}
	
	.tab-row {
		display: flex;
		justify-content: center;
		margin-bottom: 10px;
	}
	
	.tab-btn {
		margin: 0 6px;
		width: 120px;
		height: 35px;
		border-radius: 16px;
		border: 1px solid #ddd;
		background-color: #f5f5f5;
		font-size: 14px;
		color: #333;
	}
	
	.tab-btn.active {
		background-color: #4a90e2;
		color: #fff;
		border-color: #4a90e2;
		font-weight: 700;
	}
	
	.toolbar {
		display: flex;
		flex-direction: column;
		margin-bottom: 10px;
	}
	
	.toolbar .search-container {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: center;
		width: calc(100% - 50px);
		margin: 0 25px;
		box-sizing: border-box;
	}

	.search-input-wrapper {
		position: relative;
		display: flex;
		align-items: center;
		width: 100%;
	}

	.search-input-wrapper .search-input {
		width: 100%;
		height: 32px;
		padding: 0 32px 0 10px;
		line-height: 32px;
		box-sizing: border-box;
	}

	.search-input-wrapper .search-icon {
		position: absolute;
		right: 10px;
		top: 50%;
		transform: translateY(-50%);
		margin-left: 0;
	}

	.search-container {
		display: flex;
		flex-direction: row;
		align-items: center;
	}

	.search-input {
		flex: 1;
		width: auto;
		max-width: 100%;
		padding: 20rpx 60rpx 20rpx 20rpx;
		border: 2rpx solid #ddd;
		border-radius: 8rpx;
		font-size: 28rpx;
		background: #ffffff;
		margin-bottom: 10px;
	}
	
	.search-icon {
		margin-left: 8px;
		font-size: 24rpx;
		color: #999;
	}

	.dev-actions-row {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: flex-start;
		gap: 10px;
		margin-top: 10px;
	}
	
	.dev-clear-panel {
		width: 80vw;
		padding: 8px;
		border: 1px dashed #f56c6c;
		border-radius: 6px;
		background-color: #fff7f7;
		box-sizing: border-box;
	}
	
	.dev-clear-header {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 4px;
	}
	
	.dev-clear-title {
		font-size: 12px;
		color: #f56c6c;
	}
	
	.dev-clear-arrow {
		font-size: 12px;
		color: #999;
	}
	
	.dev-clear-row {
		display: flex;
		flex-direction: row;
		align-items: center;
		margin-bottom: 6px;
	}
	
	.dev-clear-row:last-child {
		margin-bottom: 0;
	}
	
	.dev-label {
		width: 60px;
		font-size: 12px;
		color: #666;
	}
	
	.dev-input {
		flex: 1;
		border: 1px solid #ddd;
		border-radius: 4px;
		padding: 4px 8px;
		font-size: 12px;
		background-color: #fff;
	}
	
	.dev-picker-text {
		flex: 1;
		border: 1px solid #ddd;
		border-radius: 4px;
		padding: 4px 8px;
		font-size: 12px;
		background-color: #fff;
	}
	
	.dev-clear-btn {
		margin-top: 4px;
		background: #dc3545;
		color: #fff;
		border: none;
		padding: 6px 10px;
		border-radius: 4px;
		font-size: 12px;
		width: 100%;
		box-sizing: border-box;
	}
	
	.dev-clear-btn[disabled] {
		opacity: 0.6;
	}
	
.batch-toolbar {
		margin-top: 0;
		display: flex;
		width: 80vw;
		justify-content: center;
		align-items: stretch;
	}
	
	.batch-toggle-btn,
	.batch-delete-btn,
	.batch-cancel-btn,
	.batch-export-btn {
		background: #ff4d4f;
		color: #ffffff;
		border: none;
		padding: 6px 10px;
		border-radius: 4px;
		font-size: 12px;
		width: 100%;
		box-sizing: border-box;
		margin: 0 0 8px;
	}
	
	.batch-delete-btn[disabled],
	.batch-toggle-btn[disabled],
	.batch-cancel-btn[disabled],
	.batch-export-btn[disabled] {
		opacity: 0.6;
	}
	
	.batch-actions {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		width: 100%;
	}
	
	.batch-delete-btn {
		padding: 3px 5px;
		font-size: 10px;
	}
	
	/* #ifndef H5 */
	.table-container {
		width: calc(100% - 10px);
		max-width: none;
		margin: 0 5px 20px;
		border: 1px solid #e0e0e0;
		border-radius: 8px;
		overflow: hidden;
		box-sizing: border-box;
	}
	/* #endif */
	
	/* #ifdef H5 */
	.table-container {
		width: calc(100% - 10px);
		max-width: none;
		margin: 0 5px 20px;
		border: 1px solid #e0e0e0;
		border-radius: 8px;
		overflow: hidden;
		box-sizing: border-box;
	}
	/* #endif */
	
	.table-scroll {
		width: 100%;
	}
	
	.table-inner {
		min-width: 550px;
	}
	
	.table-header {
		display: flex;
	}
	
	.header-cell {
		padding: 0 8px;
		text-align: center;
		font-weight: bold;
		font-size: 10px;
		background-color: #f5f5f5;
		border: 0;
		height: 32px;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	
	.status-filter-header {
		cursor: pointer;
	}
	
	.status-filter-icon {
		margin-left: 4px;
		font-size: 10px;
	}
	
	.col-index {
		width: 20px;
		flex: 0 0 20px;
	}
	
	.status-col {
		width: 45px;
		flex: 0 0 45px;
	}
	
	.col-select {
		width: 32px;
		flex: 0 0 32px;
	}
	
	.col-name {
		width: 239px;
		flex: 0 0 239px;
	}
	
	.col-creator {
		width: 60px;
		flex: 0 0 60px;
	}

	.col-time {
		width: 108px;
		flex: 0 0 108px;
		justify-content: flex-start;
	}
	
	.table-content {
		max-height: 600rpx;
	}

	.status-filter-panel {
		border-bottom: 1px solid #e0e0e0;
		background-color: #ffffff;
	}
	
	.status-filter-scroll {
		max-height: 160rpx;
	}
	
	.status-filter-item {
		display: flex;
		flex-direction: row;
		align-items: center;
		padding: 6px 10px;
	}
	
	.status-filter-text {
		margin-left: 6px;
		font-size: 13px;
		color: #333;
	}
	
	.status-filter-actions {
		display: flex;
		flex-direction: row;
		justify-content: flex-end;
		padding: 4px 10px 8px;
	}
	
	.filter-btn {
		margin-left: 8px;
		font-size: 12px;
		padding: 2px 10px;
		border-radius: 4px;
		border: 1px solid #ddd;
		background-color: #f5f5f5;
		color: #333;
	}
	
	.filter-btn.reset {
		background-color: #ffffff;
	}
	
	.table-row {
		display: flex;
	}
	
	.row-even {
		background-color: transparent;
	}
	
	.row-odd {
		background-color: transparent;
	}
	
	.row-even .table-cell {
		background-color: #f8f9fa;
	}
	
	.row-odd .table-cell {
		background-color: #ffffff;
	}
	
	.table-cell {
		padding: 0 8px;
		text-align: center;
		font-size: 11px;
		display: flex;
		justify-content: center;
		align-items: center;
		word-break: break-all;
		height: 32px;
		border: 0;
	}

	.table-content .table-row .table-cell {
		border-top: 1px solid #e0e0e0;
	}

	.table-cell + .table-cell {
		border-left: 1px solid #e0e0e0;
	}
	
	.doc-name-cell {
		cursor: pointer;
		justify-content: flex-start;
	}
	
	.doc-name-text {
		display: inline-block;
		white-space: nowrap;
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		font-size: 11px;
		margin-left: 12rpx;
	}
	
	.doc-name-text.clickable {
		color: #4a90e2;
	}

	.time-text {
		display: inline-block;
		white-space: nowrap;
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	
	.status-tag {
		padding: 0;
		border-radius: 0;
		font-size: 11px;
		color: #333;
		text-align: center;
		background-color: transparent;
	}
	
	.status-pending {
		font-weight: 700;
		color: #ff9500;
	}
	
	.status-approved {
		color: #333;
	}
	
	.status-confirm {
		color: #00aa00;
	}
	
	.status-rejected {
		color: #ff3b30;
		text-decoration: line-through;
	}
	
	.status-outbound {
		color: #55aaff;
	}
	
	.status-completed,
	.status-draft {
		color: #333;
	}
	
	.status-outbounded {
		color: #55aaff;
	}
	
	.empty-state {
		padding: 40px;
		text-align: center;
	}
	
	.empty-text {
		color: #6c757d;
		font-size: 16px;
	}
	
	.pagination-container {
		background: #ffffff;
		border-radius: 8px;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
		border: 1px solid #e9ecef;
		padding: 8px 10px;
		margin-top: 4px;
		margin-bottom: 60px;
		width: 100%;
		box-sizing: border-box;
		text-align: center;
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
	
	/* #ifdef H5 */
	.col-name {
		width: 170px;
		flex: 0 0 170px;
	}
	/* #endif */
</style>
