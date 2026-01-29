<template>
	<view class="container">
		<!-- 页面标题 -->
		<view class="header">
			<view class="title-container">
				<text class="page-title">库存信息</text>
				<view class="title-underline"></view>
			</view>
		</view>

    <!-- 公司 / 仓库筛选（仓库支持多选） -->
    <view class="filter-row">
      <view v-if="isDev" class="company-select-row">
        <text class="label">选择公司：</text>
        <picker :value="companyIndex" :range="companies" @change="onCompanyChange">
          <view class="picker-text">{{ activeCompany }}</view>
        </picker>
      </view>
      <view class="warehouse-select-row" @click="openWarehouseFilter">
        <text class="label">选择仓库：</text>
        <view class="picker-text warehouse-filter-display">
          <text class="warehouse-filter-label">{{ activeWarehouse }}</text>
          <text class="warehouse-filter-arrow">▼</text>
        </view>
      </view>
    </view>
    <view class="summary-row">
      <text class="summary-text">当前公司：{{ activeCompany }}，当前仓库：{{ activeWarehouse }}，{{ paginationInfo }}</text>
    </view>



		<!-- 表格容器 -->
		<view class="inventory-table-container">
			<scroll-view class="inventory-table-detail" scroll-x="true" scroll-y="true">
				<view class="table-content">
					<!-- 表头 -->
					<view class="table-header">
						<view class="header-cell col-idx">序号</view>
						<view class="header-cell col-company">公司名称</view>
						<view class="header-cell col-dept">部门</view>
						<view class="header-cell col-warehouse">仓库名称</view>
						<view class="header-cell col-code">物料编码</view>
						<view class="header-cell col-name">物料名称</view>
						<view class="header-cell col-spec">规格型号</view>
						<view class="header-cell col-unit">单位</view>
						<view class="header-cell col-qty">数量</view>
					</view>
					<!-- 表格内容 -->
					<view class="table-body">
						<view v-for="(item, index) in paginatedData" :key="index" class="table-row">
							<view class="table-cell col-idx">{{ (currentPage - 1) * pageSize + index + 1 }}</view>
							<view class="table-cell col-company">{{ displayOrDefault(getInventoryField(item, 'company'), '--') }}</view>
							<view class="table-cell col-dept">{{ displayOrDefault(getInventoryField(item, 'department'), '--') }}</view>
							<view class="table-cell col-warehouse" :style="{ color: getWarehouseColor(getInventoryField(item, 'warehouse')) }">{{ getInventoryField(item, 'warehouse') }}</view>
							<view class="table-cell col-code">{{ chooseCode(getInventoryField(item, 'material_code'), getInventoryField(item, 'code')) }}</view>
							<view class="table-cell col-name">{{ getInventoryField(item, 'name') }}</view>
							<view class="table-cell col-spec">{{ getInventoryField(item, 'specification') }}</view>
							<view class="table-cell col-unit">{{ getInventoryField(item, 'unit') }}</view>
							<view class="table-cell col-qty">{{ chooseNumber(getInventoryField(item, 'available_quantity'), getInventoryField(item, 'quantity')) }}</view>
						</view>
					</view>
				</view>
			</scroll-view>
		</view>

    <view v-if="warehouseFilterVisible" class="warehouse-filter-overlay">
      <view class="warehouse-filter-panel">
        <view class="warehouse-filter-header">
          <text class="warehouse-filter-title">选择仓库</text>
        </view>
        <scroll-view class="warehouse-filter-list" scroll-y="true">
          <label v-for="w in warehouseFilterOptions" :key="w" class="warehouse-filter-item">
            <checkbox :value="w" :checked="tempSelectedWarehouses.includes(w)" @click.stop="toggleTempWarehouse(w)" />
            <text class="warehouse-filter-item-label">{{ w }}</text>
          </label>
        </scroll-view>
        <view class="warehouse-filter-actions">
          <button class="filter-btn-cancel" @click="cancelWarehouseFilter">取消</button>
          <button class="filter-btn-ok" @click="applyWarehouseFilter">确定</button>
        </view>
      </view>
    </view>

		<!-- 分页组件 -->
		<view class="pagination-container">
			<!-- 第一行：每页显示数量选择和刷新按钮 -->
			<view style="text-align: center; padding: 10px 0;">
				<text style="display: inline-block; margin-right: 8px;">每页显示：</text>
				<picker :value="pageSize" @change="onPageSizeChange" :range="[10, 30, 50, 100]" style="display: inline-block;">
					<view class="picker-text">{{ pageSize }} 条</view>
				</picker>
				<button 
					class="refresh-btn-inline" 
					@click="refreshData"
					:disabled="loading"
					style="display: inline-block; margin-left: 10px;">
					{{ loading ? '刷新中..' : '刷新' }}
				</button>
			</view>
			
			<!-- 第二行：页码按钮 -->
			<view class="pagination-center">
				<button 
					v-for="page in getPageNumbers()" 
					:key="page"
					class="page-number-btn"
					:class="{ active: page === currentPage }"
					@click="goToPage(page)">
					{{ page }}
				</button>
			</view>
			
			<!-- 第三行：翻页按钮 -->
			<view class="pagination-center">
				<button 
					class="page-btn" 
					:class="{ disabled: currentPage === 1 }" 
					@click="prevPage"
					:disabled="currentPage === 1">
					上一页				</button>
				
				<button 
					class="page-btn" 
					:class="{ disabled: currentPage === totalPages }" 
					@click="nextPage"
					:disabled="currentPage === totalPages">
					下一页				</button>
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
				currentPage: 1,
				pageSize: 30,
				totalItems: 0,
				inventoryData: [],
				loading: false,
				error: null,
        companies: ['全部公司'],
        companyIndex: 0,
        activeCompany: '全部公司',
        role: '',
        department: '',
        warehouses: [],
        warehouseIndex: 0,
        activeWarehouse: '',
        selectedWarehouses: [],
        tempSelectedWarehouses: [],
        warehouseFilterVisible: false,
        company: ''
			};
		},
		computed: {
      isDev() {
        return this.toLower(this.role) === 'developer';
      },
      warehouseFilterOptions() {
        const list = Array.isArray(this.warehouses) ? this.warehouses : [];
        return list.filter(w => w && w !== '全部仓库');
      },
			// 总页数
			totalPages() {
				return Math.ceil(this.totalItems / this.pageSize);
			},
			// 当前页数据（云端分页时直接返回inventoryData）
			paginatedData() {
				return this.inventoryData;
			},
			// 分页信息文本
			paginationInfo() {
				const start = (this.currentPage - 1) * this.pageSize + 1;
				const end = Math.min(this.currentPage * this.pageSize, this.totalItems);
				return `第 ${start}-${end} 条，共 ${this.totalItems} 条`;
			}
		},
		onLoad() {
        const curRaw = (typeof uni !== 'undefined' && uni.getStorageSync) ? uni.getStorageSync('current_user') : null;
        const cur = curRaw != null ? curRaw : {};
        let companyVal = '';
        if (cur.company != null) {
          const cs = String(cur.company);
          if (cs.length > 0) companyVal = cs;
        }
        this.company = companyVal;
        const r0 = this.toLower(cur.role);
        const r = r0 === 'approver' || r0 === 'approve' ? 'approve' : (r0 === 'manager' || r0 === 'manger' ? 'manger' : (r0 === 'developer' || r0 === 'admin' || r0 === 'develop' ? 'developer' : r0));
        this.role = r.length > 0 ? r : '';
        let deptVal = '';
        if (typeof cur.department === 'string' && cur.department.trim().length > 0) {
          deptVal = cur.department.trim();
        } else if (Array.isArray(cur.departments)) {
          const list = cur.departments.filter(d => typeof d === 'string' && d.trim().length > 0);
          if (list.length > 0) {
            deptVal = list[0];
          }
        }
        this.department = deptVal;
        if (this.company != null && String(this.company).length > 0) {
          this.activeCompany = this.company;
          this.companies = ['全部公司', this.company];
          this.companyIndex = this.companies.indexOf(this.activeCompany);
        }
        this.fetchWarehouses();
      },
		methods: {
      displayOrDefault(v, d) {
        if (v === null || v === undefined) return d;
        const s = String(v);
        return s.length > 0 ? s : d;
      },
      chooseCode(primary, fallback) {
        const p = primary !== null && primary !== undefined ? String(primary) : '';
        return p.length > 0 ? p : (fallback !== null && fallback !== undefined ? String(fallback) : '');
      },
      chooseNumber(a, b) {
        return typeof a === 'number' ? a : b;
      },
      getInventoryField(item, key, altKey = null) {
          if (item == null) return null;
          let v = item[key];
          if (v == null && altKey != null) {
            v = item[altKey];
          }
          return v;
        },
      // 根据仓库名称返回颜色
      getWarehouseColor(warehouseName) {
        if (!warehouseName) return '#000000';
        
        // 6种颜色循环
        const colors = [
          '#000000',  // 颜色1：黑色
          '#0d6fba',  // 颜色2：蓝色
          '#aa5500',  // 颜色3：橙色
          '#9c344e',  // 颜色4：紫红色
          '#8542c8',  // 颜色5：紫色
          '#2f8f8f'   // 颜色6：青色
        ];
        
        // 使用仓库名称的hash值来确定颜色索引
        let hash = 0;
        for (let i = 0; i < warehouseName.length; i++) {
          const char = warehouseName.charCodeAt(i);
          hash = ((hash << 5) - hash) + char;
          hash = hash & hash; // Convert to 32-bit integer
        }
        
        // 确保索引为正数并在0-5范围内
        const index = Math.abs(hash) % colors.length;
        return colors[index];
      },
      toLower(s) {
        const t = s !== null && s !== undefined ? String(s) : '';
        return t.toLowerCase();
      },
			// 从云数据库加载库存数据
			async loadInventoryData() {
				this.loading = true;
				this.error = null;
				
				try {
					const params = { action: 'list', page: this.currentPage, pageSize: this.pageSize };
          if (this.activeCompany && this.activeCompany !== '全部公司') { params.company = this.activeCompany; }
          const dept = typeof this.department === 'string' ? this.department.trim() : '';
          const isDev = this.toLower(this.role) === 'developer';
          if (!isDev && dept) {
            params.department = dept;
          }
          const w = typeof this.activeWarehouse === 'string' ? this.activeWarehouse.trim() : '';
          if (!w) {
            this.inventoryData = [];
            this.totalItems = 0;
            return;
          }
          params.warehouse = w;
					const result = await uniCloud.callFunction({ name: 'inventory', data: params });
				
				if (result.result.code === 200) {
						this.inventoryData = result.result.data.list;
						this.totalItems = result.result.data.total;
          } else {
            this.error = ((result.result && result.result.message) ? String(result.result.message) : '加载数据失败');
						uni.showToast({
							title: this.error,
							icon: 'none'
						});
					}
				} catch (error) {
					console.error('加载库存数据失败:', error);
					this.error = '网络错误，请稍后重试';
					uni.showToast({
						title: this.error,
						icon: 'none'
					});
				} finally {
					this.loading = false;
				}
			},
      async fetchWarehouses() {
        try {
          const params = { action: 'warehouses' };
          if (this.activeCompany && this.activeCompany !== '全部公司') { params.company = this.activeCompany; }
          const dept = typeof this.department === 'string' ? this.department.trim() : '';
          const isDev = this.toLower(this.role) === 'developer';
          if (!isDev && dept) {
            params.department = dept;
          }
          const res = await uniCloud.callFunction({ name: 'inventory', data: params });
          const list = (res.result && res.result.code === 200 && res.result.data && Array.isArray(res.result.data.warehouses)) ? res.result.data.warehouses : [];
          this.warehouses = Array.isArray(list) ? list.filter(w => w) : [];
          if (this.warehouses.length > 0) {
            let active = this.activeWarehouse;
            if (!active || !this.warehouses.includes(active)) {
              active = this.warehouses[0];
            }
            this.activeWarehouse = active;
            this.selectedWarehouses = [active];
            this.warehouseIndex = this.warehouses.indexOf(this.activeWarehouse);
          } else {
            this.activeWarehouse = '';
            this.selectedWarehouses = [];
            this.warehouseIndex = 0;
          }
          this.currentPage = 1;
          await this.loadInventoryData();
        } catch (e) {
          this.warehouses = [];
          this.activeWarehouse = '';
          this.selectedWarehouses = [];
          this.warehouseIndex = 0;
          this.currentPage = 1;
          await this.loadInventoryData();
        }
      },
		
      onCompanyChange(e) {
        let raw = 0;
        if (e != null && e.detail != null) {
          raw = e.detail.value;
        }
        let idx = typeof raw === 'number' ? raw : Number(raw);
        if (idx < 0 || idx >= this.companies.length) {
          idx = 0;
        }
        this.companyIndex = idx;
        this.activeCompany = this.companies[idx];
        this.currentPage = 1;
        this.fetchWarehouses();
      },
      openWarehouseFilter() {
        const options = this.warehouseFilterOptions;
        let current = [];
        if (typeof this.activeWarehouse === 'string' && this.activeWarehouse && options.includes(this.activeWarehouse)) {
          current = [this.activeWarehouse];
        } else if (options.length > 0) {
          current = [options[0]];
        }
        this.tempSelectedWarehouses = current;
        this.warehouseFilterVisible = true;
      },
      cancelWarehouseFilter() {
        this.warehouseFilterVisible = false;
      },
      selectAllWarehouses() {
        const options = this.warehouseFilterOptions;
        this.tempSelectedWarehouses = options.length > 0 ? [options[0]] : [];
      },
      unselectAllWarehouses() {
        this.tempSelectedWarehouses = [];
      },
      toggleTempWarehouse(w) {
        const options = this.warehouseFilterOptions;
        if (!options || options.length === 0) {
          this.tempSelectedWarehouses = [];
          return;
        }
        if (options.includes(w)) {
          this.tempSelectedWarehouses = [w];
        }
      },
      applyWarehouseFilter() {
        const options = this.warehouseFilterOptions;
        const selected = Array.isArray(this.tempSelectedWarehouses) ? this.tempSelectedWarehouses.filter(w => options.includes(w)) : [];
        if (selected.length !== 1) {
          uni.showToast({
            title: '请选择一个仓库',
            icon: 'none'
          });
          return;
        }
        this.selectedWarehouses = selected;
        this.activeWarehouse = selected[0];
        this.currentPage = 1;
        this.warehouseFilterVisible = false;
        this.loadInventoryData();
      },
      updateActiveWarehouseLabel() {
        const options = this.warehouseFilterOptions;
        const selected = Array.isArray(this.selectedWarehouses) ? this.selectedWarehouses : [];
        if (!options || options.length === 0 || selected.length === 0 || selected.length === options.length) {
          this.activeWarehouse = '全部仓库';
        } else if (selected.length === 1) {
          this.activeWarehouse = selected[0];
        } else {
          this.activeWarehouse = selected.length + '个仓库';
        }
      },
      
      // 切换仓库筛选标签
      switchWarehouse(w) {
        if (this.activeWarehouse === w) return;
        this.activeWarehouse = w;
        this.currentPage = 1;
        this.loadInventoryData();
      },

			// 刷新数据
			async refreshData() {
				await this.loadInventoryData();
				uni.showToast({
					title: '数据已刷新',
					icon: 'success'
				});
			},


			// 上一页
			prevPage() {
				if (this.currentPage > 1) {
					this.currentPage--;
					this.loadInventoryData();
				}
			},
			// 下一页
			nextPage() {
				if (this.currentPage < this.totalPages) {
					this.currentPage++;
					this.loadInventoryData();
				}
			},
			// 跳转到指定页
			goToPage(page) {
				if (page >= 1 && page <= this.totalPages) {
					this.currentPage = page;
					this.loadInventoryData();
				}
			},
			// 改变每页显示数量
			changePageSize(size) {
				this.pageSize = size;
				this.currentPage = 1; // 重置到第一页
				this.loadInventoryData();
			},
			// 每页显示数量选择器事件
      onPageSizeChange(e) {
        const sizes = [10, 30, 50, 100];
        let raw = 0;
        if (e != null && e.detail != null) {
          raw = e.detail.value;
        }
        let idx = typeof raw === 'number' ? raw : Number(raw);
        if (idx < 0 || idx >= sizes.length) {
          idx = 0;
        }
        this.changePageSize(sizes[idx]);
      },
			// 获取显示的页码数组
			getPageNumbers() {
				const pages = [];
				const total = this.totalPages;
				const current = this.currentPage;
				
				if (total <= 7) {
					// 总页数小于等于7，显示所有页码
					for (let i = 1; i <= total; i++) {
						pages.push(i);
					}
				} else {
					// 总页数大于7，显示部分页码
					if (current <= 4) {
						// 当前页在前面
						for (let i = 1; i <= 5; i++) {
							pages.push(i);
						}
						pages.push('...');
						pages.push(total);
					} else if (current >= total - 3) {
						// 当前页在后面
						pages.push(1);
						pages.push('...');
						for (let i = total - 4; i <= total; i++) {
							pages.push(i);
						}
					} else {
						// 当前页在中间
						pages.push(1);
						pages.push('...');
						for (let i = current - 1; i <= current + 1; i++) {
							pages.push(i);
						}
						pages.push('...');
						pages.push(total);
					}
				}
				
				return pages;
			}
		}
	}
</script>

<style>
	.container {
		padding: 8px;
		background: #f5f5f5;
		width: 100%;
		box-sizing: border-box;
	}

	/* 页面标题 */
	.header {
		text-align: center;
		margin-bottom: 10px;
	}

  .filter-row { display:flex; flex-direction: row; align-items:center; justify-content:center; margin-bottom:12px; flex-wrap: wrap; }
  .filter-row .label, .filter-row .picker-text { margin-right: 12px; }
 
  .company-select-row { display:flex; flex-direction: row; align-items:center; white-space: nowrap; flex-shrink:0; }
  .company-select-row .label, .company-select-row .picker-text { margin-right: 6px; }
  .warehouse-select-row { display:flex; flex-direction: row; align-items:center; white-space: nowrap; flex-shrink:0; margin-left: 12px; }
 
  .label { color:#333; font-size:11.2px; }
  .picker-text { padding:6px 12px; border:1px solid #dee2e6; border-radius:16px; background:#fff; color:#333; font-size:11.2px; }

  .warehouse-filter-display { display:flex; flex-direction: row; align-items:center; justify-content:space-between; min-width: 120px; }
  .warehouse-filter-label { font-size:9.6px; color:#333; margin-right:6px; }
  .warehouse-filter-arrow { font-size:8px; color:#666; }

  .summary-row { display:flex; justify-content:center; margin-bottom:8px; }
  .summary-text { color:#666; font-size:9.6px; }

  .warehouse-filter-overlay { position:fixed; left:0; right:0; top:0; bottom:0; background:rgba(0,0,0,0.3); display:flex; justify-content:center; align-items:center; z-index: 999; }
  .warehouse-filter-panel { width:80%; max-height:70%; background:#fff; border-radius:8px; padding:10px 12px; box-sizing:border-box; display:flex; flex-direction:column; }
  .warehouse-filter-header { display:flex; flex-direction:row; justify-content:space-between; align-items:center; margin-bottom:8px; }
  .warehouse-filter-title { font-size:11.2px; font-weight:700; color:#333; }
  .warehouse-filter-actions { display:flex; flex-direction:row; gap:12px; }
  .warehouse-filter-action { font-size:9.6px; color:#007bff; cursor:pointer; }
  .warehouse-filter-action:hover { color:#0056b3; }
  .warehouse-filter-list { flex:1; margin-bottom:8px; }
  .warehouse-filter-item { display:flex; flex-direction:row; align-items:center; padding:4px 0; }
  .warehouse-filter-item-label { margin-left:6px; font-size:9.6px; color:#333; }
  .warehouse-filter-actions { display:flex; flex-direction:row; justify-content:flex-end; }
  .filter-btn-cancel, .filter-btn-ok { padding:4px 10px; font-size:9.6px; border-radius:4px; margin-left:8px; }
  .filter-btn-cancel { background:#f5f5f5; color:#333; border:1px solid #ddd; }
  .filter-btn-ok { background:#007bff; color:#fff; border:1px solid #007bff; }
	.title-container {
		text-align: center;
	}

	.page-title {
		font-size: 20px;
		color: #333333;
		font-weight: 700;
		margin-bottom: 5px;
		text-align: center
	}

	.title-underline {
		width: 90px;
		height: 3px;
		background: linear-gradient(90deg, #4facfe 0%, #00f2fe 100%);
		margin: 0 auto;
		border-radius: 2px;
	}

	/* 滚动提示样式 */


	/* 表格容器样式 */
	.inventory-table-container {
		background: #ffffff;
		border-radius: 8px;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
		border: 1px solid #e9ecef;
		margin-bottom: 2px;
		height: 540px;
		position: relative;
		width: 100%;
		box-sizing: border-box;
	}
	
	/* 移除多余的右侧边框 */

	.inventory-table-detail {
		width: 100%;
		height: 100%;
		position: relative;
	}

	.table-content {
		width: 549px;
		min-width: 549px;
		height: auto;
		position: relative;
	}
	
	/* 移除多余的右侧边框 */

	/* 表格头部样式 */
	.table-header {
		display: flex;
		flex-direction: row;
		flex-wrap: nowrap;
		background: #f8f9fa;
		border-bottom: 2px solid #dee2e6;
		position: absolute;
		top: 0;
		z-index: 10;
		width: 549px;
	}

	.header-cell {
		padding: 10px 6px;
		text-align: center;
		font-weight: 700;
		color: #495057;
		border-right: 1px solid #dee2e6;
		background: #f8f9fa;
		font-size: 12px;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		line-height: 1.2;
		min-height: 36px;
	}

 

	

	.table-row {
		display: flex;
		flex-direction: row;
		flex-wrap: nowrap;
		border-bottom: 1px solid #dee2e6;
		width: 549px;
		min-width: 549px;
		position: relative;
		margin-left: 0;
		margin-right: 0;
	}
	
	/* 为表格行创建549px宽度背景容器 */
	.table-row::before {
		content: '';
		position: absolute;
		top: 0;
		left: 0;
		width: 549px;
		height: 100%;
		z-index: -1;
	}
	
	/* 为表格行添加明暗交替效果 */
	.table-row:nth-child(odd)::before {
		background-color: #fafafa;
	}
	
	.table-row:nth-child(even)::before {
		background-color: #e9ecef;
	}
	
	/* 鼠标悬停时的效果 */
	.table-row:hover::before {
		background-color: #cce5ff !important;
	}
	
	/* 确保表格内容容器可以显示溢出的背景色 */
	.table-content {
		overflow-x: visible !important;
		overflow-y: hidden;
		position: relative;
		z-index: 1;
	}


 

	/* 表格单元格样式 */
	.table-cell {
		padding: 10px 6px;
		text-align: center;
		color: #495057;
		border-right: 1px solid #dee2e6;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 11px;
		box-sizing: border-box;
	}
	
	/* 为最后一个单元格添加右侧边框，确保完整覆盖 */
	.table-cell:last-child {
		border-right: 1px solid #dee2e6;
	}
	.table-body { padding-top: 38px; }

 
	
	/* 列宽度定义（替代 grid-template-columns）*/
	.header-cell.col-idx, .table-cell.col-idx { min-width: 45px; max-width: 45px; width: 45px; box-sizing: border-box; }
	.header-cell.col-company, .table-cell.col-company { min-width: 71px; max-width: 71px; width: 71px; box-sizing: border-box; }
	.header-cell.col-dept, .table-cell.col-dept { min-width: 71px; max-width: 71px; width: 71px; box-sizing: border-box; }
	.header-cell.col-warehouse, .table-cell.col-warehouse { min-width: 81px; max-width: 81px; width: 81px; box-sizing: border-box; font-weight: 700; }
	.header-cell.col-code, .table-cell.col-code { min-width: 71px; max-width: 71px; width: 71px; box-sizing: border-box; }
	.header-cell.col-name, .table-cell.col-name { min-width: 75px; max-width: 75px; width: 75px; box-sizing: border-box; }
	.header-cell.col-spec, .table-cell.col-spec { min-width: 95px; max-width: 95px; width: 95px; box-sizing: border-box; }
	.header-cell.col-unit, .table-cell.col-unit { min-width: 50px; max-width: 50px; width: 50px; box-sizing: border-box; }
	.header-cell.col-qty, .table-cell.col-qty { min-width: 65px; max-width: 65px; width: 65px; box-sizing: border-box; }
	
	/* 宽度计算：45+71+71+81+71+75+95+50+65 = 624px 内容 + 9px 边框 = 633px 总宽度 */
	
	/* 确保最后一个单元格有边框 */
	.header-cell:last-child, .table-cell:last-child {
		border-right: 1px solid #dee2e6 !important;
	}

	/* 分页组件样式 */
	.pagination-container {
		background: #ffffff;
		border-radius: 8px;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
		border: 1px solid #e9ecef;
		padding: 15px;
		margin-top: 2px;
		margin-bottom: 80px;
		width: 100%;
		box-sizing: border-box;
		text-align: center;
	}

	.pagination-center {
		display: flex;
		justify-content: center;
		align-items: center;
		margin-bottom: 10px;
		width: 100%;
		gap: 8px;
	}
	
	/* 清理不再需要的第一行样式 */

	.label {
		color: #495057;
		font-size: 11.2px;
		white-space: nowrap;
		flex-shrink: 0;
	}

	.picker-text {
		color: #007bff;
		font-size: 11px;
		padding: 5px 9px;
		border: 1px solid #007bff;
		border-radius: 5px;
		background: #f8f9fa;
		white-space: nowrap;
		flex-shrink: 0;
		line-height: 1.4;
		vertical-align: top;
	}



 

	.page-btn {
		padding: 8px 16px;
		border: 1px solid #dee2e6;
		border-radius: 4px;
		background: #ffffff;
		color: #495057;
		font-size: 6.4px;
	}


	.page-btn.disabled {
		background: #f8f9fa;
		color: #6c757d;
		border-color: #dee2e6;
	}




	.page-number-btn {
		width: 30px;
		height: 30px;
		border: 2px solid #dee2e6;
		border-radius: 4px;
		background: #ffffff;
		color: #495057;
		font-size: 11.2px;
		display: flex;
		align-items: center;
		justify-content: center;
	}


	.page-number-btn.active {
		background-color: #007bff;
		color: white;
		border-color: #007bff;
	}

	

	/* 内联刷新按钮样式 */
	.refresh-btn-inline {
		background: #f8f9fa;
		color: #007bff;
		border: 1px solid #007bff;
		border-radius: 5px;
		padding: 5px 9px;
		font-size: 11px;
		box-shadow: none;
		transition: all 0.3s ease;
		width: auto;
		height: auto;
		margin-left: 0;
		display: inline-block;
		line-height: 1.4;
		vertical-align: top;
		box-sizing: border-box;
	}

/* 添加点击效果 */
.tab-btn:active, .page-btn:active, .page-number-btn:active, .refresh-btn-inline:active {
  transform: scale(0.95);
  transition: transform 0.1s;
}


</style>
