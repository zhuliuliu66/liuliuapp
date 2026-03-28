<template>
	<view class="container">
		<view class="header">
			<text class="page-title">出库单</text>
		</view>
		
		<!-- 物料信息表格 -->
		<view class="material-table-container">
			<scroll-view class="material-table-detail" scroll-x="true" scroll-y="false" @scroll="onTableScroll">
				<view class="table-content">
					<view class="table-header">
						<view class="header-cell col-index">序号</view>
						<view class="header-cell-wide col-project">工程名称</view>
						<view class="header-cell-narrow col-code">物料编码</view>
						<view class="header-cell col-name">物料名称</view>
						<view class="header-cell col-spec">规格型号</view>
						<view class="header-cell col-unit">单位</view>
						<view class="header-cell col-warehouse">仓库</view>
						<view class="header-cell col-qty">数量</view>
						<view class="header-cell col-remark">备注</view>
						<view class="header-cell col-actions">操作</view>
					</view>
					<view class="table-body">
						<view v-for="(row, index) in tableData" :key="index" class="table-row">
							<view class="table-cell col-index">
								{{ index + 1 }}
							</view>
							<view class="table-cell project-search-cell col-project" @tap.stop="handleProjectCellTap(index, row.projectName)">
								<view
									class="project-display"
									:class="{
										'placeholder-text': String(row.projectName != null ? row.projectName : '').trim().length === 0
									}"
								>
									{{ String(row.projectName != null ? row.projectName : '').trim().length > 0 ? row.projectName : '选择工程' }}
								</view>
							</view>
							<view class="table-cell-narrow col-code" @tap.stop="handleSimpleCellTap('物料编码', row.materialCode)">
								<view class="project-display">
									{{ String(row.materialCode != null ? row.materialCode : '').trim().length > 0 ? row.materialCode : '自动填充' }}
								</view>
							</view>
							<view class="table-cell col-name" @tap.stop="handleSimpleCellTap('物料名称', row.materialName)">
								<view class="project-display">
									{{ String(row.materialName != null ? row.materialName : '').trim().length > 0 ? row.materialName : '自动填充' }}
								</view>
							</view>
							<view class="table-cell col-spec" @tap.stop="handleSimpleCellTap('规格型号', row.specification)">
								<view class="project-display">
									{{ String(row.specification != null ? row.specification : '').trim().length > 0 ? row.specification : '自动填充' }}
								</view>
							</view>
						<view class="table-cell col-unit" @tap.stop="handleSimpleCellTap('单位', row.unit)">
							<view class="project-display">
								{{ String(row.unit != null ? row.unit : '').trim().length > 0 ? row.unit : '自动填充' }}
							</view>
						</view>
						<!-- 仓库 - 下拉选择�?-->
						<view class="table-cell col-warehouse">
					<picker class="table-picker"
						:value="getWarehouseIndexForRange(row.warehouse)"
						:range="warehouseRange"
						range-key="label"
						@change="onWarehouseChange($event, index)">
					<view class="picker-text">
						{{ String(getWarehouseLabel(row.warehouse)).length > 0 ? getWarehouseLabel(row.warehouse) : '选择仓库' }}
					</view>
					</picker>
						</view>
						<!-- 数量 - 数字输入�?-->
						<view class="table-cell col-qty" @tap.stop="handleSimpleCellTap('数量', row.quantity)">
							<view class="project-display">
								{{ String(row.quantity != null ? row.quantity : '').trim().length > 0 ? row.quantity : '自动填充' }}
							</view>
						</view>
							<!-- 备注 - 输入�?-->
							<view class="table-cell col-remark" @tap.stop="handleSimpleCellTap('备注', row.remark)">
								<input class="table-input" 
									:id="`remark_${index}`"
									:name="`remark_${index}`"
									v-model="row.remark" 
									placeholder="手动输入" />
							</view>
							<!-- 操作 - 删除按钮 -->
							<view class="table-cell col-actions">
								<button 
									class="delete-btn" 
									@click="deleteRow(index)">删除</button>
							</view>
						</view>
					</view>
				</view>
				</scroll-view>
			</view>
        <!-- 友情提醒 -->
        <view class="table-tip">
            <text class="tip-text">选择工程名称，自动导入物料，向右拖动表格可查看更多信息。</text>
        </view>
        
        <!-- 表单下方快捷操作 -->
        <view class="direct-actions">
            <view class="direct-row">
                <text class="direct-label">选择领料人员</text>
                <picker :value="workerSelectedIndex >= 0 ? workerSelectedIndex : 0" :range="workers" range-key="displayName" @change="onWorkerPickerChange">
                    <view class="picker-display" :class="{ 'picker-display-disabled': isCurrentWorkerBlocked() }">
                        {{ workerSelectedIndex >= 0 ? (workers[workerSelectedIndex] && workers[workerSelectedIndex].displayName) : '请选择领料人员' }}
                    </view>
                </picker>
            </view>
            <view class="direct-row">
                <text class="direct-label">选择审批人员</text>
                <picker :value="approverModal.selectedIndex >= 0 ? approverModal.selectedIndex : 0" :range="approverModal.list" range-key="name" @change="onApproverPickerChange">
                    <view class="picker-display">{{ approverModal.selectedIndex >= 0 ? (approverModal.list[approverModal.selectedIndex] && approverModal.list[approverModal.selectedIndex].name) : '请选择审批人' }}</view>
                </picker>
            </view>
            <view class="direct-row">
                <text class="direct-label">选择仓库管理员</text>
                <picker :value="warehouseAdminSelectedIndex >= 0 ? warehouseAdminSelectedIndex : 0" :range="warehouseAdmins" range-key="name" @change="onWarehouseAdminPickerChange">
                    <view class="picker-display">{{ warehouseAdminSelectedIndex >= 0 ? (warehouseAdmins[warehouseAdminSelectedIndex] && warehouseAdmins[warehouseAdminSelectedIndex].name) : '请选择仓库管理员' }}</view>
                </picker>
            </view>
            <view class="direct-row">
                <text class="direct-label">选择出库仓库</text>
				<picker :value="bulkWarehouseIndex >= 0 ? (bulkWarehouseIndex + 1) : 0" :range="warehouseRange" range-key="label" @change="onBulkWarehouseChange">
                    <view class="picker-display">{{ String(bulkWarehouseLabel).trim().length > 0 ? bulkWarehouseLabel : '请选择仓库' }}</view>
                </picker>
                <view class="apply-wrapper" @mouseenter="showBulkTip = true" @mouseleave="showBulkTip = false">
                    <button class="apply-btn" @click="applyBulkWarehouse" title="批量填充只是填充单据内仓库值为空的单元格，已经单独选择过仓库的值不会被覆盖">填充仓库</button>
                    <view class="bulk-tip" v-show="showBulkTip"><text>批量填充只是填充单据内仓库值为空的单元格，已经单独选择过仓库的值不会被覆盖</text></view>
                </view>
            </view>
        </view>
		
        <!-- 底部操作按钮 -->
        <view class="bottom-buttons">
            <button class="bottom-btn import-btn" @click="importData">增加行</button>
            <button class="bottom-btn NEX-btn" @click="saveDraftOutbound">保存草稿</button>
            <button class="bottom-btn submit-btn" @click="submitDirect">提交审核</button>
            <button class="bottom-btn preview-btn" @click="mergeAndPreview">合并预览</button>
        </view>

		<!-- 合并及预览弹窗 -->
		<view v-if="previewModal.visible" class="preview-modal-overlay" @click="closePreview">
			<view class="preview-modal" @click.stop>
				<view class="preview-header">
					<text class="preview-title">出库单（ID：{{ previewModal.id }}）</text>
				</view>
				<view class="preview-subtitle">
					<text>工程名称：{{ previewModal.projectTitle }}</text>
				</view>
                <scroll-view class="preview-table-scroll" scroll-x="true" scroll-y="false">
                    <view class="preview-table">
                        <view class="preview-thead">
                            <text class="th-idx">序号</text>
                            <text class="th-code">物料编码</text>
                            <text class="th-name">物料名称</text>
                            <text class="th-spec">规格型号</text>
                            <text class="th-unit">单位</text>
                            <text class="th-wh">仓库</text>
                            <text class="th-qty">数量</text>
                        </view>
                        <view class="preview-tbody">
                            <view class="preview-row" v-for="(item, i) in previewModal.items" :key="item.materialCode + '_' + i">
                                <text class="td-idx">{{ i + 1 }}</text>
                                <text class="td-code">{{ item.materialCode }}</text>
                                <text class="td-name">{{ item.materialName }}</text>
                                <text class="td-spec">{{ item.specification }}</text>
                                <text class="td-unit">{{ item.unit }}</text>
                                    <text class="td-wh">{{ item.warehouse }}</text>
                                <text class="td-qty">{{ item.quantity }}</text>
                            </view>
                        </view>
                    </view>
                </scroll-view>
				<view class="preview-actions">
					<button class="preview-btn" @click="closePreview">关闭</button>
				</view>
			</view>
		</view>

		<view v-if="cellPreview.visible" class="preview-modal-overlay" @click="closeCellPreview">
			<view class="preview-modal cell-preview-modal" @click.stop>
				<view class="preview-header">
					<text class="preview-title">{{ cellPreview.title }}</text>
				</view>
				<scroll-view style="max-height:260px" scroll-y="true">
					<view class="cell-preview-content">
						<text class="cell-preview-text">{{ cellPreview.content }}</text>
					</view>
				</scroll-view>
				<view class="preview-actions">
					<button class="preview-btn" @click="closeCellPreview">关闭</button>
				</view>
			</view>
		</view>

		<view v-if="projectModal.visible" class="preview-modal-overlay" @click="closeProjectModal">
			<view class="preview-modal project-modal" @click.stop>
				<view class="preview-header">
					<text class="preview-title">选择工程</text>
				</view>
                <view class="approver-form project-modal-form">
                    <view class="form-row">
                        <text class="form-label">工程名称</text>
                        <input
                            class="direct-input project-modal-input"
                            v-model="projectModal.keyword"
                            placeholder="输入工程名称关键字"
                            @input="onProjectModalInput"
                        />
                    </view>
                </view>
                <scroll-view style="max-height:260px" scroll-y="true">
                    <view
                        v-for="project in getFilteredProjects(projectModal.keyword)"
                        :key="project.value"
                        class="project-option"
                        @click="handleProjectOptionClick(project)"
                    >
                        <view class="project-info">
                            <view class="project-name-row">
                                <text class="project-name-text">{{ project.label }}</text>
                                <text
                                  v-if="isProjectFullyUsed(project)"
                                  class="project-unavailable-flag"
                                >
                                  （不可选）
                                </text>
                            </view>
                            <view
                              class="project-used-summary-row"
                              v-if="getUsedMaterialCount(project) > 0"
                            >
                              <text class="project-used-summary-text">
                                {{ getUsedMaterialCount(project) }} 种物料不可选，已在其他单据使用，
                              </text>
                              <text
                                class="project-used-summary-link"
                                @click.stop="openUsedMaterialModal(project)"
                              >
                                查看详情
                              </text>
                            </view>
                            <view class="project-count">{{ project.materialCount }} 种物料</view>
                        </view>
                    </view>
                    <view
                        v-if="String(projectModal.keyword != null ? projectModal.keyword : '').trim().length >= projectSearchMinLen && getFilteredProjects(projectModal.keyword).length === 0"
                        class="project-empty"
                    >
                        暂无匹配工程
                    </view>
                    <view
                        v-else-if="String(projectModal.keyword != null ? projectModal.keyword : '').trim().length < projectSearchMinLen"
                        class="project-empty"
                    >
                        请输入至少 {{ projectSearchMinLen }} 个字
                    </view>
                    <view
                        v-if="projectPagination.hasMore && String(projectModal.keyword != null ? projectModal.keyword : '').trim().length >= projectSearchMinLen"
                        class="load-more"
                        @click="loadMoreProjectsInModal"
                    >
                        加载更多
                    </view>
                </scroll-view>
				<view class="preview-actions">
					<button class="preview-btn cancel-btn" style="background:#ccc;color:#333" @click="closeProjectModal">取消</button>
				</view>
			</view>
		</view>

    <view v-if="usedMaterialModal.visible" class="preview-modal-overlay" @click="closeUsedMaterialModal">
      <view class="preview-modal used-material-modal" @click.stop>
        <view class="preview-header">
          <text class="preview-title">{{ usedMaterialModal.projectName }} 已使用物料</text>
        </view>
        <scroll-view style="max-height:260px" scroll-y="true" scroll-x="true">
          <view class="used-material-scroll-inner">
            <view class="used-material-table">
            <view class="used-material-header">
              <text class="used-col-code">物料编码</text>
              <text class="used-col-name">物料名称</text>
              <text class="used-col-spec">规格型号</text>
              <text class="used-col-unit">单位</text>
              <text class="used-col-qty">数量</text>
              <text class="used-col-order">单据编号</text>
            </view>
            <view
              v-for="item in usedMaterialModal.records"
              :key="item.materialCode"
              class="used-material-row"
            >
              <text class="used-col-code">{{ item.materialCode }}</text>
              <text class="used-col-name">{{ item.materialName }}</text>
              <text class="used-col-spec">{{ item.specification }}</text>
              <text class="used-col-unit">{{ item.unit }}</text>
              <text class="used-col-qty">{{ item.quantity }}</text>
              <view class="used-col-order used-order-list">
                <text
                  v-for="(no, idx) in item.orderNumbers"
                  :key="no + '_' + idx"
                  class="used-order-link"
                  @click.stop="handleUsedOrderClick(item, idx)"
                >
                  {{ no }}<text v-if="idx < item.orderNumbers.length - 1">、</text>
                </text>
              </view>
            </view>
          </view>
          </view>
        </scroll-view>
        <view class="preview-actions">
          <button class="preview-btn" @click="closeUsedMaterialModal">关闭</button>
        </view>
      </view>
    </view>

		<!-- 审批人选择弹窗 -->
		<!-- 仓库选择弹窗 -->
		<view v-if="warehouseModal.visible" class="preview-modal-overlay" @click="closeWarehouseModal">
			<view class="preview-modal" @click.stop>
				<view class="preview-header">
					<text class="preview-title">选择仓库</text>
				</view>
                <view class="approver-form">
                    <picker :value="warehouseModal.selectedIndex >= 0 ? warehouseModal.selectedIndex : 0" :range="warehouseModal.options" range-key="label" @change="onWarehousePickerChange">
                        <view class="picker-display">{{ warehouseModal.selectedIndex >= 0 ? (warehouseModal.options[warehouseModal.selectedIndex] && warehouseModal.options[warehouseModal.selectedIndex].label) : '请选择仓库' }}</view>
                    </picker>
                </view>
				<view class="preview-actions">
					<button class="preview-btn cancel-btn" style="background:#ccc;color:#333" @click="closeWarehouseModal">取消</button>
					<button class="preview-btn" @click="confirmWarehouseSelection">确定仓库</button>
				</view>
			</view>
		</view>

		<!-- 审批人选择弹窗 -->
		<view v-if="approverModal.visible" class="preview-modal-overlay" @click="closeApproverModal">
			<view class="preview-modal" @click.stop>
				<view class="preview-header">
					<text class="preview-title">选择审批人并提交出库单</text>
				</view>
                <view class="approver-form">
                    <view class="form-row">
                        <text class="form-label">审批人</text>
                        <picker :value="approverModal.selectedIndex >= 0 ? approverModal.selectedIndex : 0" :range="approverModal.list" range-key="name" @change="onApproverPickerChange">
                            <view class="picker-display">{{ approverModal.selectedIndex >= 0 ? (approverModal.list[approverModal.selectedIndex] && approverModal.list[approverModal.selectedIndex].name) : '请选择审批人' }}</view>
                        </picker>
                    </view>
                    <view class="form-row">
                        <text class="form-label">仓库管理员</text>
                        <picker :value="warehouseAdminSelectedIndex >= 0 ? warehouseAdminSelectedIndex : 0" :range="warehouseAdmins" range-key="name" @change="onWarehouseAdminPickerChange">
                            <view class="picker-display">{{ warehouseAdminSelectedIndex >= 0 ? (warehouseAdmins[warehouseAdminSelectedIndex] && warehouseAdmins[warehouseAdminSelectedIndex].name) : '请选择库管人员' }}</view>
                        </picker>
                    </view>
                    <view class="form-row">
                        <text class="form-label">领料人</text>
                        <picker :value="workerSelectedIndex >= 0 ? workerSelectedIndex : 0" :range="workers" range-key="displayName" @change="onWorkerPickerChange">
                            <view class="picker-display" :class="{ 'picker-display-disabled': isCurrentWorkerBlocked() }">
                              {{ workerSelectedIndex >= 0 ? (workers[workerSelectedIndex] && workers[workerSelectedIndex].displayName) : '请选择领料人员' }}
                            </view>
                        </picker>
                    </view>

				</view>
				<view class="preview-actions">
					<button class="preview-btn cancel-btn" style="background:#ccc;color:#333" @click="closeApproverModal">取消</button>
					<button class="preview-btn" @click="confirmApproverAndCreate">提交出库单</button>
				</view>
			</view>
		</view>

		<view v-if="bulkConfirmModal.visible" class="preview-modal-overlay" @click="onBulkConfirmCancel">
			<view class="preview-modal" @click.stop>
				<view class="preview-header">
					<text class="preview-title">批量填充仓库</text>
				</view>
				<scroll-view style="max-height:260px" scroll-y="true">
					<view class="cell-preview-content">
						<text class="cell-preview-text">
							以下行已填充仓库：{{ formatRowIndexList(bulkConfirmModal.overrideTargets) }}
						</text>
						<text class="cell-preview-text">
							是否使用 {{ bulkConfirmModal.selectedWarehouseLabel }} 覆盖这些行的仓库？
						</text>
					</view>
				</scroll-view>
				<view class="preview-actions">
					<button class="preview-btn cancel-btn" style="background:#ccc;color:#333" @click="onBulkConfirmCancel">取消</button>
					<button class="preview-btn" style="background:#f0ad4e" @click="onBulkConfirmNoOverride">否</button>
					<button class="preview-btn" @click="onBulkConfirmOverride">是</button>
				</view>
			</view>
		</view>
	</view>
  <bottom-nav />
</template>

<script>
import BottomNav from '../../../components/bottom-nav.vue'
	export default {
    components: { BottomNav },
			data() {
			return {
                // 搜索最小长度与防抖
                projectSearchMinLen: 2,
                projectSearchDebounceTimer: null,
                // 下拉分页状态
                projectPagination: {
                    page: 1,
                    pageSize: 20,
                    hasMore: false,
                    keyword: '',
                    matchMode: 'prefix'
                },
                // 工程选项（从云端获取）
                projectOptions: [],
                usedProjects: [],
                usedProjectMap: {},
                usedMaterialModal: {
                  visible: false,
                  projectName: '',
                  records: []
                },
                // 物料品类库数据（模拟数据）
                materialDatabase: [
                  { code: 'MT001', name: '钢筋', specification: 'HRB400 12mm', unit: '吨' },
                  { code: 'MT002', name: '水泥', specification: 'P.O 42.5', unit: '吨' },
                  { code: 'MT003', name: '砂石', specification: '中砂', unit: '立方米' },
                  { code: 'MT004', name: '混凝土', specification: 'C30', unit: '立方米' },
                  { code: 'MT005', name: '砖块', specification: '标准砖', unit: '块' },
                  { code: 'MT006', name: '钢管', specification: 'Φ48×3.5', unit: '根' },
                  { code: 'MT007', name: '木材', specification: '松木板材', unit: '立方米' }
                ],
                // 仓库选项（与入库页保持一致，可后续改为云端获取）
                warehouseOptions: [],
                warehouseRange: [],
                    // 表格数据
                    tableData: [
                        {
                            projectName: '',
                            materialCode: '',
							materialName: '',
							specification: '',
							unit: '',
							warehouse: '',
							warehouseAuto: false,
							quantity: '',
							remark: '',
							showMaterialOptions: false,
							showProjectOptions: false
						}
					],
					// 当前活跃的工程下拉行索引
					activeProjectIndex: 0,
				// 全局工程下拉位置与显示控件
				globalProjectDropdown: {
					visible: false,
					style: ''
				},
				projectModal: {
					visible: false,
					keyword: '',
					targetIndex: -1
				},
			// 工程物料数据缓存
			projectMaterialsCache: {},
            cellPreview: {
                visible: false,
                title: '',
                content: ''
            },
            cellTapTimer: null,
            cellLastTapTime: 0,
            cellLastTapLabel: '',
            // 合并预览弹窗状态
            previewModal: {
                visible: false,
                id: '',
                projectTitle: '',
                items: [],
                composition: []
            },
            // 审批人选择弹窗状态
            approverModal: {
                visible: false,
                list: [],
                selectedIndex: -1,
                recipient: ''
            },
                workers: [],
                workerSelectedIndex: -1,
                warehouseAdmins: [],
                warehouseAdminSelectedIndex: -1,
                showBulkTip: false,
                bulkWarehouseIndex: -1,
                bulkWarehouseLabel: '',
                bulkWarehouseApplied: false,
                bulkConfirmModal: {
                    visible: false,
                    selectedWarehouse: '',
                    selectedWarehouseLabel: '',
                    overrideTargets: [],
                    emptyTargets: []
                },
                // 仓库选择弹窗状态
                warehouseModal: {
                    visible: false,
                    options: [],
                    selectedIndex: -1
                },
                draftId: '',
                currentRole: '',
                workerBalanceLimit: 3
            }
		},
		onShow() {
			const curRaw = uni.getStorageSync('current_user');
			const cur = (curRaw !== null && curRaw !== undefined) ? curRaw : {};
			const normalizeRole = (role) => {
				const base = (role !== null && role !== undefined) ? String(role) : '';
				const r = base.toLowerCase();
				if (r === 'approver' || r === 'approve') return 'approve';
				if (r === 'manager' || r === 'manger') return 'manger';
				if (r === 'developer' || r === 'admin' || r === 'develop') return 'developer';
				return r;
			};
			const r = normalizeRole(cur.role);
			this.currentRole = r;
			if (!['out_house', 'manger', 'developer'].includes(r)) {
				uni.showToast({ title: '无权限创建出库单', icon: 'none' });
				setTimeout(() => { uni.navigateBack(); }, 500);
			}
		},
		mounted() {
			this.fetchWarehouseOptions();
			this.loadApprovers(false);
			this.loadWorkers();
      this.loadWarehouseAdmins();
      this.loadUsedProjects();
		},
		methods: {
      isCurrentWorkerBlocked() {
        const idx = this.workerSelectedIndex;
        const list = Array.isArray(this.workers) ? this.workers : [];
        if (idx < 0 || idx >= list.length) {
          return false;
        }
        const u = list[idx];
        const roleStr = String(this.currentRole || '').trim();
        if (roleStr === 'developer') {
          return false;
        }
        return !!(u && u.blocked);
      },
      async loadUsedProjects() {
        try {
          const curRaw = uni.getStorageSync('current_user');
          const current = curRaw !== null && curRaw !== undefined ? curRaw : {};
          const company = current && current.company != null ? String(current.company).trim() : '';
          const res = await uniCloud.callFunction({
            name: 'outbound-order',
            data: { action: 'listUsedProjects', data: { company } }
          });
          if (res && res.result && res.result.code === 200) {
            const list = Array.isArray(res.result.data) ? res.result.data : [];
            this.usedProjects = [];
            this.usedProjectMap = {};
            list.forEach(item => {
              const name = item && item.projectName != null ? String(item.projectName).trim() : '';
              if (!name) return;
              const key = name.toLowerCase();
              const orders = Array.isArray(item.orderNumbers) ? item.orderNumbers.map(o => String(o).trim()).filter(o => o.length > 0) : [];
              const ids = Array.isArray(item.orderIds) ? item.orderIds.map(o => String(o).trim()).filter(o => o.length > 0) : [];
              const records = Array.isArray(item.records) ? item.records : [];
              this.usedProjectMap[key] = { projectName: name, orderNumbers: orders, orderIds: ids, records };
            });
            this.usedProjects = Object.keys(this.usedProjectMap).map(k => this.usedProjectMap[k]);
          } else {
            this.usedProjects = [];
            this.usedProjectMap = {};
          }
        } catch (e) {
          this.usedProjects = [];
          this.usedProjectMap = {};
        }
      },
			// 获取仓库的显示文本
			getWarehouseLabel(value) {
				const option = this.warehouseOptions.find(option => option.value === value);
				return option ? option.label : '';
			},
			
			getWarehouseIndexForRange(value) {
				const idx = this.warehouseOptions.findIndex(option => option.value === value);
				return idx >= 0 ? idx + 1 : 0;
			},
			
			// 获取仓库选项的索引
			getWarehouseIndex(value) {
				const index = this.warehouseOptions.findIndex(option => option.value === value);
				return index >= 0 ? index : 0;
			},
			
			// 仓库选择变化
			onWarehouseChange(e, index) {
				const raw = e && e.detail ? e.detail.value : 0;
				const selectedIndex = typeof raw === 'number' ? raw : Number(raw) || 0;
				if (selectedIndex === 0) { this.tableData[index].warehouse = ''; return; }
				const realIdx = selectedIndex - 1;
				if (realIdx < 0 || realIdx >= this.warehouseOptions.length) {
					uni.showToast({ title: '仓库选项无效', icon: 'none' });
					return;
				}
				this.tableData[index].warehouse = this.warehouseOptions[realIdx].value;
				this.tableData[index].warehouseAuto = false;
			},
			
			// 从库存云函数加载仓库列表（去重）
			async fetchWarehouseOptions() {
				try {
					const currentRaw = uni.getStorageSync('current_user');
					const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw : {};
					const company = current && current.company ? String(current.company) : '';
					const params = company ? { action: 'warehouses', company } : { action: 'warehouses' };
					const res = await uniCloud.callFunction({ name: 'inventory', data: params });
					const listRaw = (res.result && res.result.code === 200 && res.result.data && Array.isArray(res.result.data.warehouses)) ? res.result.data.warehouses : [];
					const options = listRaw.map(w => {
						const s = `${w}`;
						return { value: s, label: s };
					});
					this.warehouseOptions = options;
					this.warehouseRange = [{ value: '', label: '请选择仓库' }, ...this.warehouseOptions];
					// 默认不选中任何仓库，保持占位显示
					this.bulkWarehouseIndex = -1;
					this.bulkWarehouseLabel = '';
				} catch (e) {
					console.error('加载仓库列表失败', e);
				}
			},

            // 打开仓库选择弹窗
            async openWarehouseModal() {
				await this.fetchWarehouseOptions();
				if (!Array.isArray(this.warehouseOptions) || this.warehouseOptions.length === 0) {
					uni.showToast({ title: '未找到仓库，请先维护库存', icon: 'none' });
					return;
				}
				this.warehouseModal.options = this.warehouseOptions;
				this.warehouseModal.selectedIndex = 0;
				this.warehouseModal.visible = true;
			},

            onWarehousePickerChange(e) {
              const raw = e && e.detail ? e.detail.value : 0;
              const idx = typeof raw === 'number' ? raw : Number(raw) || 0;
              this.warehouseModal.selectedIndex = idx;
            },

			closeWarehouseModal() { this.warehouseModal.visible = false; },

			// 确认仓库选择并继续审批人选择
			confirmWarehouseSelection() {
				const idx = this.warehouseModal.selectedIndex;
				if (idx < 0) { uni.showToast({ title: '请选择仓库', icon: 'none' }); return; }
				const selected = this.warehouseModal.options[idx];
					this.tableData = this.tableData.map(r => {
						const codeStr = (r.materialCode !== null && r.materialCode !== undefined) ? String(r.materialCode) : '';
						const valid = (codeStr.trim().length > 0) && Number(r.quantity) > 0;
						const whStr = (r.warehouse !== null && r.warehouse !== undefined) ? String(r.warehouse) : '';
						const emptyWh = !(whStr.trim());
						const canOverride = r.warehouseAuto === true;
						if (valid && (emptyWh || canOverride)) { return { ...r, warehouse: selected.value, warehouseAuto: true }; }
						return r;
					});
				const rows = this.tableData.filter(r => {
					const codeStr = (r.materialCode !== null && r.materialCode !== undefined) ? String(r.materialCode) : '';
					return (codeStr.trim().length > 0) && Number(r.quantity) > 0;
				});
				const mergedMap = new Map();
				rows.forEach(r => {
					const code = ((r.materialCode !== null && r.materialCode !== undefined) ? String(r.materialCode) : '').trim();
					const wh = ((r.warehouse !== null && r.warehouse !== undefined) ? String(r.warehouse) : '').trim();
					const q = Number(r.quantity);
					const qty = isNaN(q) ? 0 : q;
					const key = `${code}|${wh}`;
					const prev = mergedMap.get(key) ? mergedMap.get(key) : { 
						materialCode: code, 
						materialName: (r.materialName !== null && r.materialName !== undefined) ? r.materialName : '', 
						specification: (r.specification !== null && r.specification !== undefined) ? r.specification : '', 
						unit: (r.unit !== null && r.unit !== undefined) ? r.unit : '', 
						warehouse: wh, 
						quantity: 0 
					};
					prev.quantity += qty;
					const prevNameStr = prev.materialName !== null && prev.materialName !== undefined ? String(prev.materialName) : '';
					prev.materialName = prevNameStr.trim().length > 0 ? prev.materialName : ((r.materialName !== null && r.materialName !== undefined) ? r.materialName : '');
					const prevSpecStr = prev.specification !== null && prev.specification !== undefined ? String(prev.specification) : '';
					prev.specification = prevSpecStr.trim().length > 0 ? prev.specification : ((r.specification !== null && r.specification !== undefined) ? r.specification : '');
					const prevUnitStr = prev.unit !== null && prev.unit !== undefined ? String(prev.unit) : '';
					prev.unit = prevUnitStr.trim().length > 0 ? prev.unit : ((r.unit !== null && r.unit !== undefined) ? r.unit : '');
					prev.warehouse = wh;
					mergedMap.set(key, prev);
				});
				this.previewModal.items = Array.from(mergedMap.values());
				const namesSet = new Set(rows.map(r => {
					const s = (r.projectName !== null && r.projectName !== undefined) ? String(r.projectName) : '';
					return s.trim();
				}).filter(n => n.length > 0));
				this.previewModal.projectTitle = Array.from(namesSet).join('+');
				this.previewModal.composition = rows.map(r => {
					const q = Number(r.quantity);
					return {
						projectName: r.projectName,
						materialCode: r.materialCode,
						materialName: r.materialName,
						specification: r.specification,
						unit: r.unit,
						warehouse: (r.warehouse !== null && r.warehouse !== undefined) ? r.warehouse : '',
						quantity: (isNaN(q) ? 0 : q),
						remark: (r.remark !== null && r.remark !== undefined) ? r.remark : ''
					};
				});
                this.warehouseModal.visible = false;
                this.loadApprovers(true);
            },
			// 从云端加载工程列表（支持关键字）
			loadProjectsFromCloud: async function(keyword, page = 1, pageSize = 20, matchMode = 'prefix') {
				const kwStr = (keyword !== null && keyword !== undefined) ? String(keyword).trim() : '';
				try {
					const result = await uniCloud.callFunction({
						name: 'project-materials',
						data: {
							action: 'getProjectList',
							keyword: kwStr,
							page,
							pageSize,
							matchMode
						}
					});
					
					if (result.result && result.result.success) {
						// 转换数据格式为下拉选项格式
						const source = (result.result && Array.isArray(result.result.data)) ? result.result.data : [];
						const incoming = source.map(project => ({
							value: project.projectName,
							label: project.projectName,
							materialCount: project.materialCount
						}));
						if (page === 1) {
							this.projectOptions = incoming;
						} else {
							this.mergeProjectOptions(incoming);
						}
						// 使用服务端返回的 hasMore，更精确地控制是否还有下一页
						if (typeof result.result.hasMore !== 'undefined') {
							this.projectPagination.hasMore = !!result.result.hasMore;
						} else {
							// 回退：依据本页长度判断
							this.projectPagination.hasMore = incoming.length >= pageSize;
						}
						this.projectPagination.page = page;
						this.projectPagination.pageSize = pageSize;
						this.projectPagination.keyword = kwStr;
						this.projectPagination.matchMode = matchMode;
						console.log('工程候选加载成功（云端）:', this.projectOptions.length);
						// 云端返回为空时不再回退到本地CSV，保持云端数据源唯一
					} else if (kwStr.length === 0) {
								console.warn('getProjectList 不可用，尝试使用 list 作为候选来源');
								// 回退：使用 list 获取所有记录并在前端去重聚合
								try {
							const listRes = await uniCloud.callFunction({
								name: 'project-materials',
								data: { action: 'list' }
							});
								if (listRes.result && (listRes.result.success === true || listRes.result.code === 200)) {
									const counter = {};
									const src = (listRes.result && Array.isArray(listRes.result.data)) ? listRes.result.data : [];
									src.forEach(item => {
									const nameRaw = (item && item.projectName !== null && item.projectName !== undefined) ? item.projectName : '';
									const name = (nameRaw !== null && nameRaw !== undefined) ? String(nameRaw).trim() : '';
									if (name.length === 0) return;
									const cur = (typeof counter[name] === 'number') ? counter[name] : 0;
									counter[name] = cur + 1;
								});
								this.projectOptions = Object.keys(counter).map(name => ({
									value: name,
									label: name,
									materialCount: counter[name]
								}));
								console.log('工程候选已通过回退方式加载:', this.projectOptions.length);
							} else {
								console.error('获取工程列表失败:', listRes.result && listRes.result.message);
								uni.showToast({
									title: '获取工程列表失败',
									icon: 'none'
								});
							}
						} catch (e) {
							console.error('回退加载工程列表出错:', e);
							uni.showToast({
								title: '网络错误，请重试',
								icon: 'none'
							});
						}
					}
				} catch (error) {
					console.warn('加载工程列表出错，尝试回退方式:', error);
					// 捕获异常后也尝试回退
					try {
						const listRes = await uniCloud.callFunction({
							name: 'project-materials',
							data: { action: 'list' }
						});
						if (kwStr.length === 0 && listRes.result && (listRes.result.success === true || listRes.result.code === 200)) {
							const counter = {};
							const src2 = (listRes.result && Array.isArray(listRes.result.data)) ? listRes.result.data : [];
							src2.forEach(item => {
								const nameRaw = (item && item.projectName !== null && item.projectName !== undefined) ? item.projectName : '';
								const name = (nameRaw !== null && nameRaw !== undefined) ? String(nameRaw).trim() : '';
								if (name.length === 0) return;
								const cur = (typeof counter[name] === 'number') ? counter[name] : 0;
								counter[name] = cur + 1;
							});
							const incoming = Object.keys(counter).map(name => ({
								value: name,
								label: name,
								materialCount: counter[name]
							}));
							this.projectOptions = incoming.slice(0, pageSize);
							this.projectPagination.hasMore = incoming.length > pageSize;
							console.log('工程候选已通过异常回退方式加载:', this.projectOptions.length);
						} else {
							console.error('获取工程列表失败:', listRes.result && listRes.result.message);
							uni.showToast({
								title: '获取工程列表失败',
								icon: 'none'
							});
						}
					} catch (e2) {
						console.error('回退加载工程列表再次出错:', e2);
						uni.showToast({
							title: '网络错误，请重试',
							icon: 'none'
						});
					}
				}
			},

			// 从云端获取指定工程的物料数据
			loadProjectMaterials: async function(projectName) {
				// 检查缓存
				if (this.projectMaterialsCache[projectName]) {
					return this.projectMaterialsCache[projectName];
				}
				
				try {
					const result = await uniCloud.callFunction({
						name: 'project-materials',
						data: {
							action: 'getByProject',
							projectName: projectName
						}
					});
					
					if (result.result && result.result.success) {
						// 缓存数据
						this.projectMaterialsCache[projectName] = result.result.data;
						return result.result.data;
					} else {
						console.error('获取工程物料失败:', result.result && result.result.message);
						uni.showToast({
							title: '获取工程物料失败',
							icon: 'none'
						});
						return [];
					}
				} catch (error) {
					console.error('加载工程物料出错:', error);
					uni.showToast({
						title: '网络错误，请重试',
						icon: 'none'
					});
					return [];
				}
			},
			// 获取工程选项的索引
			getProjectIndex(value) {
				const index = this.projectOptions.findIndex(option => option.value === value);
				return index >= 0 ? index : 0;
			},
			
			// 获取工程的显示文案
			getProjectLabel(value) {
				const option = this.projectOptions.find(option => option.value === value);
				return option ? option.label : '';
			},
			
			// 工程名称选择变化
			onProjectChange(e, index) {
				const raw = e && e.detail ? e.detail.value : 0;
				const selectedIndex = typeof raw === 'number' ? raw : Number(raw) || 0;
				this.tableData[index].projectName = this.projectOptions[selectedIndex].value;
			},
			
			// 工程名称输入事件
			onProjectNameInput(e, index) {
				const value = e && e.detail && e.detail.value != null ? String(e.detail.value).trim() : '';
				this.tableData[index].projectName = value;
				this.tableData[index].showProjectOptions = false;
				this.activeProjectIndex = index;
				if (value.length >= this.projectSearchMinLen) {
					if (this.projectSearchDebounceTimer) clearTimeout(this.projectSearchDebounceTimer);
					this.projectSearchDebounceTimer = setTimeout(() => {
						this.projectPagination.page = 1;
						this.projectPagination.pageSize = 20;
						this.projectPagination.keyword = value;
						this.projectPagination.matchMode = value.length >= 4 ? 'fuzzy' : 'prefix';
						this.loadProjectsFromCloud(value, 1, this.projectPagination.pageSize, this.projectPagination.matchMode);
						this.updateProjectDropdownPosition(index);
					}, 300);
				} else {
					this.globalProjectDropdown.visible = false;
				}
			},

			openProjectModal(index) {
				const idx = typeof index === 'number' ? index : 0;
				this.projectModal.visible = true;
				this.projectModal.targetIndex = idx;
				const currentName = String((this.tableData[idx] && this.tableData[idx].projectName != null) ? this.tableData[idx].projectName : '').trim();
				this.projectModal.keyword = currentName;
				if (currentName.length >= this.projectSearchMinLen) {
					this.projectPagination.page = 1;
					this.projectPagination.pageSize = 20;
					this.projectPagination.keyword = currentName;
					this.projectPagination.matchMode = currentName.length >= 4 ? 'fuzzy' : 'prefix';
					this.loadProjectsFromCloud(currentName, 1, this.projectPagination.pageSize, this.projectPagination.matchMode);
				} else {
					this.projectOptions = [];
					this.projectPagination.hasMore = false;
				}
			},

			closeProjectModal() {
				this.projectModal.visible = false;
				this.projectModal.targetIndex = -1;
			},

			onProjectModalInput(e) {
				const value = e && e.detail && e.detail.value != null ? String(e.detail.value).trim() : '';
				this.projectModal.keyword = value;
				if (this.projectSearchDebounceTimer) clearTimeout(this.projectSearchDebounceTimer);
				if (value.length >= this.projectSearchMinLen) {
					this.projectSearchDebounceTimer = setTimeout(() => {
						this.projectPagination.page = 1;
						this.projectPagination.pageSize = 20;
						this.projectPagination.keyword = value;
						this.projectPagination.matchMode = value.length >= 4 ? 'fuzzy' : 'prefix';
						this.loadProjectsFromCloud(value, 1, this.projectPagination.pageSize, this.projectPagination.matchMode);
					}, 300);
				} else {
					this.projectOptions = [];
					this.projectPagination.hasMore = false;
				}
			},

			async confirmProjectSelection(project) {
				const idx = typeof (this.projectModal && this.projectModal.targetIndex) === 'number' ? this.projectModal.targetIndex : -1;
				if (idx < 0 || idx >= this.tableData.length) {
					this.projectModal.visible = false;
					this.projectModal.targetIndex = -1;
					return;
				}
				await this.selectProject(project, idx);
				this.projectModal.visible = false;
				this.projectModal.targetIndex = -1;
				this.projectModal.keyword = '';
			},

			loadMoreProjectsInModal() {
				const kw = String(this.projectModal && this.projectModal.keyword != null ? this.projectModal.keyword : '').trim();
				if (kw.length < this.projectSearchMinLen) return;
				if (!this.projectPagination.hasMore) return;
				const nextPage = ((typeof this.projectPagination.page === 'number' && this.projectPagination.page > 0) ? this.projectPagination.page : 1) + 1;
				const pageSize = ((typeof this.projectPagination.pageSize === 'number' && this.projectPagination.pageSize > 0) ? this.projectPagination.pageSize : 20);
				const matchMode = kw.length >= 4 ? 'fuzzy' : 'prefix';
				this.loadProjectsFromCloud(kw, nextPage, pageSize, matchMode);
			},

			handleProjectOptionClick(project) {
        if (this.isProjectFullyUsed(project)) {
          uni.showToast({ title: '该工程所有物料已在其他出库单中使用，无法再次出库', icon: 'none', duration: 3000 });
          return;
        }
        this.confirmProjectSelection(project);
      },

			// 追加并去重工程选项
            mergeProjectOptions(items) {
                const seen = new Set(this.projectOptions.map(p => p.value));
                items.forEach(it => {
                    if (!seen.has(it.value)) {
                        this.projectOptions.push(it);
                        seen.add(it.value);
                    }
                });
            },

			// 加载更多工程候选
			loadMoreProjects() {
				const idx = this.activeProjectIndex;
				const kw = String((this.tableData[idx] && this.tableData[idx].projectName != null) ? this.tableData[idx].projectName : '').trim();
				if (kw.length === 0 || kw.length < this.projectSearchMinLen) return;
				if (!this.projectPagination.hasMore) return;
				const nextPage = ((typeof this.projectPagination.page === 'number' && this.projectPagination.page > 0) ? this.projectPagination.page : 1) + 1;
				const pageSize = ((typeof this.projectPagination.pageSize === 'number' && this.projectPagination.pageSize > 0) ? this.projectPagination.pageSize : 20);
				const matchMode = kw.length >= 4 ? 'fuzzy' : 'prefix';
				this.loadProjectsFromCloud(kw, nextPage, pageSize, matchMode);
			},

			// 显示工程选项
			showProjectOptions(index) {
				// 聚焦时不展示所有候选，需达到最小长度才显示
				this.tableData[index].showProjectOptions = false;
				this.activeProjectIndex = index;
				const value = String((this.tableData[index] && this.tableData[index].projectName != null) ? this.tableData[index].projectName : '').trim();
				if (value.length >= this.projectSearchMinLen) {
					this.updateProjectDropdownPosition(index);
				} else {
					this.globalProjectDropdown.visible = false;
				}
			},
			
				// 隐藏工程选项（延迟执行，避免点击选项时立即隐藏）
				hideProjectOptions(index) {
					setTimeout(() => {
						this.tableData[index].showProjectOptions = false;
						this.globalProjectDropdown.visible = false;
						this.activeProjectIndex = -1;
					}, 200);
				},
			
			// 过滤后的工程列表
			getFilteredProjects(searchText) {
				const q = String(searchText != null ? searchText : '').trim();
				if (q.length < this.projectSearchMinLen) {
					return [];
				}
				return this.projectOptions.filter(project => 
					project.value.toLowerCase().includes(q.toLowerCase()) ||
					project.label.toLowerCase().includes(q.toLowerCase())
				);
			},
      getProjectDisplayName(project) {
        if (!project) return '';
        const v = project.value != null ? String(project.value) : '';
        const l = project.label != null ? String(project.label) : '';
        if (v.trim().length > 0) return v.trim();
        if (l.trim().length > 0) return l.trim();
        return '';
      },
      getUsedProjectDetailByName(name) {
        const key = String(name != null ? name : '').trim().toLowerCase();
        if (!key) return null;
        const map = this.usedProjectMap || {};
        return map[key] || null;
      },
      getUsedMaterialCount(project) {
        const name = this.getProjectDisplayName(project);
        const detail = this.getUsedProjectDetailByName(name);
        if (!detail || !Array.isArray(detail.records)) return 0;
        const set = new Set();
        detail.records.forEach(rec => {
          const codeRaw = rec && rec.materialCode != null ? rec.materialCode : '';
          const code = codeRaw != null ? String(codeRaw).trim() : '';
          if (!code) return;
          set.add(code);
        });
        return set.size;
      },
      isProjectFullyUsed(project) {
        if (!project) return false;
        const totalRaw = project.materialCount != null ? project.materialCount : 0;
        const total = Number(totalRaw) || 0;
        if (!(total > 0)) return false;
        const usedCount = this.getUsedMaterialCount(project);
        return usedCount >= total;
      },
      openUsedMaterialModal(project) {
        const name = this.getProjectDisplayName(project);
        const detail = this.getUsedProjectDetailByName(name);
        if (!detail || !Array.isArray(detail.records) || detail.records.length === 0) return;
        const map = new Map();
        detail.records.forEach(rec => {
          const codeRaw = rec && rec.materialCode != null ? rec.materialCode : '';
          const code = codeRaw != null ? String(codeRaw).trim() : '';
          if (!code) return;
          const key = code;
          const base = map.get(key) || {
            materialCode: code,
            materialName: rec && rec.materialName != null ? String(rec.materialName).trim() : '',
            specification: rec && rec.specification != null ? String(rec.specification).trim() : '',
            unit: rec && rec.unit != null ? String(rec.unit).trim() : '',
            quantity: 0,
            orderNumbers: [],
            orderIds: []
          };
          const qtyRaw = rec && rec.quantity != null ? rec.quantity : 0;
          const qty = Number(qtyRaw);
          base.quantity += isNaN(qty) ? 0 : qty;
          const orderNoRaw = rec && rec.orderNumber != null ? rec.orderNumber : '';
          const orderNo = orderNoRaw != null ? String(orderNoRaw).trim() : '';
          const orderIdRaw = rec && rec.orderId != null ? rec.orderId : '';
          const orderId = orderIdRaw != null ? String(orderIdRaw).trim() : '';
          if (orderNo && !base.orderNumbers.includes(orderNo)) {
            base.orderNumbers.push(orderNo);
          }
          if (orderId && !base.orderIds.includes(orderId)) {
            base.orderIds.push(orderId);
          }
          map.set(key, base);
        });
        this.usedMaterialModal.projectName = name;
        this.usedMaterialModal.records = Array.from(map.values());
        this.usedMaterialModal.visible = true;
      },
      closeUsedMaterialModal() {
        this.usedMaterialModal.visible = false;
        this.usedMaterialModal.projectName = '';
        this.usedMaterialModal.records = [];
      },
      isProjectUsed(project) {
        const name = this.getProjectDisplayName(project);
        const detail = this.getUsedProjectDetailByName(name);
        return !!detail;
      },
      getUsedOrderNumbers(project) {
        const name = this.getProjectDisplayName(project);
        const detail = this.getUsedProjectDetailByName(name);
        if (!detail || !Array.isArray(detail.orderNumbers)) return [];
        return detail.orderNumbers;
      },
      getUsedOrderIds(project) {
        const name = this.getProjectDisplayName(project);
        const detail = this.getUsedProjectDetailByName(name);
        if (!detail || !Array.isArray(detail.orderIds)) return [];
        return detail.orderIds;
      },
      handleProjectUsedClick(project) {
        const ids = this.getUsedOrderIds(project);
        if (!ids || ids.length === 0) return;
        const firstId = ids[0];
        if (!firstId) return;
        uni.navigateTo({ url: `/pages/warehouse/outbound/detail?id=${firstId}` });
      },
      handleUsedOrderClick(item, index) {
        if (!item || !Array.isArray(item.orderIds) || !Array.isArray(item.orderNumbers)) return;
        const ids = item.orderIds;
        if (!ids || ids.length === 0) return;
        const idx = typeof index === 'number' ? index : 0;
        const safeIdx = idx >= 0 && idx < ids.length ? idx : 0;
        const id = ids[safeIdx];
        if (!id) return;
        uni.navigateTo({ url: `/pages/warehouse/outbound/detail?id=${id}` });
      },
			
			// 选择工程
				async selectProject(project, index) {
					this.tableData[index].projectName = project.label;
					this.tableData[index].showProjectOptions = false;
					this.globalProjectDropdown.visible = false;
					// 直接导入该工程物料，提升效率并实现自动填充
					await this.importProjectMaterials(project.value, index);
				},

				// 计算并更新工程下拉的固定定位样式
				updateProjectDropdownPosition(index) {
					try {
						const query = uni.createSelectorQuery().in(this);
						query.select(`#projectName_${index}`).boundingClientRect((rect) => {
							if (rect === null || rect === undefined) {
								this.globalProjectDropdown.visible = true; // 即使拿不到rect，也尽量显示
								this.globalProjectDropdown.style = `top: 200px; left: 40px; width: 360px;`;
								return;
							}
							const currentValue = String((this.tableData[index] && this.tableData[index].projectName != null) ? this.tableData[index].projectName : '').trim();
							if (currentValue.length < this.projectSearchMinLen) {
								this.globalProjectDropdown.visible = false;
								return;
							}
							const offset = 55; // 下拉与输入框的垂直间距，整体下移50px
							const top = rect.bottom + offset;
							const left = rect.left;
							const width = rect.width + 80; // 宽度加大后仍按定位宽度
							this.globalProjectDropdown.visible = true;
							this.globalProjectDropdown.style = `top: ${top}px; left: ${left}px; width: ${width}px; max-width: 90vw;`;
						}).exec();
					} catch (err) {
						this.globalProjectDropdown.visible = true;
						this.globalProjectDropdown.style = `top: 250px; left: 40px; width: 410px;`;
					}
				},
			
			// 表格滚动时，若下拉显示则跟随输入框重新定位
			onTableScroll(e) {
				if (this.globalProjectDropdown.visible && this.activeProjectIndex >= 0) {
					this.updateProjectDropdownPosition(this.activeProjectIndex);
				}
			},
			
			// 导入工程物料
			importProjectMaterials(projectName, startIndex) {
				uni.showLoading({
					title: '正在导入物料...'
				});

				this.loadProjectMaterials(projectName)
					.then((materials) => {
						if (materials && materials.length > 0) {
              let usableMaterials = materials;
              const detail = this.getUsedProjectDetailByName(projectName);
              if (detail && Array.isArray(detail.records)) {
                const usedSet = new Set();
                detail.records.forEach(rec => {
                  const codeRaw = rec && rec.materialCode != null ? rec.materialCode : '';
                  const code = codeRaw != null ? String(codeRaw).trim() : '';
                  if (!code) return;
                  usedSet.add(code);
                });
                usableMaterials = materials.filter(m => {
                  const raw = m && m.materialCode != null ? m.materialCode : '';
                  const code = raw != null ? String(raw).trim() : '';
                  if (!code) return true;
                  return !usedSet.has(code);
                });
              }
              if (!usableMaterials || usableMaterials.length === 0) {
                uni.showToast({
                  title: '该工程的物料已全部在其他出库单中使用，无法再次出库',
                  icon: 'none'
                });
                return;
              }
							// 清空当前行（如果是第一行且为空）
							if (startIndex === 0 && this.isEmptyRow(this.tableData[0])) {
								this.tableData.splice(0, 1);
								startIndex = 0;
							}

							// 添加物料数据到表格
							usableMaterials.forEach((material, materialIndex) => {
								const rowIndex = startIndex + materialIndex;

								// 如果需要新增行
								if (rowIndex >= this.tableData.length) {
									this.tableData.push({
										projectName: '',
										materialCode: '',
										materialName: '',
										specification: '',
										unit: '',
										warehouse: '',
										warehouseAuto: false,
										quantity: '',
										remark: '',
										showMaterialOptions: false,
										showProjectOptions: false
									});
								}

								// 填充物料数据
								this.tableData[rowIndex].projectName = projectName;
								this.tableData[rowIndex].materialCode = material.materialCode;
								this.tableData[rowIndex].materialName = material.materialName;
								this.tableData[rowIndex].specification = material.specification;
								this.tableData[rowIndex].unit = material.unit;
								this.tableData[rowIndex].quantity = (material.quantity !== null && material.quantity !== undefined) ? material.quantity : '';
								this.tableData[rowIndex].remark = (material.remark !== null && material.remark !== undefined) ? material.remark : '';
							});

							uni.showToast({
								title: `成功导入${usableMaterials.length}条物料`,
								icon: 'success'
							});
						} else {
							uni.showToast({
								title: '该工程暂无物料数据',
								icon: 'none'
							});
						}
					})
					.catch((error) => {
						console.error('导入物料失败:', error);
						uni.showToast({
							title: '导入物料失败',
							icon: 'none'
						});
					})
					.finally(() => {
						uni.hideLoading();
					});
			},
			
			// 检查行是否为空
			isEmptyRow(row) {
				const projectStr = (row.projectName !== null && row.projectName !== undefined) ? String(row.projectName).trim() : '';
				const codeStr = (row.materialCode !== null && row.materialCode !== undefined) ? String(row.materialCode).trim() : '';
				const nameStr = (row.materialName !== null && row.materialName !== undefined) ? String(row.materialName).trim() : '';
				const specStr = (row.specification !== null && row.specification !== undefined) ? String(row.specification).trim() : '';
				const unitStr = (row.unit !== null && row.unit !== undefined) ? String(row.unit).trim() : '';
				const qtyStr = (row.quantity !== null && row.quantity !== undefined) ? String(row.quantity).trim() : '';
				const remarkStr = (row.remark !== null && row.remark !== undefined) ? String(row.remark).trim() : '';
				return projectStr.length === 0 && codeStr.length === 0 && nameStr.length === 0 &&
					   specStr.length === 0 && unitStr.length === 0 && qtyStr.length === 0 && remarkStr.length === 0;
			},
			
			// 物料编码输入事件
			onMaterialCodeInput(e, index) {
				const v = e && e.detail && e.detail.value != null ? e.detail.value : '';
				this.tableData[index].materialCode = String(v);
			},
			
			// 显示物料选项
			showMaterialOptions(index) {
				this.tableData[index].showMaterialOptions = true;
			},
			
			// 隐藏物料选项（延迟执行，避免点击选项时立即隐藏）
			hideMaterialOptions(index) {
				setTimeout(() => {
					this.tableData[index].showMaterialOptions = false;
				}, 200);
			},
				
			// 获取过滤后的物料列表
			getFilteredMaterials(searchText) {
				const keyword = (searchText !== null && searchText !== undefined) ? String(searchText).trim() : '';
				if (keyword.length === 0) {
					return this.materialDatabase;
				}
				return this.materialDatabase.filter(material => 
					material.code.toLowerCase().includes(keyword.toLowerCase()) ||
					material.name.toLowerCase().includes(keyword.toLowerCase())
				);
			},
			
			// 选择物料
			selectMaterial(material, index) {
				this.tableData[index].materialCode = material.code;
				this.tableData[index].materialName = material.name;
				this.tableData[index].specification = material.specification;
				this.tableData[index].unit = material.unit;
				this.tableData[index].showMaterialOptions = false;
			},
			
			// 增加一行
			importData() {
				this.tableData.push({
					projectName: '',
					materialCode: '',
					materialName: '',
					specification: '',
					unit: '',
					warehouse: '',
					warehouseAuto: false,
					quantity: '',
					remark: '',
					showMaterialOptions: false,
					showProjectOptions: false
				});
				
				uni.showToast({
					title: '已添加新行',
					icon: 'success'
				});
			},
			
			// 删除一行
			deleteRow(index) {
				if (this.tableData.length > 1) {
					this.tableData.splice(index, 1);
					uni.showToast({
						title: '已删除行',
						icon: 'success'
					});
				} else {
					uni.showToast({
						title: '至少保留一行',
						icon: 'none'
					});
				}
			},
			
			// 下一步：打开审批人选择弹窗
			submitForm() {
				// 收集有效行
				const rows = this.tableData.filter(r => {
					const codeStr = (r.materialCode !== null && r.materialCode !== undefined) ? String(r.materialCode) : '';
					return codeStr.trim().length > 0 && Number(r.quantity) > 0;
				});
				if (rows.length === 0) {
					uni.showToast({ title: '请先填写物料编码与数量', icon: 'none' });
					return;
				}
				// 预处理：合并同类项，保存组成明细
				const mergedMap = new Map();
				rows.forEach(r => {
					const code = ((r.materialCode !== null && r.materialCode !== undefined) ? String(r.materialCode) : '').trim();
					const q = Number(r.quantity);
					const qty = isNaN(q) ? 0 : q;
					const wh = ((r.warehouse !== null && r.warehouse !== undefined) ? String(r.warehouse) : '').trim();
					const key = `${code}|${wh}`;
					const prev = mergedMap.get(key) ? mergedMap.get(key) : { materialCode: code, materialName: (r.materialName !== null && r.materialName !== undefined) ? r.materialName : '', specification: (r.specification !== null && r.specification !== undefined) ? r.specification : '', unit: (r.unit !== null && r.unit !== undefined) ? r.unit : '', warehouse: wh, quantity: 0 };
					prev.quantity += qty;
					const prevNameStr = prev.materialName !== null && prev.materialName !== undefined ? String(prev.materialName) : '';
					prev.materialName = prevNameStr.trim().length > 0 ? prev.materialName : ((r.materialName !== null && r.materialName !== undefined) ? r.materialName : '');
					const prevSpecStr = prev.specification !== null && prev.specification !== undefined ? String(prev.specification) : '';
					prev.specification = prevSpecStr.trim().length > 0 ? prev.specification : ((r.specification !== null && r.specification !== undefined) ? r.specification : '');
					const prevUnitStr = prev.unit !== null && prev.unit !== undefined ? String(prev.unit) : '';
					prev.unit = prevUnitStr.trim().length > 0 ? prev.unit : ((r.unit !== null && r.unit !== undefined) ? r.unit : '');
					prev.warehouse = wh;
					mergedMap.set(key, prev);
				});
				this.previewModal.items = Array.from(mergedMap.values());
				// 汇总工程名称
				const namesSet = new Set(rows.map(r => {
					const s = (r.projectName !== null && r.projectName !== undefined) ? String(r.projectName) : '';
					return s.trim();
				}).filter(n => n.length > 0));
				this.previewModal.projectTitle = Array.from(namesSet).join('+');
				// 保存组成明细（完整原始行）供详情页与PDF导出
				this.previewModal.composition = rows.map(r => {
					const q = Number(r.quantity);
					return {
						projectName: r.projectName,
						materialCode: r.materialCode,
						materialName: r.materialName,
						specification: r.specification,
						unit: r.unit,
						warehouse: (r.warehouse !== null && r.warehouse !== undefined) ? r.warehouse : '',
						quantity: (isNaN(q) ? 0 : q),
						remark: (r.remark !== null && r.remark !== undefined) ? r.remark : ''
					};
				});
				// 打开仓库选择弹窗，由用户选择仓库
				this.openWarehouseModal();
			},

			async loadApprovers(open = false) {
				try {
					const currentRaw = uni.getStorageSync('current_user');
					const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw : {};
					const company = current && current.company ? String(current.company) : '';
					const mangerRes = await uniCloud.callFunction({ name: 'users', data: { action: 'getByRole', data: { role: 'manger', company } } });
					const approverList = (mangerRes.result && mangerRes.result.code === 200) ? ((mangerRes.result.data !== null && mangerRes.result.data !== undefined) ? mangerRes.result.data : []) : [];
					this.approverModal.list = (Array.isArray(approverList) ? approverList : []).filter((u) => {
						const username = u && u.username !== null && u.username !== undefined ? String(u.username).trim() : '';
						return username === '朱国';
					});
					this.approverModal.selectedIndex = -1;
					this.approverModal.visible = !!open;
				} catch (e) {
					console.error('获取审批人失败', e);
					uni.showToast({ title: '获取审批人失败', icon: 'none' });
				}
			},

			async loadWorkers() {
				try {
					const currentRaw = uni.getStorageSync('current_user');
					const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw : {};
					const company = current && current.company ? String(current.company) : '';
					const [workerRes, debuggerRes] = await Promise.all([
						uniCloud.callFunction({ name: 'users', data: { action: 'getByRole', data: { role: 'worker', company } } }),
						uniCloud.callFunction({ name: 'users', data: { action: 'getByRole', data: { role: 'debugger', company } } })
					]);
					const workerList = (workerRes.result && workerRes.result.code === 200)
						? ((workerRes.result.data !== null && workerRes.result.data !== undefined) ? workerRes.result.data : [])
						: [];
					const debuggerList = (debuggerRes.result && debuggerRes.result.code === 200)
						? ((debuggerRes.result.data !== null && debuggerRes.result.data !== undefined) ? debuggerRes.result.data : [])
						: [];
					const mergedMap = new Map();
					(Array.isArray(workerList) ? workerList : []).forEach((u) => {
						if (!u) return;
						const userStr = u.username !== null && u.username !== undefined ? String(u.username).trim() : '';
						const nameStr = u.name !== null && u.name !== undefined ? String(u.name).trim() : '';
						const key = userStr.length > 0 ? userStr : nameStr;
						if (!key) return;
						if (!mergedMap.has(key)) mergedMap.set(key, u);
					});
					(Array.isArray(debuggerList) ? debuggerList : []).forEach((u) => {
						if (!u) return;
						const userStr = u.username !== null && u.username !== undefined ? String(u.username).trim() : '';
						const nameStr = u.name !== null && u.name !== undefined ? String(u.name).trim() : '';
						const key = userStr.length > 0 ? userStr : nameStr;
						if (!key) return;
						if (!mergedMap.has(key)) mergedMap.set(key, u);
					});
					const mergedList = Array.from(mergedMap.values());
					const mapped = mergedList.map((u) => {
						const nameStr = u && u.name !== null && u.name !== undefined ? String(u.name) : '';
						const userStr = u && u.username !== null && u.username !== undefined ? String(u.username) : '';
						const base = nameStr.trim().length > 0 ? nameStr.trim() : userStr.trim();
						return Object.assign({}, u, { displayName: base });
					});
					this.workers = mapped;
					this.workerSelectedIndex = -1;
					await this.refreshWorkerBorrowLimits();
          await this.refreshWorkerCableAbnormalStatus();
				} catch (e) {
					uni.showToast({ title: '获取领料人员失败', icon: 'none' });
				}
			},
      async loadWarehouseAdmins() {
        try {
          const currentRaw = uni.getStorageSync('current_user');
          const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw : {};
          const company = current && current.company ? String(current.company) : '';
          const res = await uniCloud.callFunction({ name: 'users', data: { action: 'getByRole', data: { role: 'approve', company } } });
          this.warehouseAdmins = (res.result && res.result.code === 200) ? ((res.result.data !== null && res.result.data !== undefined) ? res.result.data : []) : [];
          this.warehouseAdminSelectedIndex = -1;
        } catch (e) {
          uni.showToast({ title: '获取仓库管理员失败', icon: 'none' });
        }
      },

			onWorkerPickerChange(e) {
				let raw = 0;
				if (e && e.detail && e.detail.value != null) {
					raw = e.detail.value;
				}
				let idx = 0;
				if (typeof raw === 'number') {
					idx = raw;
				} else {
					const parsed = Number(raw);
					if (!isNaN(parsed)) {
						idx = parsed;
					}
				}
				const list = Array.isArray(this.workers) ? this.workers : [];
				if (idx >= 0 && idx < list.length) {
					const u = list[idx];
					const roleStr = String(this.currentRole || '').trim();
					const isDeveloper = roleStr === 'developer';
					if (u && u.blocked && !isDeveloper) {
						uni.showToast({ title: '该领料人员存在超过3张未平料借料单，无法继续选择', icon: 'none' });
						return;
					}
				}
				this.workerSelectedIndex = idx;
				const u = this.workers && this.workers[idx];
				const nameStr = u && u.name !== null && u.name !== undefined ? String(u.name) : '';
				const userStr = u && u.username !== null && u.username !== undefined ? String(u.username) : '';
				const uname = userStr != null ? userStr.trim() : '';
				const fallback = nameStr != null ? nameStr.trim() : '';
				const recipient = uname.length > 0 ? uname : fallback;
				this.approverModal.recipient = u && recipient.length > 0 ? recipient : '';
			},
      async refreshWorkerBorrowLimits() {
        try {
          const workers = Array.isArray(this.workers) ? this.workers : [];
          if (workers.length === 0) {
            return;
          }
          const currentRaw = uni.getStorageSync('current_user');
          const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw : {};
          const company = current && current.company ? String(current.company) : '';
          const recipients = workers.map((u) => {
            const nameStr = u && u.name !== null && u.name !== undefined ? String(u.name) : '';
            const userStr = u && u.username !== null && u.username !== undefined ? String(u.username) : '';
            const base = nameStr.trim().length > 0 ? nameStr.trim() : userStr.trim();
            return base;
          }).filter((s) => String(s).trim().length > 0);
          if (recipients.length === 0) {
            return;
          }
          const res = await uniCloud.callFunction({ name: 'borrow-order', data: { action: 'countUnbalancedForRecipients', data: { recipients, company } } });
          const counts = res && res.result && res.result.code === 200 && res.result.data && res.result.data.counts ? res.result.data.counts : {};
          const limitRaw = this.workerBalanceLimit;
          const limitNum = typeof limitRaw === 'number' ? limitRaw : 3;
          const roleStr = String(this.currentRole || '').trim();
          const isDeveloper = roleStr === 'developer';
          const normalizeRole = (role) => {
            const baseRole = role != null ? String(role) : '';
            const r = baseRole.toLowerCase();
            if (r === 'developer' || r === 'admin' || r === 'develop') return 'developer';
            if (r === 'debugger') return 'debugger';
            if (r === 'worker') return 'worker';
            return r;
          };
          this.workers = workers.map((u) => {
            const nameStr = u && u.name !== null && u.name !== undefined ? String(u.name) : '';
            const userStr = u && u.username !== null && u.username !== undefined ? String(u.username) : '';
            const base = nameStr.trim().length > 0 ? nameStr.trim() : userStr.trim();
            const key = base;
            const rawCount = key && counts && counts[key] != null ? counts[key] : 0;
            const n = Number(rawCount);
            const count = isNaN(n) ? 0 : n;
            const roleList = [];
            const rolesRaw = u && Array.isArray(u.roles) ? u.roles : [];
            rolesRaw.forEach((val) => {
              const nr = normalizeRole(val);
              if (nr && !roleList.includes(nr)) {
                roleList.push(nr);
              }
            });
            if (u && u.role != null) {
              const nr = normalizeRole(u.role);
              if (nr && !roleList.includes(nr)) {
                roleList.push(nr);
              }
            }
            const isRecipientDebugger = roleList.includes('debugger');
            const blocked = !isDeveloper && !isRecipientDebugger && count > limitNum;
            const displayName = blocked ? `${base}（未平料 ${count}）` : base;
            return Object.assign({}, u, { displayName, pendingBorrowBalanceCount: count, blocked });
          });
        } catch (e) {
        }
      },
      async refreshWorkerCableAbnormalStatus() {
        try {
          const workers = Array.isArray(this.workers) ? this.workers : [];
          if (workers.length === 0) {
            return;
          }
          const currentRaw = uni.getStorageSync('current_user');
          const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw : {};
          const company = current && current.company ? String(current.company) : '';
          const roleStr = String(this.currentRole || '').trim();
          const isDeveloper = roleStr === 'developer';
          const updated = [];
          for (let i = 0; i < workers.length; i++) {
            const u = workers[i];
            const nameStr = u && u.name !== null && u.name !== undefined ? String(u.name) : '';
            const userStr = u && u.username !== null && u.username !== undefined ? String(u.username) : '';
            const base = nameStr.trim().length > 0 ? nameStr.trim() : userStr.trim();
            if (!base) {
              updated.push(u);
              continue;
            }
            let abnormalCount = 0;
            try {
              const res = await uniCloud.callFunction({
                name: 'outbound-order',
                data: {
                  action: 'check_recipient_cable_rules',
                  data: { recipient: base, company }
                }
              });
              if (res && res.result && res.result.code === 200 && res.result.data) {
                const payload = res.result.data;
                const raw = payload && payload.abnormalCount != null ? payload.abnormalCount : 0;
                const n = Number(raw);
                if (!isNaN(n)) {
                  abnormalCount = n;
                }
              }
            } catch (e) {
            }
            const overLimit = !isDeveloper && abnormalCount >= 3;
            const prevBlocked = !!u.blocked;
            const blocked = prevBlocked || overLimit;
            let displayName = base;
            if (blocked) {
              const tags = [];
              const pending = Number(u.pendingBorrowBalanceCount || 0);
              if (pending > 3) {
                tags.push(`未平料 ${pending}`);
              }
              if (abnormalCount >= 3) {
                tags.push(`库存异常 ${abnormalCount}`);
              }
              if (tags.length > 0) {
                displayName = `${base}（${tags.join('，')}）`;
              }
            }
            updated.push(Object.assign({}, u, { displayName, cableAbnormalCount: abnormalCount, blocked }));
          }
          this.workers = updated;
        } catch (e) {
        }
      },
      onWarehouseAdminPickerChange(e) {
				let raw = 0;
				if (e && e.detail && e.detail.value != null) {
					raw = e.detail.value;
				}
				let idx = 0;
				if (typeof raw === 'number') {
					idx = raw;
				} else {
					const parsed = Number(raw);
					if (!isNaN(parsed)) {
						idx = parsed;
					}
				}
				this.warehouseAdminSelectedIndex = idx;
			},

      onApproverPickerChange(e) {
				let raw = 0;
				if (e && e.detail && e.detail.value != null) {
					raw = e.detail.value;
				}
				let idx = 0;
				if (typeof raw === 'number') {
					idx = raw;
				} else {
					const parsed = Number(raw);
					if (!isNaN(parsed)) {
						idx = parsed;
					}
				}
				this.approverModal.selectedIndex = idx;
			},
			closeApproverModal() { this.approverModal.visible = false; },

			async confirmApproverAndCreate() {
				const idx = this.approverModal.selectedIndex;
				if (idx < 0) { uni.showToast({ title: '请选择审批人', icon: 'none' }); return; }
        if (this.warehouseAdminSelectedIndex < 0) { uni.showToast({ title: '请选库管人员', icon: 'none' }); return; }
				const recipientStr = (this.approverModal.recipient !== null && this.approverModal.recipient !== undefined) ? String(this.approverModal.recipient).trim() : '';
				if (recipientStr.length === 0) { uni.showToast({ title: '请选择领料人员', icon: 'none' }); return; }
        if (this.isCurrentWorkerBlocked && this.isCurrentWorkerBlocked()) {
          uni.showToast({ title: '该领料人员存在超过3张未平料借料单，禁止继续出库', icon: 'none' }); return;
        }
				if (Array.isArray(this.previewModal.items) && this.previewModal.items.some(it => {
					const s = (it.warehouse !== null && it.warehouse !== undefined) ? String(it.warehouse) : '';
					return !(s.trim());
				})) { uni.showToast({ title: '请为所有行选择仓库', icon: 'none' }); return; }
				const approver = this.approverModal.list[idx];
        const wh = this.warehouseAdmins[this.warehouseAdminSelectedIndex];
				// 构造 materials（云函数字段）
				const materials = this.previewModal.items.map(it => {
					const q = Number(it.quantity);
					return {
						material_code: it.materialCode,
						material_name: it.materialName,
						specification: it.specification,
						unit: it.unit,
						requested_quantity: (isNaN(q) ? 0 : q),
						warehouse: it.warehouse
					};
				});
				const currentRaw = uni.getStorageSync('current_user');
				const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw : {};
				const company = current && current.company ? String(current.company) : '';
				if (company.length === 0) { uni.showToast({ title: '公司信息缺失，请登录', icon: 'none' }); return; }
        try {
          const roleStr = String(this.currentRole || '').trim();
          const isDeveloper = roleStr === 'developer';
          const checkRes = await uniCloud.callFunction({
            name: 'outbound-order',
            data: {
              action: 'check_recipient_cable_rules',
              data: {
                recipient: recipientStr,
                company,
                materials
              }
            }
          });
          if (checkRes && checkRes.result && checkRes.result.code === 200 && checkRes.result.data) {
            const payloadCheck = checkRes.result.data;
            const abnormalRaw = payloadCheck && payloadCheck.abnormalCount != null ? payloadCheck.abnormalCount : 0;
            const abnormalCount = Number(abnormalRaw);
            const invalidItems = Array.isArray(payloadCheck.invalidItems) ? payloadCheck.invalidItems : [];
            console.log('outbound-create recipient rule check result', {
              recipient: recipientStr,
              company,
              abnormalCount,
              invalidCount: invalidItems.length,
              isDeveloper
            });
            if (!isDeveloper && abnormalCount >= 3) {
              console.warn('outbound-create blocked by abnormal count', {
                recipient: recipientStr,
                company,
                abnormalCount
              });
              uni.showToast({ title: '该领料人员在物料消耗信息库中存在3条及以上库存异常记录，禁止继续出库', icon: 'none' });
              return;
            }
            if (invalidItems.length > 0) {
              console.warn('outbound-create blocked by invalid cable items', {
                recipient: recipientStr,
                company,
                invalidCount: invalidItems.length
              });
              const desc = invalidItems.map(it => {
                const wh = it && it.warehouse != null ? String(it.warehouse).trim() : '';
                const code = it && it.material_code != null ? String(it.material_code).trim() : '';
                const label = it && it.stockStatusLabel != null ? String(it.stockStatusLabel).trim() : '';
                return `${wh}-${code}(${label || '未知状态'})`;
              }).join('；');
              uni.showModal({
                title: '物料库存状况不满足要求',
                content: `仅允许库存状况为“库存告急”的光缆类物料(GL001-GL005)出库，以下物料不满足条件：${desc}`,
                showCancel: false
              });
              return;
            }
          }
        } catch (e) {
          console.error('outbound-create recipient rule check error', e);
        }
				const creator = current && current.username ? String(current.username) : 'admin';
				const payload = {
					materials,
					creator,
					recipient: recipientStr,
					project_name: (this.previewModal.projectTitle !== null && this.previewModal.projectTitle !== undefined) ? this.previewModal.projectTitle : '',
					approver: approver.username,
					approver_name: approver.name,
                    warehouse_admin: wh && wh.username,
                    warehouse_admin_name: wh ? ((wh.name !== null && wh.name !== undefined && String(wh.name).trim().length > 0) ? wh.name : (wh.username !== null && wh.username !== undefined ? wh.username : '')) : '',
					composition_details: this.previewModal.composition,
					company
				};

				uni.showLoading({ title: '提交中...', icon: 'none' });
				try {
          console.log('outbound-create request start', {
            creator,
            recipient: recipientStr,
            approver: approver && approver.username ? approver.username : '',
            warehouse_admin: wh && wh.username ? wh.username : '',
            materialCount: materials.length,
            company
          });
					const res = await uniCloud.callFunction({ name: 'outbound-order', data: { action: 'create', data: payload } });
          console.log('outbound-create request result', {
            code: res && res.result && res.result.code != null ? res.result.code : null,
            message: res && res.result && res.result.message != null ? String(res.result.message) : ''
          });
					if (res.result && res.result.code === 200) {
						uni.hideLoading();
						this.approverModal.visible = false;
						uni.showToast({ title: '出库单已提交待审批', icon: 'success' });
						// 跳转到出库首页，列表可见
						setTimeout(() => { uni.navigateTo({ url: '/pages/warehouse/outbound/index' }); }, 500);
					} else {
						throw new Error(res.result && res.result.message ? res.result.message : '创建失败');
					}
				} catch (e) {
					console.error('创建出库单失�?', e);
					uni.hideLoading();
					const msg = (e && e.message) ? e.message : '创建失败';
					uni.showToast({ title: msg, icon: 'none' });
				}
			},

			// 合并同类项并预览
			async mergeAndPreview() {
				// 收集有效行（有物料编码且数量>0）
				const rows = this.tableData
					.filter(r => {
						const s = (r.materialCode !== null && r.materialCode !== undefined) ? String(r.materialCode) : '';
						return s.trim().length > 0 && Number(r.quantity) > 0;
					});
				if (rows.length === 0) {
					uni.showToast({ title: '请先填写物料编码与数量', icon: 'none' });
					return;
				}

				// 合并同类项：以物料编码为键，数量相加，其它字段取首个非空
				const mergedMap = new Map();
				rows.forEach(r => {
					const code = ((r.materialCode !== null && r.materialCode !== undefined) ? String(r.materialCode) : '').trim();
					const wh = ((r.warehouse !== null && r.warehouse !== undefined) ? String(r.warehouse) : '').trim();
					const key = `${code}|${wh}`;
					const nq = Number(r.quantity);
					const qty = isNaN(nq) ? 0 : nq;
					const prev = mergedMap.get(key) ? mergedMap.get(key) : {
						materialCode: code,
						materialName: (r.materialName !== null && r.materialName !== undefined) ? String(r.materialName) : '',
						specification: (r.specification !== null && r.specification !== undefined) ? String(r.specification) : '',
						unit: (r.unit !== null && r.unit !== undefined) ? String(r.unit) : '',
						warehouse: wh,
						quantity: 0
					};
					prev.quantity += qty;
					{
						const prevNameStr = prev.materialName !== null && prev.materialName !== undefined ? String(prev.materialName) : '';
						prev.materialName = prevNameStr.trim().length > 0 ? prev.materialName : ((r.materialName !== null && r.materialName !== undefined) ? String(r.materialName) : '');
						const prevSpecStr = prev.specification !== null && prev.specification !== undefined ? String(prev.specification) : '';
						prev.specification = prevSpecStr.trim().length > 0 ? prev.specification : ((r.specification !== null && r.specification !== undefined) ? String(r.specification) : '');
						const prevUnitStr = prev.unit !== null && prev.unit !== undefined ? String(prev.unit) : '';
						prev.unit = prevUnitStr.trim().length > 0 ? prev.unit : ((r.unit !== null && r.unit !== undefined) ? String(r.unit) : '');
					}
					prev.warehouse = wh;
					mergedMap.set(key, prev);
				});

				const items = Array.from(mergedMap.values());
				// 工程名称汇总
				const namesSet = new Set(rows.map(r => {
					const s = (r.projectName !== null && r.projectName !== undefined) ? String(r.projectName) : '';
					return s.trim();
				}).filter(n => n.length > 0));
				const projectTitle = Array.from(namesSet).join('+');

				// 获取当天出库单ID
				let id = '';
				try {
					const res = await uniCloud.callFunction({ name: 'outbound-order', data: { action: 'getNextDailyId' } });
					if (res.result && res.result.code === 200 && res.result.data && res.result.data.id) {
						id = res.result.data.id;
					}
				} catch (e) {
					console.warn('获取出库单ID失败，使用本地回退生成');
					const now = new Date(String(Date.now()));
					const y = now.getFullYear();
					const m = String(now.getMonth() + 1).padStart(2, '0');
					const d = String(now.getDate()).padStart(2, '0');
					id = `${y}${m}${d}001`;
				}

				this.previewModal.id = id;
				this.previewModal.projectTitle = projectTitle;
				this.previewModal.items = items;
				this.previewModal.visible = true;
			},

			// 批量仓库选择变化（直接操作区）
			onBulkWarehouseChange(e) {
				let raw = 0;
        if (e && e.detail && e.detail.value != null) {
          raw = e.detail.value;
        }
				let idx = 0;
				if (typeof raw === 'number') {
					idx = raw;
				} else {
					const parsed = Number(raw);
					if (!isNaN(parsed)) {
						idx = parsed;
					}
				}
				if (idx === 0) { this.bulkWarehouseIndex = -1; this.bulkWarehouseLabel = ''; this.bulkWarehouseApplied = false; return; }
				const realIdx = idx - 1;
				this.bulkWarehouseIndex = realIdx;
				this.bulkWarehouseLabel = (this.warehouseOptions[realIdx] && this.warehouseOptions[realIdx].label !== null && this.warehouseOptions[realIdx].label !== undefined) ? this.warehouseOptions[realIdx].label : '';
				this.bulkWarehouseApplied = false;
			},

			// 批量填充仓库
			applyBulkWarehouse() {
				const idx = this.bulkWarehouseIndex;
				if (idx < 0 || idx >= this.warehouseOptions.length) {
					uni.showToast({ title: '请选择仓库', icon: 'none' });
					return;
				}
				const selected = this.warehouseOptions[idx];
				const rowsWithWarehouse = [];
				const rowsWithoutWarehouse = [];
				this.tableData.forEach((r, rowIndex) => {
					const codeStr = (r.materialCode !== null && r.materialCode !== undefined) ? String(r.materialCode) : '';
					const valid = codeStr.trim().length > 0 && Number(r.quantity) > 0;
					if (!valid) return;
					const whStr = (r.warehouse !== null && r.warehouse !== undefined) ? String(r.warehouse) : '';
					if ((whStr.trim()).length > 0) {
						rowsWithWarehouse.push(rowIndex);
					} else {
						rowsWithoutWarehouse.push(rowIndex);
					}
				});
				if (rowsWithWarehouse.length > 0) {
					this.bulkConfirmModal.visible = true;
					this.bulkConfirmModal.selectedWarehouse = selected.value;
					this.bulkConfirmModal.selectedWarehouseLabel = selected.label;
					this.bulkConfirmModal.overrideTargets = rowsWithWarehouse;
					this.bulkConfirmModal.emptyTargets = rowsWithoutWarehouse;
					return;
				}
				this.bulkConfirmModal.selectedWarehouse = selected.value;
				this.bulkConfirmModal.selectedWarehouseLabel = selected.label;
				this.bulkConfirmModal.overrideTargets = [];
				this.bulkConfirmModal.emptyTargets = rowsWithoutWarehouse;
				this.doApplyBulkWarehouse(false);
			},

			doApplyBulkWarehouse(overrideFilled) {
				const value = this.bulkConfirmModal.selectedWarehouse;
				if (!value) {
					uni.showToast({ title: '请选择仓库', icon: 'none' });
					return;
				}
				let changed = false;
				const overrideSet = new Set(this.bulkConfirmModal.overrideTargets || []);
				this.tableData = this.tableData.map((r, rowIndex) => {
					const codeStr = (r.materialCode !== null && r.materialCode !== undefined) ? String(r.materialCode) : '';
					const valid = codeStr.trim().length > 0 && Number(r.quantity) > 0;
					if (!valid) return r;
					const whStr = (r.warehouse !== null && r.warehouse !== undefined) ? String(r.warehouse) : '';
					const hasWarehouse = (whStr.trim()).length > 0;
					if (overrideFilled) {
						if (hasWarehouse || !hasWarehouse) {
							changed = true;
							return { ...r, warehouse: value, warehouseAuto: true };
						}
						return r;
					}
					if (!hasWarehouse) {
						changed = true;
						return { ...r, warehouse: value, warehouseAuto: true };
					}
					return r;
				});
				this.bulkWarehouseApplied = changed;
				this.bulkConfirmModal.visible = false;
				if (changed) {
					uni.showToast({ title: '已应用仓库', icon: 'none' });
				} else {
					uni.showToast({ title: '无需变更', icon: 'none' });
				}
			},

			onBulkConfirmOverride() {
				this.doApplyBulkWarehouse(true);
			},

			onBulkConfirmNoOverride() {
				this.doApplyBulkWarehouse(false);
			},

			onBulkConfirmCancel() {
				this.bulkConfirmModal.visible = false;
			},

			formatRowIndexList(indexes) {
				if (!Array.isArray(indexes) || indexes.length === 0) return '';
				return indexes.map(i => i + 1).join(', ');
			},

			// 直接提交审核（跳过弹窗流程）
			async submitDirect() {
				const rows = this.tableData.filter(r => {
					const codeStr = (r.materialCode !== null && r.materialCode !== undefined) ? String(r.materialCode) : '';
					return codeStr.trim().length > 0 && Number(r.quantity) > 0;
				});
				if (rows.length === 0) { uni.showToast({ title: '请先填写物料编码与数量', icon: 'none' }); return; }
				const emptyWh = rows.filter(r => {
					const s = (r.warehouse !== null && r.warehouse !== undefined) ? String(r.warehouse) : '';
					return !(s.trim());
				});
				if (emptyWh.length > 0) {
					if (this.bulkWarehouseIndex >= 0 && !this.bulkWarehouseApplied) {
						uni.showToast({ title: '请选择仓库后点击“应用到空行”', icon: 'none' });
						return;
					}
					uni.showToast({ title: '请为所有行选择仓库', icon: 'none' });
					return;
				}
				const mergedMap = new Map();
				this.tableData.filter(r => {
					const codeStr = (r.materialCode !== null && r.materialCode !== undefined) ? String(r.materialCode) : '';
					return codeStr.trim().length > 0 && Number(r.quantity) > 0;
				}).forEach(r => {
					const code = ((r.materialCode !== null && r.materialCode !== undefined) ? String(r.materialCode) : '').trim();
					const wh = ((r.warehouse !== null && r.warehouse !== undefined) ? String(r.warehouse) : '').trim();
					const q = Number(r.quantity);
					const qty = isNaN(q) ? 0 : q;
					const key = `${code}|${wh}`;
					const prev = mergedMap.get(key) ? mergedMap.get(key) : { materialCode: code, materialName: (r.materialName !== null && r.materialName !== undefined) ? r.materialName : '', specification: (r.specification !== null && r.specification !== undefined) ? r.specification : '', unit: (r.unit !== null && r.unit !== undefined) ? r.unit : '', warehouse: wh, quantity: 0 };
					prev.quantity += qty;
					const prevNameStr = prev.materialName !== null && prev.materialName !== undefined ? String(prev.materialName) : '';
					prev.materialName = prevNameStr.trim().length > 0 ? prev.materialName : ((r.materialName !== null && r.materialName !== undefined) ? r.materialName : '');
					const prevSpecStr = prev.specification !== null && prev.specification !== undefined ? String(prev.specification) : '';
					prev.specification = prevSpecStr.trim().length > 0 ? prev.specification : ((r.specification !== null && r.specification !== undefined) ? r.specification : '');
					const prevUnitStr = prev.unit !== null && prev.unit !== undefined ? String(prev.unit) : '';
					prev.unit = prevUnitStr.trim().length > 0 ? prev.unit : ((r.unit !== null && r.unit !== undefined) ? r.unit : '');
					prev.warehouse = wh;
					mergedMap.set(key, prev);
				});
				this.previewModal.items = Array.from(mergedMap.values());
				const namesSet = new Set(rows.map(r => {
					const s = (r.projectName !== null && r.projectName !== undefined) ? String(r.projectName) : '';
					return s.trim();
				}).filter(n => n.length > 0));
				this.previewModal.projectTitle = Array.from(namesSet).join('+');
				this.previewModal.composition = rows.map(r => {
					const nq = Number(r.quantity);
					return { 
						projectName: r.projectName, 
						materialCode: r.materialCode, 
						materialName: r.materialName, 
						specification: r.specification, 
						unit: r.unit, 
						warehouse: (r.warehouse !== null && r.warehouse !== undefined) ? r.warehouse : '', 
						quantity: (isNaN(nq) ? 0 : nq), 
						remark: (r.remark !== null && r.remark !== undefined) ? r.remark : '' 
					};
				});
				if (!Array.isArray(this.approverModal.list) || this.approverModal.list.length === 0) { await this.loadApprovers(false); }
				if (this.approverModal.selectedIndex < 0) { uni.showToast({ title: '请选择审批人', icon: 'none' }); return; }
				const recipientStr2 = (this.approverModal.recipient !== null && this.approverModal.recipient !== undefined) ? String(this.approverModal.recipient).trim() : '';
				if (recipientStr2.length === 0) { uni.showToast({ title: '请选择领料人员', icon: 'none' }); return; }
				await this.confirmApproverAndCreate();
			},

			closePreview() {
				this.previewModal.visible = false;
			},
			async saveDraftOutbound() {
				try {
					const currentRaw = uni.getStorageSync('current_user');
					const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw : {};
					const company = current && current.company ? String(current.company) : '';
					if (company.length === 0) { uni.showToast({ title: '公司信息缺失，请登录', icon: 'none' }); return; }
					const creator = current && current.username ? String(current.username) : 'admin';
					const rows = Array.isArray(this.tableData) ? this.tableData : [];
					const materials = rows.map(r => {
						const q = Number(r.quantity);
						return {
							material_code: (r.materialCode !== null && r.materialCode !== undefined) ? r.materialCode : '',
							material_name: (r.materialName !== null && r.materialName !== undefined) ? r.materialName : '',
							specification: (r.specification !== null && r.specification !== undefined) ? r.specification : '',
							unit: (r.unit !== null && r.unit !== undefined) ? r.unit : '',
							requested_quantity: (isNaN(q) ? 0 : q),
							warehouse: (r.warehouse !== null && r.warehouse !== undefined) ? r.warehouse : ''
						};
					});
					const payload = {
						id: (this.draftId !== null && this.draftId !== undefined) ? this.draftId : undefined,
						materials,
						creator,
						recipient: (this.approverModal && this.approverModal.recipient) ? this.approverModal.recipient : '',
						department: '',
						purpose: '',
						project_name: '',
						approver: '',
						approver_name: '',
                        warehouse_admin: (this.warehouseAdminSelectedIndex >= 0 && this.warehouseAdmins[this.warehouseAdminSelectedIndex]) ? ((this.warehouseAdmins[this.warehouseAdminSelectedIndex].username !== null && this.warehouseAdmins[this.warehouseAdminSelectedIndex].username !== undefined) ? this.warehouseAdmins[this.warehouseAdminSelectedIndex].username : '') : '',
                        warehouse_admin_name: (this.warehouseAdminSelectedIndex >= 0 && this.warehouseAdmins[this.warehouseAdminSelectedIndex]) ? ((this.warehouseAdmins[this.warehouseAdminSelectedIndex].name !== null && this.warehouseAdmins[this.warehouseAdminSelectedIndex].name !== undefined && String(this.warehouseAdmins[this.warehouseAdminSelectedIndex].name).trim().length > 0) ? this.warehouseAdmins[this.warehouseAdminSelectedIndex].name : ((this.warehouseAdmins[this.warehouseAdminSelectedIndex].username !== null && this.warehouseAdmins[this.warehouseAdminSelectedIndex].username !== undefined) ? this.warehouseAdmins[this.warehouseAdminSelectedIndex].username : '')) : '',
						composition_details: rows.map(r => {
							const q2 = Number(r.quantity);
							return { 
								projectName: (r.projectName !== null && r.projectName !== undefined) ? r.projectName : '', 
								materialCode: (r.materialCode !== null && r.materialCode !== undefined) ? r.materialCode : '', 
								materialName: (r.materialName !== null && r.materialName !== undefined) ? r.materialName : '', 
								specification: (r.specification !== null && r.specification !== undefined) ? r.specification : '', 
								unit: (r.unit !== null && r.unit !== undefined) ? r.unit : '', 
								warehouse: (r.warehouse !== null && r.warehouse !== undefined) ? r.warehouse : '', 
								quantity: (isNaN(q2) ? 0 : q2), 
								remark: (r.remark !== null && r.remark !== undefined) ? r.remark : '' 
							};
						}),
						company
					};
					const res = await uniCloud.callFunction({ name: 'outbound-order', data: { action: 'save_draft', data: payload } });
					if (res.result && res.result.code === 200) {
						let id = '';
						if (res.result.data) {
							if (res.result.data.id) id = res.result.data.id;
							else if (res.result.data._id) id = res.result.data._id;
						}
						this.draftId = (id !== null && id !== undefined && String(id).length > 0) ? id : this.draftId;
						uni.showToast({ title: '草稿已保存', icon: 'success' });
					} else {
						const msg = (res.result && res.result.message) ? res.result.message : '草稿保存失败';
						uni.showToast({ title: msg, icon: 'none' });
					}
				} catch (e) {
					console.error('保存草稿失败:', e);
					const em = (e && e.message) ? e.message : '草稿保存失败';
					uni.showToast({ title: em, icon: 'none' });
				}
			},
            openCellPreview(title, content) {
                const t = title != null ? String(title) : '';
                const c = content != null ? String(content) : '';
                if (!c.trim().length) return;
                this.cellPreview.visible = true;
                this.cellPreview.title = t;
                this.cellPreview.content = c;
            },
            closeCellPreview() {
                this.cellPreview.visible = false;
                this.cellPreview.title = '';
                this.cellPreview.content = '';
            },
            handleTapWithDouble(label, content, singleAction) {
                const now = Date.now();
                const interval = 260;
                if (this.cellTapTimer && (now - this.cellLastTapTime) < interval && this.cellLastTapLabel === label) {
                    clearTimeout(this.cellTapTimer);
                    this.cellTapTimer = null;
                    this.cellLastTapTime = 0;
                    this.cellLastTapLabel = '';
                    this.openCellPreview(label, content);
                } else {
                    this.cellLastTapTime = now;
                    this.cellLastTapLabel = label;
                    if (this.cellTapTimer) {
                        clearTimeout(this.cellTapTimer);
                    }
                    if (typeof singleAction === 'function') {
                        this.cellTapTimer = setTimeout(() => {
                            singleAction();
                            this.cellTapTimer = null;
                        }, interval + 20);
                    }
                }
            },
            handleSimpleCellTap(label, content) {
                this.handleTapWithDouble(label, content);
            },
            handleProjectCellTap(index, content) {
                // 判断当前行是否有工程名称
                const currentName = String((this.tableData[index] && this.tableData[index].projectName != null) ? this.tableData[index].projectName : '').trim();
                
                if (currentName.length > 0) {
                    // 如果已有工程名称，直接显示预览
                    const fn = () => { this.openCellPreview('工程名称', currentName); };
                    this.handleTapWithDouble('工程名称', content, fn);
                } else {
                    // 如果没有工程名称，弹出选择弹窗
                    const fn = () => { this.openProjectModal(index); };
                    this.handleTapWithDouble('工程名称', content, fn);
                }
            }
		}
	}
</script>

<style>
	.container {
		background: #f5f5f5;
		padding: 5px 0 50px;
		box-sizing: border-box;
		min-height: 100vh;
		overflow-y: auto;
	}
	
	/* 页面标题 */
	.header {
		margin-bottom: 10px;
		text-align: center;
	}

	/* 预览弹窗样式 */
	.preview-modal-overlay {
		position: fixed;
		left: 0;
		top: 0;
		width: 100%;
		height: 100%;
		background: rgba(0,0,0,0.35);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 9999;
	}
	.preview-modal {
		background: #fff;
		width: 90%;
		max-width: 900px;
		border-radius: 8px;
		box-shadow: 0 8px 24px rgba(0,0,0,0.2);
		padding: 1px;
	}
	.preview-header { margin-bottom: 8px; text-align: center; }
	.preview-title { font-size: 18px; font-weight: 700;}
	.preview-subtitle { margin-bottom: 12px; font-size: 14px; color: #333; }
    .preview-table-scroll { width: 100%; }
    .preview-table { width: 100%; min-width: 550px; border: 1px solid #ddd; border-radius: 6px; overflow: hidden; }
    .preview-thead, .preview-row { display: flex; flex-direction: row; flex-wrap: nowrap; }
	.preview-thead { background: #f0f3fa; font-weight: 700; border-bottom: 1px solid #ddd; font-size: 15px; }
	.preview-tbody { max-height: 360px; overflow: hidden; }
    .preview-row { border-bottom: 1px solid #eee; height: 35px; align-items: center; }
 
    .preview-actions { margin-top: 12px; display: flex; justify-content: flex-end; }
    .preview-modal .preview-btn {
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
        background: #007AFF;
        color: #fff;
    }

	.cancel-btn {
		width: 40px;
		height: 20px;
		padding: 0;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		font-size: 15px;
	}
    .th-idx, .td-idx,
    .th-code, .td-code,
    .th-name, .td-name,
    .th-spec, .td-spec,
    .th-unit, .td-unit,
    .th-wh, .td-wh,
    .th-qty, .td-qty {
        padding: 0 4px;
        white-space: nowrap;
        display: flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        font-size: 12px;
    }

	.page-title {
		font-size: 18px;
		font-weight: bold;
		color: #303133;
	}
	
	/* 表格容器样式 */
	.material-table-container {
		background: #ffffff;
		border-radius: 8px;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
		border: 1px solid #e9ecef;
		margin: 0 auto 5px;
		width: calc(100% - 10px);
		max-width: 720px;
		position: relative;
		overflow: visible;
	}
	
	.material-table-detail {
		width: 100%;
		overflow: visible;
		position: relative;
	}

	.table-content {
		width: 760px;
		min-width: 760px;
		height: auto;
		position: relative;
		padding-right: 5px; /* 增加更多右边�?*/
	}

	/* 表格头部样式 */
	.table-header {
		display: flex;
		flex-direction: row;
		flex-wrap: nowrap;
		background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
		border-bottom: 2px solid #5a67d8;
		height: 40px;
		width: 773px;
		min-width: 773px;
	}

	.header-cell {
		height: 40px;
		padding: 4px 6px;
		border-right: 1px solid rgba(255, 255, 255, 0.2);
		text-align: center;
		font-weight: bold;
		color: white;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		font-size: 12px;
		white-space: nowrap;
	}

	.header-cell-narrow {
		height: 40px;
		padding: 4px 4px;
		border-right: 1px solid rgba(255, 255, 255, 0.2);
		text-align: center;
		font-weight: bold;
		color: white;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		font-size: 11px;
		white-space: nowrap;
	}

	.header-cell-wide {
		height: 40px;
		padding: 4px 6px;
		border-right: 1px solid rgba(255, 255, 255, 0.2);
		text-align: center;
		font-weight: bold;
		color: white;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		font-size: 12px;
		white-space: nowrap;
	}


	/* 表格主体样式 */
	.table-body {
		display: flex;
		flex-direction: column;
		background: white;
		width: 100%;
	}

	.table-row {
		display: flex;
		flex-direction: row;
		flex-wrap: nowrap;
		border-bottom: 1px solid #eee;
		height: 40px;
		background: white;
		width: 760px;
		min-width: 760px;
	}

	.table-cell {
		height: 40px;
		padding: 4px 6px;
		border-right: 1px solid #eee;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		font-size: 12px;
		white-space: nowrap;
	}

	.table-cell-narrow {
		height: 40px;
		padding: 4px 4px;
		border-right: 1px solid #eee;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		font-size: 12px;
		white-space: nowrap;
	}

	.table-cell-wide {
		height: 40px;
		padding: 4px 6px;
		border-right: 1px solid #eee;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		font-size: 12px;
		white-space: nowrap;
	}

	/* 列宽度 */
	.header-cell-wide.col-project,
	.table-cell.col-project {
		width: 80px;
		min-width: 80px;
	}

	.header-cell.col-index,
	.table-cell.col-index {
		width: 40px;
		min-width: 40px;
	}

	.header-cell-narrow.col-code,
	.table-cell-narrow.col-code {
		width: 80px;
		min-width: 80px;
	}

	.header-cell.col-name,
	.table-cell.col-name {
		width: 80px;
		min-width: 80px;
	}

	.header-cell.col-spec,
	.table-cell.col-spec {
		width: 105px;
		min-width: 105px;
	}

	.header-cell.col-unit,
	.table-cell.col-unit {
		width: 60px;
		min-width: 60px;
	}

	.header-cell.col-warehouse,
	.table-cell.col-warehouse {
		width: 100px;
		min-width: 100px;
	}

	.header-cell.col-qty,
	.table-cell.col-qty {
		width: 70px;
		min-width: 70px;
	}

	.header-cell.col-remark,
	.table-cell.col-remark {
		width: 80px;
		min-width: 80px;
	}
	.header-cell.col-actions,
	.table-cell.col-actions {
		width: 80px;
		min-width: 80px;
	}
	/* 预览表格列宽 */
	.th-idx, .td-idx { width: 40px; min-width: 40px; }
	.th-code, .td-code { width: 80px; min-width: 80px; }
	.th-name, .td-name { width: 90px; min-width: 90px; }
	.th-spec, .td-spec { width: 90px; min-width: 90px; }
	.th-unit, .td-unit { width: 60px; min-width: 60px; }
	.th-wh, .td-wh { width: 80px; min-width: 80px; }
	.th-qty, .td-qty { width: 80px; min-width: 80px; }

	.table-input {
		width: 100%;
		height: 32px;
		border: 1px solid #ddd;
		border-radius: 3px;
		padding: 0 6px;
		font-size: 12px;
		text-align: center;
		background: white;
		box-sizing: border-box;
	}

	.table-input::placeholder {
		font-size: 10px;
	}

	.project-display {
		width: 100%;
		padding: 6px;
		border: 1px solid #ddd;
		border-radius: 3px;
		font-size: 12px;
		text-align: center;
		background: #fff;
		box-sizing: border-box;
		color: #333;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.placeholder-text {
		color: #ff0000;
		text-decoration: underline;
	}


	/* 选择器样�?*/
	.table-picker {
		width: 100%;
		height: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.picker-text {
		width: 100%;
		padding: 6px;
		border: 1px solid #ddd;
		border-radius: 3px;
		font-size: 12px;
		text-align: center;
		background: white;
		box-sizing: border-box;
		color: #333;
	}


	/* 物料搜索相关样式 */
	.material-search-cell {
		position: relative;
	}

	.material-options {
		position: absolute;
		top: 100%;
		left: 0;
		right: 0;
		background: white;
		border: 1px solid #ddd;
		border-top: none;
		border-radius: 0 0 4px 4px;
		max-height: 200px;
		overflow: hidden;
		z-index: 1000;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
	}

	.material-option {
		padding: 8px 12px;
		border-bottom: 1px solid #f0f0f0;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
	}



	.material-code {
		font-size: 12px;
		font-weight: 700;
		color: #333;
		margin-bottom: 2px;
	}

	.material-name {
		font-size: 11px;
		color: #666;
	}

	/* 工程搜索相关样式 */
.project-search-cell {
        position: relative;
        overflow: visible;
}

.project-options {
        position: absolute;
        top: 100%;
        left: 0;
        right: 0;
        background: white;
        border: 1px solid #ddd;
        border-top: none;
        border-radius: 0 0 4px 4px;
        max-height: 200px;
        min-height: 40px;
        overflow: hidden;
        z-index: 9999;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.fixed-overlay {
        position: fixed;
        z-index: 2147483647;
        background: white;
        right: auto; /* 避免�?project-options �?right:0 冲突，确保宽度生�?*/
}

 /* 调试：强制可见并逃离父容器裁�?*/
 /* 调试样式已移�?*/

	.project-option {
		padding: 8px 12px;
		border-bottom: 1px solid #f0f0f0;
		display: flex;
		align-items: center;
	}



.project-empty {
        padding: 8px 12px;
        color: #999;
        font-size: 12px;
        text-align: center;
}

.load-more {
        padding: 10px 12px;
        color: #007aff;
        font-size: 12px;
        text-align: center;
        border-top: 1px solid #f0f0f0;
}


	.project-info {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		width: 100%;
	}

  .project-name-row {
    display: flex;
    flex-direction: row;
    align-items: center;
    flex-wrap: wrap;
  }

  .project-name-text {
    font-size: 14px;
    color: #333333;
  }

  .project-used-flag {
    margin-left: 20px;
    font-size: 10px;
    color: #ff4d4f;
    text-decoration: underline;
  }

  .project-unavailable-flag {
    color: #ff4d4f;
    margin-left: 5px;
    font-size: 12px;
  }

  .project-used-summary-row {
    margin-top: 4px;
    display: flex;
    flex-direction: row;
    align-items: center;
    flex-wrap: wrap;
  }

  .project-used-summary-text {
    font-size: 8px;
    color: #ff4d4f;
  }

  .project-used-summary-link {
    margin-left: 2px;
    font-size: 8px;
    color: #ff4d4f;
    text-decoration: underline;
  }

	.project-count {
		font-size: 11px;
		color: #909399;
	}

	.project-modal {
		padding: 16px 18px 14px;
	}

	.project-modal .preview-header {
		margin-bottom: 10px;
	}

	.project-modal .preview-title {
		font-size: 16px;
		font-weight: 600;
		color: #303133;
	}

	.project-modal-form {
		margin-bottom: 6px;
	}

	.project-modal-form .form-row {
		display: flex;
		align-items: center;
	}

	.project-modal-form .form-label {
		font-size: 12px;
		color: #606266;
		margin-right: 8px;
	}

	.project-modal-input {
		flex: 1;
		border: 1px solid #dcdfe6;
		border-radius: 6px;
		padding: 6px 10px;
		font-size: 12px;
		background-color: #fff;
	}
.picker-display-disabled {
  color: #9ca3af;
  background-color: #f3f4f6;
}

	.project-modal-input::placeholder {
		color: #c0c4cc;
		font-size: 10px;
	}

	.project-modal .project-option {
		padding: 10px 12px;
	}

	.project-modal .project-option:nth-child(2n) {
		background-color: #fafafa;
	}

	.project-modal .project-empty,
	.project-modal .load-more {
		padding: 10px 12px;
		font-size: 12px;
	}

	/* 删除按钮样式 */
	.delete-btn {
		width: 50px;
		height: 30px;
		font-size: 10px;
		background: #ff4757;
		color: white;
		border: none;
		border-radius: 4px;
		transition: all 0.3s;
	}


	/* 友情提醒样式 */
	.table-tip {
		text-align: left;
		margin: 0 auto;
		padding: 0 0 0 5px;
		background-color: transparent;
		border: none;
		border-radius: 0;
		box-shadow: none;
		width: calc(100% - 10px);
		max-width: 720px;
		box-sizing: border-box;
	}
	
	.tip-text {
		font-size: 10px;
		color: #ff5500;
		font-weight: 400;
		text-align: left;
	}

	.direct-actions {
		background: #f8f9fa;
		border: 1px solid #e9ecef;
		border-radius: 8px;
		padding: 10px;
		margin: 5px 5px 16px 5px;
		width: auto;
	}
	.direct-row {
		display: flex;
		flex-direction: row;
		align-items: center;
		margin-bottom: 8px;
	}
	.direct-label, .direct-input, .apply-btn, .picker-display { margin-right: 4px; }
	.direct-label {
		color: #495057;
		width: 100px;
		flex-shrink: 0;
		white-space: nowrap;
		font-size: 12px;
	}
	.direct-input {
		flex: 1;
		border: 1px solid #ced4da;
		border-radius: 6px;
		padding: 8px;
		font-size: 10px;
		background-color: #fff;
	}
	.direct-input::placeholder {
		font-size: 10px;
	}
	.apply-btn {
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
		background: #17a2b8;
		color: #fff;
		border: none;
	}
	.picker-display {
		border: 1px solid #ced4da;
		border-radius: 6px;
		padding: 0 10px;
		font-size: 12px;
		min-width: 100px;
		flex-shrink: 0;
		background-color: #fff;
		height: 30px;
		display: flex;
		align-items: center;
	}

.apply-wrapper { position: relative; display: flex; margin-left: 20px; }
	.bulk-tip { position: absolute; bottom: 100%; left: 50%; transform: translate(-50%, -8px); background: rgba(51,51,51,0.95); color: #fff; padding: 6px 10px; border-radius: 6px; font-size: 12px; max-width: 280px; line-height: 1.5; opacity: 0; pointer-events: none; transition: opacity 0.2s ease, transform 0.2s ease; z-index: 10; box-shadow: 0 2px 8px rgba(0,0,0,0.2); }
 

	/* 底部按钮区域 */
	.bottom-buttons {
		display: flex;
		flex-direction: row;
		justify-content: center;
		align-items: center;
		margin-top: 10px;
		flex-wrap: nowrap;
		padding: 10px;
	}
	.bottom-buttons .bottom-btn { margin-right: 25px; }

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

	.import-btn {
		background-color: #e69829;
		color: #fff;
	}


	.NEX-btn {
		background-color: #c74f3a;
		color: #fff;
	}

	.submit-btn {
		background-color: #55aaff;
		color: #fff;
	}

	.preview-btn {
		background-color: #55a130;
		color: #fff;
	}

	.bottom-btn:active {
		transform: scale(0.95);
		transition: transform 0.1s;
	}

  .used-material-modal {
    padding: 16px 18px 14px;
  }

  .used-material-scroll-inner {
    min-width: 360px;
  }

  .used-material-table {
    border: 1px solid #e9ecef;
    border-radius: 6px;
    overflow: hidden;
  }

  .used-material-header,
  .used-material-row {
    display: flex;
    flex-direction: row;
    align-items: center;
    flex-wrap: nowrap;
  }

  .used-material-header {
    background-color: #f5f5f5;
    border-bottom: 1px solid #e9ecef;
    font-size: 10px;
    font-weight: 600;
  }

  .used-material-row {
    border-bottom: 1px solid #f0f0f0;
    font-size: 10px;
  }

  .used-col-code,
  .used-col-name,
  .used-col-spec,
  .used-col-unit,
  .used-col-qty,
  .used-col-order {
    padding: 6px 4px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    border-right: 1px solid #e9ecef;
    text-align: left;
    flex-shrink: 0;
  }

  .used-col-code { width: 50px; min-width: 50px; }              /* 物料编码 */
  .used-col-name { width: 50px; min-width: 50px; }              /* 物料名称 */
  .used-col-spec { width: 60px; min-width: 60px; }              /* 规格型号 */
  .used-col-unit { width: 30px; min-width: 30px; text-align: center; }  /* 单位 */
  .used-col-qty  { width: 30px; min-width: 30px; text-align: center; }  /* 数量 */
  .used-col-order { flex: 1; min-width: 160px; }

  .used-order-list {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
  }

  .used-order-link {
    font-size: 10px;
    color: #007aff;
    text-decoration: underline;
  }

	

	

	
</style>
