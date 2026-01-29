<template>
	<view class="container">
		<!-- 页面标题 -->
		<view class="header">
			<text class="page-title">入库单列表</text>
		</view>
		
		<!-- 搜索和筛选区域 -->
		<view class="search-section">
			<view class="search-row">
				<view class="search-item">
					<text class="label">入库单号：</text>
					<input class="search-input" v-model="searchForm.orderNumber" placeholder="请输入入库单号" />
				</view>
				<view class="search-item">
					<text class="label">供应商：</text>
					<input class="search-input" v-model="searchForm.supplier" placeholder="请输入供应商名称" />
				</view>
			</view>
			<view class="search-row">
				<view class="search-item">
					<text class="label">开始日期：</text>
					<input class="search-input" v-model="searchForm.startDate" type="date" />
				</view>
				<view class="search-item">
					<text class="label">结束日期：</text>
					<input class="search-input" v-model="searchForm.endDate" type="date" />
				</view>
			</view>
			<view class="search-buttons">
				<button class="btn-search" @click="searchOrders">搜索</button>
				<button class="btn-reset" @click="resetSearch">重置</button>
				<button class="btn-create" @click="createOrder">新建入库单</button>
			</view>
		</view>
		
		<!-- 入库单列表 -->
		<view class="list-section">
			<view class="list-header">
				<text class="section-title">入库单记录</text>
				<text class="total-count">共 {{ orderList.length }} 条记录</text>
			</view>
			
			<view class="table-container">
				<!-- 表头 -->
				<view class="table-header">
					<view class="header-cell col-order">入库单号</view>
					<view class="header-cell col-date">入库日期</view>
					<view class="header-cell col-supplier">供应商</view>
					<view class="header-cell col-operator">经办人</view>
					<view class="header-cell col-materialCount">物料数量</view>
					<view class="header-cell col-amount">总金额</view>
					<view class="header-cell col-status">状态</view>
					<view class="header-cell col-actions">操作</view>
				</view>
				
				<!-- 表格内容 -->
				<scroll-view class="table-content" scroll-y="true">
					<view class="table-row" v-for="(order, index) in orderList" :key="index">
						<view class="table-cell col-order">{{ order.orderNumber }}</view>
						<view class="table-cell col-date">{{ order.inboundDate }}</view>
						<view class="table-cell col-supplier">{{ order.supplier }}</view>
						<view class="table-cell col-operator">{{ order.operator }}</view>
						<view class="table-cell col-materialCount">{{ order.materialCount }}</view>
						<view class="table-cell col-amount">¥{{ order.totalAmount }}</view>
						<view class="table-cell col-status">
							<text class="status-tag" :class="getStatusClass(order.status)">{{ order.statusText }}</text>
						</view>
						<view class="table-cell col-actions">
							<button class="btn-view" @click="viewOrder(order)">查看</button>
							<button class="btn-edit" @click="editOrder(order)" v-if="order.status === 'draft'">编辑</button>
							<button class="btn-delete" @click="deleteOrder(order)" v-if="order.status === 'draft'">删除</button>
						</view>
					</view>
				</scroll-view>
			</view>
			
			<!-- 空状态 -->
			<view class="empty-state" v-if="orderList.length === 0">
				<text class="empty-text">暂无入库单记录</text>
				<button class="btn-create-empty" @click="createOrder">创建第一个入库单</button>
			</view>
		</view>
		
		<!-- 分页 -->
		<view class="pagination" v-if="orderList.length > 0">
			<button class="btn-page" @click="prevPage" :disabled="currentPage === 1">上一页</button>
			<text class="page-info">第 {{ currentPage }} 页，共 {{ totalPages }} 页</text>
			<button class="btn-page" @click="nextPage" :disabled="currentPage === totalPages">下一页</button>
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
				searchForm: {
					orderNumber: '',
					supplier: '',
					startDate: '',
					endDate: ''
				},
				orderList: [
					{
						orderNumber: 'RK202412201430',
						inboundDate: '2024-12-20',
						supplier: '北京建材有限公司',
						operator: '张三',
						materialCount: 5,
						totalAmount: '15680.00',
						status: 'completed',
						statusText: '已完成',
						remark: '钢筋水泥等建材入库'
					},
					{
						orderNumber: 'RK202412201315',
						inboundDate: '2024-12-20',
						supplier: '上海钢铁集团',
						operator: '李四',
						materialCount: 3,
						totalAmount: '28900.00',
						status: 'pending',
						statusText: '待审批',
						remark: '钢材入库'
					},
					{
						orderNumber: 'RK202412191045',
						inboundDate: '2024-12-19',
						supplier: '天津水泥厂',
						operator: '王五',
						materialCount: 8,
						totalAmount: '12300.00',
						status: 'draft',
						statusText: '草稿',
						remark: '水泥砂石入库'
					}
				],
				currentPage: 1,
				pageSize: 10,
				totalPages: 1
			}
		},
		onLoad() {
			this.calculatePagination();
		},
		methods: {
			// 搜索入库单
			searchOrders() {
				uni.showToast({
					title: '搜索功能开发中',
					icon: 'none'
				});
			},
			
			// 重置搜索
			resetSearch() {
				this.searchForm = {
					orderNumber: '',
					supplier: '',
					startDate: '',
					endDate: ''
				};
				uni.showToast({
					title: '搜索条件已重置',
					icon: 'success'
				});
			},
			
			// 创建入库单
			createOrder() {
				uni.navigateTo({
					url: '/pages/warehouse/inbound/create'
				});
			},
			
			// 查看入库单
			viewOrder(order) {
				uni.showModal({
					title: '入库单详情',
					content: `入库单号：${order.orderNumber}\n供应商：${order.supplier}\n总金额：¥${order.totalAmount}\n状态：${order.statusText}`,
					showCancel: false
				});
			},
			
			// 编辑入库单
			editOrder(order) {
				uni.showToast({
					title: '编辑功能开发中',
					icon: 'none'
				});
			},
			
			// 删除入库单
			deleteOrder(order) {
				uni.showModal({
					title: '确认删除',
					content: `确定要删除入库单 ${order.orderNumber} 吗？`,
					success: (res) => {
						if (res.confirm) {
							const index = this.orderList.findIndex(item => item.orderNumber === order.orderNumber);
							if (index > -1) {
								this.orderList.splice(index, 1);
								uni.showToast({
									title: '删除成功',
									icon: 'success'
								});
								this.calculatePagination();
							}
						}
					}
				});
			},
			
			getStatusClass(status) {
				switch(status) {
					case 'completed':
						return 'status-completed';
					case 'pending':
						return 'status-pending';
					case 'rejected':
						return 'status-rejected';
					case 'draft':
						return 'status-draft';
					default:
						return '';
				}
			},
			
			// 计算分页
			calculatePagination() {
				this.totalPages = Math.ceil(this.orderList.length / this.pageSize);
			},
			
			// 上一页
			prevPage() {
				if (this.currentPage > 1) {
					this.currentPage--;
				}
			},
			
			// 下一页
			nextPage() {
				if (this.currentPage < this.totalPages) {
					this.currentPage++;
				}
			}
		}
	}
</script>

<style>
	.container {
		background: #f5f5f5;
		padding: 20px;
		box-sizing: border-box;
	}

	/* 页面标题 */
	.header {
		background: white;
		padding: 20px;
		margin-bottom: 20px;
		border-radius: 8px;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
	}

	.page-title {
		font-size: 24px;
		font-weight: 700;
		color: #333;
		text-align: center;
	}

	/* 搜索区域 */
	.search-section {
		background: white;
		padding: 20px;
		margin-bottom: 20px;
		border-radius: 8px;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
	}

	.search-row {
		display: flex;
		margin-bottom: 15px;
	}

	.search-row .search-item {
		margin-right: 20px;
	}

	.search-item {
		flex: 1;
		display: flex;
		align-items: center;
	}

	.search-item .label {
		margin-right: 10px;
	}

	.label {
		font-size: 14px;
		color: #666;
		font-weight: 400;
		min-width: 80px;
	}

	.search-input {
		flex: 1;
		padding: 8px 12px;
		border: 1px solid #ddd;
		border-radius: 4px;
		font-size: 14px;
	}

	.search-buttons {
		display: flex;
		justify-content: center;
		margin-top: 20px;
	}

	.btn-search, .btn-reset, .btn-create {
		margin-right: 15px;
		padding: 10px 20px;
		border: none;
		border-radius: 4px;
		font-size: 14px;
		font-weight: 700;
		transition: all 0.3s;
	}

	.btn-search {
		background: #007bff;
		color: white;
	}

	.btn-reset {
		background: #6c757d;
		color: white;
	}

	.btn-create {
		background: #28a745;
		color: white;
	}

	/* 列表区域 */
	.list-section {
		background: white;
		padding: 20px;
		border-radius: 8px;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
	}

	.list-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 20px;
		padding-bottom: 10px;
		border-bottom: 2px solid #007bff;
	}

	.section-title {
		font-size: 18px;
		font-weight: 700;
		color: #333;
	}

	.total-count {
		font-size: 14px;
		color: #666;
	}

	/* 表格样式 */
	.table-container {
		border: 1px solid #ddd;
		border-radius: 4px;
		overflow: hidden;
	}

	.table-header {
		display: flex;
		background: #f8f9fa;
		border-bottom: 1px solid #ddd;
	}

	.header-cell {
		padding: 12px 8px;
		font-weight: 700;
		color: #333;
		border-right: 1px solid #ddd;
		text-align: center;
		font-size: 14px;
	}

	.table-content {
		max-height: 500px;
		overflow: hidden;
	}

	.table-row {
		display: flex;
		border-bottom: 1px solid #eee;
	}

	.table-cell {
		padding: 12px 8px;
		border-right: 1px solid #eee;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 14px;
		color: #333;
	}

	/* 列宽设置 */
	.col-order { flex: 0 0 140px; }
	.col-date { flex: 0 0 100px; }
	.col-supplier { flex: 1; min-width: 120px; }
	.col-operator { flex: 0 0 80px; }
	.col-materialCount { flex: 0 0 80px; }
	.col-amount { flex: 0 0 100px; }
	.col-status { flex: 0 0 80px; }
	.col-actions { flex: 0 0 150px; }

	/* 状态标签 */
	.status-tag {
		padding: 0;
		border-radius: 0;
		background: transparent;
		font-size: 12px;
		font-weight: 700;
	}
	
	.status-completed { color: #155724; }
	.status-pending { color: #ff9500; }
	.status-rejected { color: #ff3b30; text-decoration: line-through; }
	.status-draft { color: #1f3b7a; }

	/* 操作按钮 */
	.btn-view, .btn-edit, .btn-delete {
		padding: 4px 8px;
		border: none;
		border-radius: 3px;
		font-size: 12px;
		margin: 0 2px;
	}

	.btn-view {
		background: #007bff;
		color: white;
	}

	.btn-edit {
		background: #ffc107;
		color: #212529;
	}

	.btn-delete {
		background: #dc3545;
		color: white;
	}

	/* 空状态 */
	.empty-state {
		text-align: center;
		padding: 60px 20px;
	}

	.empty-text {
		font-size: 16px;
		color: #999;
		margin-bottom: 20px;
	}

	.btn-create-empty {
		background: #28a745;
		color: white;
		border: none;
		padding: 12px 24px;
		border-radius: 6px;
		font-size: 16px;
	}

	/* 分页 */
	.pagination {
		display: flex;
		justify-content: center;
		align-items: center;
		margin-top: 20px;
		padding: 20px;
		background: white;
		border-radius: 8px;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
	}

	.btn-page {
		margin-right: 20px;
		padding: 8px 16px;
		border: 1px solid #ddd;
		border-radius: 4px;
		background: white;
		color: #333;
	}

	.page-info {
		margin-right: 20px;
		font-size: 14px;
		color: #666;
	}
</style>
