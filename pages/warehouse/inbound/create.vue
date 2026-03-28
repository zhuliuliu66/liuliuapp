<template>
	<view class="container" @tap="handleContainerClick">
		<!-- 页面标题 -->
		<view class="header">
			<text class="page-title">创建入库单</text>
		</view>
		
		<!-- 物料信息表格 -->
		<view class="material-table-container">
			<view class="material-table-detail">
				<scroll-view class="table-content" scroll-x="true" scroll-y="true">
					<view class="table-inner">
						<view class="table-header">
							<view class="header-cell-index col-idx">序号</view>
							<view class="header-cell-narrow col-warehouse">申请仓库</view>
							<view class="header-cell-narrow col-code">物料编码</view>
							<view class="header-cell col-name">物料名称</view>
							<view class="header-cell col-spec">规格型号</view>
							<view class="header-cell col-unit">单位</view>
							<view class="header-cell col-qty">数量</view>
							<view class="header-cell col-remark">项目经理</view>
							<view class="header-cell col-actions">操作</view>
						</view>
						<view class="table-body">
							<view v-for="(row, index) in tableData" :key="index" class="table-row">
							<view class="table-cell-index col-idx">
								<text class="index-text">{{ index + 1 }}</text>
							</view>
							<view class="table-cell-narrow col-warehouse">
							<picker class="table-picker" 
									:value="getWarehouseIndex(row.warehouse)" 
									:range="warehouseOptions" 
									range-key="label"
									@change="onWarehouseChange($event, index)">
									<view class="picker-text">
										{{ getWarehouseLabelWithDefault(row.warehouse, '选择仓库') }}
									</view>
								</picker>
							</view>
							<!-- 物料编码 - 下拉搜索选择 -->
							<view class="table-cell-narrow material-dropdown-cell col-code">
								<view class="material-dropdown" @tap.stop="toggleMaterialDropdown(index)">
									<view class="dropdown-display">
										<text class="dropdown-text">{{ displayOrDefault(row.materialCode, '选择物料编码') }}</text>
										<text class="dropdown-arrow" :class="{ 'dropdown-arrow-up': row.showMaterialDropdown }">▼</text>
									</view>
								</view>
							</view>
							<!-- 物料名称 - 输入 -->
							<view class="table-cell col-name">
								<input class="table-input" 
									:id="`materialName_${index}`"
									:name="`materialName_${index}`"
									v-model="row.materialName" 
									placeholder="物料名称"
									disabled />
							</view>
							<!-- 规格型号 - 输入 -->
							<view class="table-cell col-spec">
								<input class="table-input" 
									:id="`specification_${index}`"
									:name="`specification_${index}`"
									v-model="row.specification" 
									placeholder="规格型号"
									disabled />
							</view>
							<!-- 单位 - 输入 -->
							<view class="table-cell col-unit">
								<input class="table-input" 
									:id="`unit_${index}`"
									:name="`unit_${index}`"
									v-model="row.unit" 
									placeholder="单位"
									disabled />
							</view>
							<!-- 数量 - 数字输入 -->
							<view class="table-cell col-qty">
								<input class="table-input" 
									:id="`quantity_${index}`"
									:name="`quantity_${index}`"
									v-model="row.quantity" 
									placeholder="数量" 
									type="number" />
							</view>
							<!-- 备注 - 输入 -->
							<view class="table-cell col-remark">
								<input class="table-input" 
									:id="`remark_${index}`"
									:name="`remark_${index}`"
									v-model="row.remark" 
									placeholder="项目经理"
									disabled />
							</view>
							<!-- 操作列 - 删除按钮 -->
							<view class="table-cell col-actions">
								<button 
									v-if="tableData.length > 1" 
									class="delete-btn" 
									@click="deleteRow(index)"
								>删除</button>
							</view>
						</view>
						</view>
					</view>
				</scroll-view>
			</view>
		</view>
		
		<view 
			v-if="currentDropdownIndex !== -1" 
			class="material-dropdown-global-overlay" 
			@tap="closeGlobalDropdown"
		>
			<view class="material-dropdown-global-panel" @tap.stop>
				<view class="dropdown-search">
					<input 
						class="dropdown-search-input" 
						v-model="tableData[currentDropdownIndex].materialSearchKeyword" 
						placeholder="搜索物料编码或名称..."
						@input="onMaterialSearch($event, currentDropdownIndex)" 
					/>
				</view>
				<scroll-view class="dropdown-options-list" scroll-y="true">
					<view 
						v-for="material in getFilteredMaterials(tableData[currentDropdownIndex].materialSearchKeyword)" 
						:key="material['code']" 
						class="dropdown-option"
						@tap="selectMaterialFromDropdown(material, currentDropdownIndex)"
					>
						<view class="material-code">{{ material['code'] }}</view>
						<view class="material-name">{{ material['name'] }}</view>
						<view class="material-spec">{{ material['specification'] || material['spec'] }}</view>
					</view>
					<view 
						v-if="getFilteredMaterials(tableData[currentDropdownIndex].materialSearchKeyword).length === 0" 
						class="no-data"
					>
						暂无匹配的物料数据
					</view>
				</scroll-view>
			</view>
		</view>
		
		<view class="selection-row">
			<view class="project-manager-section">
				<text class="project-manager-label">请选择开料人</text>
				<picker 
					class="project-manager-picker"
					:range="projectManagerOptions"
					@change="onProjectManagerChange"
				>
					<view class="project-manager-picker-text">
						{{ selectedProjectManager.length > 0 ? selectedProjectManager : '请选择开料项目经理' }}
					</view>
				</picker>
			</view>
			
			<view class="approver-section">
				<text class="approver-label">请选择审批人</text>
				<picker 
					class="approver-picker"
					:range="approverList"
					range-key="name"
					@change="onApproverChange"
				>
					<view class="approver-picker-text">
						{{ selectedApprover != null ? selectedApprover.name : '请选择审批人' }}
					</view>
				</picker>
			</view>
			
			<view class="approver-section">
				<text class="approver-label">请选择收货人</text>
				<picker 
					class="approver-picker"
					:range="recipientList"
					range-key="displayName"
					@change="onRecipientChange"
				>
					<view class="approver-picker-text">
						{{ selectedRecipient != null ? selectedRecipient.displayName : '请选择收货人' }}
					</view>
				</picker>
			</view>
		</view>
		
		<view class="bottom-tips">
			<text class="bottom-tip-line">*屏幕宽度限制，向左拖动表格可查看更多信息</text>
			<text class="bottom-tip-line">*联通开的单据拍照作为附件上传</text>
			<text class="bottom-tip-line bottom-tip-line-strong">*不同项目经理的料不允许共用一个入库单</text>
		</view>
		
		<view class="attachments-preview" v-if="attachmentPreviews.length > 0">
			<view class="attachments-preview-title">已选附件</view>
			<view class="attachments-preview-list">
				<view 
					class="attachments-preview-item" 
					v-for="(url, index) in attachmentPreviews" 
					:key="url"
					@click="previewAttachment(index)"
				>
					<image 
						class="attachments-preview-image" 
						:src="url" 
						mode="aspectFill" 
					/>
					<text class="attachments-preview-index">附件 {{ index + 1 }}</text>
				</view>
			</view>
		</view>
		
		<view class="bottom-buttons">
			<button class="bottom-btn add-btn" @click="addRow">增加行</button>
			<button class="bottom-btn upload-btn" @click="chooseAttachments">上传附件</button>
			<button class="bottom-btn submit-btn" :disabled="isSubmitting" @click="submitForm">提交</button>
		</view>
		
		<!-- 审批人员选择弹窗 -->
		<view v-if="showApprovalModal" class="modal-overlay" @click="closeApprovalModal">
			<view class="modal-content" @click.stop>
				<view class="modal-header">
					<text class="modal-title">选择审批人员</text>
					<text class="modal-close" @click="closeApprovalModal">×</text>
				</view>
				<scroll-view class="modal-body" scroll-y="true">
					<view class="approver-list">
						<view v-for="approver in approverList" :key="approver.username" 
							class="approver-item" 
							:class="{ 'selected': selectedApprover != null && selectedApprover.username === approver.username }"
							@click="selectApprover(approver)">
							<view class="approver-info">
								<text class="approver-name">{{ approver.name }}</text>
								<text class="approver-dept">{{ displayOrDefault(approver.department, '未设置部门') }}</text>
							</view>
							<view v-if="selectedApprover != null && selectedApprover.username === approver.username" class="check-icon">✓</view>
						</view>
					</view>
				</scroll-view>
				<view class="modal-footer">
					<button class="modal-btn cancel-btn" @click="closeApprovalModal">取消</button>
					<button class="modal-btn confirm-btn" @click="confirmSubmit" :disabled="selectedApprover == null">确定</button>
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
			warehouseOptions: [],
			projectManagerOptions: ['王成山', '张翼', '王羽', '赵泉', '徐晨阳', '王茂军'],
			selectedProjectManager: '',
			// 物料搜索相关数据
			materialSearchResults: [],
			searchTimeout: 0,
			// 表格数据
			tableData: Array.from({ length: 5 }, () => ({
				warehouse: '',
				materialCode: '',
				materialName: '',
				specification: '',
				unit: '',
				quantity: '',
				remark: '',
				showMaterialDropdown: false,
				materialSearchKeyword: '',
				dropdownTop: 0,
				dropdownLeft: 0
			})),
			attachments: [],
			attachmentPreviews: [],
			// 审批相关数据
			showApprovalModal: false,
			approverList: [],
			selectedApprover: null,
			recipientList: [],
			selectedRecipient: null,
			isSubmitting: false,
			currentDropdownIndex: -1
		}
	},
	computed: {
		canSubmit() {
			const hasValidRow = this.tableData.some(row =>
				row.materialCode.length > 0 && row.materialName.length > 0 && row.quantity.length > 0 && parseFloat(row.quantity) > 0 && row.warehouse.length > 0
			);
			const hasAttachment = this.attachments.length > 0;
			return hasValidRow && hasAttachment && !this.isSubmitting;
		}
	},
	methods: {
		displayOrDefault(v, d) {
			if (v == null) return d;
			const s = v;
			return s.length > 0 ? s : d;
		},
		getWarehouseLabelWithDefault(value, d) {
			const option = this.warehouseOptions.find(o => o.value === value) ?? null;
			const label = option != null ? option.label : '';
			return label.length > 0 ? label : d;
		},
		// 处理表格滚动事件
		onTableScroll(e) {
			// 滚动事件处理，可以用于优化滚动体验
			// console.log('表格滚动', e);
		},
		
		// 获取仓库的显示文本
		getWarehouseLabel(value) {
			const option = this.warehouseOptions.find(o => o.value === value) ?? null;
			return option != null ? option.label : '';
		},
		
		// 获取仓库选项的索引
		getWarehouseIndex(value) {
			const index = this.warehouseOptions.findIndex(option => option.value === value);
			return index >= 0 ? index : 0;
		},
		
		onWarehouseChange(e, index) {
			if (index < 0 || index >= this.tableData.length) {
				return;
			}
			let raw = 0;
			if (e != null) {
				const anyE = e;
				const d = anyE.detail;
				if (d != null) {
					const v = d.value;
					if (v != null) {
						raw = v;
					}
				}
			}
			let selectedIndex = 0;
			if (typeof raw === 'number') {
				selectedIndex = raw;
			} else if (typeof raw === 'string') {
				const parsed = parseInt(raw, 10);
				selectedIndex = isNaN(parsed) ? 0 : parsed;
			}
			if (selectedIndex < 0 || selectedIndex >= this.warehouseOptions.length) {
				return;
			}
			this.tableData[index].warehouse = this.warehouseOptions[selectedIndex].value;
		},
		
		// 从仓库服务器函数加载仓库列表
		async fetchWarehouseOptions() {
			try {
				const curRaw = uni.getStorageSync('current_user');
				let company = '';
				if (curRaw != null) {
					const current = curRaw;
					const companyStr = current.company;
					if (companyStr != null && companyStr.length > 0) {
						company = companyStr;
					}
				}
				const params = company.length > 0 ? { action: 'warehouses', company } : { action: 'warehouses' };
				const res = await uniCloud.callFunction({ name: 'inventory', data: params });
				let options = [];
				const rr = res.result;
				if (rr != null && rr.code === 200) {
					const dataRaw = rr.data;
					if (dataRaw != null) {
						const d = dataRaw;
						const warehouses = d.warehouses;
						if (warehouses != null && Array.isArray(warehouses)) {
							const arr = warehouses;
							options = arr.map(w => {
								const s = `${w}`;
								return { value: s, label: s };
							});
						}
					}
				}
				this.warehouseOptions = options;
			} catch (e) {
				console.error('加载仓库列表失败', e);
			}
		},
		
		// 切换物料下拉框显示状态
		toggleMaterialDropdown(index) {
			const current = this.currentDropdownIndex;
			if (current === index) {
				this.tableData[index].showMaterialDropdown = false;
				this.currentDropdownIndex = -1;
				return;
			}
			for (let i = 0; i < this.tableData.length; i++) {
				this.tableData[i].showMaterialDropdown = i === index;
			}
			this.currentDropdownIndex = index;
			this.tableData[index].materialSearchKeyword = '';
			this.loadAllMaterials(index);
		},
		
		// 计算并设置下拉框位置
		positionDropdown(index) {
			const top = 40;
			const left = 0;
			
			// 将位置信息存储到数据中
			this.tableData[index].dropdownTop = top;
			this.tableData[index].dropdownLeft = left;
			
			console.log('设置下拉框位置:', { top, left, index });
		},
		
		// 处理容器点击事件，关闭所有下拉框
		handleContainerClick() {
			// 关闭所有下拉框
			this.tableData.forEach((row, index) => {
				if (row.showMaterialDropdown) {
					this.tableData[index].showMaterialDropdown = false;
				}
			});
			this.currentDropdownIndex = -1;
		},
		
		closeGlobalDropdown() {
			const idx = this.currentDropdownIndex;
			if (idx !== -1 && idx >= 0 && idx < this.tableData.length) {
				this.tableData[idx].showMaterialDropdown = false;
			}
			this.currentDropdownIndex = -1;
		},
		
		onProjectManagerChange(e) {
			let raw = 0;
			if (e != null) {
				const anyE = e;
				const d = anyE.detail;
				if (d != null) {
					const v = d.value;
					if (v != null) {
						raw = v;
					}
				}
			}
			let selectedIndex = 0;
			if (typeof raw === 'number') {
				selectedIndex = raw;
			} else if (typeof raw === 'string') {
				const parsed = parseInt(raw, 10);
				selectedIndex = isNaN(parsed) ? 0 : parsed;
			}
			if (selectedIndex < 0 || selectedIndex >= this.projectManagerOptions.length) {
				return;
			}
			this.selectedProjectManager = this.projectManagerOptions[selectedIndex];
		},
		
		onApproverChange(e) {
			let raw = 0;
			if (e != null) {
				const anyE = e;
				const d = anyE.detail;
				if (d != null) {
					const v = d.value;
					if (v != null) {
						raw = v;
					}
				}
			}
			let selectedIndex = 0;
			if (typeof raw === 'number') {
				selectedIndex = raw;
			} else if (typeof raw === 'string') {
				const parsed = parseInt(raw, 10);
				selectedIndex = isNaN(parsed) ? 0 : parsed;
			}
			if (selectedIndex < 0 || selectedIndex >= this.approverList.length) {
				return;
			}
			this.selectedApprover = this.approverList[selectedIndex];
		},
		
		onRecipientChange(e) {
			let raw = 0;
			if (e != null) {
				const anyE = e;
				const d = anyE.detail;
				if (d != null) {
					const v = d.value;
					if (v != null) {
						raw = v;
					}
				}
			}
			let selectedIndex = 0;
			if (typeof raw === 'number') {
				selectedIndex = raw;
			} else if (typeof raw === 'string') {
				const parsed = parseInt(raw, 10);
				selectedIndex = isNaN(parsed) ? 0 : parsed;
			}
			if (selectedIndex < 0 || selectedIndex >= this.recipientList.length) {
				return;
			}
			this.selectedRecipient = this.recipientList[selectedIndex];
		},
		
		previewAttachment(index) {
			const list = this.attachmentPreviews;
			if (list.length === 0) return
			uni.previewImage({
				urls: list,
				current: index
			})
		},
		
		onMaterialSearch(e, index) {
			let raw = '';
			if (e != null) {
				const anyE = e;
				const d = anyE.detail;
				if (d != null) {
					const v = d.value;
					if (v != null) {
						raw = v;
					}
				}
			}
			const keyword = raw != null ? `${raw}` : '';
			this.tableData[index].materialSearchKeyword = keyword;
			if (this.searchTimeout !== 0) {
				clearTimeout(this.searchTimeout);
			}
			this.searchTimeout = setTimeout(() => {
				if (keyword.trim().length > 0) {
					this.searchMaterials(keyword, index);
				} else {
					this.loadAllMaterials(index);
				}
			}, 300);
		},
		
		// 从下拉框选择物料
		selectMaterialFromDropdown(material, index) {
			const code = material.code;
			const name = material.name;
			const spec1 = material.spec;
			const spec2 = material.specification;
			const unit = material.unit;

			const codeStr = code != null ? code : '';
			const nameStr = name != null ? name : '';
			let specVal = '';
			if (spec1 != null && spec1.length > 0) {
				specVal = spec1;
			} else if (spec2 != null && spec2.length > 0) {
				specVal = spec2;
			}
			const unitStr = unit != null ? unit : '';

			this.tableData[index].materialCode = codeStr;
			this.tableData[index].materialName = nameStr;
			this.tableData[index].specification = specVal;
			this.tableData[index].unit = unitStr;
			
			// 关闭下拉
			this.tableData[index].showMaterialDropdown = false;
			this.currentDropdownIndex = -1;
			
			uni.showToast({
				title: '已选择: ' + codeStr,
				icon: 'success',
				duration: 1000
			});
		},
		
		// 加载所有物料（用于下拉框初始显示）
		async loadAllMaterials(index) {
			try {
				const result = await uniCloud.callFunction({
					name: 'material-category',
					data: {
						action: 'list',
						pageNum: 1,
						pageSize: 50 // 限制显示数量
					}
				});
				let ok = false;
				let list = [];
				const resObj = result.result;
				if (resObj != null) {
					const codeAny = resObj.code;
					let codeNum = 0;
					if (typeof codeAny === 'number') {
						codeNum = codeAny;
					} else if (typeof codeAny === 'string') {
						codeNum = parseInt(codeAny, 10);
					}
					if (codeNum === 200) {
						const dataRaw = resObj.data;
						if (dataRaw != null) {
							const d = dataRaw;
							const listAny = d.list;
							if (listAny != null && Array.isArray(listAny)) {
								list = listAny;
								ok = true;
							}
						}
					}
				}
				if (ok) {
					this.materialSearchResults = list;
				} else {
					this.materialSearchResults = [];
				}
			} catch (e) {
				console.error('加载物料数据失败:', e);
				this.materialSearchResults = [];
			}
		},
		
		// 搜索物料
		async searchMaterials(keyword, index) {
			try {
				const result = await uniCloud.callFunction({
					name: 'material-category',
					data: {
						action: 'search',
						keyword,
						pageNum: 1,
						pageSize: 50
					}
				});
				let ok = false;
				let list = [];
				const resObj = result.result;
				if (resObj != null) {
					const codeAny = resObj.code;
					let codeNum = 0;
					if (typeof codeAny === 'number') {
						codeNum = codeAny;
					} else if (typeof codeAny === 'string') {
						codeNum = parseInt(codeAny, 10);
					}
					if (codeNum === 200) {
						const dataRaw = resObj.data;
						if (Array.isArray(dataRaw)) {
							list = dataRaw;
							ok = true;
						} else if (dataRaw != null) {
							const d = dataRaw;
							const listAny = d.list;
							if (listAny != null && Array.isArray(listAny)) {
								list = listAny;
								ok = true;
							}
						}
					}
				}
				if (ok) {
					this.materialSearchResults = list;
				} else {
					this.materialSearchResults = [];
				}
			} catch (e) {
				console.error('搜索物料数据失败:', e);
				this.materialSearchResults = [];
			}
		},
		
		// 获取过滤后的物料列表
		getFilteredMaterials(keyword) {
			if (!keyword || keyword.trim().length === 0) {
				return this.materialSearchResults;
			}
			const kw = keyword.toLowerCase().trim();
			return this.materialSearchResults.filter(item => {
				const code = item.code || '';
				const name = item.name || '';
				const spec = item.specification || item.spec || '';
				return code.toLowerCase().includes(kw) || 
					   name.toLowerCase().includes(kw) || 
					   spec.toLowerCase().includes(kw);
			});
		},
		
		// 添加新行
		addRow() {
			this.tableData.push({
				warehouse: '',
				materialCode: '',
				materialName: '',
				specification: '',
				unit: '',
				quantity: '',
				remark: '',
				showMaterialDropdown: false,
				materialSearchKeyword: '',
				dropdownTop: 0,
				dropdownLeft: 0
			});
		},
		
		deleteRow(index) {
			if (this.tableData.length <= 1) {
				uni.showToast({
					title: '至少保留一行',
					icon: 'none'
				});
				return;
			}
			this.tableData.splice(index, 1);
		},
		
		// 选择附件
		chooseAttachments() {
			uni.chooseImage({
				count: 9,
				sizeType: ['compressed'],
				sourceType: ['camera', 'album'],
				success: async (res) => {
					const tempFilePaths = res && res.tempFilePaths ? res.tempFilePaths : [];
					if (!tempFilePaths || tempFilePaths.length === 0) return;
					for (let i = 0; i < tempFilePaths.length; i++) {
						const filePath = tempFilePaths[i];
						try {
							const uploadRes = await uniCloud.uploadFile({
								filePath,
								cloudPath: `inbound/${Date.now()}_${Math.floor(Math.random() * 100000)}_${i}.png`
							});
							let fileId = '';
							if (uploadRes != null) {
								const id1 = uploadRes.fileID;
								const id2 = uploadRes.fileId;
								const raw = id1 != null ? id1 : id2;
								if (raw != null) {
									fileId = `${raw}`;
								}
							}
							if (fileId.length > 0) {
								this.attachments.push(fileId);
								this.attachmentPreviews.push(filePath);
							}
						} catch (e) {
							console.error('上传图片失败:', e);
							uni.showToast({
								title: '上传图片失败',
								icon: 'none'
							});
						}
					}
				},
				fail: (err) => {
					console.error('选择图片失败:', err);
					uni.showToast({
						title: '选择图片失败',
						icon: 'none'
					});
				}
			});
		},
		
		// 提交表单
		submitForm() {
			if (this.isSubmitting) return;
			
			const errors = [];
			
			if (!this.selectedProjectManager || this.selectedProjectManager.length === 0) {
				errors.push('请选择开料人');
			}
			if (!this.selectedApprover) {
				errors.push('请选择审批人');
			}
			if (!this.selectedRecipient) {
				errors.push('请选择收货人');
			}
			
			let hasValidRow = false;
			let hasPartialCodeQty = false;
			for (let i = 0; i < this.tableData.length; i++) {
				const row = this.tableData[i];
				const codeRaw = row.materialCode != null ? `${row.materialCode}` : '';
				const qtyRaw = row.quantity != null ? `${row.quantity}` : '';
				const warehouseRaw = row.warehouse != null ? `${row.warehouse}` : '';
				const codeHas = codeRaw.trim().length > 0;
				let qtyHas = false;
				if (qtyRaw.trim().length > 0) {
					const parsed = parseFloat(qtyRaw);
					if (!isNaN(parsed) && parsed > 0) {
						qtyHas = true;
					}
				}
				const warehouseHas = warehouseRaw.trim().length > 0;
				
				if ((codeHas && !qtyHas) || (!codeHas && qtyHas)) {
					hasPartialCodeQty = true;
				}
				
				if (codeHas && qtyHas && warehouseHas) {
					hasValidRow = true;
				}
			}
			if (hasPartialCodeQty) {
				errors.push('存在行物料编码与数量不匹配，请同时填写或同时留空');
			}
			if (!hasValidRow) {
				errors.push('请至少填写一行完整物料信息（物料编码、数量、仓库）');
			}
			
			if (this.attachments.length === 0) {
				errors.push('请上传至少一个附件');
			}
			
			if (errors.length > 0) {
				uni.showModal({
					title: '信息不完整',
					content: errors.join('\n'),
					showCancel: false
				});
				return;
			}
			
			const name = this.selectedProjectManager;
			this.tableData.forEach(row => {
				const codeRaw = row.materialCode != null ? `${row.materialCode}` : '';
				const qtyRaw = row.quantity != null ? `${row.quantity}` : '';
				const warehouseRaw = row.warehouse != null ? `${row.warehouse}` : '';
				const codeHas = codeRaw.trim().length > 0;
				let qtyHas = false;
				if (qtyRaw.trim().length > 0) {
					const parsed = parseFloat(qtyRaw);
					if (!isNaN(parsed) && parsed > 0) {
						qtyHas = true;
					}
				}
				const warehouseHas = warehouseRaw.trim().length > 0;
				if (codeHas && qtyHas && warehouseHas) {
					row.remark = name;
				}
			});
			
			const approverName = this.selectedApprover != null ? this.selectedApprover.name : '';
			const warehousesSet = {};
			this.tableData.forEach(row => {
				const codeRaw = row.materialCode != null ? `${row.materialCode}` : '';
				const qtyRaw = row.quantity != null ? `${row.quantity}` : '';
				const warehouseRaw = row.warehouse != null ? `${row.warehouse}` : '';
				const codeHas = codeRaw.trim().length > 0;
				let qtyHas = false;
				if (qtyRaw.trim().length > 0) {
					const parsed = parseFloat(qtyRaw);
					if (!isNaN(parsed) && parsed > 0) {
						qtyHas = true;
					}
				}
				const warehouseHas = warehouseRaw.trim().length > 0;
				if (codeHas && qtyHas && warehouseHas) {
					if (warehouseRaw.length > 0) {
						warehousesSet[warehouseRaw] = true;
					}
				}
			});
			const warehouseKeys = Object.keys(warehousesSet);
			let warehouseInfo = '';
			if (warehouseKeys.length === 0) {
				warehouseInfo = '无';
			} else {
				const labels = warehouseKeys.map(v => this.getWarehouseLabel(v) || v);
				warehouseInfo = labels.join('，');
			}
			const pmName = name;
			const recipientName = this.selectedRecipient != null
				? ((this.selectedRecipient.displayName != null && `${this.selectedRecipient.displayName}`.length > 0)
					? `${this.selectedRecipient.displayName}`
					: (this.selectedRecipient.name != null && `${this.selectedRecipient.name}`.length > 0
						? `${this.selectedRecipient.name}`
						: (this.selectedRecipient.username != null ? `${this.selectedRecipient.username}` : '')))
				: '';
			const contentLines = [
				`审批人：${approverName}`,
				`收货人：${recipientName}`,
				`开料项目经理：${pmName}`,
				`仓库信息：${warehouseInfo}`
			];
			const content = contentLines.join('\n');
			uni.showModal({
				title: '请确认关键信息',
				content,
				success: (res) => {
					if (res && res.confirm) {
						this.confirmSubmit();
					}
				}
			});
		},
		
		async loadApproverList() {
			try {
				const curRaw = uni.getStorageSync('current_user');
				let company = '';
				let department = '';
				if (curRaw != null) {
					const current = curRaw;
					const companyStr = current.company;
					if (companyStr != null && companyStr.length > 0) {
						company = companyStr;
					}
					const dep1 = current.department;
					const dep2 = current.dept;
					if (dep1 != null && `${dep1}`.length > 0) {
						department = `${dep1}`;
					} else if (dep2 != null && `${dep2}`.length > 0) {
						department = `${dep2}`;
					}
				}
				const res = await uniCloud.callFunction({
					name: 'users',
					data: {
						action: 'getByRole',
						data: {
							role: 'manger',
							company,
							department
						}
					}
				});
				let approvers = [];
				const rr = res.result;
				if (rr != null && rr.code === 200) {
					const dataRaw = rr.data;
					if (dataRaw != null && Array.isArray(dataRaw)) {
						approvers = dataRaw;
					}
				} else {
					const msgRaw = rr != null ? rr.message : null;
					const msgStr = msgRaw != null ? `${msgRaw}` : '';
					const msg = msgStr.length > 0 ? msgStr : '加载审批人员失败';
					uni.showToast({
						title: msg,
						icon: 'none'
					});
				}
				this.approverList = (Array.isArray(approvers) ? approvers : []).filter((u) => {
					const username = u && u.username != null ? `${u.username}`.trim() : '';
					return username === '朱国';
				});
				this.selectedApprover = null;
				if (this.approverList.length === 1) {
					this.selectedApprover = this.approverList[0];
				}
			} catch (e) {
				console.error('加载审批人员列表失败:', e);
				uni.showToast({
					title: '加载审批人员失败',
					icon: 'none'
				});
				this.approverList = [];
			}
		},
		
		async loadRecipientList() {
			try {
				const curRaw = uni.getStorageSync('current_user');
				let company = '';
				if (curRaw != null) {
					const current = curRaw;
					const companyStr = current.company;
					if (companyStr != null && companyStr.length > 0) {
						company = companyStr;
					}
				}
				const res = await uniCloud.callFunction({
					name: 'users',
					data: {
						action: 'getByRole',
						data: {
							role: 'out_house',
							company
						}
					}
				});
				let recipients = [];
				const rr = res.result;
				if (rr != null && rr.code === 200) {
					const dataRaw = rr.data;
					if (dataRaw != null && Array.isArray(dataRaw)) {
						recipients = dataRaw;
					}
				} else {
					const msgRaw = rr != null ? rr.message : null;
					const msgStr = msgRaw != null ? `${msgRaw}` : '';
					const msg = msgStr.length > 0 ? msgStr : '加载收货人员失败';
					uni.showToast({
						title: msg,
						icon: 'none'
					});
				}
				const mapped = (Array.isArray(recipients) ? recipients : []).map(u => {
					const nameStr = u && u.name != null ? `${u.name}` : '';
					const userStr = u && u.username != null ? `${u.username}` : '';
					const base = nameStr.trim().length > 0 ? nameStr.trim() : userStr.trim();
					return Object.assign({}, u, { displayName: base });
				});
				this.recipientList = mapped;
				if (this.recipientList.length === 1) {
					this.selectedRecipient = this.recipientList[0];
				}
			} catch (e) {
				console.error('加载收货人员列表失败:', e);
				uni.showToast({
					title: '加载收货人员失败',
					icon: 'none'
				});
				this.recipientList = [];
			}
		},
		
		// 选择审批人员
		selectApprover(approver) {
			this.selectedApprover = approver;
		},
		
		// 关闭审批人员选择弹窗
		closeApprovalModal() {
			this.showApprovalModal = false;
			this.selectedApprover = null;
		},
		
		// 确认提交
		async confirmSubmit() {
			if (!this.selectedApprover) return;
			
			this.isSubmitting = true;
			try {
				const curRaw = uni.getStorageSync('current_user');
				let company = '';
				let creator = 'admin';
				if (curRaw != null) {
					const current = curRaw;
					const companyStr = current.company;
					if (companyStr != null && companyStr.length > 0) {
						company = companyStr;
					}
					const usernameStr = current.username;
					if (usernameStr != null && usernameStr.length > 0) {
						creator = usernameStr;
					}
				}
				
				const validMaterials = this.tableData.filter(row => {
					const codeRaw = row.materialCode != null ? `${row.materialCode}` : '';
					const qtyRaw = row.quantity != null ? `${row.quantity}` : '';
					const warehouseRaw = row.warehouse != null ? `${row.warehouse}` : '';
					const codeHas = codeRaw.trim().length > 0;
					let qtyHas = false;
					if (qtyRaw.trim().length > 0) {
						const parsed = parseFloat(qtyRaw);
						if (!isNaN(parsed) && parsed > 0) {
							qtyHas = true;
						}
					}
					const warehouseHas = warehouseRaw.trim().length > 0;
					return codeHas && qtyHas && warehouseHas;
				});
				
				const payload = {
					materials: validMaterials,
					creator,
					company,
					approver: this.selectedApprover.username,
					recipient: this.selectedRecipient ? this.selectedRecipient.username : '',
					attachments: this.attachments
				};
				
				const res = await uniCloud.callFunction({
					name: 'inbound-order',
					data: {
						action: 'create',
						data: payload
					}
				});
				
				const rr = res.result;
				if (rr != null && rr.code === 200) {
					uni.showToast({
						title: '提交成功',
						icon: 'success'
					});
					
					// 清空表单
					this.tableData = [{
						warehouse: '',
						materialCode: '',
						materialName: '',
						specification: '',
						unit: '',
						quantity: '',
						remark: '',
						showMaterialDropdown: false,
						materialSearchKeyword: '',
						dropdownTop: 0,
						dropdownLeft: 0
					}];
					this.attachments = [];
					this.attachmentPreviews = [];
					this.selectedProjectManager = '';
					
					// 关闭弹窗
					this.closeApprovalModal();
					
					// 延迟跳转到列表页
					setTimeout(() => {
						uni.navigateBack();
					}, 1500);
				} else {
					const msgRaw = rr != null ? rr.message : null;
					const msgStr = msgRaw != null ? `${msgRaw}` : '';
					const msg = msgStr.length > 0 ? msgStr : '提交失败';
					uni.showToast({
						title: msg,
						icon: 'none'
					});
				}
			} catch (e) {
				console.error('提交失败:', e);
				uni.showToast({
					title: '提交失败',
					icon: 'none'
				});
			} finally {
				this.isSubmitting = false;
			}
		}
	},
	onLoad() {
		this.fetchWarehouseOptions();
		this.loadAllMaterials(0);
		this.loadApproverList();
		this.loadRecipientList();
	}
}
</script>

<style>
.container {
	padding: 20px 20px 80px;
	background-color: #f5f7fa;
	min-height: 100vh;
	box-sizing: border-box;
}

.header {
	margin-bottom: 10px;
	text-align: center;
}

.page-title {
	font-size: 18px;
	font-weight: bold;
	color: #303133;
}

.material-table-container {
	background-color: transparent;
	border: 1px solid #ebeef5;
	border-radius: 4px;
	margin-bottom: 20px;
}

.material-table-detail {
	width: 100%;
}

.table-content {
	width: 100%;
	overflow-x: auto;
}

.table-inner {
	min-width: 650px;
}

/* #ifdef H5 */
.table-inner {
	width: 1100px;
	min-width: 1100px;
}
/* #endif */

.table-header {
	display: flex;
	font-weight: bold;
	color: #ffffff;
	border-bottom: 1px solid #ebeef5;
	background-image: linear-gradient(90deg, #4c7eb3 0%, #4c7eb3 50%, #4c7eb3 100%);
}

.table-row {
	display: flex;
	border-bottom: 1px solid #d2d4da;
}

.table-row:last-child {
	border-bottom: none;
}

.col-idx {
	width: 25px;
	flex-shrink: 0;
}

.col-warehouse {
	width: 60px;
	flex-shrink: 0;
}

.col-code {
	width: 90px;
	flex-shrink: 0;
}

.col-name {
	width: 70px;
	flex-shrink: 0;
}

.col-spec {
	width: 80px;
	flex-shrink: 0;
}

.col-unit {
	width: 50px;
	flex-shrink: 0;
}

.col-qty {
	width: 60px;
	flex-shrink: 0;
}

.col-remark {
	width: 65px;
	flex-shrink: 0;
}

.col-actions {
	width: 60px;
	flex-shrink: 0;
}

/* #ifdef H5 */
.col-idx {
	width: 6%;
	flex: 0 0 6%;
}

.col-warehouse {
	width: 15%;
	flex: 0 0 15%;
}

.col-code {
	width: 10%;
	flex: 0 0 10%;
}

.col-name {
	width: 15%;
	flex: 0 0 15%;
}

.col-spec {
	width: 10%;
	flex: 0 0 10%;
}

.col-unit {
	width: 10%;
	flex: 0 0 10%;
}

.col-qty {
	width: 10%;
	flex: 0 0 10%;
}

.col-remark {
	width: 10%;
	flex: 0 0 10%;
}

.col-actions {
	width: 9%;
	flex: 0 0 9%;
}
/* #endif */

.header-cell-index, .header-cell-narrow, .header-cell {
	padding: 4px 4px;
	text-align: center;
	border-right: 1px solid #ebeef5;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 12px;
	background-color: transparent;
}

.header-cell:last-child {
	border-right: none;
}

.table-cell-index, .table-cell-narrow, .table-cell {
	padding: 4px;
	border-right: 1px solid #ebeef5;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 11px;
}

.table-cell:last-child {
	border-right: none;
}

.table-input {
	width: 100%;
	height: 32px;
	border: 1px solid #dcdfe6;
	border-radius: 4px;
	padding: 0 8px;
	font-size: 11px;
	text-align: center;
}

.table-picker {
	width: 100%;
	height: 32px;
	border: 1px solid #dcdfe6;
	border-radius: 4px;
	padding: 0 8px;
	font-size: 11px;
	background-color: #fff;
	text-align: center;
}

.picker-text {
	height: 100%;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 10px;
}

/* #ifdef H5 */
.table-cell-narrow.col-warehouse .table-picker {
	position: relative;
	display: flex;
	align-items: center;
	justify-content: center;
}

.table-cell-narrow.col-warehouse .picker-text {
	width: 100%;
	height: 100%;
	line-height: 32px;
	text-align: center;
	display: flex;
	align-items: center;
	justify-content: center;
	position: relative;
	padding: 0 16px;
	box-sizing: border-box;
}

.table-cell-narrow.col-warehouse .picker-text::after {
	content: '▼';
	position: absolute;
	right: 4px;
	top: 50%;
	transform: translateY(-50%);
	font-size: 10px;
	color: #909399;
	line-height: 1;
}

.table-cell-narrow.col-code .material-dropdown {
	position: relative;
	display: flex;
	align-items: center;
	justify-content: center;
}

.table-cell-narrow.col-code .dropdown-display {
	position: relative;
	width: 100%;
	height: 100%;
	display: flex;
	align-items: center;
	justify-content: center;
}

.table-cell-narrow.col-code .dropdown-text {
	width: 100%;
	height: 100%;
	line-height: 32px;
	display: flex;
	align-items: center;
	justify-content: center;
	text-align: center;
	font-size: 10px;
	padding: 0 16px;
	box-sizing: border-box;
}

.table-cell-narrow.col-code .dropdown-arrow {
	position: absolute;
	right: 4px;
	top: 50%;
	transform: translateY(-50%);
	font-size: 10px;
	color: #909399;
	line-height: 1;
}

.table-cell-narrow.col-code .dropdown-arrow-up {
	transform: translateY(-50%) rotate(180deg);
}
/* #endif */

.delete-btn {
	width: 50px;
	height: 26px;
	font-size: 10px;
	background: #ff4757;
	color: #fff;
	border: none;
	border-radius: 4px;
}

.material-dropdown-cell {
	position: relative;
}

.material-dropdown {
	width: 100%;
	height: 32px;
	border: 1px solid #dcdfe6;
	border-radius: 4px;
	padding: 0 8px;
	background-color: #fff;
	display: flex;
	align-items: center;
	justify-content: space-between;
}

.dropdown-display {
	display: flex;
	align-items: center;
	justify-content: space-between;
	width: 100%;
}

.dropdown-text {
	flex: 1;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	font-size: 10px;
}

.dropdown-arrow {
	font-size: 12px;
	color: #c0c4cc;
	transition: transform 0.3s;
}

.dropdown-arrow-up {
	transform: rotate(180deg);
}

.material-dropdown-options {
	position: absolute;
	top: 40px;
	left: 0;
	width: 300px;
	background-color: #fff;
	border: 1px solid #dcdfe6;
	border-radius: 4px;
	box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
	z-index: 1000;
}

.dropdown-search {
	padding: 10px;
	border-bottom: 1px solid #ebeef5;
}

.dropdown-search-input {
	width: 100%;
	height: 32px;
	border: 1px solid #dcdfe6;
	border-radius: 4px;
	padding: 0 8px;
	font-size: 14px;
}

.dropdown-options-list {
	max-height: 200px;
}

.dropdown-option {
	padding: 10px;
	border-bottom: 1px solid #f0f0f0;
}

.dropdown-option:last-child {
	border-bottom: none;
}

.material-dropdown-global-overlay {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background-color: rgba(0, 0, 0, 0.3);
	z-index: 9999;
	display: flex;
	align-items: flex-end;
	justify-content: center;
}

.material-dropdown-global-panel {
	width: 100%;
	max-height: 70%;
	background-color: #fff;
	border-top-left-radius: 8px;
	border-top-right-radius: 8px;
}

.material-code {
	font-weight: bold;
	color: #303133;
	margin-bottom: 4px;
}

.material-name {
	color: #606266;
	font-size: 14px;
	margin-bottom: 4px;
}

.material-spec {
	color: #909399;
	font-size: 12px;
}

.no-data {
	padding: 20px;
	text-align: center;
	color: #909399;
}

.attachments-preview {
	margin-bottom: 20px;
}

.attachments-preview-title {
	font-size: 16px;
	font-weight: bold;
	margin-bottom: 10px;
	color: #303133;
}

.attachments-preview-list {
	display: flex;
	flex-wrap: wrap;
}

.attachments-preview-item {
	width: 80px;
	height: 80px;
	margin-right: 10px;
	margin-bottom: 10px;
	position: relative;
}

.attachments-preview-image {
	width: 100%;
	height: 100%;
	border-radius: 4px;
}

.attachments-preview-index {
	position: absolute;
	bottom: 0;
	left: 0;
	right: 0;
	background-color: rgba(0, 0, 0, 0.5);
	color: #fff;
	font-size: 12px;
	text-align: center;
	padding: 2px 0;
	border-bottom-left-radius: 4px;
	border-bottom-right-radius: 4px;
}

.project-manager-section {
	display: flex;
	align-items: center;
	justify-content: flex-start;
	margin-top: 10px;
}

.project-manager-label {
	margin-right: 10px;
	font-size: 12px;
	color: #606266;
	white-space: nowrap;
}

.project-manager-picker {
	flex: 1;
	height: 32px;
	border: 1px solid #dcdfe6;
	border-radius: 4px;
	padding: 0 8px;
	background-color: #fff;
}

.project-manager-picker-text {
	height: 100%;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 12px;
	color: #303133;
}

.project-manager-fill-btn {
	margin-left: 5px;
	width: 90px;
	height: 32px;
	display: flex;
	align-items: center;
	justify-content: center;
	background-color: #17a2b8;
	color: #fff;
	font-size: 12px;
	border-radius: 4px;
}

.approver-section {
	display: flex;
	align-items: center;
	justify-content: flex-start;
	margin-top: 10px;
}

.approver-label {
	margin-right: 10px;
	font-size: 12px;
	color: #606266;
	white-space: nowrap;
}

.approver-picker {
	flex: 1;
	height: 32px;
	border: 1px solid #dcdfe6;
	border-radius: 4px;
	padding: 0 8px;
	background-color: #fff;
}

.approver-picker-text {
	height: 100%;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 12px;
	color: #303133;
}

.selection-row {
	display: block;
}

/* #ifdef H5 */
.selection-row {
	display: flex;
	align-items: center;
	gap: 15px;
	margin-top: 10px;
	width: 50vw;
	min-width: 50vw;
	max-width: 50vw;
	margin-left: auto;
	margin-right: auto;
}

.selection-row .project-manager-section,
.selection-row .approver-section {
	flex: 1;
	margin-top: 0;
	display: flex;
	flex-direction: row;
	align-items: center;
}

.selection-row .project-manager-label,
.selection-row .approver-label {
	margin-right: 8px;
	margin-bottom: 0;
	font-size: 11px;
}

.selection-row .project-manager-picker,
.selection-row .approver-picker {
	flex: 1;
	width: auto;
	height: 26px;
	padding: 0 6px;
	display: flex;
	align-items: center;
	position: relative;
}

.selection-row .project-manager-picker-text,
.selection-row .approver-picker-text {
	width: 100%;
	height: 26px;
	line-height: 26px;
	display: flex;
	align-items: center;
	justify-content: center;
	text-align: center;
	position: relative;
	padding: 0 16px;
	box-sizing: border-box;
}

.selection-row .project-manager-picker-text::after,
.selection-row .approver-picker-text::after {
	content: '▼';
	position: absolute;
	right: 5px;
	top: 50%;
	transform: translateY(-50%);
	font-size: 10px;
	color: #909399;
	line-height: 1;
}

.bottom-tips {
	width: 50vw;
	min-width: 50vw;
	max-width: 50vw;
	margin-left: auto;
	margin-right: auto;
}

.bottom-buttons {
	width: 50vw;
	min-width: 50vw;
	max-width: 50vw;
	margin-left: auto;
	margin-right: auto;
}
/* #endif */

.bottom-tips {
	margin-top: 15px;
	margin-bottom: 4px;
}

.bottom-tip-line {
	display: block;
	font-size: 11px;
	color: #909399;
	line-height: 1.6;
}

.bottom-tip-line-strong {
	color: #ff0000;
	font-weight: bold;
}

.bottom-buttons {
	display: flex;
	justify-content: space-between;
	margin-top: 20px;
}

.bottom-btn {
	width: 70px;
	height: 30px;
	display: flex;
	align-items: center;
	justify-content: center;
	text-align: center;
	line-height: 30px;
	padding: 0;
	border-radius: 3px;
	font-size: 10px;
	font-weight: bold;
	letter-spacing: 2px;
}

.add-btn {
	background-color: #e6a23c;
	color: #fff;
}

.upload-btn {
	background-color: #55a130;
	color: #fff;
}

.submit-btn {
	background-color: #55aaff;
	color: #fff;
}

.modal-overlay {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background-color: rgba(0, 0, 0, 0.5);
	display: flex;
	align-items: center;
	justify-content: center;
	z-index: 1000;
}

.modal-content {
	width: 80%;
	max-width: 400px;
	background-color: #fff;
	border-radius: 8px;
	overflow: hidden;
}

.modal-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 15px;
	border-bottom: 1px solid #ebeef5;
}

.modal-title {
	font-size: 18px;
	font-weight: bold;
	color: #303133;
}

.modal-close {
	font-size: 20px;
	color: #909399;
	cursor: pointer;
}

.modal-body {
	max-height: 300px;
	padding: 0;
}

.approver-list {
	padding: 0;
}

.approver-item {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 15px;
	border-bottom: 1px solid #f0f0f0;
}

.approver-item:last-child {
	border-bottom: none;
}

.approver-item.selected {
	background-color: #f0f9ff;
}

.approver-info {
	flex: 1;
}

.approver-name {
	font-size: 16px;
	color: #303133;
	margin-bottom: 4px;
}

.approver-dept {
	font-size: 14px;
	color: #909399;
}

.check-icon {
	color: #409eff;
	font-size: 18px;
}

.modal-footer {
	display: flex;
	justify-content: space-between;
	padding: 15px;
	border-top: 1px solid #ebeef5;
}

.modal-btn {
	padding: 8px 15px;
	border-radius: 4px;
	font-size: 14px;
}

.cancel-btn {
	background-color: #f0f0f0;
	color: #606266;
}

.confirm-btn {
	background-color: #409eff;
	color: #fff;
}

.confirm-btn:disabled {
	background-color: #a0cfff;
}

/* 添加点击效果 */
.bottom-btn:active {
	transform: scale(0.95);
	transition: transform 0.1s;
}

.approver-item:active {
	background-color: #f5f7fa;
}

.dropdown-option:active {
	background-color: #f5f7fa;
}
</style>
