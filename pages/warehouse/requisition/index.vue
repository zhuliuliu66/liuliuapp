<template>
	<view class="container">
		<!-- 系统标题区域 -->
		<view class="system-header">
			<view class="title-container">
				<text class="system-title">物料领用</text>
				<view class="title-underline"></view>
			</view>
		</view>
		
		<view class="content">
			<view class="tab-row">
				<button
					class="tab-btn"
					:class="activeTab === 'outbound' ? 'active' : ''"
					@click="switchTab('outbound')"
				>
					出库单
				</button>
				<button
					class="tab-btn"
					:class="activeTab === 'borrow' ? 'active' : ''"
					@click="switchTab('borrow')"
				>
					借料单
				</button>
			</view>
			<view class="search-container">
				<input 
					class="search-input" 
					v-model="searchKeyword" 
					placeholder="输入关键词搜索单据（出库/借料）..." 
					@confirm="handleSearch"
					confirm-type="search"
				/>
				<view class="search-icon" @click="handleSearch">🔍</view>
			</view>
			<view class="table-container">
				<scroll-view class="table-scroll" scroll-x="true">
					<view class="table-inner">
						<view class="table-header">
							<view class="header-cell col-index">序号</view>
							<view
								class="header-cell status-col status-filter-header"
								@click="toggleStatusDropdown"
							>
								<text>单据状态</text>
								<text class="status-filter-icon">▼</text>
							</view>
							<view class="header-cell col-name">单据名称</view>
							<view class="header-cell col-balance">材料平衡</view>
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
								v-for="(doc, index) in filteredDocs"
								:key="doc.id || index"
								@click="viewDetails(doc)"
							>
								<view class="table-cell col-index">{{ index + 1 }}</view>
								<view class="table-cell status-col">
									<text
										class="status-tag"
										:class="getStatusClass(doc.rawStatus)"
									>
										{{ getStatusText(doc.rawStatus) }}
									</text>
								</view>
								<view class="table-cell col-name doc-name-cell" @click="toggleDocName(index)">
									<text class="doc-name-text clickable" :class="{ 'expanded': expandedDocs.includes(index) }">{{ doc.docNo || '-' }}</text>
								</view>
								<view class="table-cell col-balance">
									<button
										v-if="doc.docType === 'borrow' && doc.canBalance"
										class="balance-btn"
										@click.stop="goToBalance(doc)"
									>
										平料
									</button>
									<text
										v-else-if="doc.docType === 'borrow' && doc.balanced"
										class="balance-finished"
									>
										已平料
									</text>
									<text v-else class="balance-placeholder">-</text>
								</view>
							</view>
							<view class="empty-state" v-if="!loading && filteredDocs.length === 0">
								<text class="empty-text">
									暂无{{ activeTab === 'borrow' ? '借料' : '出库' }}记录
								</text>
							</view>
						</scroll-view>
					</view>
				</scroll-view>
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
			title: '物料领用',
			activeTab: 'outbound',
			searchKeyword: '',
			outboundDocs: [],
			borrowDocs: [],
			filteredDocs: [],
			expandedDocs: [], // 添加展开的单据名称索引
			loading: false,
			currentRole: '',
			currentUsername: '',
			currentName: '',
			statusFilterOptions: [
				{ value: 'approved', label: '审批通过' },
				{ value: 'completed', label: '已完成' }
			],
			statusFilterSelected: ['approved', 'completed'],
			showStatusDropdown: false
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
					: (r0 === 'admin_2' ? 'admin_2' : r0)))
		this.currentRole = r
		this.currentUsername = cur && cur.username ? String(cur.username).trim() : ''
		this.currentName = cur && cur.name ? String(cur.name).trim() : ''
		this.loadAllData()
	},
	methods: {
		switchTab(tab) {
			if (this.activeTab === tab) return
			this.activeTab = tab
			this.applyFilter()
		},
		// 切换单据名称展开/收起
		toggleDocName(index) {
			const idx = this.expandedDocs.indexOf(index);
			if (idx > -1) {
				this.expandedDocs.splice(idx, 1);
			} else {
				this.expandedDocs.push(index);
			}
		},
		handleSearch() {
			this.applyFilter()
		},
		applyFilter() {
			const src = this.activeTab === 'borrow' ? this.borrowDocs : this.outboundDocs
			const selected = Array.isArray(this.statusFilterSelected)
				? this.statusFilterSelected
				: []
			const all = Array.isArray(this.statusFilterOptions)
				? this.statusFilterOptions.map((x) => x.value)
				: []
			let list = src
			
			// 状态过滤
			if (selected.length === 0) {
				list = []
			} else if (selected.length < all.length) {
				list = src.filter((item) => {
					const s = item.rawStatus || ''
					return selected.includes(s)
				})
			}
			
			const keywordRaw = this.searchKeyword ? this.searchKeyword.trim() : ''
			if (keywordRaw) {
				const kw = keywordRaw.toLowerCase()
				list = list.filter((item) => {
					const base = (item.searchText || item.docNo || '').toLowerCase()
					return base.includes(kw)
				})
			}
			if (
				this.currentRole !== 'developer' &&
				this.currentRole !== 'admin_2' &&
				this.currentUsername &&
				this.currentUsername.length > 0
			) {
				const uname = this.currentUsername
				const cname = this.currentName ? this.currentName : ''
				list = list.filter((item) => {
					if (!item) return false
					const creator = item.creator != null ? String(item.creator).trim() : ''
					const recipient = item.recipient != null ? String(item.recipient).trim() : ''
					const approver = item.approver != null ? String(item.approver).trim() : ''
					const wa = item.warehouse_admin != null ? String(item.warehouse_admin).trim() : ''
					const matchUser = (val) => {
						if (!val) return false
						if (uname && val === uname) return true
						if (cname && val === cname) return true
						return false
					}
					return (
						matchUser(creator) ||
						matchUser(recipient) ||
						matchUser(approver) ||
						matchUser(wa)
					)
				})
			}
			this.filteredDocs = list
		},
		async loadAllData() {
			this.loading = true
			try {
				await this.loadOutboundAndBorrow()
			} finally {
				this.loading = false
				this.applyFilter()
			}
		},
		async loadOutboundAndBorrow() {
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
				const outboundDocs = outboundList
					.filter((item) => {
						const s = item.status || ''
						if (s === 'draft') return false
						return s === 'approved' || s === 'completed'
					})
					.map((item) => {
						const s = item.status || ''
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
						const keywords = []
						if (orderNo) keywords.push(orderNo)
						if (warehouseNames) keywords.push(warehouseNames)
						if (recipient) keywords.push(recipient)
						if (purpose) keywords.push(purpose)
						if (department) keywords.push(department)
						if (projectName) keywords.push(projectName)
						materials.forEach((m) => {
							if (!m) return
							const mc1 = m.material_code != null ? String(m.material_code).trim() : ''
							const mc2 = m.code != null ? String(m.code).trim() : ''
							const mc3 = m.materialCode != null ? String(m.materialCode).trim() : ''
							const codeVal = mc1 || mc2 || mc3
							const mn1 = m.material_name != null ? String(m.material_name).trim() : ''
							const mn2 = m.name != null ? String(m.name).trim() : ''
							const mn3 = m.materialName != null ? String(m.materialName).trim() : ''
							const nameVal = mn1 || mn2 || mn3
							const sp1 = m.specification != null ? String(m.specification).trim() : ''
							const sp2 = m.spec != null ? String(m.spec).trim() : ''
							const specVal = sp1 || sp2
							if (codeVal) keywords.push(codeVal)
							if (nameVal) keywords.push(nameVal)
							if (specVal) keywords.push(specVal)
						})
						const searchText = keywords.join(' ').toLowerCase()
						return {
							id: idVal,
							docNo: docNo || orderNo,
							docType: 'outbound',
							rawStatus: s,
							searchText,
							creator: item && item.creator != null ? String(item.creator).trim() : '',
							recipient: item && item.recipient != null ? String(item.recipient).trim() : '',
							approver: item && item.approver != null ? String(item.approver).trim() : '',
							warehouse_admin: item && item.warehouse_admin != null ? String(item.warehouse_admin).trim() : ''
						}
					})
				const cableCodes = ['GL001', 'GL002', 'GL003', 'GL004', 'GL005']
				const borrowDocs = borrowList
					.filter((item) => {
						const s = item.status || ''
						if (s === 'draft') return false
						return s === 'approved' || s === 'completed'
					})
					.map((item) => {
						const s = item.status || ''
						const converted = !!item.converted
						const idVal = item._id || item.id || ''
						const num1 = item.order_number || ''
						const num2 = item.order_no || ''
						const orderNo = num1 && `${num1}`.length > 0 ? `${num1}` : `${num2}`
						const materials = Array.isArray(item.materials) ? item.materials : []
						const warehouseSet = new Set()
						let hasCable = false
						materials.forEach((m) => {
							const w = m && m.warehouse ? String(m.warehouse).trim() : ''
							if (w) warehouseSet.add(w)
							const mc1 = m && m.material_code != null ? String(m.material_code).trim() : ''
							const mc2 = m && m.code != null ? String(m.code).trim() : ''
							const mc3 = m && m.materialCode != null ? String(m.materialCode).trim() : ''
							const codeVal = mc1 || mc2 || mc3
							if (codeVal && cableCodes.includes(codeVal)) {
								hasCable = true
							}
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
						const keywords = []
						if (orderNo) keywords.push(orderNo)
						if (warehouseNames) keywords.push(warehouseNames)
						if (recipient) keywords.push(recipient)
						if (purpose) keywords.push(purpose)
						if (department) keywords.push(department)
						if (projectName) keywords.push(projectName)
						materials.forEach((m) => {
							if (!m) return
							const mc1 = m.material_code != null ? String(m.material_code).trim() : ''
							const mc2 = m.code != null ? String(m.code).trim() : ''
							const mc3 = m.materialCode != null ? String(m.materialCode).trim() : ''
							const codeVal = mc1 || mc2 || mc3
							const mn1 = m.material_name != null ? String(m.material_name).trim() : ''
							const mn2 = m.name != null ? String(m.name).trim() : ''
							const mn3 = m.materialName != null ? String(m.materialName).trim() : ''
							const nameVal = mn1 || mn2 || mn3
							const sp1 = m.specification != null ? String(m.specification).trim() : ''
							const sp2 = m.spec != null ? String(m.spec).trim() : ''
							const specVal = sp1 || sp2
							if (codeVal) keywords.push(codeVal)
							if (nameVal) keywords.push(nameVal)
							if (specVal) keywords.push(specVal)
						})
						const searchText = keywords.join(' ').toLowerCase()
						return {
							id: idVal,
							docNo: docNo || orderNo,
							docType: 'borrow',
							rawStatus: s,
							searchText,
							canBalance: hasCable && !converted,
							balanced: converted,
							creator: item && item.creator != null ? String(item.creator).trim() : '',
							recipient: item && item.recipient != null ? String(item.recipient).trim() : '',
							approver: item && item.approver != null ? String(item.approver).trim() : '',
							warehouse_admin: item && item.warehouse_admin != null ? String(item.warehouse_admin).trim() : ''
						}
					})
				this.outboundDocs = outboundDocs
				this.borrowDocs = borrowDocs
			} catch (e) {
				this.outboundDocs = []
				this.borrowDocs = []
			}
		},
		viewDetails(doc) {
			const id = doc && doc.id ? `${doc.id}` : ''
			if (id.length === 0) return
			const tp = doc.docType || this.activeTab || 'outbound'
			if (tp === 'borrow') {
				uni.navigateTo({
					url: `/pages/warehouse/outbound/borrow-order-detail?id=${id}`
				})
			} else {
				uni.navigateTo({ url: `/pages/warehouse/outbound/detail?id=${id}` })
			}
		},
		goToBalance(doc) {
			const id = doc && doc.id ? `${doc.id}` : ''
			if (id.length === 0) return
			if (doc.docType !== 'borrow') return
			uni.navigateTo({
				url: `/pages/warehouse/requisition/balance?id=${id}`
			})
		},
		toggleStatusDropdown() {
			this.showStatusDropdown = !this.showStatusDropdown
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
		getStatusText(status) {
			const map = {
				approved: '审批通过',
				completed: '已完成',
				outbounded: '已出库'
			}
			const v = status || ''
			return map[v] || v
		},
		getStatusClass(status) {
			const s = status || ''
			if (s === 'approved') return 'status-approved'
			if (s === 'completed') return 'status-completed'
			if (s === 'outbounded') return 'status-outbounded'
			return ''
		}
	}
}
</script>

<style>
	.container {
		background: #ffffff;
		padding: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		position: relative;
		overflow: hidden;
	}

	/* 系统标题区域 */
	.system-header {
		margin-bottom: 0;
		margin-top: 0;
		position: relative;
		background: transparent;
		padding: 0;
		overflow: hidden;
		width: 100%;
		height: 80px;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.title-container {
		position: relative;
		z-index: 2;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 100%;
	}
	
	.system-title {
		font-size: 28px;
		color: #333333;
		font-weight: 700;
		text-align: center;
		margin-bottom: 8px;
		position: relative;
		z-index: 3;
		text-shadow: 0 2px 4px rgba(255, 255, 255, 0.3);
	}

	

	/* 模块容器 */
	.modules-container {
		width: 100%;
		max-width: 380px;
		margin: 0 auto;
		padding: 0 20px;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.module-row {
		display: flex;
		flex-direction: row;
		justify-content: center;
		align-items: center;
		margin-bottom: 25px;
		width: 100%;
	}
	.module-row .module-item {
		margin-right: 40px;
	}


	.module-item {
		width: 120px;
		height: 120px;
		min-width: 120px;
		max-width: 120px;
		padding: 20px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		position: relative;
		transition: all 0.3s ease;
		box-sizing: border-box;
		flex-shrink: 0;
	}


	.module-icon {
		width: 60px;
		height: 60px;
		background: linear-gradient(135deg, #4A90E2, #357ABD);
		border-radius: 16px;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 15px;
		box-shadow: 0 6px 20px rgba(74, 144, 226, 0.4);
	}

	.icon-text {
		font-size: 28px;
		color: #ffffff;
		font-weight: bold;
	}

	.module-text {
		font-size: 16px;
		color: #333333;
		font-weight: 700;
		text-align: center;
		margin-bottom: 5px;
		line-height: 1.2;
	}

	.module-arrow {
		position: absolute;
		top: 15px;
		right: 15px;
		font-size: 12px;
		color: rgba(0, 0, 0, 0.4);
		font-weight: bold;
	}
	
	.content {
		padding: 5px 5px 10rpx;
		margin-top: 10;
		width: 100%;
	}
	
	.tab-row {
		display: flex;
		justify-content: center;
		margin-bottom: 10px;
		gap: 15px;
	}
	
	.search-container {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: center;
		width: 100%;
		margin-bottom: 10px;
	}

	.search-input {
		width: 250px;
		max-width: 100%;
		padding: 20rpx 60rpx 20rpx 20rpx;
		border: 2rpx solid #ddd;
		border-radius: 8rpx;
		font-size: 28rpx;
		background: #ffffff;
	}

	.search-icon {
		margin-left: 8px;
		font-size: 24rpx;
		color: #999;
	}
	
	.tab-btn {
		margin: 0;
		width: 100px;
		height: 35px;
		border-radius: 16px;
		border: 1px solid #ddd;
		background-color: #f5f5f5;
		font-size: 14px;
		color: #333;
		letter-spacing: 2px;
	}
	
	.tab-btn.active {
		background-color: #4a90e2;
		color: #fff;
		border-color: #4a90e2;
		font-weight: 700;
	}
	
	/* #ifndef H5 */
	.table-container {
		width: 350px;
		max-width: 100%;
		margin: 0 auto;
		border: 1px solid #e0e0e0;
		border-radius: 8px;
		overflow: hidden;
	}
	/* #endif */
	
	/* #ifdef H5 */
	.table-container {
		width: 100%;
		max-width: 960px;
		margin: 0 auto;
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
		width: 100%;
		display: flex;
		flex-direction: column;
	}
	
	.table-header {
		display: flex;
		background-color: #f5f5f5;
	}
	
	.header-cell {
		padding: 0 8px;
		text-align: center;
		font-weight: bold;
		font-size: 11px;
		border: 1px solid #e0e0e0;
		height: 32px;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	
	.header-cell.col-index {
		width: 38px;
		flex: 0 0 38px;
	}
	
	.header-cell.status-col {
		width: 70px;
		flex: 0 0 70px;
	}
	
	.header-cell.col-name {
		width: 120px;
		flex: 0 0 120px;
	}
	
	.header-cell.col-balance {
		width: 65px;
		flex: 0 0 65px;
	}
	.header-cell:last-child {
		border-right: 1px solid #e0e0e0;
		border-bottom: 1px solid #e0e0e0;
	}
	
	.col-index {
		width: 38px;
		flex: 0 0 38px;
	}
	
	.status-col {
		width: 70px;
		flex: 0 0 70px;
	}
	
	.col-name {
		width: 120px;
		flex: 0 0 120px;
	}
	
	.table-content {
		max-height: 600rpx;
	}
	
	.table-row {
		display: flex;
		width: 100%;
		min-height: 32px;
	}
	
	.row-even {
		background-color: transparent;
	}
	
	.row-odd {
		background-color: transparent;
	}
	
	.row-even .table-cell {
		background-color: #fafafa;
	}
	
	.row-odd .table-cell {
		background-color: #ffffff;
	}
	
	.table-cell {
		padding: 0 8px;
		text-align: center;
		font-size: 12px;
		border: 1px solid #e0e0e0;
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 32px;
	}
	
	.table-cell.col-index {
		width: 38px;
		flex: 0 0 38px;
	}
	
	.table-cell.status-col {
		width: 70px;
		flex: 0 0 70px;
	}
	
	.table-cell.col-name {
		width: 120px;
		flex: 0 0 120px;
		justify-content: flex-start;
		align-items: flex-start;
		text-align: left;
	}
	
	/* #ifdef H5 */
	.header-cell.col-name {
		width: 345px;
		flex: 0 0 345px;
	}
	.col-name,
	.table-cell.col-name {
		width: 345px;
		flex: 0 0 345px;
	}
	/* #endif */
	
	.table-cell.col-balance {
		width: 65px;
		flex: 0 0 65px;
	}
	
	
	.doc-name-cell {
		cursor: pointer;
		justify-content: flex-start;
		padding-left: 20rpx;
	}
	
	.doc-name-text {
		overflow: hidden;
		text-overflow: ellipsis;
		max-width: 100%;
		display: -webkit-box;
		line-clamp: 2;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
		font-size: 11px;
		line-height: 1.3;
		word-break: break-word;
	}
	
	.doc-name-text.expanded {
		white-space: normal;
		word-break: break-all;
	}
	
	.doc-name-text.clickable {
		color: #4a90e2;
		cursor: pointer;
		text-decoration: underline;
	}
	
	.balance-btn {
		min-width: 44px;
		height: 28px;
		line-height: 28px;
		padding: 0 8px;
		font-size: 12px;
		letter-spacing: 2px;
		color: #ffffff;
		background: linear-gradient(135deg, #4a90e2 0%, #357abd 100%);
		border-radius: 6px;
		border: 1px solid #357abd;
		box-shadow: 0 2px 4px rgba(74, 144, 226, 0.3);
		transition: all 0.2s ease;
		cursor: pointer;
		font-weight: 500;
		text-align: center;
	}
	
	.balance-btn:hover {
		background: linear-gradient(135deg, #5ba0f2 0%, #468acd 100%);
		box-shadow: 0 4px 8px rgba(74, 144, 226, 0.4);
		transform: translateY(-1px);
	}
	
	.balance-btn:active {
		background: linear-gradient(135deg, #3a80d2 0%, #2f6dad 100%);
		box-shadow: 0 1px 2px rgba(74, 144, 226, 0.3);
		transform: translateY(0);
	}
	
	.balance-finished {
		font-size: 11px;
		color: #cccccc;
	}
	
	.balance-placeholder {
		font-size: 11px;
		color: #999999;
	}
	
	.status-filter-header {
		cursor: pointer;
	}
	
	.status-filter-icon {
		margin-left: 4px;
		font-size: 10px;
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
	
	.status-tag {
		padding: 0;
		border-radius: 0;
		font-size: 11px;
		color: #333;
		text-align: center;
		background-color: transparent;
	}
	
	.status-approved {
		color: #333;
	}
	
	.status-completed {
		color: #333;
	}
	
	.status-outbounded {
		color: #55aaff;
	}
	
	.empty-state {
		padding: 60rpx 0;
		text-align: center;
	}
	
	.empty-text {
		font-size: 30rpx;
		color: #999;
	}
</style>
