<template>
	<view class="container">
		<!-- 页面标题 -->
		<view class="header">
			<view class="title-container">
				<text class="page-title">库存管理</text>
				<view class="title-underline"></view>
			</view>
		</view>

		<!-- 滚动提示（非 H5 保留） -->
		<!-- #ifndef H5 -->
		<view class="table-tip">
			<text class="tip-text">友情提示：屏幕宽度限制，向右拖动可查看更多信息。</text>
		</view>
		<!-- #endif -->

		<!-- 表格容器 -->
		<view class="inventory-table-container">
			<scroll-view class="inventory-table-detail" scroll-x="true" scroll-y="true">
				<view class="table-content">
					<!-- 表头 -->
			<view class="table-header">
						<view class="header-cell col-idx">序号</view>
						<view class="header-cell col-company">公司名称</view>
						<view class="header-cell col-dept">部门名称</view>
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
							<view class="table-cell col-company">{{ item.company && item.company !== '' ? item.company : '--' }}</view>
							<view class="table-cell col-dept">{{ item.department && item.department !== '' ? item.department : '--' }}</view>
							<view class="table-cell col-warehouse">{{ item.warehouse }}</view>
							<view class="table-cell col-code">{{ item.material_code != null ? item.material_code : (item.code != null ? item.code : '') }}</view>
							<view class="table-cell col-name">{{ item.name }}</view>
							<view class="table-cell col-spec">{{ item.specification }}</view>
							<view class="table-cell col-unit">{{ item.unit }}</view>
							<view class="table-cell col-qty" v-if="!isEditing">{{ item.available_quantity != null ? item.available_quantity : item.quantity }}</view>
							<view class="table-cell col-qty" v-else>
								<input 
									v-model="item.quantity" 
									type="number" 
									class="quantity-input"
									@input="onQuantityChange(index, $event)"
								/>
							</view>
						</view>
					</view>
				</view>
			</scroll-view>
			
			<!-- 维护和保存按钮 -->
			<view class="action-buttons">
				<button class="action-btn maintain-btn" @click="toggleEdit" :disabled="isEditing || isSaving">
					{{ isEditing ? '维护中...' : '维护' }}
				</button>
				<button class="action-btn save-btn" @click="saveChanges" :disabled="isSaving">
					{{ isSaving ? '保存中...' : '保存' }}
				</button>
				<button class="action-btn cancel-btn" @click="cancelEdit" :disabled="!isEditing || isSaving">
					取消
				</button>
				<button class="action-btn import-btn" @click="triggerFileInput" :disabled="isEditing || isSaving">
					导入文件
				</button>
				<button class="action-btn clear-all-btn" @click="clearAllInventoryData" :disabled="isEditing || isSaving">
					清空库存
				</button>
			</view>
      
      <view v-if="companyModal.visible" class="company-modal-overlay" @click="closeCompanyModal">
        <view class="company-modal" @click.stop>
          <view class="modal-title"><text>请选择公司和部门</text></view>
          <view class="modal-body">
            <view style="margin-bottom: 8px;">
              <text>公司：</text>
              <picker :range="companyOptions" :value="companyModal.companyIndex" @change="onCompanyPickerChange">
                <view class="company-input">
                  {{ companyOptions[companyModal.companyIndex] || '请选择公司' }}
                </view>
              </picker>
            </view>
            <view>
              <text>部门：</text>
              <view class="dept-select-row">
                <view
                  v-for="(d, idx) in departmentOptions"
                  :key="d + '_' + idx"
                  :class="['dept-pill', idx === companyModal.deptIndex ? 'dept-pill-active' : '']"
                  @click.stop="selectDeptIndex(idx)"
                >
                  {{ d }}
                </view>
              </view>
            </view>
          </view>
          <view class="modal-actions">
            <button class="modal-btn" @click="confirmCompanyModal">确定</button>
            <button class="modal-btn cancel" @click="closeCompanyModal">取消</button>
          </view>
        </view>
      </view>
			

		</view>

		<!-- 分页组件 -->
		<view class="pagination-container">
			<!-- 每页显示数量选择 -->
			<!-- #ifndef H5 -->
			<view class="page-size-row">
				<view class="page-size-selector">
					<text class="label page-size-item">每页显示：</text>
					<picker :value="pageSize" @change="onPageSizeChange" :range="[5, 10, 20, 50, 100, 200]">
						<view class="picker-text page-size-item">{{ pageSize }} 条</view>
					</picker>
				</view>
			</view>
			<!-- #endif -->
			<!-- 分页按钮 -->
			<view class="pagination-buttons">
				<button 
					class="page-btn pagination-item page-prev" 
					:class="{ disabled: currentPage === 1 }" 
					@click="prevPage"
					:disabled="currentPage === 1">
					上一页
				</button>
				
				<view class="page-numbers pagination-item">
					<button 
						v-for="page in getPageNumbers()" 
						:key="page"
						class="page-number-btn"
						:class="{ active: page === currentPage }"
						@click="goToPage(page)">
						{{ page }}
					</button>
				</view>
				
				<button 
					class="page-btn pagination-item page-next" 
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
				// 编辑状态
				isEditing: false,
				// 原始数据备份
				originalData: [],
				// 保存状态
				isSaving: false,
				// 导入状态
				isImporting: false,
        importCompany: '',
        importDepartment: '',
        companyOptions: [],
        departmentOptions: [],
        companyModal: { visible: false, companyIndex: 0, deptIndex: 0 },
        companyModalResolver: null,
				
				// 分页相关变量
				currentPage: 1,
				pageSize: 10,
				totalItems: 0,
				
				inventoryData: [],
        loading: false,
        error: null
			}
		},
		computed: {
			// 总页数
			totalPages() {
				return Math.ceil(this.totalItems / this.pageSize);
			},
			// 当前页数据(前端分页时直接返回inventoryData)
			paginatedData() {
				return this.inventoryData;
			},
			// 分页信息文字
			paginationInfo() {
				const start = (this.currentPage - 1) * this.pageSize + 1;
				const end = Math.min(this.currentPage * this.pageSize, this.totalItems);
				return (
					'第 ' +
					String(start) +
					'-' +
					String(end) +
					' 条，共 ' +
					String(this.totalItems) +
					' 条'
				);
			},

		},
		onLoad() {
			// #ifdef H5
			this.pageSize = 25
			// #endif
			this.loadInventoryData();
		},
		methods: {
      
      openCompanyModal() {
        const raw = uni.getStorageSync('current_user');
        const u = raw != null ? raw : {};
        const that = this;
        const applyUser = function(user) {
          const cur = user || {};
          const companyList = [];
          const companyStr = cur.company != null ? String(cur.company).trim() : '';
          if (companyStr.length > 0) {
            companyList.push(companyStr);
          }
          if (Array.isArray(that.companyOptions)) {
            that.companyOptions.forEach(c => {
              const s = c != null ? String(c).trim() : '';
              if (s.length > 0 && !companyList.includes(s)) {
                companyList.push(s);
              }
            });
          }
          that.companyOptions = companyList.length > 0 ? companyList : that.companyOptions;
          const baseDepts = Array.isArray(cur.departments) ? cur.departments : [];
          const deptList = baseDepts.filter(d => typeof d === 'string' && d.trim().length > 0);
          const primaryDept = typeof cur.department === 'string' ? cur.department.trim() : '';
          const deptSet = new Set();
          deptList.forEach(d => {
            const s = d != null ? String(d).trim() : '';
            if (s.length > 0) {
              deptSet.add(s);
            }
          });
          if (primaryDept.length > 0) {
            deptSet.add(primaryDept);
          }
          if (deptSet.size === 0 && primaryDept.length > 0) {
            deptSet.add(primaryDept);
          }
          if (deptSet.size === 0) {
            deptSet.add('工程部');
          }
          that.departmentOptions = Array.from(deptSet);
          let companyIndex = 0;
          if (that.importCompany && that.companyOptions && that.companyOptions.length > 0) {
            const idx = that.companyOptions.indexOf(that.importCompany);
            if (idx >= 0) {
              companyIndex = idx;
            }
          }
          let deptIndex = 0;
          if (that.importDepartment && that.departmentOptions && that.departmentOptions.length > 0) {
            const di = that.departmentOptions.indexOf(that.importDepartment);
            if (di >= 0) {
              deptIndex = di;
            }
          }
          that.companyModal.companyIndex = companyIndex;
          that.companyModal.deptIndex = deptIndex;
          that.companyModal.visible = true;
        };
        const username = u && u.username ? String(u.username).trim() : '';
        if (!username) {
          applyUser(u);
          return;
        }
        uniCloud.callFunction({
          name: 'users',
          data: { action: 'detail', data: { username } }
        }).then(res => {
          const rr = res && res.result ? res.result : null;
          if (rr && rr.code === 200 && rr.data) {
            applyUser(rr.data);
          } else {
            applyUser(u);
          }
        }).catch(() => {
          applyUser(u);
        });
      },
      closeCompanyModal() {
        this.companyModal.visible = false;
        const resolve = this.companyModalResolver;
        this.companyModalResolver = null;
        if (resolve) { resolve(false); }
      },
      onCompanyPickerChange(e) {
        let raw = 0;
        if (e != null && e.detail != null) {
          raw = e.detail.value;
        }
        let idx = typeof raw === 'number' ? raw : Number(raw);
        if (idx < 0 || !Array.isArray(this.companyOptions) || idx >= this.companyOptions.length) {
          idx = 0;
        }
        this.companyModal.companyIndex = idx;
      },
      selectDeptIndex(idx) {
        const list = Array.isArray(this.departmentOptions) ? this.departmentOptions : [];
        let i = typeof idx === 'number' ? idx : Number(idx);
        if (isNaN(i) || i < 0 || i >= list.length) {
          i = 0;
        }
        this.companyModal.deptIndex = i;
      },
      confirmCompanyModal() {
        const companies = Array.isArray(this.companyOptions) ? this.companyOptions : [];
        const depts = Array.isArray(this.departmentOptions) ? this.departmentOptions : [];
        let ci = this.companyModal.companyIndex || 0;
        let di = this.companyModal.deptIndex || 0;
        if (ci < 0 || ci >= companies.length) {
          ci = 0;
        }
        if (di < 0 || di >= depts.length) {
          di = 0;
        }
        const company = companies.length > 0 && companies[ci] != null ? String(companies[ci]).trim() : '';
        const dept = depts.length > 0 && depts[di] != null ? String(depts[di]).trim() : '';
        if (!company) {
          uni.showToast({
            title: '请选择公司',
            icon: 'none'
          });
          return;
        }
        this.importCompany = company;
        this.importDepartment = dept;
        this.companyModal.visible = false;
        const resolve = this.companyModalResolver;
        this.companyModalResolver = null;
        if (resolve) { resolve(true); }
      },
      askImportCompanyWithModal() {
        this.openCompanyModal();
        return new Promise((resolve) => { this.companyModalResolver = resolve; });
      },
			// 从云数据库加载库存数据
			async loadInventoryData() {
				this.loading = true;
				this.error = null;
				
				try {
					const result = await uniCloud.callFunction({
						name: 'inventory',
						data: {
							action: 'list',
							page: this.currentPage,
							pageSize: this.pageSize
						}
					});
					
					if (result.result.code === 200) {
						this.inventoryData = result.result.data.list;
						this.totalItems = result.result.data.total;
					} else {
						const msg = result.result.message;
						this.error = msg != null ? msg : '加载数据失败';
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
			
			// 检验数据重复率（优化算法，减少上报）
            calculateDuplicateRate(newData, historyData) {
                if (historyData.length === 0) return 0;
				
				// 如果数据量差异很大，直接认为不重复
				const sizeDiff = Math.abs(newData.length - historyData.length) / Math.max(newData.length, historyData.length);
				if (sizeDiff > 0.3) { // 如果数据量差异超过30%，认为不重复
					return 0;
				}
				
				const newDataMap = new Map();
				newData.forEach((item) => {
					const code = item && item.code != null ? String(item.code) : '';
					const warehouse = item && item.warehouse != null ? String(item.warehouse) : '';
					const key = code + '_' + warehouse;
					newDataMap.set(key, item);
				});
				
				const historyDataMap = new Map();
				historyData.forEach((item) => {
					const code = item && item.code != null ? String(item.code) : '';
					const warehouse = item && item.warehouse != null ? String(item.warehouse) : '';
					const key = code + '_' + warehouse;
					historyDataMap.set(key, item);
				});
				
				let exactMatchCount = 0; // 完全匹配的条数
				let partialMatchCount = 0; // 部分匹配的条数
				for (const [key, newItem] of newDataMap) {
					if (!historyDataMap.has(key)) { continue; }
					const historyItem = historyDataMap.get(key);
					if (historyItem == null) { continue; }
					if (newItem.name === historyItem.name && 
						newItem.specification === historyItem.specification &&
						newItem.unit === historyItem.unit &&
						newItem.quantity === historyItem.quantity) {
						exactMatchCount++;
					} else if (newItem.name === historyItem.name && 
							   newItem.specification === historyItem.specification &&
							   newItem.unit === historyItem.unit) {
						partialMatchCount++;
					}
				}
				
				// 只有完全匹配率超过5%才认为是重复数据
				const exactMatchRate = (exactMatchCount / newData.length) * 100;
				return exactMatchRate;
			},
			

			
			// 合并相同物料编码的数量
			mergeQuantityByCode(existingData, newData) {
				console.log('=== 开始数据合并 ===');
				console.log('当前已有数据条数:', existingData.length);
				console.log('新导入数据条数:', newData.length);

				// 字符处理：不做大小写转换或修复，保持原始字符，仅将 null/undefined 转为空字符串
				function cleanString(str) {
					if (str === null || str === undefined) {
						return '';
					}
					return String(str);
				}
				
				// 打印前几条现有数据的详细信息
				console.log('=== 现有数据样本 ===');
				existingData.slice(0, 3).forEach((item, index) => {
					console.log('现有数据[' + index + ']:', {
						code: item.code,
						warehouse: item.warehouse,
						quantity: item.quantity,
						codeType: typeof item.code,
						warehouseType: typeof item.warehouse,
						quantityType: typeof item.quantity,
						codeLength: item.code ? item.code.length : 0,
						warehouseLength: item.warehouse ? item.warehouse.length : 0
					});
				});
				
				console.log('=== 新导入数据样本 ===');
				newData.slice(0, 3).forEach((item, index) => {
					console.log('新数据[' + index + ']:', {
						code: item.code,
						warehouse: item.warehouse,
						quantity: item.quantity,
						codeType: typeof item.code,
						warehouseType: typeof item.warehouse,
						quantityType: typeof item.quantity,
						codeLength: item.code ? item.code.length : 0,
						warehouseLength: item.warehouse ? item.warehouse.length : 0
					});
				});
				
        const mergedData = JSON.parse(JSON.stringify(existingData));
				
				// 对现有数据进行标准化处理
				mergedData.forEach((item, index) => {
					if (item.warehouse) {
						const originalWarehouse = item.warehouse;
						item.warehouse = cleanString(item.warehouse);
						if (originalWarehouse !== item.warehouse) {
							console.log(
								'修复现有数据[' + index + '] warehouse: "' +
								String(originalWarehouse) + '" -> "' + String(item.warehouse) + '"'
							);
							console.log(
								'   原始字符编码:',
								String(originalWarehouse)
									.split('')
									.map((c) => c.charCodeAt(0))
							);
							console.log(
								'   修复后字符编码:',
								String(item.warehouse)
									.split('')
									.map((c) => c.charCodeAt(0))
							);
						}
					}
					if (item.code) {
						item.code = cleanString(item.code);
					}
				});
				
				const existingMap = new Map();
				
				// 构建现有数据的映射表（使用清理后的数据）
				mergedData.forEach((item, index) => {
					const cleanCode = cleanString(item.code);
					const cleanWarehouse = cleanString(item.warehouse);
					const key = cleanCode + '_' + cleanWarehouse;
					existingMap.set(key, { item, index });
					console.log(
						'映射现有数据: ' + key + ', 数量: ' + String(item.quantity)
					);
					console.log(
						'  原始 warehouse: "' +
						String(item.warehouse) +
						'" (长度: ' +
						(item.warehouse ? item.warehouse.length : 0) +
						')'
					);
					console.log(
						'  规范化后 warehouse: "' +
						String(cleanWarehouse) +
						'" (长度: ' +
						cleanWarehouse.length +
						')'
					);
					console.log(
						'  warehouse 字符编码:',
						item.warehouse
							? String(item.warehouse)
									.split('')
									.map((c) => c.charCodeAt(0))
							: []
					);
				});
				
				console.log('现有数据映射构建完成，键值数量:', existingMap.size);
				console.log('现有数据所有键值:', Array.from(existingMap.keys()));
				
				// 处理新数据
				let addedCount = 0;
				let mergedCount = 0;
				
				newData.forEach(newItem => {
					const originalWarehouse = newItem.warehouse;
					const cleanCode = cleanString(newItem.code);
					const cleanWarehouse = cleanString(newItem.warehouse);
					const key = cleanCode + '_' + cleanWarehouse;
					
					console.log(
						'处理新数据 ' +
						key +
						', 数量: ' +
						String(newItem.quantity) +
						', 类型: ' +
						typeof newItem.quantity
					);
					console.log(
						'  原始 warehouse: "' +
						String(originalWarehouse) +
						'" (长度: ' +
						(originalWarehouse ? originalWarehouse.length : 0) +
						')'
					);
					console.log(
						'  规范化后 warehouse: "' +
						String(cleanWarehouse) +
						'" (长度: ' +
						cleanWarehouse.length +
						')'
					);
					console.log(
						'  warehouse 字符编码:',
						originalWarehouse
							? String(originalWarehouse)
									.split('')
									.map((c) => c.charCodeAt(0))
							: []
					);
					if (originalWarehouse !== cleanWarehouse) {
						console.log(
							'  修复新数据 warehouse: "' +
							String(originalWarehouse) +
							'" -> "' +
							String(cleanWarehouse) +
							'"'
						);
						console.log(
							'     修复后字符编码:',
							String(cleanWarehouse)
								.split('')
								.map((c) => c.charCodeAt(0))
						);
					}
					console.log('  生成的 key: "' + key + '"');
					
					const entry = existingMap.get(key);
					if (entry && entry.item) {
						const oldQuantityNumber = Number(entry.item.quantity);
						const oldQuantity = isNaN(oldQuantityNumber) ? 0 : oldQuantityNumber;
						const newQuantityNumber = Number(newItem.quantity);
						const newQuantity = isNaN(newQuantityNumber) ? 0 : newQuantityNumber;
						const totalQuantity = oldQuantity + newQuantity;
						console.log(
							'合并相同项目 ' +
							key +
							': 原数量 ' +
							String(oldQuantity) +
							', 新数量 ' +
							String(newQuantity) +
							', 合并后数量 ' +
							String(totalQuantity)
						);
						entry.item.quantity = totalQuantity;
						mergedCount++;
					} else {
						const newItemCopy = JSON.parse(JSON.stringify(newItem));
						newItemCopy.code = cleanCode;
						newItemCopy.warehouse = cleanWarehouse;
						const quantityNumber = Number(newItem.quantity);
						newItemCopy.quantity = isNaN(quantityNumber) ? 0 : quantityNumber;
						console.log(
							'添加新项目 ' +
							key +
							', 数量: ' +
							String(newItemCopy.quantity)
						);
						console.log(
							'未找到匹配的原因 - 现有键值',
							Array.from(existingMap.keys()).filter(
								(k) => k.includes(cleanCode) || k.includes(cleanWarehouse)
							)
						);
						mergedData.push(newItemCopy);
						addedCount++;
					}
				});
				
				console.log(
					'合并完成: 合并了' +
					String(mergedCount) +
					'条, 新增了' +
					String(addedCount) +
					'条, 最终数据条数: ' +
					String(mergedData.length)
				);
				console.log('=== 数据合并结束 ===');
				
				return mergedData;
			},
			




			// 清空所有库存数据
			clearAllInventoryData() {
				uni.showModal({
					title: '确认清空',
					content: '确定要清空所有库存数据吗？此操作不可恢复，建议先导出备份。',
					showCancel: true,
					cancelText: '取消',
					confirmText: '确认清空',
					confirmColor: '#ff4444',
					success: (res) => {
						if (!res.confirm) return;
						uni.showLoading({ title: '正在清空数据...' });
						uniCloud.callFunction({
							name: 'inventory',
							data: { action: 'clearAll' }
						}).then((result) => {
							if (result.result.code === 200) {
								this.inventoryData = [];
								this.totalItems = 0;
								this.currentPage = 1;
								uni.showToast({ title: '库存数据已清空', icon: 'success' });
							} else {
								const msg = result.result.message;
								throw new Error(msg != null ? msg : '清空失败');
							}
						}).catch((error) => {
							console.error('清空库存数据失败:', error);
							uni.showToast({ title: '清空失败: ' + (error.message || '未知错误'), icon: 'error' });
						}).finally(() => {
							uni.hideLoading();
						});
					}
				});
			},

			
			// 保存库存数据到云数据库
			async saveInventoryData() {
				try {
					const curRaw = uni.getStorageSync('current_user');
					let cur = {};
					if (curRaw != null) { cur = curRaw; }
					
					let company = this.importCompany && this.importCompany.length > 0
						? this.importCompany
						: (cur.company != null ? String(cur.company) : '');
          let dept = '';
          if (typeof cur.department === 'string' && cur.department.trim().length > 0) {
            dept = cur.department.trim();
          }
          if (this.importDepartment && this.importDepartment.length > 0) {
            dept = this.importDepartment;
          }
					
					const updateItems = [];
					const insertItems = [];
					
					this.inventoryData.forEach(item => {
						const quantity = Number(item.quantity);
						const baseData = {
							quantity: !isNaN(quantity) ? quantity : 0,
							warehouse: item.warehouse,
							material_code: item.code != null ? item.code : item.material_code,
							location: item.location != null ? item.location : 'A区01',
							available_quantity: !isNaN(quantity) ? quantity : 0,
							status: 'normal',
							company: company,
							update_time: Date.now()
						};
						
						if (item._id) {
							const updateData = {
								...baseData
							};
							updateItems.push({
								_id: item._id,
								...updateData
							});
						} else {
							const insertData = {
								...baseData,
								department: dept
							};
							insertItems.push(insertData);
						}
					});
					
					let result;
					
					if (insertItems.length > 0 && updateItems.length > 0) {
						result = await uniCloud.callFunction({
							name: 'inventory',
							data: {
								action: 'batchSave',
								insertItems: insertItems,
								updateItems: updateItems,
								company: company,
                department: dept
							}
						});
					} else if (insertItems.length > 0) {
						result = await uniCloud.callFunction({
							name: 'inventory',
							data: {
								action: 'batchInsert',
								items: insertItems,
								company: company,
                department: dept
							}
						});
					} else if (updateItems.length > 0) {
						result = await uniCloud.callFunction({
							name: 'inventory',
							data: {
								action: 'batchUpdate',
								items: updateItems,
								company: company,
                department: dept
							}
						});
					} else {
						return true;
					}
					
					if (result.result.code === 200) {
						return true;
					} else {
						console.error('保存失败:', result.result.message);
						return false;
					}
				} catch (error) {
					console.error('保存库存数据失败:', error);
					uni.showToast({
						title: '数据保存失败',
						icon: 'error'
					});
					return false;
				}
			},
			
			// 切换编辑状态
			toggleEdit() {
				this.isEditing = true;
				this.originalData = JSON.parse(JSON.stringify(this.inventoryData));
			},


			
			// 保存修改
			async saveChanges() {
				if (this.isSaving) return; // 防止重复点击
				
				this.isSaving = true;
				
				try {
					// 显示保存中的提示
					uni.showLoading({
						title: '正在保存到云端...',
						mask: true
					});
					
					const success = await this.saveInventoryData();
					
					if (success) {
						this.isEditing = false;
						this.originalData = []; // 清除原始数据
						
						uni.hideLoading();
						uni.showToast({
							title: '数据已成功保存到云端',
							icon: 'success',
							duration: 2000
						});
						
						// 重新加载数据以确保数据同步						await this.loadInventoryData();
					} else {
						throw new Error('保存失败');
					}
				} catch (error) {
					console.error('保存失败:', error);
					
					uni.hideLoading();
					
					// 保存失败时的处理
					if (this.originalData && this.originalData.length > 0) {
						// 如果有原始数据备份，恢复原始数据
						this.inventoryData = JSON.parse(JSON.stringify(this.originalData));
					}
					
					uni.showModal({
						title: '保存失败',
						content: '数据保存到云端失败。请检查网络连接后重试。',
						showCancel: false,
						confirmText: '确定'
					});
				} finally {
					this.isSaving = false;
				}
			},
			
			// 取消编辑，恢复原始数据
			cancelEdit() {
				console.log('取消编辑被调用');
				console.log('当前编辑状态', this.isEditing);
				console.log('原始数据长度:', this.originalData.length);
				
				if (this.isEditing) {
					if (this.originalData.length > 0) {
						// 恢复原始数据
						this.inventoryData = JSON.parse(JSON.stringify(this.originalData));
						console.log('数据已恢复为原始状态');
					}
					
					// 退出编辑状态
					this.isEditing = false;
					this.originalData = [];
					
					uni.showToast({
						title: '已取消编辑',
						icon: 'none'
					});
				} else {
					uni.showToast({
						title: '当前不在编辑状态',
						icon: 'none'
					});
				}
			},
			
			// 鏁伴噺杈撳叆鍙樺寲澶勭悊
			onQuantityChange(index, event) {
				const parsedValue = parseInt(event.detail.value);
				const value = isNaN(parsedValue) ? 0 : parsedValue;
				this.inventoryData[index].quantity = value;
			},
			
			// 涓婁竴椤?
			prevPage() {
				if (this.currentPage > 1) {
					this.currentPage--;
					this.loadInventoryData();
				}
			},
			// 涓嬩竴椤?
			nextPage() {
				if (this.currentPage < this.totalPages) {
					this.currentPage++;
					this.loadInventoryData();
				}
			},
			// 璺宠浆鍒版寚瀹氶〉
			goToPage(page) {
				if (page >= 1 && page <= this.totalPages) {
					this.currentPage = page;
					this.loadInventoryData();
				}
			},
			// 鏀瑰彉姣忛〉鏄剧ず鏁伴噺
			changePageSize(size) {
				this.pageSize = size;
				this.currentPage = 1; // 重置到第一页
				this.loadInventoryData();
			},
			// 姣忛〉鏄剧ず鏁伴噺閫夋嫨鍣ㄤ簨浠?
			onPageSizeChange(e) {
        const sizes = [5, 10, 20, 50, 100, 200];
        let raw = 0;
        if (e != null) {
          const d = e.detail;
          if (d != null) {
            const v = d.value;
            if (v != null) {
              raw = v;
            }
          }
        }
        let idx = 0;
        if (typeof raw === 'number') {
          idx = raw;
        } else if (typeof raw === 'string') {
          const parsed = parseInt(raw, 10);
          idx = isNaN(parsed) ? 0 : parsed;
        }
        if (idx < 0 || idx >= sizes.length) {
          idx = 0;
        }
        this.changePageSize(sizes[idx]);
      },
			getPageNumbers() {
				const pages = [];
				const total = this.totalPages;
				const current = this.currentPage;

				// 总页数不超过 4，全部显示
				if (total <= 4) {
					for (let i = 1; i <= total; i++) {
						pages.push(i);
					}
					return pages;
				}

				// 当前页在前两页：1, 2, '...', total
				if (current <= 2) {
					pages.push(1);
					pages.push(2);
					pages.push('...');
					pages.push(total);
					return pages;
				}

				// 当前页在最后两页：1, '...', total-1, total
				if (current >= total - 1) {
					pages.push(1);
					pages.push('...');
					pages.push(total - 1);
					pages.push(total);
					return pages;
				}

				// 中间位置：1, '...', current, '...', total
				pages.push(1);
				pages.push('...');
				pages.push(current);
				pages.push('...');
				pages.push(total);

				return pages;
			},
			
			// CSV瀵煎叆鐩稿叧鏂规硶
			// 瑙﹀彂鏂囦欢閫夋嫨 - 浣跨敤uni-app鍘熺敓API
			triggerFileInput() {
				const that = this;
				
				// 首先尝试使用 uni.chooseFile (较新的API)
				if (uni.chooseFile) {
					uni.chooseFile({
						count: 1,
						type: 'all',
						success: function(res) {
							console.log('选择文件成功:', res);
							if (res.tempFiles && res.tempFiles.length > 0) {
								const f = res.tempFiles[0];
								const lowerName = f && f.name ? f.name.toLowerCase() : '';
								if (lowerName.endsWith('.csv') || lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
									that.handleUniFileSelect(f);
								} else {
									uni.showToast({ title: '仅支持 Excel(.xlsx, .xls) 或 CSV(.csv) 文件', icon: 'none' });
								}
							}
						},
						fail: function(err) {
							console.log('chooseFile 失败，尝试 chooseMessageFile:', err);
							that.tryChooseMessageFile();
						}
					});
				} else {
					// 澶囩敤鏂规锛氫娇鐢?chooseMessageFile
					this.tryChooseMessageFile();
				}
			},
			
			// 澶囩敤鏂囦欢閫夋嫨鏂规硶
			tryChooseMessageFile() {
				const that = this;
				if (uni && typeof uni.chooseMessageFile === 'function') {
					uni.chooseMessageFile({
						count: 1,
						type: 'file',
						success: function(res) {
							console.log('选择消息文件成功:', res);
							if (res.tempFiles && res.tempFiles.length > 0) {
								const file = res.tempFiles[0];
								const lowerName = file && file.name ? file.name.toLowerCase() : '';
								if (lowerName.endsWith('.csv') || lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
									that.handleUniFileSelect(file);
								} else {
									uni.showToast({
										title: '仅支持 Excel(.xlsx, .xls) 或 CSV(.csv) 文件',
										icon: 'none'
									});
								}
							}
						},
						fail: function(err) {
							console.error('文件选择失败:', err);
							uni.showToast({
								title: '文件选择失败，请重试',
								icon: 'none'
							});
						}
					});
				}
			},
			
			// 澶勭悊uni-app閫夋嫨鐨勬枃浠?
			async handleUniFileSelect(file) {
				console.log('处理选择的文件', file);
				
				if (!file || !file.name) {
					uni.showToast({
						title: '请选择文件',
						icon: 'none'
					});
					return;
				}
				
				const lowerName = file.name.toLowerCase();
				const isCsv = lowerName.endsWith('.csv');
				const isExcel = lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls');
				
				if (!isCsv && !isExcel) {
					uni.showToast({
						title: '仅支持 Excel(.xlsx, .xls) 或 CSV(.csv) 文件',
						icon: 'none'
					});
					return;
				}
				
				this.isImporting = true;
				
				try {
					uni.showLoading({
						title: '正在解析文件...',
						mask: true
					});
					
					let importData = [];
					if (isCsv) {
						importData = await this.parseCSVFile(file);
					} else {
						importData = await this.parseInventoryExcelWithCloud(file);
					}
					await this.importCSVData(importData);
					
				} catch (error) {
					console.error('文件处理错误:', error);
					uni.showModal({
						title: '导入失败',
						content: ((error && error.message) ? error.message : '文件处理失败'),
						showCancel: false
					});
				} finally {
					this.isImporting = false;
					uni.hideLoading();
				}
			},
			
			// 澶勭悊CSV鏂囦欢锛堝弬鑰僣ategory椤甸潰瀹炵幇锛?
			async processCSVFile(file) {
				console.log('开始处理 CSV 文件:', file.name);
				
				const filePath = file && file.path ? String(file.path) : '';
				if (typeof window !== 'undefined' && filePath.indexOf('blob:') === 0) {
					await this.parseCSVData(filePath);
					return;
				}
				
				if (typeof FileReader !== 'undefined') {
					const realFile = file && file.file ? file.file : file;
					await this.readCSVWithWebAPI(realFile);
				} else if (uni.getFileSystemManager) {
					await this.readCSVWithUniAPI(file);
				} else {
					throw new Error('当前环境不支持文件读取');
				}
			},
			
			// 浣跨敤Web API璇诲彇CSV鏂囦欢
			async readCSVWithWebAPI(file) {
				return new Promise((resolve, reject) => {
					const fileReader = new FileReader();
					
					fileReader.onload = async (e) => {
						try {
							const arrayBuffer = e.target.result;
							const uint8Array = new Uint8Array(arrayBuffer);
							
				// 妫€娴嬬紪鐮佸苟瑙ｆ瀽CSV
							const csvData = await this.parseCSVFromArrayBuffer(uint8Array);
							
							// 导入数据
							await this.importCSVData(csvData);
							uni.hideLoading();
							resolve();
						} catch (error) {
							console.error('CSV 文件解析错误:', error);
							uni.hideLoading();
							reject(error);
						}
					};
					
					fileReader.onerror = () => {
						uni.hideLoading();
						reject(new Error('文件读取失败'));
					};
					
					// 璇诲彇涓篈rrayBuffer浠ユ敮鎸佺紪鐮佹娴?					fileReader.readAsArrayBuffer(file);
				});
			},
			
			// 浣跨敤uni-app API璇诲彇CSV鏂囦欢
			async readCSVWithUniAPI(file) {
				try {
					const fs = uni.getFileSystemManager();
					
					// 尝试使用多种编码读取
					const encodings = ['utf8', 'ascii'];
					let csvContent = null;
					let lastError = null;
					
					for (const encoding of encodings) {
						try {
							csvContent = fs.readFileSync(file.path, encoding);
							if (this.isValidCSVContent(csvContent)) {
								console.log(
									'成功使用编码 ' + encoding + ' 读取文件'
								);
								break;
							}
						} catch (e) {
							lastError = e;
							continue;
						}
					}
					
					if (csvContent == null || csvContent.length === 0) {
						if (lastError != null) {
							throw lastError;
						}
						throw new Error('无法读取文件内容');
					}
					
					// 解析 CSV 数据
					const csvData = await this.parseCSVContent(csvContent);
					
					// 导入数据
					await this.importCSVData(csvData);
					uni.hideLoading();
					
				} catch (error) {
					console.error('uni-app 文件读取错误:', error);
					uni.hideLoading();
					throw error;
				}
			},
			
			// 从 ArrayBuffer 解析 CSV
			async parseCSVFromArrayBuffer(uint8Array) {
				// 检测编码
				const encoding = this.detectFileEncoding(uint8Array);
				console.log('检测到的编码:', encoding);
				
				let content;
				try {
					switch (encoding) {
						case 'utf-8-bom':
							content = new TextDecoder('utf-8').decode(uint8Array.slice(3)); // 跳过 BOM
							break;
						case 'utf-8':
							content = new TextDecoder('utf-8').decode(uint8Array);
							break;
						case 'gbk':
							try {
								content = this.decodeGBK(uint8Array);
							} catch (e) {
								content = new TextDecoder('utf-8').decode(uint8Array);
							}
							break;
						default:
							content = new TextDecoder('utf-8').decode(uint8Array);
							break;
					}
				} catch (error) {
					console.error('编码解析失败:', error);
					// 最后回退使用 UTF-8
					content = new TextDecoder('utf-8').decode(uint8Array);
				}
				
				console.log('CSV 文件内容预览:', content.substring(0, 200));
				
				return this.parseCSVContent(content);
			},
			
			// 检测文件编码
			detectFileEncoding(uint8Array) {
				// 检测 UTF-8 BOM
				if (uint8Array.length >= 3 && uint8Array[0] === 0xEF && uint8Array[1] === 0xBB && uint8Array[2] === 0xBF) {
					return 'utf-8-bom';
				}
				
				// 检测 UTF-16 BOM
				if (uint8Array.length >= 2) {
					if ((uint8Array[0] === 0xFF && uint8Array[1] === 0xFE) || (uint8Array[0] === 0xFE && uint8Array[1] === 0xFF)) {
						return 'utf-16';
					}
				}
				
				// 检测是否包含高位字节
				let hasHighBytes = false;
				for (let i = 0; i < Math.min(uint8Array.length, 1000); i++) {
					if (uint8Array[i] > 127) {
						hasHighBytes = true;
						break;
					}
				}
				
				if (!hasHighBytes) {
					return 'ascii';
				}
				
				// 先尝试 UTF-8 解码并检查是否包含大量替换字符
				try {
					const decoded = new TextDecoder('utf-8').decode(uint8Array);
					const invalidChars = decoded.match(/\uFFFD/g);
					const invalidRatio = invalidChars ? invalidChars.length / decoded.length : 0;
					if (invalidRatio < 0.1) {
						return 'utf-8';
					}
				} catch (e) {}
				return 'gbk';
			},
			
			// 解析 CSV 内容
			async parseCSVContent(csvText) {
				try {
					// 按行拆分
					const lines = csvText.split(/\r?\n/).filter(line => line.trim());
					
					if (lines.length < 2) {
						throw new Error('CSV 文件至少需要包含表头和一行数据');
					}
					
					// 解析表头
					const headers = this.parseCSVLine(lines[0]);
					console.log('解析到的表头:', headers);
					
					// 校验表头
					const expectedHeaders = ['序号', '仓库名称', '物料编码', '物料名称', '规格型号', '单位', '数量'];
					if (headers.length !== expectedHeaders.length) {
						throw new Error(
							'CSV表头格式不正确。\n' +
							'期望表头: ' +
							expectedHeaders.join(', ') +
							'\n实际表头: ' +
							headers.join(', ') +
							'\n\n请确认 CSV 文件的表头与模板完全一致。'
						);
					}
					
					const data = [];
					for (let i = 1; i < lines.length; i++) {
						const values = this.parseCSVLine(lines[i]);
						if (values.length > 0 && values.some(cell => cell.trim())) {
							const q = parseInt(values[6]);
							const quantity = isNaN(q) ? 0 : q;
							const item = {
								id: 'import_' + Date.now() + '_' + i,
								warehouse: values[1] ? values[1].trim() : '',
								code: values[2] ? values[2].trim() : '',
								name: values[3] ? values[3].trim() : '',
								specification: values[4] ? values[4].trim() : '',
								unit: values[5] ? values[5].trim() : '',
								quantity: quantity
							};
							data.push(item);
						}
					}
					
					console.log(
						'CSV解析完成，数据行数: ' + String(data.length)
					);
					return data;
					
				} catch (error) {
					console.error('CSV 内容解析失败:', error);
					throw error;
				}
			},
			
			// 检查 CSV 内容是否有效
			isValidCSVContent(content) {
				if (content == null || typeof content !== 'string' || content.length === 0) {
					return false;
				}
				
				// 检查是否包含基本的 CSV 结构
				const lines = content.split('\n');
				if (lines.length < 1) {
					return false;
				}
				
				// 检查第一行是否包含分隔符（CSV 特征）
				const firstLine = lines[0].trim();
				return firstLine.includes(',') || firstLine.includes(';');
			},
			
			// 读取文件内容 - 支持多种编码（小程序等不支持 FileReader 的环境）
			readFileContent(filePath) {
				return new Promise(async (resolve, reject) => {
					try {
						if (uni && typeof uni.getFileSystemManager === 'function') {
							const fs = uni.getFileSystemManager();
							
							const encodings = ['utf8', 'ascii', 'base64'];
							let lastError = null;
							
							for (const encoding of encodings) {
								try {
									const result = await new Promise((res, rej) => {
										fs.readFile({
											filePath: filePath,
											encoding: encoding,
											success: (fileRes) => {
												res(fileRes.data);
											},
											fail: rej
										});
									});
									
									if (this.isValidText(result)) {
										resolve(result);
										return;
									}
								} catch (error) {
									lastError = error;
									continue;
								}
							}
							
							if (lastError != null) {
								reject(lastError);
							} else {
								reject(new Error('无法通过任意编码读取文件内容'));
							}
						} else {
							reject(new Error('当前环境不支持文件系统访问'));
						}
					} catch (error) {
						reject(error);
					}
				});
			},
			
			// 妫€鏌ユ枃鏈槸鍚︽湁鏁堬紙涓嶅寘鍚贡鐮侊級
			isValidText(text) {
				if (text == null || typeof text !== 'string' || text.length === 0) {
					return false;
				}
				
				// 妫€鏌ユ槸鍚﹀寘鍚ぇ閲忎贡鐮佸瓧绗?				const invalidChars = text.match(/[锟斤拷]/g);
				const invalidRatio = invalidChars ? invalidChars.length / text.length : 0;
				
				// 濡傛灉涔辩爜瀛楃瓒呰繃10%锛岃涓虹紪鐮佷笉姝ｇ‘
				if (invalidRatio > 0.1) {
					return false;
				}
				
				// 妫€鏌ユ槸鍚﹀寘鍚熀鏈殑CSV缁撴瀯
				const lines = text.split('\n');
				if (lines.length < 1) {
					return false;
				}
				
				// 妫€鏌ョ涓€琛屾槸鍚﹀寘鍚€楀彿锛圕SV鐗瑰緛锛?
				const firstLine = lines[0].trim();
				return firstLine.includes(',') || firstLine.includes('，');
			},
			
			// 澶勭悊鏂囦欢閫夋嫨 (淇濈暀鍘熸柟娉曚綔涓哄鐢?
			async handleFileSelect(event) {
				const file = event.target.files[0];
				if (!file) {
					return;
				}

				const lowerName = file.name ? file.name.toLowerCase() : '';
				const isCsv = lowerName.endsWith('.csv');
				const isExcel = lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls');
				
				if (!isCsv && !isExcel) {
					uni.showToast({
						title: '仅支持 Excel(.xlsx, .xls) 或 CSV(.csv) 文件',
						icon: 'none'
					});
					return;
				}

				this.isImporting = true;

				try {
					uni.showLoading({
						title: '正在解析文件...',
						mask: true
					});

					let importData = [];
					if (isCsv) {
						importData = await this.parseCSVFile(file);
					} else {
						importData = await this.parseInventoryExcelWithCloud(file);
					}
					await this.importCSVData(importData);
				} catch (error) {
					console.error('文件导入失败:', error);
					uni.showModal({
						title: '导入失败',
						content: (error && error.message) ? error.message : '文件解析失败，请检查文件格式',
						showCancel: false
					});
				} finally {
					this.isImporting = false;
					uni.hideLoading();
					event.target.value = '';
				}
			},
			
			// 解析CSV数据 (支持uni-app)
			async parseCSVData(csvContent) {
				try {
					// 濡傛灉鏄枃浠惰矾寰勶紝闇€瑕佽鍙栧唴瀹?
					let csvText = csvContent;
					if (typeof csvContent === 'string' && csvContent.startsWith('blob:')) {
						// H5鐜涓嬬殑blob URL锛岄渶瑕佺壒娈婂鐞?
						csvText = await this.readBlobWithEncodings(csvContent);
					}
					
					const lines = csvText.split('\n').filter(line => line.trim());
					
					if (lines.length < 2) {
						throw new Error('CSV 文件至少需要包含表头和一行数据');
					}
					
					// 解析表头
					const headers = this.parseCSVLine(lines[0]);
					
					// 校验表头格式
					const expectedHeaders = ['序号', '仓库名称', '物料编码', '物料名称', '规格型号', '单位', '数量'];
					const isValidHeader = this.validateHeaders(headers, expectedHeaders);
					
					if (!isValidHeader) {
						throw new Error(
							'CSV表头格式不正确。\n' +
							'期望表头: ' +
							expectedHeaders.join(', ') +
							'\n实际表头: ' +
							headers.join(', ') +
							'\n\n请确认 CSV 文件的表头与模板完全一致。'
						);
					}
					
					// 解析数据行
					const data = [];
					for (let i = 1; i < lines.length; i++) {
						const values = this.parseCSVLine(lines[i]);
						if (values.length === headers.length) {
							const rowData = this.mapCSVRowToInventoryItem(headers, values, i);
							if (rowData) {
								data.push(rowData);
							}
						}
					}
					
					// 导入数据
					await this.importCSVData(data);
					
				} catch (error) {
					console.error('CSV瑙ｆ瀽閿欒:', error);
					uni.hideLoading();
					throw error;
				}
			},
			
			// 璇诲彇blob鍐呭 (H5鐜)
			readBlobContent(blobUrl) {
				return new Promise((resolve, reject) => {
					fetch(blobUrl)
						.then(response => response.text())
						.then(text => resolve(text))
						.catch(reject);
				});
			},
			
			// H5鐜涓嬪皾璇曞绉嶇紪鐮佽鍙朾lob
			async readBlobWithEncodings(blobUrl) {
				const response = await fetch(blobUrl);
				const blob = await response.blob();
				
				// 灏濊瘯鐨勭紪鐮佸垪琛?				const encodings = ['UTF-8', 'GBK', 'GB2312', 'UTF-16', 'ISO-8859-1'];
				
				for (const encoding of encodings) {
					try {
						const text = await new Promise((resolve, reject) => {
							const reader = new FileReader();
							reader.onload = (e) => resolve(e.target.result);
							reader.onerror = reject;
							reader.readAsText(blob, encoding);
						});
						
						// 检查文本是否有效
						if (this.isValidText(text)) {
							console.log(
								'H5 环境成功使用编码 ' + encoding + ' 读取文件'
							);
							return text;
						}
					} catch (error) {
						console.log(
							'H5 环境使用编码 ' + encoding + ' 读取失败:',
							error
						);
						continue;
					}
				}
				
				// 濡傛灉鎵€鏈夌紪鐮侀兘澶辫触锛屽皾璇曚娇鐢ˋrrayBuffer璇诲彇骞舵墜鍔ㄨ浆鎹?
				try {
					const arrayBuffer = await blob.arrayBuffer();
					const uint8Array = new Uint8Array(arrayBuffer);
					
					// 尝试检测编码
					const text = this.detectAndDecodeText(uint8Array);
					if (this.isValidText(text)) {
						console.log('H5 环境使用自动编码检测成功读取文件');
						return text;
					}
				} catch (error) {
					console.error('H5 环境自动检测编码失败', error);
				}
				
				throw new Error('无法以任意编码正确读取 CSV 文件，请检查文件编码格式');
			},
			
			// 妫€娴嬪苟瑙ｇ爜鏂囨湰
			detectAndDecodeText(uint8Array) {
				// 简单的编码检查				const bytes = Array.from(uint8Array.slice(0, 100)); // 妫€鏌ュ墠100瀛楄妭
				
				// 妫€娴婾TF-8 BOM
				if (bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF) {
					// UTF-8 with BOM
					const decoder = new TextDecoder('utf-8');
					return decoder.decode(uint8Array.slice(3));
				}
				
				// 妫€娴婾TF-16 BOM
				if ((bytes[0] === 0xFF && bytes[1] === 0xFE) || (bytes[0] === 0xFE && bytes[1] === 0xFF)) {
					const decoder = new TextDecoder();
					return decoder.decode(uint8Array);
				}
				
				// 尝试GBK解码（中文常用编码）
				try {
					// 绠€鍗曠殑GBK妫€娴嬶細鏌ユ壘涓枃瀛楃鑼冨洿
					let hasChineseBytes = false;
					for (let i = 0; i < bytes.length - 1; i++) {
						if (bytes[i] >= 0xA1 && bytes[i] <= 0xFE && bytes[i + 1] >= 0xA1 && bytes[i + 1] <= 0xFE) {
							hasChineseBytes = true;
							break;
						}
					}
					
					if (hasChineseBytes) {
						// 浣跨敤GBK瑙ｇ爜锛堝鏋滄祻瑙堝櫒鏀寔锛?
						try {
							return this.decodeGBK(uint8Array);
						} catch (e) {
							// 娴忚鍣ㄤ笉鏀寔GBK锛屽皾璇曞叾浠栨柟娉?
							console.log('浏览器不支持 GBK 编码');
						}
					}
				} catch (error) {
					console.log('GBK妫€娴嬪け璐?', error);
				}
				
				// 榛樿浣跨敤UTF-8
				const decoder = new TextDecoder('utf-8');
				return decoder.decode(uint8Array);
			},
			
			decodeGBK(uint8Array) {
				try {
					if (typeof TextDecoder !== 'undefined') {
						try {
							return new TextDecoder('gb18030').decode(uint8Array);
						} catch (e1) {
							return new TextDecoder('gbk').decode(uint8Array);
						}
					}
				} catch (e) {}
				
				let result = '';
				for (let i = 0; i < uint8Array.length; i++) {
					const b1 = uint8Array[i];
					if (b1 < 128) {
						result += String.fromCharCode(b1);
						continue;
					}
					if (i + 1 < uint8Array.length) {
						const b2 = uint8Array[i + 1];
						const code = (b1 << 8) | b2;
						if ((code >= 0xB0A1 && code <= 0xF7FE) || (code >= 0x8140 && code <= 0xFEFE)) {
							result += '□';
							i++;
						} else {
							result += '□';
						}
					} else {
						result += '□';
					}
				}
				return result;
			},
			
			// 瑙ｆ瀽CSV鏂囦欢 (淇濈暀鍘熸柟娉曚綔涓哄鐢?
			parseCSVFile(file) {
				return new Promise((resolve, reject) => {
					const reader = new FileReader();
					
					reader.onload = async (e) => {
						try {
							const arrayBuffer = e.target.result;
							const uint8Array = new Uint8Array(arrayBuffer);
							const csvData = await this.parseCSVFromArrayBuffer(uint8Array);
							resolve(csvData);
						} catch (error) {
							reject(error);
						}
					};
					
					reader.onerror = () => {
						reject(new Error('文件读取失败'));
					};
					
					reader.readAsArrayBuffer(file);
				});
			},
			
			parseInventoryExcelFromFile(file) {
				return this.parseInventoryExcelWithCloud(file);
			},
			
			async parseInventoryExcelWithCloud(file) {
				const realFile = file && file.file ? file.file : file;
				const arrayBuffer = await new Promise((resolve, reject) => {
					const reader = new FileReader();
					reader.onload = (e) => resolve(e.target.result);
					reader.onerror = () => reject(new Error('文件读取失败'));
					reader.readAsArrayBuffer(realFile);
				});
				const uint8Array = new Uint8Array(arrayBuffer);
				const base64 = this.arrayBufferToBase64(uint8Array);
				const res = await uniCloud.callFunction({
					name: 'inventory',
					data: {
						action: 'parseInventoryExcel',
						fileBase64: base64,
						filename: file && file.name ? file.name : ''
					}
				});
				if (!res || !res.result) {
					throw new Error('云函数返回结果为空');
				}
				const result = res.result;
				if (result.code !== 200) {
					throw new Error(result.message || '云函数解析Excel失败');
				}
				const items = (result.data && Array.isArray(result.data.items)) ? result.data.items : [];
				const headers = ['序号', '仓库名称', '物料编码', '物料名称', '规格型号', '单位', '数量'];
				const mapped = [];
				for (let i = 0; i < items.length; i++) {
					const it = items[i] || {};
					const values = [
						String(i + 1),
						it.warehouse != null ? String(it.warehouse) : '',
						it.code != null ? String(it.code) : '',
						it.name != null ? String(it.name) : '',
						it.specification != null ? String(it.specification) : '',
						it.unit != null ? String(it.unit) : '',
						String(it.quantity != null ? it.quantity : '')
					];
					const item = this.mapCSVRowToInventoryItem(headers, values, i + 1);
					if (item) {
						mapped.push(item);
					}
				}
				return mapped;
			},
			
			arrayBufferToBase64(uint8Array) {
				let binary = '';
				for (let i = 0; i < uint8Array.length; i++) {
					binary += String.fromCharCode(uint8Array[i]);
				}
				return btoa(binary);
			},
			
			// 鍘熷CSV瑙ｆ瀽閫昏緫 (宸茬Щ鍔ㄥ埌parseCSVData涓?
			parseCSVFileOld(file) {
				return new Promise((resolve, reject) => {
					const reader = new FileReader();
					
					reader.onload = (e) => {
						try {
							const csvText = e.target.result;
							const lines = csvText.split('\n').filter(line => line.trim());
							
							if (lines.length < 2) {
								reject(new Error('CSV 文件至少需要包含表头和一行数据'));
								return;
							}
							
							// 解析表头
							const headers = this.parseCSVLine(lines[0]);
							
							// 校验表头格式
							const expectedHeaders = ['序号', '仓库名称', '物料编码', '物料名称', '规格型号', '单位', '数量'];
							const isValidHeader = this.validateHeaders(headers, expectedHeaders);
							
							if (!isValidHeader) {
								reject(
									new Error(
										'CSV表头格式不正确。\n' +
										'期望表头: ' +
										expectedHeaders.join(', ') +
										'\n实际表头: ' +
										headers.join(', ') +
										'\n\n请确认 CSV 文件的表头与模板完全一致。'
									)
								);
								return;
							}
							
							const data = [];
							for (let i = 1; i < lines.length; i++) {
								const values = this.parseCSVLine(lines[i]);
								if (values.length === headers.length) {
									const rowData = this.mapCSVRowToInventoryItem(headers, values, i);
									if (rowData) {
										data.push(rowData);
									}
								}
							}
							
							// 检查重复的物料编码
							this.checkDuplicateCodes(data);
							
							resolve(data);
						} catch (error) {
							reject(error);
						}
					};
					
					reader.onerror = () => {
						reject(new Error('文件读取失败'));
					};
					
					reader.readAsText(file, 'UTF-8');
				});
			},
			
			// 解析CSV行（处理逗号分隔和引号包围的值）
			parseCSVLine(line) {
				const result = [];
				let current = '';
				let inQuotes = false;
				
				for (let i = 0; i < line.length; i++) {
					const char = line[i];
					
					if (char === '"') {
						inQuotes = !inQuotes;
					} else if (char === ',' && !inQuotes) {
						result.push(current.trim());
						current = '';
					} else {
						current += char;
					}
				}
				
				result.push(current.trim());
				return result;
			},
			
			// 楠岃瘉琛ㄥご
			validateHeaders(actualHeaders, expectedHeaders) {
				if (actualHeaders.length !== expectedHeaders.length) {
					return false;
				}
				
				for (let i = 0; i < expectedHeaders.length; i++) {
					if (actualHeaders[i].trim() !== expectedHeaders[i]) {
						return false;
					}
				}
				
				return true;
			},
			
			// 确认物料类别
			async validateMaterialCategory(csvData) {
				const errors = [];
				const errorDetails = [];
				let timeoutId = null;

				// 瑙勮寖鍖栨瘮杈冿細鍘荤┖鏍笺€佸叏瑙掕浆鍗婅銆佺粺涓€澶у皬鍐欍€佸父瑙佺鍙风粺涓€
				const normalize = (s) => {
					if (s == null || String(s).length === 0) return '';
					const toHalfWidth = (str) =>
						str.replace(/[\uFF01-\uFF5E]/g, (ch) =>
							String.fromCharCode(ch.charCodeAt(0) - 0xFEE0)
						);
					return toHalfWidth(String(s))
						.replace(/\s+/g, '')
						.replace(/脳/g, 'x')
						.toUpperCase();
				};
				
				console.log('开始验证物料品类库，数据条数:', csvData.length);

				const timeoutPromise = new Promise((_, reject) => {
					timeoutId = setTimeout(() => {
						console.log('验证超时，已中断请求');
						reject(new Error('验证超时'));
					}, 15000);
				});

				const fetchPromise = this.fetchMaterialCategoryData();

				let result = null;
				let caughtError = null;

				await Promise.race([fetchPromise, timeoutPromise])
					.then(r => {
						result = r;
					})
					.catch(error => {
						caughtError = error;
					});

				if (timeoutId) {
					clearTimeout(timeoutId);
					timeoutId = null;
				}

				if (caughtError) {
					console.error('验证物料类别库时出错:', caughtError);
					if ((caughtError && caughtError.message) === '验证超时') {
						errors.push('验证超时（15 秒），请检查网络连接或稍后重试');
					} else {
						errors.push('验证过程中发生错误:' + (((caughtError && caughtError.message) ? caughtError.message : '未知错误')));
					}
					return { errors, errorDetails };
				}

				if (result == null || result.success !== true) {
					const err = result != null ? result.error : null;
					errors.push(err != null ? err : '无法获取物料类别库数据');
					return { errors, errorDetails };
				}

				const categoryMap = result.categoryMap;
				console.log('鐗╂枡鍝佺被搴撴暟鎹幏鍙栨垚鍔燂紝鏉℃暟:', categoryMap.size);

				for (let i = 0; i < csvData.length && errors.length < 20; i++) {
					const item = csvData[i];
					const rowNum = i + 2;
					const itemExists = item != null;
					const codeStr = itemExists && item.code != null ? String(item.code).trim() : '';
					if (!itemExists || codeStr.length === 0) {
						errors.push('第 ' + rowNum + ' 行：物料编码为空');
						errorDetails.push({ row: rowNum, type: 'code_empty' });
						continue;
					}
					
					const code = String(item.code).trim();
					if (!categoryMap.has(code)) {
						errors.push(
							'第 ' +
							rowNum +
							' 行：物料编码 "' +
							String(item.code) +
							'" 不存在于物料类别库中'
						);
						errorDetails.push({ row: rowNum, type: 'code_not_found', code });
						continue;
					}
					
					const categoryItem = categoryMap.get(code);

					if (item.name) {
						const importName = normalize(item.name);
						const categoryName = normalize(categoryItem.name);
						if (importName && categoryName && importName !== categoryName) {
							errors.push(
								'第 ' +
									rowNum +
									' 行：物料名称不匹配，类别库为 "' +
									String(categoryItem.name) +
									'"，导入为 "' +
									String(item.name) +
									'"'
							);
							errorDetails.push({ row: rowNum, type: 'name_mismatch', code, expected: categoryItem.name, actual: item.name });
						}
					}
					
					const spec = item.specification;
					const importSpecNorm = normalize(spec != null ? spec : '');
					const catSpec = categoryItem.spec;
					const categorySpecNorm = normalize(catSpec != null ? catSpec : '');
					if (importSpecNorm != null && categorySpecNorm != null && importSpecNorm !== categorySpecNorm) {
						const itemSpec = item.specification;
						errors.push(
							'第 ' +
								rowNum +
								' 行：规格型号不匹配，类别库为 "' +
								String(categoryItem.spec) +
								'"，导入为 "' +
								String(itemSpec != null ? itemSpec : '') +
								'"'
						);
						errorDetails.push({ row: rowNum, type: 'spec_mismatch', code, expected: categoryItem.spec, actual: itemSpec != null ? itemSpec : '' });
					}
					
					if (item.unit) {
						const importUnit = normalize(item.unit);
						const categoryUnit = normalize(categoryItem.unit);
						if (importUnit && categoryUnit && importUnit !== categoryUnit) {
							errors.push(
								'第 ' +
									rowNum +
									' 行：单位不匹配，类别库为 "' +
									String(categoryItem.unit) +
									'"，导入为 "' +
									String(item.unit) +
									'"'
							);
							errorDetails.push({ row: rowNum, type: 'unit_mismatch', code, expected: categoryItem.unit, actual: item.unit });
						}
					}
				}
				
				if (errors.length >= 20) {
					errors.push('错误过多，已停止继续校验...');
				}
				
				console.log('楠岃瘉瀹屾垚锛岄敊璇暟閲?', errors.length);
				
				return { errors, errorDetails };
			},
			
			// 鑾峰彇鐗╂枡鍝佺被搴撴暟鎹殑杈呭姪鏂规硶
			async fetchMaterialCategoryData() {
				try {
					console.log('开始获取物料类别库数据...');
					
					const categoryResult = await uniCloud.callFunction({
						name: 'material-category',
						data: {
							action: 'list',
							pageSize: 1000, // 杩涗竴姝ュ噺灏戞暟鎹噺锛岄伩鍏嶆煡璇㈣繃鎱?							pageNum: 1
						}
					});
					
					console.log('云函数调用结果:', categoryResult);
					
					if (categoryResult == null || categoryResult.result == null) {
						return {
							success: false,
							error: '云函数返回数据格式错误'
						};
					}
					
					// 鍏煎涓嶅悓浜戝嚱鏁扮殑杩斿洖鐮佺害瀹氾細0 鎴?200 瑙嗕负鎴愬姛
					const respCode = categoryResult.result.code;
					const isSuccess = respCode === 0 || respCode === 200;
					if (!isSuccess) {
						const msg = categoryResult.result.message;
						return {
							success: false,
							error: msg != null ? msg : '无法获取物料类别库数据'
						};
					}
					
					const rr = categoryResult.result;
					const rd = rr.data;
					const categoryData = (rd != null && rd.list != null) ? rd.list : [];
					console.log('获取到物料类别库数据总条数:', categoryData.length);
					
					// 创建物料类别库映射表
					const categoryMap = new Map();
					let validCount = 0;
					
					categoryData.forEach(item => {
						if (item && item.code) { // 确保编码存在
							categoryMap.set(item.code, {
								name: item.name != null ? item.name : '',
								spec: item.spec != null ? item.spec : '',
								unit: item.unit != null ? item.unit : ''
							});
							validCount++;
						}
					});
					
					console.log('鏈夋晥鐗╂枡鍝佺被搴撴暟鎹潯鏁?', validCount);
					
					return {
						success: true,
						categoryMap: categoryMap
					};
					
				} catch (error) {
					console.error('获取物料类别库数据失败', error);
					return {
						success: false,
						error: '网络请求失败: ' + (((error && error.message) ? error.message : '未知错误'))
					};
				}
			},
			
			// 校验单个字段
			validateField(fieldName, value, rowIndex) {
				switch (fieldName) {
					case '序号':
						// 序号字段可以为空或数字，不做强校验
						if (value && isNaN(parseInt(value))) {
							throw new Error(
								'第 ' +
									String(rowIndex + 1) +
									' 行序号格式错误: ' +
									String(value)
							);
						}
						break;
						
					case '仓库名称':
						if (value == null || value.length === 0) {
							throw new Error(
								'第 ' +
									String(rowIndex + 1) +
									' 行仓库名称不能为空'
							);
						}
						if (value.length > 50) {
							throw new Error(
								'第 ' +
									String(rowIndex + 1) +
									' 行仓库名称长度不能超过 50 个字符'
							);
						}
						break;
						
					case '物料编码':
						if (value == null || value.length === 0) {
							throw new Error(
								'第 ' +
									String(rowIndex + 1) +
									' 行物料编码不能为空'
							);
						}
						if (!/^[A-Za-z0-9]+$/.test(value)) {
							throw new Error(
								'第 ' +
									String(rowIndex + 1) +
									' 行物料编码只能包含字母和数字: ' +
									String(value)
							);
						}
						if (value.length > 20) {
							throw new Error(
								'第 ' +
									String(rowIndex + 1) +
									' 行物料编码长度不能超过 20 个字符'
							);
						}
						break;
						
					case '物料名称':
						if (value == null || value.length === 0) {
							throw new Error(
								'第 ' +
									String(rowIndex + 1) +
									' 行物料名称不能为空'
							);
						}
						if (value.length > 100) {
							throw new Error(
								'第 ' +
									String(rowIndex + 1) +
									' 行物料名称长度不能超过 100 个字符'
							);
						}
						break;
						
					case '规格型号':
						if (value != null && value.length > 100) {
							throw new Error(
								'第 ' +
									String(rowIndex + 1) +
									' 行规格型号长度不能超过 100 个字符'
							);
						}
						break;
						
					case '单位':
						if (value == null || value.length === 0) {
							throw new Error(
								'第 ' +
									String(rowIndex + 1) +
									' 行单位不能为空'
							);
						}
						break;
						
					case '数量':
						const quantity = parseInt(value);
						if (isNaN(quantity)) {
							throw new Error(
								'第 ' +
									String(rowIndex + 1) +
									' 行数量必须是数字: ' +
									String(value)
							);
						}
						if (quantity < 0) {
							throw new Error(
								'第 ' +
									String(rowIndex + 1) +
									' 行数量不能为负数: ' +
									String(value)
							);
						}
						if (quantity > 999999) {
							throw new Error(
								'第 ' +
									String(rowIndex + 1) +
									' 行数量不能超过 999999: ' +
									String(value)
							);
						}
						break;
				}
			},
			
				// 检查重复的物料编码
				checkDuplicateCodes(csvData) {
				const codeMap = new Map();
				const duplicates = [];
				
				csvData.forEach((item, index) => {
					const code = item && item.code != null ? String(item.code) : '';
					if (!code) {
						return;
					}
					if (codeMap.has(code)) {
						duplicates.push({
							code,
							rows: [codeMap.get(code), index + 2] // +2 因为从第 2 行开始（跳过表头）
						});
					} else {
						codeMap.set(code, index + 2);
					}
				});
				
				if (duplicates.length > 0) {
					const duplicateInfo = duplicates
						.map((dup) => {
							return (
								'物料编码 ' +
								String(dup.code) +
								' 在第 ' +
								dup.rows.join('、') +
								' 行重复'
							);
						})
						.join('；');
					throw new Error('发现重复的物料编码：' + duplicateInfo);
				}
			},
			
			// 将 CSV 行数据映射为库存项目
			mapCSVRowToInventoryItem(headers, values, rowIndex) {
				try {
					const item = {};
					
					if (values.length !== headers.length) {
						throw new Error(
							'第 ' +
								String(rowIndex + 1) +
								' 行列数不匹配，应为 ' +
								String(headers.length) +
								' 列，实际为 ' +
								String(values.length) +
								' 列'
						);
					}
					
					for (let i = 0; i < headers.length; i++) {
						const header = headers[i].trim();
						const value = values[i] ? values[i].trim() : '';
						
						this.validateField(header, value, rowIndex);
						
						switch (header) {
							case '序号':
								// 序号字段仅用于校验，不存储
								break;
							case '仓库名称':
								item.warehouse = value;
								break;
							case '物料编码':
								item.code = value;
								break;
							case '物料名称':
								item.name = value;
								break;
							case '规格型号':
								item.specification = value != null ? value : '';
								break;
							case '单位':
								item.unit = value;
								break;
							case '数量':
								item.quantity = parseInt(value);
								break;
						}
					}
					
					const now = Date.now();
					item.create_time = now;
					item.update_time = now;
					item.id = 'import_' + String(now) + '_' + String(rowIndex);
					
					return item;
				} catch (error) {
					throw error;
				}
			},
			
			// 导入CSV数据
			async importCSVData(csvData) {
				if (csvData == null || csvData.length === 0) {
					throw new Error('没有可导入的有效数据');
				}
				
				const totalCount = csvData.length;
				
				try {
					uni.hideLoading();
					
					// 1. 楠岃瘉鐗╂枡鍝佺被搴?
					console.log('寮€濮嬬墿鏂欏搧绫诲簱楠岃瘉锛屾暟鎹潯鏁?', csvData.length);
					
					uni.showLoading({
						title: '姝ｅ湪楠岃瘉鐗╂枡鍝佺被搴?..',
						mask: true
					});
					
					let categoryValidation;
					try {
						categoryValidation = await this.validateMaterialCategory(csvData);
					} catch (validationError) {
						console.error('楠岃瘉杩囩▼寮傚父:', validationError);
						uni.hideLoading();
						
						uni.showModal({
							title: '楠岃瘉澶辫触',
							content: '物料类别验证过程中发生错误：' + (validationError.message != null ? validationError.message : '未知错误') + '\n\n请检查网络连接后重试。',
							showCancel: false,
							confirmText: '纭畾'
						});
						return;
					}
					
					// 纭繚闅愯棌鍔犺浇鎻愮ず
					uni.hideLoading();
					
				if (categoryValidation && categoryValidation.errors && categoryValidation.errors.length > 0) {
					console.log('验证发现错误条数:', categoryValidation.errors.length);
					// 打印前 10 条错误到控制台，便于定位具体问题行
					categoryValidation.errors.slice(0, 10).forEach((err, idx) => {
						console.log('错误[' + String(idx + 1) + ']:', err);
					});

					// 同步打印结构化错误详情（如果有）
					if (categoryValidation.errorDetails && categoryValidation.errorDetails.length > 0) {
						console.log('错误详情（前 10 条）:');
						categoryValidation.errorDetails.slice(0, 10).forEach((d, idx) => {
							console.log(
								'详情[' +
									String(idx + 1) +
									']: 行 ' +
									String(d.row) +
									' 类型: ' +
									String(d.type) +
									' 编码: ' +
									(d.code != null ? String(d.code) : '') +
									' 期望: ' +
									(d.expected != null ? String(d.expected) : '') +
									' 实际: ' +
									(d.actual != null ? String(d.actual) : '')
							);
						});
					}
					
					// 构造弹窗中展示的错误摘要
					const errorMsg =
						categoryValidation.errors.slice(0, 5).join('\n') +
						(categoryValidation.errors.length > 5
							? '\n...还有 ' +
							  String(categoryValidation.errors.length - 5) +
							  ' 条错误'
							: '');

					// 组装第一条详细错误描述（如存在）
					let firstDetailMsg = '';
					if (categoryValidation.errorDetails && categoryValidation.errorDetails.length > 0) {
						const d = categoryValidation.errorDetails[0];
						firstDetailMsg =
							'\n\n首条错误详情：第 ' +
							String(d.row) +
							' 行，类型: ' +
							String(d.type) +
							(d.code ? '，编码: ' + String(d.code) : '') +
							(d.expected ? '，期望: ' + String(d.expected) : '') +
							(d.actual ? '，实际: ' + String(d.actual) : '');
					}
						
					uni.showModal({
						title: '物料类别库校验失败',
						content:
							'以下物料信息与物料类别库不匹配：\n\n' +
							errorMsg +
							firstDetailMsg +
							'\n\n请检查物料编码、名称、规格型号、单位是否与物料类别库一致。',
						showCancel: false,
						confirmText: '确定'
					});
					return;
				}
					
					console.log('物料类别库校验通过');
					
          const confirmed = await this.askImportCompanyWithModal();
          if (!confirmed) {
            uni.showToast({
              title: '已取消本次导入',
              icon: 'none'
            });
            return;
          }
					
					// 2. 显示导入进度
					uni.showLoading({
						title: '正在处理 ' + String(totalCount) + ' 条数据...',
						mask: true
					});
					
					// 3. 合并数据：相同仓库相同物料编码数量累加，新物料新增
					console.log('=== 导入前的数据状态 ===');
					console.log('当前显示数据行数:', this.inventoryData.length);
					console.log('新导入数据条数:', csvData.length);
					
					console.log('正在加载所有现有库存数据用于合并...');
					let allExistingData = [];
					
					try {
						// 加载所有现有数据（使用 getAllData 参数，完整不分页）
						const allDataResult = await uniCloud.callFunction({
							name: 'inventory',
							data: {
								action: 'list',
								getAllData: true // 鑾峰彇鎵€鏈夋暟鎹紝涓嶅垎椤?
							}
						});
						
						if (allDataResult.result.code === 200) {
							const adr = allDataResult.result.data;
							allExistingData = (adr != null && adr.list != null) ? adr.list : [];
							console.log('成功加载所有现有库存数据，行数:', allExistingData.length);
						} else {
							console.warn('无法加载所有现有库存数据，将使用当前页面数据:', allDataResult.result.message);
							allExistingData = this.inventoryData;
						}
					} catch (error) {
						console.error('加载所有现有库存数据失败，将使用当前页面数据:', error);
						allExistingData = this.inventoryData;
					}
					
					// 打印前几条数据用于排查
					console.log('所有现有数据前 3 行:', allExistingData.slice(0, 3));
					console.log('新导入数据前 3 行:', csvData.slice(0, 3));
					
					const finalData = this.mergeQuantityByCode(allExistingData != null ? allExistingData : [], csvData != null ? csvData : []);
					
					console.log('=== 合并后的数据状态 ===');
					console.log('最终数据条数:', finalData.length);
					console.log('最终数据前 3 行:', finalData.slice(0, 3));
					
					finalData.forEach(d => {
						if (this.importCompany != null && this.importCompany !== '') {
							d.company = this.importCompany;
						}
						const oldDept = d && d.department != null ? String(d.department).trim() : '';
						if ((!oldDept || oldDept.length === 0) && this.importDepartment != null && this.importDepartment !== '') {
							d.department = this.importDepartment;
						}
					});
					
					// 妯℃嫙澶勭悊鏃堕棿
					await new Promise(resolve => setTimeout(resolve, 500));
					
					// 更新表格数据
					this.inventoryData = finalData;
					this.totalItems = finalData.length;
					
					// 閲嶇疆鍒嗛〉鍒扮涓€椤碉紝骞惰皟鏁撮〉闈㈠ぇ灏忎互鏄剧ず鏇村鏁版嵁
					this.currentPage = 1;
					
					// 如果导入的数据量较大，自动调整每页大小以便查看更多数据
					if (finalData.length > this.pageSize && this.pageSize < 50) {
						// 根据数据量智能调整每页条数
						if (finalData.length <= 20) {
							this.pageSize = 20;
						} else if (finalData.length <= 50) {
							this.pageSize = 50;
						} else {
							this.pageSize = 50; // 最大显示 50 条
						}
						console.log(
							'自动调整页面大小为 ' +
							String(this.pageSize) +
							' 条，以便查看更多导入数据'
						);
					}
					
					// 娓呴櫎缂栬緫鐘舵€?					this.isEditing = false;
					this.originalData = [];
					
					uni.hideLoading();
					
					// 显示成功提示
					uni.showModal({
						title: '导入成功',
						content:
							'成功处理 ' +
							String(totalCount) +
							' 条库存数据！\n\n' +
							'已自动合并相同物料编码的数量，新物料已添加。\n\n' +
							'最终数据共 ' +
							String(finalData.length) +
							' 条，已显示在表格中。',
						showCancel: false,
						confirmText: '确定'
					});
					
				} catch (error) {
					uni.hideLoading();
					console.error('导入数据时发生错误:', error);
					const msg =
						error && error.message
							? String(error.message)
							: '未知错误';
					throw new Error('导入失败: ' + msg);
				}
			}
		}
	}
</script>

<style>
	.container {
		padding: 20px;
		background: #f5f5f5;
	}

	/* 椤甸潰鏍囬 */
	.header {
		text-align: center;
		margin-bottom: 30px;
	}

	.title-container {
		text-align: center;
	}

	.page-title {
		font-size: 25px;
		color: #333333;
		font-weight: 700;
		margin-bottom: 8px;
	}

	.title-underline {
		width: 60px;
		height: 3px;
		background: linear-gradient(90deg, #4facfe 0%, #00f2fe 100%);
		margin: 0 auto;
		border-radius: 2px;
	}

	/* 婊氬姩鎻愮ず鏍峰紡 */
	.table-tip {
		background: #f8f9fa;
		padding: 6px;
		text-align: center;
		border-radius: 4px;
		margin-bottom: 15px;
		border: 1px solid #e9ecef;
	}

	.tip-text {
		color: #2b2929;
		font-size: 12px;
	}
	
	.container {
		padding-left: 0;
		padding-right: 0;
		padding-bottom: 50px;
	}
	.inventory-table-container,
	.pagination-container {
		width: 100%;
		box-sizing: border-box;
	}
	
	/* 表格容器样式 */
	.inventory-table-container {
		background: #ffffff;
		border-radius: 8px;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
		border: 1px solid #e9ecef;
		margin-bottom: 2px;
		height: 480px;
		position: relative;
	}
	
	.inventory-table-detail {
		width: 100%;
		height: 420px;
		overflow: hidden;
		position: relative;
	}
	
	.table-content {
		width: 720px;
		min-width: 720px;
		height: auto;
		position: relative;
		padding-right: 10px;
	}
  
  .import-company-row { display:flex; align-items:center; justify-content:center; margin: 10px 0; }
  .import-company-item { margin-right: 10px; }
 
  .label { color:#333; font-size:14px; }
  .picker-text { padding:6px 12px; border:1px solid #dee2e6; border-radius:16px; background:#fff; color:#333; font-size:14px; }

	/* 琛ㄦ牸澶撮儴鏍峰紡 */
	.table-header {
		display: flex;
		flex-direction: row;
		flex-wrap: nowrap;
		background: #f8f9fa;
		border-bottom: 2px solid #dee2e6;
		position: absolute;
		top: 0;
		z-index: 10;
	}

	.header-cell {
		padding: 15px 10px;
		text-align: center;
		font-weight: 700;
		color: #495057;
		border-right: 1px solid #dee2e6;
		background: #f8f9fa;
		font-size: 12px;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.col-idx {
		width: 60px;
	}
	.col-company {
		width: 75px;
	}
	.col-dept {
		width: 45px;
	}


	/* 琛ㄦ牸鍐呭鏍峰紡 */
	.table-body {
		padding-top: 60px;
	}

  .dept-select-row {
    margin-top: 4px;
    flex-direction: row;
    flex-wrap: wrap;
    display: flex;
  }
  .dept-pill {
    padding: 4px 10px;
    border-radius: 14px;
    border: 1px solid #ddd;
    margin-right: 6px;
    margin-bottom: 6px;
    font-size: 12px;
    color: #333;
    background-color: #fff;
  }
  .dept-pill-active {
    border-color: #409eff;
    color: #409eff;
    font-weight: 500;
    background-color: #ecf5ff;
  }

	.table-row {
		display: flex;
		flex-direction: row;
		flex-wrap: nowrap;
		border-bottom: none;
		width: 100%;
	}


 



	/* 表格单元格样式 */
	.table-cell {
		padding: 12px 10px;
		text-align: center;
		color: #495057;
		border-right: 1px solid #dee2e6;
		border-bottom: 1px solid #dee2e6;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 10px;
		flex-shrink: 0;
	}
	.header-cell.col-idx, .table-cell.col-idx { width: 25px; min-width: 25px; }
	.header-cell.col-company, .table-cell.col-company { width: 55px; min-width: 55px; }
	.header-cell.col-dept, .table-cell.col-dept { width: 55px; min-width: 55px; }
	.header-cell.col-warehouse, .table-cell.col-warehouse { width: 70px; min-width: 70px; }
	.header-cell.col-code, .table-cell.col-code { width: 55px; min-width: 55px; }
	.header-cell.col-name, .table-cell.col-name { width: 75px; min-width: 75px; }
	.header-cell.col-spec, .table-cell.col-spec { width: 80px; min-width: 80px; }
	.header-cell.col-unit, .table-cell.col-unit { width: 30px; min-width: 30px; }
	.header-cell.col-qty, .table-cell.col-qty { width: 40px; min-width: 40px; }
	
	
	/* H5 端表格布局：固定行高 35px，列宽：序号 80px，其余 140px，居中显示，每页约 25 条 */
	/* #ifdef H5 */
	.inventory-table-container,
	.pagination-container {
		width: 1200px;
		min-width: 1200px;
		max-width: 1200px;
		margin: 0 auto;
	}
	
	.inventory-table-container {
		height: 880px;
	}
	
	.inventory-table-detail {
		width: 1200px;
		height: 820px;
	}
	
	.table-content {
		width: 1200px;
		min-width: 1200px;
	}
	
	.table-body {
		padding-top: 35px;
	}
	
	.header-cell,
	.table-cell {
		height: 30px;
		min-height: 30px;
		padding: 8px 10px;
	}
	
	.header-cell.col-idx,
	.table-cell.col-idx {
		width: 80px;
		min-width: 80px;
	}
	
	.header-cell.col-company,
	.table-cell.col-company,
	.header-cell.col-dept,
	.table-cell.col-dept,
	.header-cell.col-warehouse,
	.table-cell.col-warehouse,
	.header-cell.col-code,
	.table-cell.col-code,
	.header-cell.col-name,
	.table-cell.col-name,
	.header-cell.col-spec,
	.table-cell.col-spec {
		width: 140px;
		min-width: 140px;
	}
	
	.header-cell.col-unit,
	.table-cell.col-unit {
		width: 80px;
		min-width: 80px;
	}
	
	.header-cell.col-qty,
	.table-cell.col-qty {
		width: 90px;
		min-width: 90px;
	}
	/* #endif */


	/* 数量输入框样式 */
	.quantity-input {
		width: 100%;
		padding: 4px 8px;
		border: 1px solid #007bff;
		border-radius: 4px;
		text-align: center;
		font-size: 10px;
		background: #fff;
	}

	.company-modal-overlay {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
		bottom: 0;
		background: rgba(0, 0, 0, 0.3);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 9999;
	}

	.company-modal {
		width: 80%;
		max-width: 320px;
		background: #ffffff;
		border-radius: 8px;
		padding: 16px 16px 12px 16px;
		box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
	}

	.company-modal .modal-title {
		text-align: center;
		font-size: 16px;
		font-weight: 600;
		color: #333333;
		margin-bottom: 12px;
	}

	.company-modal .modal-body {
		margin-bottom: 12px;
	}

	.company-input {
		width: 100%;
		border: 1px solid #dee2e6;
		border-radius: 4px;
		padding: 4px 10px;
		height: 30px;
		line-height: 30px;
		font-size: 14px;
		box-sizing: border-box;
		background-color: #ffffff;
	}

	.company-modal .modal-actions {
		display: flex;
		justify-content: flex-end;
	}

	.company-modal .modal-btn {
		margin-left: 10px;
		min-width: 60px;
		padding: 4px 8px;
		border-radius: 4px;
		font-size: 14px;
	}

	.company-modal .modal-btn.cancel {
		background-color: #f1f3f5;
	}


	/* 操作按钮样式 */
	.action-buttons {
		position: absolute;
		bottom: 0;
		left: 0;
		right: 0;
		height: 60px;
		background: #f8f9fa;
		border-top: 1px solid #dee2e6;
		display: flex !important;
		flex-direction: row !important;
		align-items: center;
		justify-content: space-between;
		padding: 0 16px;
	}
	.action-btn { margin-right: 8px; }
	.action-btn:last-child { margin-right: 0; }

	.action-btn {
		padding: 0;
		border: none;
		border-radius: 6px;
		font-size: 12px;
		font-weight: 700;
		transition: all 0.3s ease;
		height: 30px;
		min-width: 60px;
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
	}

	.maintain-btn {
		background: #28a745;
		color: white;
	}

	/* 多选组件不支持 hover 规则（移除 hover） */




	.save-btn {
		background: #007bff;
		color: white;
	}

	/* 多选组件不支持 hover 规则（移除 hover） */


	.cancel-btn {
		background: #dc3545;
		color: white;
		flex: 0.8;
	}

	/* 多选组件不支持 hover 规则（移除 hover） */


	.import-btn {
		background: #17a2b8;
		color: white;
	}

	/* 多选组件不支持 hover 规则（移除 hover） */




	.clear-all-btn {
		background: #dc3545;
		color: white;
		flex: 1.2;
	}

	/* 多选组件不支持 hover 规则（移除 hover） */


	.clean-data-btn {
		background: #6f42c1;
		color: white;
	}

	/* 浼被閫夋嫨鍣ㄤ笉鏀寔锛岀Щ闄?hover 瑙勫垯 */


	/* 分页组件样式 */
	.pagination-container {
		background: #ffffff;
		border-radius: 8px;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
		border: 1px solid #e9ecef;
		padding: 10px;
		margin-top: 0px;
		width: 100%;
		box-sizing: border-box;
		text-align: center;
	}

	.page-size-row {
		display: flex;
		justify-content: center;
		align-items: center;
		margin-bottom: 15px;
	}

	.page-size-selector {
		display: flex !important;
		flex-direction: row !important;
		align-items: center;
		white-space: nowrap;
	}
	.page-size-item { margin-right: 1px; }

	.label {
		color: #495057;
		font-size: 14px;
		white-space: nowrap;
		flex-shrink: 0;
	}

	.picker-text {
		color: #007bff;
		font-size: 12px;
		padding: 5px 11px;
		border: 1px solid #007bff;
		border-radius: 4px;
		background: #f8f9fa;
		white-space: nowrap;
		flex-shrink: 0;
	}

	.pagination-buttons {
		display: inline-flex !important;
		flex-direction: row !important;
		align-items: center;
		justify-content: center;
	}
	.pagination-item { margin-right: 0; }
	.page-prev { margin-right: 20px; }
	.page-next { margin-left: 20px; }

	.page-btn {
		padding: 1px 5px;
		border: 1px solid #dee2e6;
		border-radius: 4px;
		background: #ffffff;
		color: #495057;
		font-size: 14px;
	}


	.page-btn.disabled {
		background: #f8f9fa;
		color: #6c757d;
		border-color: #dee2e6;
	}

	.page-numbers {
		display: flex !important;
		flex-direction: row !important;
		align-items: center;
	}
	.page-number-btn { margin-right: 2px; }

	.page-number-btn {
		width: 30px;
		height: 30px;
		border: 2px solid #dee2e6;
		border-radius: 4px;
		background: #ffffff;
		color: #495057;
		font-size: 14px;
		display: flex;
		align-items: center;
		justify-content: center;
	}


	.page-number-btn.active {
		background-color: #007bff;
		color: white;
		border-color: #007bff;
	}

	
</style>
