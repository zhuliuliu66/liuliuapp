<template>
	<view class="container">
		<!-- 系统标题区域 -->
		<view class="system-header">
			<view class="title-container">
				<text class="system-title">物料入库</text>
				<view class="title-underline"></view>
			</view>
		</view>
		
		<!-- 功能模块网格（与出库页面保持一致：同一行、相同规格） -->
		<view class="modules-container">
			<view class="module-row">
				<view class="module-item" @click="handleFunction('create')">
					<view class="module-icon">
						<text class="icon-text">创</text>
					</view>
					<text class="module-text">创建入库单</text>
					<view class="module-arrow">></view>
				</view>
				<view class="module-item" @click="handleFunction('statistics')">
					<view class="module-icon">
						<text class="icon-text">统</text>
					</view>
					<text class="module-text">入库统计</text>
					<view class="module-arrow">></view>
				</view>
			</view>
		</view>
		
		<!-- 入库单管理区域 -->
		<view class="content">
			<!-- 搜索和操作区域 -->
			<view class="toolbar">
				<view class="search-container">
					<input 
						class="search-input" 
						v-model="searchKeyword" 
						placeholder="输入关键词搜索入库单..." 
						@input="handleSearch"
					/>
					<view class="search-icon">🔍</view>
				</view>
			</view>
			
			<!-- 表格容器 -->
			<view class="table-container">
				<scroll-view class="table-scroll" scroll-x="true" scroll-y="true">
					<view class="table-inner">
						<view class="table-header table-row">
							<view class="table-cell header-cell col-2">序号</view>
							<view class="table-cell header-cell status-col">单据状态</view>
							<view class="table-cell header-cell col-3">单据名称</view>
							<view class="table-cell header-cell col-creator">创建人</view>
							<view class="table-cell header-cell col-time">创建时间</view>
							<view class="table-cell header-cell col-approver">审批人</view>
							<view class="table-cell header-cell col-approve-time">审批时间</view>
						</view>
						<view class="table-content">
							<view
								:class="['table-row', (index % 2 === 0) ? 'row-even' : 'row-odd']"
								v-for="(inbound, index) in filteredInbounds"
								:key="index"
							>
								<view class="table-cell col-2">{{ index + 1 }}</view>
								<view class="table-cell status-col">
									<text class="status-tag" :class="getApprovalStatusClass(inbound.rawStatus)">{{ getApprovalStatusText(inbound.rawStatus) }}</text>
								</view>
								<view class="table-cell inbound-name-cell col-3" @click="viewDetails(inbound)">
									<text class="inbound-name-text clickable" :class="{ 'expanded': expandedInbounds.includes(index) }">{{ inbound.inboundName }}</text>
								</view>
								<view class="table-cell col-creator">
									{{ inbound.creator }}
								</view>
								<view class="table-cell col-time">
									{{ inbound.createTime }}
								</view>
								<view class="table-cell col-approver">
									{{ inbound.approver || '-' }}
								</view>
								<view class="table-cell col-approve-time">
									{{ inbound.approvalTime || '-' }}
								</view>
							</view>
							<view class="empty-state" v-if="filteredInbounds.length === 0">
								<text class="empty-text">{{ searchKeyword ? '未找到匹配的入库单' : '暂无入库单数据' }}</text>
							</view>
						</view>
					</view>
				</scroll-view>
			</view>
			
			<!-- 分页组件 -->
			<view class="pagination-container" v-if="totalPages > 0">
				<view class="pager">
					<button
						class="pager-btn"
						:disabled="currentPage <= 1"
						@click="prevPage"
					>
						上一页
					</button>
					<text class="pager-info">
						第 {{ currentPage }} / {{ totalPages }} 页（共 {{ totalInbounds }} 条）
					</text>
					<button
						class="pager-btn"
						:disabled="currentPage >= totalPages"
						@click="nextPage"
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
				title: '物料入库',
				// 表格数据
				inbounds: [],
				filteredInbounds: [],
				searchKeyword: '',
				expandedInbounds: [],
				// 分页
				currentPage: 1,
				pageSize: 10,
				totalInbounds: 0,
				loading: false
			}
		},
		computed: {
			totalPages() {
				const hasTotal = typeof this.totalInbounds === 'number' && this.totalInbounds > 0;
				const total = hasTotal ? this.totalInbounds : (Array.isArray(this.filteredInbounds) ? this.filteredInbounds.length : 0);
				return total > 0 ? Math.ceil(total / this.pageSize) : 0
			}
		},
		onShow() {
			this.currentPage = 1
			this.loadInboundData()
		},
		async onPullDownRefresh() {
			try {
				this.currentPage = 1
				await this.loadInboundData()
			} catch (e) {
			} finally {
				if (typeof uni !== 'undefined' && uni && typeof uni.stopPullDownRefresh === 'function') {
					uni.stopPullDownRefresh()
				}
			}
		},
		methods: {
			handleFunction(type) {
				switch(type) {
					case 'create':
						uni.navigateTo({
							url: '/pages/warehouse/inbound/create'
						})
						break;
					case 'statistics':
						uni.navigateTo({
							url: '/pages/warehouse/inbound/statistics'
						})
						break;
				}
			},
			
			// 加载入库单数据
			async loadInboundData() {
				try {
					const curRaw = uni.getStorageSync('current_user');
					let company = '';
					let username = '';
					let roleNorm = '';
					if (curRaw != null) {
						const current = curRaw;
						const companyStr = current.company;
						if (companyStr != null && companyStr.length > 0) {
							company = companyStr;
						}
						const r0 = (current.role || '').toLowerCase();
						const r = r0 === 'approver' || r0 === 'approve'
							? 'approve'
							: (r0 === 'manager' || r0 === 'manger'
								? 'manger'
								: (r0 === 'developer' || r0 === 'admin' || r0 === 'develop'
									? 'developer'
									: r0));
						roleNorm = r;
						if (current.username != null) {
							username = String(current.username).trim();
						}
					}
					const res = await uniCloud.callFunction({
						name: 'inbound-order',
						data: {
							action: 'list',
							data: {
								page: this.currentPage,
								pageSize: this.pageSize,
								company
							}
						}
					});
					const rr = res.result;
					let listData = [];
					let totalNum = 0;
					if (rr != null && rr.code === 200) {
						const dataRaw = rr.data;
						if (dataRaw != null && Array.isArray(dataRaw.list)) {
							listData = dataRaw.list;
						}
						if (dataRaw != null && typeof dataRaw.total === 'number') {
							totalNum = dataRaw.total;
						}
					}
					let mapped = listData.map((item) => {
						const idVal = item._id || item.id || '';
						const orderNo = item.order_number || item.order_no || '';
						const materials = Array.isArray(item.materials) ? item.materials : [];
						const firstMaterial = materials.length > 0 ? materials[0] : {};
						const manager = firstMaterial && firstMaterial.remark ? String(firstMaterial.remark) : '';
						const creator = item && item.creator != null ? String(item.creator) : '';
						const recipient = item && item.recipient != null ? String(item.recipient) : '';
						const approver = item && item.approver != null ? String(item.approver) : '';
						const warehouseAdmin = item && item.warehouse_admin != null ? String(item.warehouse_admin) : '';
						const department = item && item.department != null ? String(item.department).trim() : '';
						const supplier = item && item.supplier != null ? String(item.supplier).trim() : '';
						const warehouseSet = new Set();
						const parts = [];
						if (orderNo) parts.push(String(orderNo));
						if (manager) parts.push(manager);
						const keywords = [];
						if (orderNo) keywords.push(String(orderNo));
						if (manager) keywords.push(manager);
						if (department) keywords.push(department);
						if (supplier) keywords.push(supplier);
						if (creator) keywords.push(creator);
						if (recipient) keywords.push(recipient);
						if (approver) keywords.push(approver);
						if (warehouseAdmin) keywords.push(warehouseAdmin);
						materials.forEach((m) => {
							if (!m) return;
							const mc1 = m.material_code != null ? String(m.material_code).trim() : '';
							const mc2 = m.materialCode != null ? String(m.materialCode).trim() : '';
							const codeVal = mc1 || mc2;
							const mn1 = m.material_name != null ? String(m.material_name).trim() : '';
							const mn2 = m.materialName != null ? String(m.materialName).trim() : '';
							const materialName = mn1 || mn2;
							const sp1 = m.specification != null ? String(m.specification).trim() : '';
							const sp2 = m.spec != null ? String(m.spec).trim() : '';
							const specVal = sp1 || sp2;
							const wh = m.warehouse != null ? String(m.warehouse).trim() : '';
							if (codeVal) keywords.push(codeVal);
							if (materialName) keywords.push(materialName);
							if (specVal) keywords.push(specVal);
							if (wh) {
								keywords.push(wh);
								warehouseSet.add(wh);
							}
						});
						const warehouseNames = Array.from(warehouseSet).join('、');
						const materialKinds = materials.length;
						if (warehouseNames) parts.push(warehouseNames);
						if (materialKinds > 0) parts.push(materialKinds + '种物料');
						const nameVal = parts.join(' ');
						const statusVal = item.status || '';
						const createTs = item.create_time || '';
						const approveTs = item.approval_time || '';
						const searchText = keywords.join(' ').toLowerCase();
						return {
							id: idVal,
							inboundName: nameVal || String(orderNo || ''),
							createTime: createTs ? this.formatTime(createTs) : '',
							approvalTime: approveTs ? this.formatTime(approveTs) : '',
							status: statusVal,
							rawStatus: statusVal,
							creator,
							recipient,
							approver,
							warehouse_admin: warehouseAdmin,
							searchText
						};
					});
					if (roleNorm !== 'developer' && username.length > 0) {
						mapped = mapped.filter((it) => {
							const creator = it && it.creator ? String(it.creator).trim() : '';
							const recipient = it && it.recipient ? String(it.recipient).trim() : '';
							const approver = it && it.approver ? String(it.approver).trim() : '';
							const wa = it && it.warehouse_admin ? String(it.warehouse_admin).trim() : '';
							return (
								(creator && creator === username) ||
								(recipient && recipient === username) ||
								(approver && approver === username) ||
								(wa && wa === username)
							);
						});
					}
					this.inbounds = mapped;
					this.filteredInbounds = [...this.inbounds];
					this.totalInbounds = this.inbounds.length;
				} catch (error) {
					console.error('加载入库单数据失败:', error);
					this.inbounds = [];
					this.filteredInbounds = [];
					this.totalInbounds = 0;
				}
			},
			
			// 搜索功能
			handleSearch() {
				const raw = this.searchKeyword ? this.searchKeyword.trim() : '';
				if (raw === '') {
					this.filteredInbounds = [...this.inbounds];
				} else {
					const kw = raw.toLowerCase();
					this.filteredInbounds = this.inbounds.filter((inbound) => {
						if (!inbound) return false;
						const base = (inbound.searchText || inbound.inboundName || '').toLowerCase();
						return base.includes(kw);
					});
				}
				this.currentPage = 1
			},
			
			// 入库单名称展开/收起
			toggleInboundName(index) {
				const expandedIndex = this.expandedInbounds.indexOf(index)
				if (expandedIndex > -1) {
					this.expandedInbounds.splice(expandedIndex, 1)
				} else {
					this.expandedInbounds.push(index)
				}
			},
			
			// 查看详情
			viewDetails(inbound) {
				uni.navigateTo({
					url: `/pages/warehouse/inbound/detail?id=${inbound.id}`
				})
			},
			
			// 格式化时间
			formatTime(timestamp) {
				if (timestamp == null) return '';
				const date = new Date(timestamp);
				const year = date.getFullYear();
				const month = `${date.getMonth() + 1}`.padStart(2, '0');
				const day = `${date.getDate()}`.padStart(2, '0');
				const hours = `${date.getHours()}`.padStart(2, '0');
				const minutes = `${date.getMinutes()}`.padStart(2, '0');
				const seconds = `${date.getSeconds()}`.padStart(2, '0');
				return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
			},
			
			// 获取状态文本
			getStatusText(status) {
				const statusMap = {
					'draft': '草稿',
					'pending': '待审批',
					'approved': '审批通过',
					'rejected': '已拒绝',
					'completed': '已完成'
				};
				return statusMap[status] || status;
			},
			getApprovalStatusText(status) {
				const s = status || '';
				if (s === 'pending') return '待审批';
				if (s === 'approved') return '审批通过';
				if (s === 'rejected') return '已拒绝';
				if (s === 'completed') return '已完成';
				if (s === 'draft') return '草稿';
				return this.getStatusText(s);
			},
			getApprovalStatusClass(status) {
				const s = status || '';
				if (s === 'pending') return 'status-pending';
				if (s === 'approved') return 'status-approved';
				if (s === 'rejected') return 'status-rejected';
				if (s === 'completed') return 'status-completed';
				if (s === 'draft') return 'status-draft';
				return '';
			},
			
			// 分页功能
			prevPage() {
				if (this.currentPage > 1) {
					this.currentPage--
					this.loadInboundData()
				}
			},
			
			nextPage() {
				if (this.currentPage < this.totalPages) {
					this.currentPage++
					this.loadInboundData()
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

	/* 系统标题区域 */
	.system-header {
		background-color: #f8f9fa;
		padding: 20px 0 15px;
		border-bottom: 1px solid #e9ecef;
		position: relative;
		overflow: hidden;
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.title-container {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		position: relative;
		z-index: 2;
	}
	
	.system-title {
		font-size: 25px;
		font-weight: 700;
		color: #2c3e50;
		margin-bottom: 8px;
		text-align: center;
		letter-spacing: 1px;
		position: relative;
		z-index: 3;
	}

	.title-underline {
		width: 110px;
		height: 4px;
		background: linear-gradient(90deg, #4e73df, #00b4d8);
		margin: 0 auto;
		border-radius: 2px;
	}

	/* 功能模块样式（与出库页面保持一致） */
	.modules-container {
		width: 100%;
		padding: 0 20px 0;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		background-color: #ffffff;
	}

	.module-row {
		display: flex;
		flex-wrap: nowrap;
		justify-content: center;
	}

	.modules-container .module-item {
		flex: 0 0 33.33%;
		max-width: 120px;
		margin: 0 6px 6px;
	}
	
	.module-item {
		width: 100%;
		min-height: 96px;
		padding: 10px 6px 4px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: flex-start;
		position: relative;
		transition: all 0.3s ease;
		box-sizing: border-box;
		flex-shrink: 0;
	}
	
	.module-item:active {
		transform: scale(0.95);
	}
	
	.module-icon {
		width: 48px;
		height: 48px;
		background: linear-gradient(135deg, #4A90E2, #357ABD);
		border-radius: 12px;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 6px;
		box-shadow: 0 6px 10px rgba(74, 144, 226, 0.4);
	}
	
	.icon-text {
		font-size: 13px;
		color: #ffffff;
		font-weight: bold;
	}
	
	.module-text {
		font-size: 12px;
		color: #333333;
		font-weight: normal;
		text-align: center;
		margin-bottom: 0;
		line-height: 1.2;
	}

	.module-arrow {
		display: none;
	}
	
	/* 内容区域样式 */
	.content {
		padding: 4rpx 10rpx 10rpx;
		margin-top: 0;
		width: 100%;
	}
	
	/* 工具栏样式 */
	.toolbar {
		display: flex;
		flex-direction: column;
		margin-bottom: 10px;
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
	
	.action-buttons {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: center;
		flex-wrap: nowrap;
	}
	.edit-btn, .select-all-btn, .delete-btn, .cancel-btn, .complete-btn { margin-right: 10px; }
	
	/* 按钮样式 */
	.edit-btn {
		background: #007bff;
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
	
	.select-all-btn {
		background: #17a2b8;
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
	
	.delete-btn {
		background: #dc3545;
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
	
	.cancel-btn {
		background: #6c757d;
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
	
	.complete-btn {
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
	
	/* 表格样式 */
	/* #ifndef H5 */
	.table-container {
		width: min(calc(100% - 6px), 689px);
		max-width: 689px;
		margin: 0 auto 20px;
		border: 1px solid #e0e0e0;
		border-radius: 8px;
		overflow: hidden;
		box-sizing: border-box;
	}
	/* #endif */
	
	/* #ifdef H5 */
	.table-container {
		width: calc(70% );
		max-width: none;
		margin: 0 auto 20px;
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
		min-width: 689px;
	}
	
	.table-header {
		display: flex;
	}
	
	.header-cell {
		font-weight: bold;
		font-size: 10px;
		background-color: #f5f5f5;
		border: 0;
	}
	
	.col-1 {
		width: 40px;
		flex: 0 0 40px;
	}
	
	.col-2 {
		width: 10px;
		flex: 0 0 10px;
	}
	
	.col-3 {
		width: 249px;
		flex: 0 0 249px;
	}
	
	.col-creator {
		width: 60px;
		flex: 0 0 60px;
	}
	
	.col-time {
		width: 115px;
		flex: 0 0 115px;
	}

	.col-approver {
		width: 70px;
		flex: 0 0 70px;
	}

	.col-approve-time {
		width: 140px;
		flex: 0 0 140px;
	}
	
	.status-col {
		width: 45px;
		flex: 0 0 45px;
	}
	
	/* #ifdef H5 */
	.table-inner {
		width: 100%;
		min-width: 100%;
	}

	.col-3 {
		width: 33%;
		flex: 0 0 33%;
	}

	.col-2 {
		width: 7%;
		flex: 0 0 7%;
	}

	.status-col {
		width: 10%;
		flex: 0 0 10%;
	}

	.col-creator {
		width: 10%;
		flex: 0 0 10%;
	}

	.col-time {
		width: 15%;
		flex: 0 0 15%;
	}

	.col-approver {
		width: 10%;
		flex: 0 0 10%;
	}

	.col-approve-time {
		width: 15%;
		flex: 0 0 15%;
	}
	/* #endif */
	
	.table-content {
		max-height: 600rpx;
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
		box-sizing: border-box;
	}
	
	.table-content .table-row .table-cell {
		border-top: 1px solid #e0e0e0;
	}
	
	.table-cell + .table-cell {
		border-left: 1px solid #e0e0e0;
	}

	/* #ifdef H5 */
	.table-cell {
		padding: 0 2px;
		font-size: 10px;
	}

	.header-cell {
		font-size: 9px;
		box-sizing: border-box;
	}
	/* #endif */
	
	.row-even .table-cell {
		background-color: #f8f9fa;
	}
	
	.row-odd .table-cell {
		background-color: #ffffff;
	}
	
	.inbound-name-cell {
		justify-content: flex-start;
	}
	
	.inbound-name-text {
		display: inline-block;
		white-space: nowrap;
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		margin-left: 12rpx;
	}
	
	.inbound-name-text.clickable {
		color: #4a90e2;
	}
	
	.inbound-name-text.expanded {
		white-space: nowrap;
	}
	
	.btn-detail {
		background-color: transparent;
		color: #007bff;
		padding: 0;
		border-radius: 0;
		font-size: 11px;
		text-align: center;
		text-decoration: none;
		border: none;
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
	
	.status-rejected {
		color: #ff3b30;
		text-decoration: line-through;
	}
	
	.status-completed {
		color: #333;
	}
	
	.status-draft {
		color: #333;
	}
	
	/* 空状态样式 */
	.empty-state {
		padding: 60rpx 0;
		text-align: center;
	}
	
	.empty-text {
		font-size: 30rpx;
		color: #999;
	}
	
	/* 分页样式 */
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
</style>
