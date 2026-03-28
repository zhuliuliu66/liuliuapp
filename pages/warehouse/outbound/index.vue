<template>
    <view class="container">
        <!-- 系统标题区域 -->
        <view class="system-header">
            <view class="title-container">
                <text class="system-title">物料出库</text>
                <view class="title-underline"></view>
            </view>
        </view>
        
        <!-- 功能模块网格（与入库页面一致：同一行、相同规格） -->
        <view class="modules-container">
            <view class="module-row">
                <view class="module-item" @click="handleFunction('create')">
                    <view class="module-icon">
                        <text class="icon-text">创</text>
                    </view>
                    <text class="module-text">创建出库单</text>
                    <view class="module-arrow">></view>
                </view>
                <view class="module-item" @click="handleFunction('borrow_create')">
                    <view class="module-icon">
                        <text class="icon-text">借</text>
                    </view>
                    <text class="module-text">创建借料单</text>
                    <view class="module-arrow">></view>
                </view>
                <view class="module-item" @click="handleFunction('statistics')">
                    <view class="module-icon">
                        <text class="icon-text">统</text>
                    </view>
                    <text class="module-text">出库统计</text>
                    <view class="module-arrow">></view>
                </view>
            </view>
        </view>

        <!-- 出库单管理区域（与入库列表样式一致） -->
        <view class="content">
            <!-- 搜索与编辑工具栏 -->
            <view class="toolbar">
                <view class="search-row">
                    <view class="search-container">
                        <view class="search-input-wrapper">
                            <input 
                                class="search-input" 
                                v-model="searchKeyword" 
                                placeholder="输入关键词搜索单据（出库/借料）..." 
                                @confirm="handleSearch"
                                confirm-type="search"
                            />
                            <view class="search-icon" @click="handleSearch">🔍</view>
                        </view>
                    </view>
                    <view class="advanced-toggle">
                        <button class="edit-btn" @click="toggleAdvancedSearch">{{ showAdvancedSearch ? '收起高级搜索' : '高级搜索' }}</button>
                        <button class="edit-btn" :disabled="exportWorking" @click="toggleExportBatchMode">{{ exportWorking ? '处理中...' : (batchExportMode ? '退出导出选择' : '导出') }}</button>
                    </view>
                </view>
                <view v-if="batchExportMode" class="batch-export-bar">
                    <button class="batch-export-btn" :disabled="selectAllWorking || exportWorking" @click="selectAllByFilter">
                        {{ selectAllWorking ? '全选中...' : '全选' }}
                    </button>
                    <button class="batch-export-btn" :disabled="exportWorking || selectedExportKeys.length === 0" @click="clearAllSelectedDocs">取消全选</button>
                    <button class="batch-export-btn" :disabled="exportWorking" @click="invertCurrentPageSelection">反选</button>
                    <button class="batch-export-btn" :disabled="exportWorking" @click="selectCurrentPageDocs">选择当前页</button>
                    <button class="batch-export-btn batch-export-confirm-btn" :disabled="exportWorking || selectedExportKeys.length === 0" @click="confirmBatchExport">
                        {{ exportWorking ? '导出中' : '确定导出' }}
                    </button>
                </view>
                <view class="tab-row">
                    <button :class="['tab-btn', activeTab==='all' ? 'active' : '']" @click="switchTab('all')">全部</button>
                    <button :class="['tab-btn', activeTab==='outbound' ? 'active' : '']" @click="switchTab('outbound')">出库单</button>
                    <button :class="['tab-btn', activeTab==='borrow' ? 'active' : '']" @click="switchTab('borrow')">借料单</button>
                </view>
                <view v-if="showAdvancedSearch" class="advanced-panel">
                    <view class="advanced-row">
                        <text class="advanced-label">创建人员</text>
                        <input class="advanced-input" v-model="advCreator" placeholder="输入创建人员关键词" />
                    </view>
                    <view class="advanced-row">
                        <text class="advanced-label">物料信息</text>
                        <input class="advanced-input" v-model="advMaterial" placeholder="输入物料信息关键词" />
                    </view>
                    <view class="advanced-row date-range-row">
                        <text class="advanced-label">创建时间</text>
                        <picker class="date-picker" mode="date" @change="onStartDateChange">
                            <view class="picker-display">{{ (startDate != null && `${startDate}`.length > 0) ? startDate : '开始日期' }}</view>
                        </picker>
                        <text class="advanced-sep">至</text>
                        <picker class="date-picker" mode="date" @change="onEndDateChange">
                            <view class="picker-display">{{ (endDate != null && `${endDate}`.length > 0) ? endDate : '结束日期' }}</view>
                        </picker>
                    </view>
                    <view class="advanced-row advanced-actions-row">
                        <view class="advanced-actions-inner">
                            <button class="search-adv-btn" @click="handleAdvancedSearch">按条件搜索</button>
                            <button class="clear-adv-btn" @click="handleClearFilters">清空条件</button>
                        </view>
                    </view>
                </view>
            </view>

            <!-- 列表表格容器 -->
            <view class="table-container">
                <scroll-view class="table-scroll" scroll-x="true" scroll-y="true">
                    <view class="table-inner">
                        <!-- 表格头部 -->
                        <view class="table-header table-row">
                            <view class="table-cell header-cell col-select" v-if="batchExportMode">
                                <checkbox :checked="isCurrentPageAllSelected" @click.stop="toggleCurrentPageSelection" />
                            </view>
                            <view class="table-cell header-cell col-2">序号</view>
                            <view class="table-cell header-cell status-col">
                                <picker mode="selector" :range="statusFilterRange" @change="onStatusFilterChange">
                                    <view class="status-header-filter">
                                        <text>单据状态</text>
                                        <text class="status-filter-arrow">▼</text>
                                    </view>
                                </picker>
                            </view>
                            <view class="table-cell header-cell col-3">单据名称</view>
                            <view class="table-cell header-cell col-creator">创建人</view>
                            <view class="table-cell header-cell col-time">创建时间</view>
                            <!-- #ifdef H5 -->
                            <view class="table-cell header-cell col-approver">审批人</view>
                            <view class="table-cell header-cell col-approve-time">审批时间</view>
                            <view class="table-cell header-cell col-recipient">领料人</view>
                            <view class="table-cell header-cell col-recipient-time">领料时间</view>
                            <!-- #endif -->
                        </view>

                        <!-- 表格内容 -->
                        <view class="table-content">
                            <view :class="['table-row', (index % 2 === 0) ? 'row-even' : 'row-odd']" v-for="(outbound, index) in filteredOutbounds" :key="index">
                                <view class="table-cell col-select" v-if="batchExportMode">
                                    <checkbox :checked="isDocSelected(outbound)" @click.stop="toggleSelectDoc(outbound)" />
                                </view>
                                <view class="table-cell col-2">{{ index + 1 }}</view>
                                <view class="table-cell status-col">
                                    <text class="status-tag" :class="getApprovalStatusClass(outbound.rawStatus, outbound)">{{ getApprovalStatusText(outbound.rawStatus, outbound) }}</text>
                                </view>
                                <view class="table-cell outbound-name-cell col-3" @click="viewDetails(outbound)">
                                    <text class="outbound-name-text clickable" :class="{ 'expanded': expandedOutbounds.includes(index) }">{{ outbound.outboundName }}</text>
                                </view>
                                <view class="table-cell col-creator">
                                    {{ outbound.creator }}
                                </view>
                                <view class="table-cell col-time">
                                    {{ outbound.createTime }}
                                </view>
                                <!-- #ifdef H5 -->
                                <view class="table-cell col-approver">
                                    {{ outbound.approver || '-' }}
                                </view>
                                <view class="table-cell col-approve-time">
                                    {{ outbound.approvalTime || '-' }}
                                </view>
                                <view class="table-cell col-recipient">
                                    {{ outbound.recipient || '-' }}
                                </view>
                                <view class="table-cell col-recipient-time">
                                    {{ outbound.recipientTime || '-' }}
                                </view>
                                <!-- #endif -->
                            </view>

                            <!-- 空状态 -->
                            <view class="empty-state" v-if="filteredOutbounds.length === 0">
                                <text class="empty-text">{{ searchKeyword ? '未找到匹配的单据' : '暂无单据数据' }}</text>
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
                        第 {{ currentPage }} / {{ totalPages }} 页（共 {{ totalOutbounds }} 条）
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
                title: '物料出库',
                // 表格数据
                outbounds: [],
                filteredOutbounds: [],
                searchKeyword: '',
                activeTab: 'outbound',
                // 高级搜索
                showAdvancedSearch: false,
                advCreator: '',
                advMaterial: '',
                startDate: '',
                endDate: '',
                // 状态筛选
                statusFilterIndex: 0,
                statusFilterRange: ['全部', '草稿', '待审批', '审批通过', '已拒绝', '已完成', '借出中', '已归还', '已逾期'],
                statusFilterValues: ['', 'draft', 'pending', 'approved', 'rejected', 'completed', 'borrowing', 'returned', 'overdue'],
                statusFilter: '',
                expandedOutbounds: [],
                // 分页
                currentPage: 1,
                pageSize: 10,
                totalOutbounds: 0,
                loading: false,
                exportWorking: false,
                batchExportMode: false,
                selectAllWorking: false,
                selectedExportKeys: []
            }
        },
        computed: {
            isCurrentPageAllSelected() {
                const list = Array.isArray(this.filteredOutbounds) ? this.filteredOutbounds : [];
                if (!list.length) return false;
                return list.every((doc) => {
                    const key = this.getDocSelectionKey(doc);
                    return key.length > 0 && this.selectedExportKeys.includes(key);
                });
            },
            // 计算总页数
            totalPages() {
                return Math.ceil(this.totalOutbounds / this.pageSize);
            }
        },
        onLoad() {
            this.loadDataByTab()
        },
        async onPullDownRefresh() {
            try {
                this.currentPage = 1
                await this.loadDataByTab()
            } catch (e) {
            } finally {
                if (typeof uni !== 'undefined' && uni && typeof uni.stopPullDownRefresh === 'function') {
                    uni.stopPullDownRefresh()
                }
            }
        },
        methods: {
            getCurrentUserForExport() {
                try {
                    const curRaw = uni.getStorageSync('current_user');
                    if (curRaw && typeof curRaw === 'object') {
                        return curRaw;
                    }
                } catch (e) {}
                return {};
            },
            normalizeRole(role) {
                const r0 = String(role || '').trim().toLowerCase();
                if (r0 === 'approver' || r0 === 'approve') return 'approve';
                if (r0 === 'manager' || r0 === 'manger') return 'manger';
                if (r0 === 'developer' || r0 === 'admin' || r0 === 'develop') return 'developer';
                return r0;
            },
            isCurrentUserDeveloper() {
                const current = this.getCurrentUserForExport();
                const rolesRaw = Array.isArray(current.roles) ? current.roles : [];
                const roles = [];
                rolesRaw.forEach(v => {
                    const n = this.normalizeRole(v);
                    if (n && !roles.includes(n)) {
                        roles.push(n);
                    }
                });
                if (current.role != null) {
                    const n = this.normalizeRole(current.role);
                    if (n && !roles.includes(n)) {
                        roles.push(n);
                    }
                }
                return roles.includes('developer');
            },
            filterExportRecordsByPrivacy(list) {
                if (!Array.isArray(list)) return [];
                if (this.isCurrentUserDeveloper()) return list;
                const current = this.getCurrentUserForExport();
                const username = current && current.username != null ? String(current.username).trim() : '';
                if (!username) return list;
                return list.filter((item) => {
                    if (!item) return false;
                    const creator = item.creator != null ? String(item.creator).trim() : '';
                    const recipient = item.recipient != null ? String(item.recipient).trim() : '';
                    const approver = item.approver != null ? String(item.approver).trim() : '';
                    const wa = item.warehouse_admin != null ? String(item.warehouse_admin).trim() : '';
                    return (
                        (creator && creator === username) ||
                        (recipient && recipient === username) ||
                        (approver && approver === username) ||
                        (wa && wa === username)
                    );
                });
            },
            filterExportRecordsByStatus(list) {
                if (!Array.isArray(list)) return [];
                if (!this.statusFilter) return list;
                const targetStatus = String(this.statusFilter).trim();
                if (!targetStatus) return list;
                return list.filter((item) => {
                    const s = item && item.status != null ? String(item.status).trim() : '';
                    return s === targetStatus;
                });
            },
            buildExportListParams(page, pageSize) {
                const current = this.getCurrentUserForExport();
                const company = current && current.company != null ? String(current.company) : '';
                const params = {
                    page,
                    pageSize,
                    adv_creator: this.advCreator.trim(),
                    adv_material: this.advMaterial.trim(),
                    company
                };
                const keyword = this.searchKeyword ? this.searchKeyword.trim() : '';
                if (keyword) {
                    params.keyword = keyword;
                }
                if (this.statusFilter) {
                    params.status = String(this.statusFilter).trim();
                }
                if (this.startDate && this.startDate.trim().length > 0) {
                    params.start_time = new Date(String(this.startDate)).getTime();
                }
                if (this.endDate && this.endDate.trim().length > 0) {
                    params.end_time = new Date(String(this.endDate)).getTime() + 24 * 60 * 60 * 1000 - 1;
                }
                return params;
            },
            async fetchAllExportIdsByType(docType) {
                const cloudName = docType === 'borrow' ? 'borrow-order' : 'outbound-order';
                const pageSize = 200;
                let page = 1;
                let total = 0;
                let keepLoop = true;
                const idSet = new Set();
                while (keepLoop) {
                    const params = this.buildExportListParams(page, pageSize);
                    const res = await uniCloud.callFunction({
                        name: cloudName,
                        data: { action: 'list', data: params }
                    });
                    const rr = res && res.result ? res.result : null;
                    if (!rr || rr.code !== 200) {
                        const msg = rr && rr.message ? String(rr.message) : '加载导出数据失败';
                        throw new Error(msg);
                    }
                    const data = rr && rr.data ? rr.data : {};
                    const listRaw = Array.isArray(data.list) ? data.list : [];
                    total = typeof data.total === 'number' ? data.total : total;
                    const privacyFiltered = this.filterExportRecordsByPrivacy(listRaw);
                    const statusFiltered = this.filterExportRecordsByStatus(privacyFiltered);
                    statusFiltered.forEach((item) => {
                        const id = item && item._id != null ? String(item._id).trim() : '';
                        if (id) {
                            idSet.add(id);
                        }
                    });
                    if (listRaw.length < pageSize) {
                        keepLoop = false;
                    } else if (total > 0 && page * pageSize >= total) {
                        keepLoop = false;
                    } else {
                        page += 1;
                    }
                    if (page > 500) {
                        keepLoop = false;
                    }
                }
                return Array.from(idSet);
            },
            async fetchAllExportKeysByType(docType) {
                const ids = await this.fetchAllExportIdsByType(docType);
                const keys = [];
                ids.forEach((id) => {
                    const sid = id != null ? String(id).trim() : '';
                    if (!sid) return;
                    keys.push(`${docType}:${sid}`);
                });
                return keys;
            },
            async downloadZipResult(dataVal, fallbackFilename) {
                const data = dataVal && typeof dataVal === 'object' ? dataVal : {};
                let filename = fallbackFilename || `批量导出_${Date.now()}.zip`;
                let base64 = '';
                let fileID = '';
                if (data.filename) filename = String(data.filename);
                if (data.base64) base64 = String(data.base64);
                if (data.fileID) fileID = String(data.fileID);
                if (!base64) {
                    uni.showToast({ title: '下载数据为空', icon: 'none' });
                    return;
                }
                // #ifdef H5
                const binary = atob(base64 || '');
                const len = binary.length;
                const bytes = new Uint8Array(len);
                for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
                const blob = new Blob([bytes], { type: 'application/zip' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = filename && filename.length > 0 ? filename : `批量导出_${Date.now()}.zip`;
                document.body.appendChild(link);
                link.click();
                setTimeout(() => { URL.revokeObjectURL(link.href); link.remove(); }, 200);
                // #endif
                // #ifdef APP-PLUS
                if (fileID) {
                    uni.showToast({ title: '正在下载ZIP...', icon: 'none' });
                    try {
                        const urlRes = await uniCloud.getTempFileURL({ fileList: [fileID] });
                        let url = '';
                        if (urlRes && urlRes.fileList && urlRes.fileList.length > 0) {
                            const item = urlRes.fileList[0];
                            url = item.tempFileURL || item.url || '';
                        }
                        if (!url) {
                            uni.showToast({ title: '获取文件地址失败', icon: 'none' });
                            return;
                        }
                        uni.downloadFile({
                            url,
                            success: (dlRes) => {
                                if (dlRes.statusCode === 200) {
                                    uni.openDocument({
                                        filePath: dlRes.tempFilePath,
                                        showMenu: true,
                                        fail: () => {
                                            uni.showToast({ title: '打开ZIP失败', icon: 'none' });
                                        }
                                    });
                                } else {
                                    uni.showToast({ title: '下载失败', icon: 'none' });
                                }
                            },
                            fail: () => {
                                uni.showToast({ title: '下载失败', icon: 'none' });
                            }
                        });
                    } catch (e) {
                        uni.showToast({ title: 'APP下载失败', icon: 'none' });
                    }
                } else {
                    uni.showToast({ title: 'APP未提供文件ID', icon: 'none' });
                }
                // #endif
                // #ifndef H5
                // #ifndef APP-PLUS
                uni.showToast({ title: '当前端暂不支持下载，请在H5或APP端使用', icon: 'none' });
                // #endif
                // #endif
            },
            async submitAsyncExportTask(outboundIdsInput, borrowIdsInput) {
                const outboundIds = Array.isArray(outboundIdsInput)
                    ? outboundIdsInput.map(v => String(v || '').trim()).filter(v => v)
                    : [];
                const borrowIds = Array.isArray(borrowIdsInput)
                    ? borrowIdsInput.map(v => String(v || '').trim()).filter(v => v)
                    : [];
                if (!outboundIds.length && !borrowIds.length) {
                    uni.showToast({ title: '没有可导出的单据', icon: 'none' });
                    return false;
                }
                const current = this.getCurrentUserForExport();
                const username = current && current.username != null ? String(current.username).trim() : '';
                if (!username) {
                    uni.showToast({ title: '未获取到当前用户账号', icon: 'none' });
                    return false;
                }
                const res = await uniCloud.callFunction({
                    name: 'outbound-order',
                    data: {
                        action: 'create_async_export_task',
                        data: {
                            outbound_ids: outboundIds,
                            borrow_ids: borrowIds,
                            username
                        }
                    }
                });
                const rr = res && res.result ? res.result : null;
                if (!rr || rr.code !== 200) {
                    const msg = rr && rr.message ? String(rr.message) : '提交导出任务失败';
                    uni.showToast({ title: msg, icon: 'none' });
                    return false;
                }
                return true;
            },
            getDocSelectionKey(doc) {
                if (!doc) return '';
                const id = doc.id != null ? String(doc.id).trim() : '';
                const tp = doc._docType != null ? String(doc._docType).trim() : '';
                if (!id || !tp) return '';
                return `${tp}:${id}`;
            },
            isDocSelected(doc) {
                const key = this.getDocSelectionKey(doc);
                return key.length > 0 && this.selectedExportKeys.includes(key);
            },
            toggleSelectDoc(doc) {
                if (!this.batchExportMode) return;
                const key = this.getDocSelectionKey(doc);
                if (!key) return;
                const list = Array.isArray(this.selectedExportKeys) ? this.selectedExportKeys.slice() : [];
                const idx = list.indexOf(key);
                if (idx >= 0) {
                    list.splice(idx, 1);
                } else {
                    list.push(key);
                }
                this.selectedExportKeys = list;
            },
            selectCurrentPageDocs() {
                if (!this.batchExportMode) return;
                const pageKeys = [];
                const list = Array.isArray(this.filteredOutbounds) ? this.filteredOutbounds : [];
                list.forEach((doc) => {
                    const key = this.getDocSelectionKey(doc);
                    if (key) pageKeys.push(key);
                });
                if (!pageKeys.length) {
                    uni.showToast({ title: '当前页没有可选单据', icon: 'none' });
                    return;
                }
                const set = new Set(Array.isArray(this.selectedExportKeys) ? this.selectedExportKeys : []);
                pageKeys.forEach((k) => set.add(k));
                this.selectedExportKeys = Array.from(set);
                uni.showToast({ title: `已选择当前页 ${pageKeys.length} 条`, icon: 'none' });
            },
            toggleCurrentPageSelection() {
                if (this.isCurrentPageAllSelected) {
                    const pageSet = new Set();
                    const list = Array.isArray(this.filteredOutbounds) ? this.filteredOutbounds : [];
                    list.forEach((doc) => {
                        const key = this.getDocSelectionKey(doc);
                        if (key) pageSet.add(key);
                    });
                    this.selectedExportKeys = (Array.isArray(this.selectedExportKeys) ? this.selectedExportKeys : []).filter((k) => !pageSet.has(k));
                    return;
                }
                this.selectCurrentPageDocs();
            },
            clearAllSelectedDocs() {
                if (!this.batchExportMode || this.exportWorking) return;
                if (!Array.isArray(this.selectedExportKeys) || this.selectedExportKeys.length === 0) {
                    uni.showToast({ title: '当前没有已选单据', icon: 'none' });
                    return;
                }
                this.selectedExportKeys = [];
                uni.showToast({ title: '已取消全选', icon: 'none' });
            },
            invertCurrentPageSelection() {
                if (!this.batchExportMode || this.exportWorking) return;
                const list = Array.isArray(this.filteredOutbounds) ? this.filteredOutbounds : [];
                if (!list.length) {
                    uni.showToast({ title: '当前页没有可选单据', icon: 'none' });
                    return;
                }
                const selectedSet = new Set(Array.isArray(this.selectedExportKeys) ? this.selectedExportKeys : []);
                let changed = 0;
                list.forEach((doc) => {
                    const key = this.getDocSelectionKey(doc);
                    if (!key) return;
                    if (selectedSet.has(key)) {
                        selectedSet.delete(key);
                    } else {
                        selectedSet.add(key);
                    }
                    changed += 1;
                });
                this.selectedExportKeys = Array.from(selectedSet);
                uni.showToast({ title: `已反选 ${changed} 条`, icon: 'none' });
            },
            async selectAllByFilter() {
                if (!this.batchExportMode || this.selectAllWorking || this.exportWorking) return;
                this.selectAllWorking = true;
                uni.showLoading({ title: '正在加载全量...' });
                try {
                    const tab = this.activeTab;
                    let keys = [];
                    if (tab === 'outbound') {
                        keys = await this.fetchAllExportKeysByType('outbound');
                    } else if (tab === 'borrow') {
                        keys = await this.fetchAllExportKeysByType('borrow');
                    } else {
                        const [a, b] = await Promise.all([
                            this.fetchAllExportKeysByType('outbound'),
                            this.fetchAllExportKeysByType('borrow')
                        ]);
                        keys = [...a, ...b];
                    }
                    if (!keys.length) {
                        uni.showToast({ title: '没有可导出的单据', icon: 'none' });
                        return;
                    }
                    this.selectedExportKeys = Array.from(new Set(keys));
                    uni.showToast({ title: `已全选 ${this.selectedExportKeys.length} 条`, icon: 'none' });
                } catch (e) {
                    const msg = e && e.message ? String(e.message) : '全选失败';
                    uni.showToast({ title: msg, icon: 'none' });
                } finally {
                    uni.hideLoading();
                    this.selectAllWorking = false;
                }
            },
            toggleExportBatchMode() {
                if (this.exportWorking || this.selectAllWorking) return;
                if (this.batchExportMode) {
                    this.batchExportMode = false;
                    this.selectedExportKeys = [];
                    return;
                }
                this.batchExportMode = true;
                this.selectedExportKeys = [];
            },
            async confirmBatchExport() {
                if (this.exportWorking) return;
                const keys = Array.isArray(this.selectedExportKeys) ? this.selectedExportKeys.slice() : [];
                if (!keys.length) {
                    uni.showToast({ title: '请先选择要导出的单据', icon: 'none' });
                    return;
                }
                const outboundIds = [];
                const borrowIds = [];
                keys.forEach((key) => {
                    const raw = key != null ? String(key) : '';
                    const parts = raw.split(':');
                    if (parts.length < 2) return;
                    const tp = String(parts[0] || '').trim();
                    const id = parts.slice(1).join(':').trim();
                    if (!id) return;
                    if (tp === 'borrow') {
                        borrowIds.push(id);
                    } else if (tp === 'outbound') {
                        outboundIds.push(id);
                    }
                });
                if (!outboundIds.length && !borrowIds.length) {
                    uni.showToast({ title: '未识别到可导出的单据', icon: 'none' });
                    return;
                }
                this.exportWorking = true;
                uni.showLoading({ title: '正在提交...' });
                try {
                    const ok = await this.submitAsyncExportTask(outboundIds, borrowIds);
                    if (!ok) return;
                    this.batchExportMode = false;
                    this.selectedExportKeys = [];
                    uni.showToast({ title: '后台导出已提交，请到消息信箱下载', icon: 'none' });
                } catch (e) {
                    const msg = e && e.message ? String(e.message) : '提交导出任务失败';
                    uni.showToast({ title: msg, icon: 'none' });
                } finally {
                    uni.hideLoading();
                    this.exportWorking = false;
                }
            },
            async handleBatchExportByFilter() {
                if (this.exportWorking) return;
                this.exportWorking = true;
                uni.showLoading({ title: '正在提交...' });
                try {
                    const tab = this.activeTab;
                    if (tab === 'outbound') {
                        const ids = await this.fetchAllExportIdsByType('outbound');
                        if (!ids.length) {
                            uni.showToast({ title: '没有可导出的出库单', icon: 'none' });
                            return;
                        }
                        const ok = await this.submitAsyncExportTask(ids, []);
                        if (!ok) return;
                        uni.showToast({ title: '后台导出已提交，请到消息信箱下载', icon: 'none' });
                        return;
                    }
                    if (tab === 'borrow') {
                        const ids = await this.fetchAllExportIdsByType('borrow');
                        if (!ids.length) {
                            uni.showToast({ title: '没有可导出的借料单', icon: 'none' });
                            return;
                        }
                        const ok = await this.submitAsyncExportTask([], ids);
                        if (!ok) return;
                        uni.showToast({ title: '后台导出已提交，请到消息信箱下载', icon: 'none' });
                        return;
                    }
                    const [outboundIds, borrowIds] = await Promise.all([
                        this.fetchAllExportIdsByType('outbound'),
                        this.fetchAllExportIdsByType('borrow')
                    ]);
                    if (!outboundIds.length && !borrowIds.length) {
                        uni.showToast({ title: '没有可导出的单据', icon: 'none' });
                        return;
                    }
                    const ok = await this.submitAsyncExportTask(outboundIds, borrowIds);
                    if (!ok) return;
                    uni.showToast({ title: '后台导出已提交，请到消息信箱下载', icon: 'none' });
                } catch (e) {
                    const msg = e && e.message ? String(e.message) : '提交导出任务失败';
                    uni.showToast({ title: msg, icon: 'none' });
                } finally {
                    uni.hideLoading();
                    this.exportWorking = false;
                }
            },
            handleFunction(type) {
                switch(type) {
                    case 'create':
                        uni.navigateTo({
                            url: '/pages/warehouse/outbound/create'
                        })
                        break;
                    case 'borrow_create':
                        uni.navigateTo({ url: '/pages/warehouse/outbound/borrow-create' })
                        break;
                    case 'statistics':
                        uni.navigateTo({ url: '/pages/warehouse/outbound/statistics' })
                        break;
                }
            },

            // 加载出库单数据
            async loadOutboundData() {
                try {
                    const curRaw = uni.getStorageSync('current_user');
                    const current = curRaw != null ? curRaw : {};
                    const company = current.company ?? '';
                    const params = {
                        page: this.currentPage,
                        pageSize: this.pageSize,
                        adv_creator: this.advCreator.trim(),
                        adv_material: this.advMaterial.trim(),
                        company
                    };
                    if (this.startDate && this.startDate.trim().length > 0) {
                        params.start_time = new Date(String(this.startDate)).getTime();
                    }
                    if (this.endDate && this.endDate.trim().length > 0) {
                        params.end_time = new Date(String(this.endDate)).getTime() + 24 * 60 * 60 * 1000 - 1;
                    }
                    const result = await uniCloud.callFunction({
                        name: 'outbound-order',
                        data: { action: 'list', data: params }
                    })

                    if (result.result.code === 200) {
                        const rr = result.result
                        const data = rr != null && rr.data != null ? rr.data : { list: [], total: 0 }
                        const list = Array.isArray(data.list) ? data.list : []
                        this.outbounds = list.map(item => {
                            const onum = item != null && item.order_number != null ? `${item.order_number}` : '';
                            const ono = item != null && item.order_no != null ? `${item.order_no}` : '';
                            const orderNo = onum.length > 0 ? onum : (ono.length > 0 ? ono : '');
                            const materials = Array.isArray(item.materials) ? item.materials : [];
                            const warehouseSet = new Set();
                            materials.forEach(m => {
                                const w = m && m.warehouse ? String(m.warehouse).trim() : '';
                                if (w) warehouseSet.add(w);
                            });
                            const warehouseNames = Array.from(warehouseSet).join('、');
                            const recipient = item && item.recipient != null ? String(item.recipient) : '';
                            const purpose = item && item.purpose != null ? String(item.purpose).trim() : '';
                            const department = item && item.department != null ? String(item.department).trim() : '';
                            let outboundName;
                            if (item.status === 'draft') {
                                outboundName = this.formatTime(item.create_time) + ' 提交的草稿';
                            } else {
                                const parts = [];
                                if (orderNo) parts.push(orderNo);
                                if (warehouseNames) parts.push(warehouseNames);
                                if (recipient) parts.push(recipient);
                                outboundName = parts.join(' ');
                            }
                            const projectName = item.project_name != null ? `${item.project_name}` : '';
                            const projectKeywords = Array.isArray(item.composition_details)
                                ? item.composition_details
                                    .map(d => d && d.projectName ? `${d.projectName}` : '')
                                    .filter(x => x.length > 0)
                                    .join(' ')
                                : '';
                            const approvalComment = item.approval_comment != null ? `${item.approval_comment}` : '';
                            const recipientTimeTs = item && (item.actual_date || item.outbound_confirm_time) ? (item.actual_date || item.outbound_confirm_time) : '';
                            const creator = item && item.creator != null ? String(item.creator) : '';
                            const approver = item && item.approver != null ? String(item.approver) : '';
                            const warehouseAdmin = item && item.warehouse_admin != null ? String(item.warehouse_admin) : '';
                            const keywords = [];
                            if (orderNo) keywords.push(orderNo);
                            if (outboundName) keywords.push(outboundName);
                            if (warehouseNames) keywords.push(warehouseNames);
                            if (recipient) keywords.push(recipient);
                            if (projectName) keywords.push(projectName);
                            if (projectKeywords) keywords.push(projectKeywords);
                            if (purpose) keywords.push(purpose);
                            if (department) keywords.push(department);
                            if (creator) keywords.push(creator);
                            if (approver) keywords.push(approver);
                            if (warehouseAdmin) keywords.push(warehouseAdmin);
                            materials.forEach(m => {
                                if (!m) return;
                                const mc1 = m.material_code != null ? String(m.material_code).trim() : '';
                                const mc2 = m.materialCode != null ? String(m.materialCode).trim() : '';
                                const codeVal = mc1 || mc2;
                                const mn1 = m.material_name != null ? String(m.material_name).trim() : '';
                                const mn2 = m.materialName != null ? String(m.materialName).trim() : '';
                                const nameVal = mn1 || mn2;
                                const sp1 = m.specification != null ? String(m.specification).trim() : '';
                                const sp2 = m.spec != null ? String(m.spec).trim() : '';
                                const specVal = sp1 || sp2;
                                if (codeVal) keywords.push(codeVal);
                                if (nameVal) keywords.push(nameVal);
                                if (specVal) keywords.push(specVal);
                            });
                            const searchText = keywords.join(' ').toLowerCase();
                            return {
                                id: item._id,
                                outboundName: outboundName || orderNo,
                                projectName,
                                projectKeywords,
                                createTime: this.formatTime(item.create_time),
                                status: this.getStatusText(item.status),
                                creator: item.creator,
                                approver: item.approver,
                                approvalTime: item.approval_time ? this.formatTime(item.approval_time) : '',
                                recipientTime: recipientTimeTs ? this.formatTime(recipientTimeTs) : '',
                                approvalComment,
                                materials,
                                recipient,
                                rawStatus: item.status,
                                warehouse_admin: warehouseAdmin,
                                written_off: !!item.written_off,
                                _docType: 'outbound',
                                searchText
                            }
                        })

                        this.totalOutbounds = typeof data.total === 'number' ? data.total : this.outbounds.length
                        this.applyStatusFilter()

                        if (this.searchKeyword && this.searchKeyword.trim().length > 0) {
                            const total = typeof data.total === 'number' ? data.total : this.outbounds.length
                            uni.showToast({ title: `搜索到 ${total} 条相关出库单`, icon: 'none' })
                        } else if (this.showAdvancedSearch && (this.advCreator.trim().length > 0 || this.advMaterial.trim().length > 0 || this.startDate.trim().length > 0 || this.endDate.trim().length > 0)) {
                            const total = typeof data.total === 'number' ? data.total : this.outbounds.length
                            uni.showToast({ title: `按条件搜索到 ${total} 条相关出库单`, icon: 'none' })
                        }
                    } else {
                        let msg = '加载数据失败';
                        if (result && result.result != null) {
                            const rr = result.result;
                            const m = rr.message;
                            if (m != null) {
                                const ms = `${m}`;
                                if (ms.length > 0) {
                                    msg = ms;
                                }
                            }
                        }
                        uni.showToast({ title: msg, icon: 'none' })
                    }
                } catch (error) {
                    console.error('加载出库单数据失败', error)
                    // 备用模拟数据
                    this.outbounds = [
                        { id: 1, outboundName: '2024-01-15 项目材料出库单', createTime: '2024-01-15 10:30:00', status: '已完成' },
                        { id: 2, outboundName: '2024-01-16 工程物资出库单', createTime: '2024-01-16 14:20:00', status: '进行中' },
                        { id: 3, outboundName: '2024-01-17 办公用品出库单', createTime: '2024-01-17 09:15:00', status: '已完成' },
                        { id: 4, outboundName: '2024-01-18 生产工具出库单', createTime: '2024-01-18 16:45:00', status: '待审批' },
                        { id: 5, outboundName: '2024-01-19 电子元件出库单', createTime: '2024-01-19 11:30:00', status: '已完成' }
                    ]
                    this.applyStatusFilter()
                }
            },

            // 加载借料单数据
            async loadBorrowData() {
                try {
                    const curRaw = uni.getStorageSync('current_user');
                    const current = curRaw != null ? curRaw : {};
                    const company = current.company ?? '';
                    const params = {
                        page: this.currentPage,
                        pageSize: this.pageSize,
                        adv_creator: this.advCreator.trim(),
                        adv_material: this.advMaterial.trim(),
                        company
                    };
                    if (this.startDate && this.startDate.trim().length > 0) {
                        params.start_time = new Date(String(this.startDate)).getTime();
                    }
                    if (this.endDate && this.endDate.trim().length > 0) {
                        params.end_time = new Date(String(this.endDate)).getTime() + 24 * 60 * 60 * 1000 - 1;
                    }
                    const result = await uniCloud.callFunction({
                        name: 'borrow-order',
                        data: { action: 'list', data: params }
                    })

                    if (result.result.code === 200) {
                        const rr = result.result
                        const data = rr != null && rr.data != null ? rr.data : { list: [], total: 0 }
                        const list = Array.isArray(data.list) ? data.list : []
                        this.outbounds = list.map(item => {
                            const onum = item != null && item.order_number != null ? `${item.order_number}` : '';
                            const ono = item != null && item.order_no != null ? `${item.order_no}` : '';
                            const orderNo = onum.length > 0 ? onum : (ono.length > 0 ? ono : '');
                            const materials = Array.isArray(item.materials) ? item.materials : [];
                            const warehouseSet = new Set();
                            materials.forEach(m => {
                                const w = m && m.warehouse ? String(m.warehouse).trim() : '';
                                if (w) warehouseSet.add(w);
                            });
                            const warehouseNames = Array.from(warehouseSet).join('、');
                            const recipient = item && item.recipient != null ? String(item.recipient) : '';
                            const purpose = item && item.purpose != null ? String(item.purpose).trim() : '';
                            const department = item && item.department != null ? String(item.department).trim() : '';
                            let outboundName;
                            if (item.status === 'draft') {
                                outboundName = this.formatTime(item.create_time) + ' 提交的草稿';
                            } else {
                                const parts = [];
                                if (orderNo) parts.push(orderNo);
                                if (warehouseNames) parts.push(warehouseNames);
                                if (recipient) parts.push(recipient);
                                outboundName = parts.join(' ');
                            }
                            const projectName = item && item.project_name != null ? String(item.project_name).trim() : '';
                            const recipientTimeTs = item && (item.actual_date || item.outbound_confirm_time) ? (item.actual_date || item.outbound_confirm_time) : '';
                            const creator = item && item.creator != null ? String(item.creator) : '';
                            const approver = item && item.approver != null ? String(item.approver) : '';
                            const warehouseAdmin = item && item.warehouse_admin != null ? String(item.warehouse_admin) : '';
                            const keywords = [];
                            if (orderNo) keywords.push(orderNo);
                            if (outboundName) keywords.push(outboundName);
                            if (warehouseNames) keywords.push(warehouseNames);
                            if (recipient) keywords.push(recipient);
                            if (projectName) keywords.push(projectName);
                            if (purpose) keywords.push(purpose);
                            if (department) keywords.push(department);
                            if (creator) keywords.push(creator);
                            if (approver) keywords.push(approver);
                            if (warehouseAdmin) keywords.push(warehouseAdmin);
                            materials.forEach(m => {
                                if (!m) return;
                                const mc1 = m.material_code != null ? String(m.material_code).trim() : '';
                                const mc2 = m.materialCode != null ? String(m.materialCode).trim() : '';
                                const codeVal = mc1 || mc2;
                                const mn1 = m.material_name != null ? String(m.material_name).trim() : '';
                                const mn2 = m.materialName != null ? String(m.materialName).trim() : '';
                                const nameVal = mn1 || mn2;
                                const sp1 = m.specification != null ? String(m.specification).trim() : '';
                                const sp2 = m.spec != null ? String(m.spec).trim() : '';
                                const specVal = sp1 || sp2;
                                if (codeVal) keywords.push(codeVal);
                                if (nameVal) keywords.push(nameVal);
                                if (specVal) keywords.push(specVal);
                            });
                            const searchText = keywords.join(' ').toLowerCase();
                            return {
                                id: item._id,
                                outboundName: outboundName || orderNo,
                                projectName,
                                projectKeywords: '',
                                createTime: this.formatTime(item.create_time),
                                status: this.getStatusText(item.status),
                                creator: item.creator,
                                approver: item.approver,
                                approvalTime: item.approval_time ? this.formatTime(item.approval_time) : '',
                                recipientTime: recipientTimeTs ? this.formatTime(recipientTimeTs) : '',
                                materials,
                                recipient,
                                rawStatus: item.status,
                                _docType: 'borrow',
                                warehouse_admin: warehouseAdmin,
                                written_off: !!item.written_off,
                                searchText
                            }
                        })

                        this.totalOutbounds = typeof data.total === 'number' ? data.total : this.outbounds.length
                        this.applyStatusFilter()

                        if (this.searchKeyword && this.searchKeyword.trim().length > 0) {
                            const total = typeof data.total === 'number' ? data.total : this.outbounds.length
                            uni.showToast({ title: `搜索到 ${total} 条相关借料单`, icon: 'none' })
                        } else if (this.showAdvancedSearch && (this.advCreator.trim().length > 0 || this.advMaterial.trim().length > 0 || this.startDate.trim().length > 0 || this.endDate.trim().length > 0)) {
                            const total = typeof data.total === 'number' ? data.total : this.outbounds.length
                            uni.showToast({ title: `按条件搜索到 ${total} 条相关借料单`, icon: 'none' })
                        }
                    } else {
                        let msg = '加载借料单失败';
                        if (result && result.result != null) {
                            const rr = result.result;
                            const m = rr.message;
                            if (m != null) {
                                const ms = `${m}`;
                                if (ms.length > 0) {
                                    msg = ms;
                                }
                            }
                        }
                        uni.showToast({ title: msg, icon: 'none' })
                    }
                } catch (error) {
                    console.error('加载借料单数据失败', error)
                    // 备用模拟数据
                    this.outbounds = [
                        { id: 1, outboundName: '2024-01-15 项目工具借料单', createTime: '2024-01-15 10:30:00', status: '借出中' },
                        { id: 2, outboundName: '2024-01-16 临时设备借料单', createTime: '2024-01-16 14:20:00', status: '已归还' },
                        { id: 3, outboundName: '2024-01-17 测试仪器借料单', createTime: '2024-01-17 09:15:00', status: '借出中' },
                        { id: 4, outboundName: '2024-01-18 办公设备借料单', createTime: '2024-01-18 16:45:00', status: '已归还' },
                        { id: 5, outboundName: '2024-01-19 维修工具借料单', createTime: '2024-01-19 11:30:00', status: '借出中' }
                    ]
                    this.applyStatusFilter()
                }
            },

            // 根据当前标签页加载数据
            async loadDataByTab(resetPage = true) {
                this.loading = true;
                if (resetPage) {
                    this.currentPage = 1;
                }
                this.expandedOutbounds = [];
                switch(this.activeTab) {
                    case 'outbound':
                        await this.loadOutboundData();
                        break;
                    case 'borrow':
                        await this.loadBorrowData();
                        break;
                    case 'all':
                        await this.loadAllData();
                        break;
                    default:
                        await this.loadOutboundData();
                }
                this.loading = false;
            },

            // 加载所有数据（全部标签）
            async loadAllData() {
                try {
                    const curRaw = uni.getStorageSync('current_user');
                    const current = curRaw != null ? curRaw : {};
                    const company = current.company ?? '';
                    const params = {
                        page: this.currentPage,
                        pageSize: this.pageSize,
                        adv_creator: this.advCreator.trim(),
                        adv_material: this.advMaterial.trim(),
                        company
                    };
                    if (this.startDate && this.startDate.trim().length > 0) {
                        params.start_time = new Date(String(this.startDate)).getTime();
                    }
                    if (this.endDate && this.endDate.trim().length > 0) {
                        params.end_time = new Date(String(this.endDate)).getTime() + 24 * 60 * 60 * 1000 - 1;
                    }
                    // 加载出库单
                    const outboundResult = await uniCloud.callFunction({
                        name: 'outbound-order',
                        data: { action: 'list', data: params }
                    });
                    // 加载借料单
                    const borrowResult = await uniCloud.callFunction({
                        name: 'borrow-order',
                        data: { action: 'list', data: params }
                    });

                    const outboundData = outboundResult.result.code === 200 && outboundResult.result.data ? outboundResult.result.data : { list: [], total: 0 };
                    const borrowData = borrowResult.result.code === 200 && borrowResult.result.data ? borrowResult.result.data : { list: [], total: 0 };

                    const outboundList = Array.isArray(outboundData.list) ? outboundData.list : [];
                    const borrowList = Array.isArray(borrowData.list) ? borrowData.list : [];

                    const outboundProcessed = outboundList.map(item => {
                        const onum = item != null && item.order_number != null ? `${item.order_number}` : '';
                        const ono = item != null && item.order_no != null ? `${item.order_no}` : '';
                        const orderNo = onum.length > 0 ? onum : (ono.length > 0 ? ono : '');
                        const materials = Array.isArray(item.materials) ? item.materials : [];
                        const warehouseSet = new Set();
                        materials.forEach(m => {
                            const w = m && m.warehouse ? String(m.warehouse).trim() : '';
                            if (w) warehouseSet.add(w);
                        });
                        const warehouseNames = Array.from(warehouseSet).join('、');
                        const recipient = item && item.recipient != null ? String(item.recipient) : '';
                        const purpose = item && item.purpose != null ? String(item.purpose).trim() : '';
                        const department = item && item.department != null ? String(item.department).trim() : '';
                        let outboundName;
                        if (item.status === 'draft') {
                            outboundName = this.formatTime(item.create_time) + ' 提交的草稿';
                        } else {
                            const parts = [];
                            if (orderNo) parts.push(orderNo);
                            if (warehouseNames) parts.push(warehouseNames);
                            if (recipient) parts.push(recipient);
                            outboundName = parts.join(' ');
                        }
                        const projectName = item.project_name != null ? `${item.project_name}` : '';
                        const projectKeywords = Array.isArray(item.composition_details)
                            ? item.composition_details
                                .map(d => d && d.projectName ? `${d.projectName}` : '')
                                .filter(x => x.length > 0)
                                .join(' ')
                            : '';
                        const recipientTimeTs = item && (item.actual_date || item.outbound_confirm_time) ? (item.actual_date || item.outbound_confirm_time) : '';
                        const creator = item && item.creator != null ? String(item.creator) : '';
                        const approver = item && item.approver != null ? String(item.approver) : '';
                        const warehouseAdmin = item && item.warehouse_admin != null ? String(item.warehouse_admin) : '';
                        const keywords = [];
                        if (orderNo) keywords.push(orderNo);
                        if (outboundName) keywords.push(outboundName);
                        if (warehouseNames) keywords.push(warehouseNames);
                        if (recipient) keywords.push(recipient);
                        if (projectName) keywords.push(projectName);
                        if (projectKeywords) keywords.push(projectKeywords);
                        if (purpose) keywords.push(purpose);
                        if (department) keywords.push(department);
                        if (creator) keywords.push(creator);
                        if (approver) keywords.push(approver);
                        if (warehouseAdmin) keywords.push(warehouseAdmin);
                        materials.forEach(m => {
                            if (!m) return;
                            const mc1 = m.material_code != null ? String(m.material_code).trim() : '';
                            const mc2 = m.materialCode != null ? String(m.materialCode).trim() : '';
                            const codeVal = mc1 || mc2;
                            const mn1 = m.material_name != null ? String(m.material_name).trim() : '';
                            const mn2 = m.materialName != null ? String(m.materialName).trim() : '';
                            const nameVal = mn1 || mn2;
                            const sp1 = m.specification != null ? String(m.specification).trim() : '';
                            const sp2 = m.spec != null ? String(m.spec).trim() : '';
                            const specVal = sp1 || sp2;
                            if (codeVal) keywords.push(codeVal);
                            if (nameVal) keywords.push(nameVal);
                            if (specVal) keywords.push(specVal);
                        });
                        const searchText = keywords.join(' ').toLowerCase();
                        return {
                            id: item._id,
                            outboundName: outboundName || orderNo,
                            projectName,
                            projectKeywords,
                            createTime: this.formatTime(item.create_time),
                            status: this.getStatusText(item.status),
                            creator: item.creator,
                            approver: item.approver,
                            approvalTime: item.approval_time ? this.formatTime(item.approval_time) : '',
                            recipientTime: recipientTimeTs ? this.formatTime(recipientTimeTs) : '',
                            approvalComment: item.approval_comment,
                            materials,
                            recipient,
                            rawStatus: item.status,
                            _docType: 'outbound',
                            warehouse_admin: warehouseAdmin,
                            written_off: !!item.written_off,
                            searchText
                        }
                    });

                    const borrowProcessed = borrowList.map(item => {
                        const onum = item != null && item.order_number != null ? `${item.order_number}` : '';
                        const ono = item != null && item.order_no != null ? `${item.order_no}` : '';
                        const orderNo = onum.length > 0 ? onum : (ono.length > 0 ? ono : '');
                        const materials = Array.isArray(item.materials) ? item.materials : [];
                        const warehouseSet = new Set();
                        materials.forEach(m => {
                            const w = m && m.warehouse ? String(m.warehouse).trim() : '';
                            if (w) warehouseSet.add(w);
                        });
                        const warehouseNames = Array.from(warehouseSet).join('、');
                        const recipient = item && item.recipient != null ? String(item.recipient) : '';
                        const purpose = item && item.purpose != null ? String(item.purpose).trim() : '';
                        const department = item && item.department != null ? String(item.department).trim() : '';
                        const recipientTimeTs = item && (item.actual_date || item.outbound_confirm_time) ? (item.actual_date || item.outbound_confirm_time) : '';
                        let outboundName;
                        if (item.status === 'draft') {
                            outboundName = this.formatTime(item.create_time) + ' 提交的草稿';
                        } else {
                            const parts = [];
                            if (orderNo) parts.push(orderNo);
                            if (warehouseNames) parts.push(warehouseNames);
                            if (recipient) parts.push(recipient);
                            outboundName = parts.join(' ');
                        }
                        const projectName = item && item.project_name != null ? String(item.project_name).trim() : '';
                        const creator = item && item.creator != null ? String(item.creator) : '';
                        const approver = item && item.approver != null ? String(item.approver) : '';
                        const warehouseAdmin = item && item.warehouse_admin != null ? String(item.warehouse_admin) : '';
                        const keywords = [];
                        if (orderNo) keywords.push(orderNo);
                        if (outboundName) keywords.push(outboundName);
                        if (warehouseNames) keywords.push(warehouseNames);
                        if (recipient) keywords.push(recipient);
                        if (projectName) keywords.push(projectName);
                        if (purpose) keywords.push(purpose);
                        if (department) keywords.push(department);
                        if (creator) keywords.push(creator);
                        if (approver) keywords.push(approver);
                        if (warehouseAdmin) keywords.push(warehouseAdmin);
                        materials.forEach(m => {
                            if (!m) return;
                            const mc1 = m.material_code != null ? String(m.material_code).trim() : '';
                            const mc2 = m.materialCode != null ? String(m.materialCode).trim() : '';
                            const codeVal = mc1 || mc2;
                            const mn1 = m.material_name != null ? String(m.material_name).trim() : '';
                            const mn2 = m.materialName != null ? String(m.materialName).trim() : '';
                            const nameVal = mn1 || mn2;
                            const sp1 = m.specification != null ? String(m.specification).trim() : '';
                            const sp2 = m.spec != null ? String(m.spec).trim() : '';
                            const specVal = sp1 || sp2;
                            if (codeVal) keywords.push(codeVal);
                            if (nameVal) keywords.push(nameVal);
                            if (specVal) keywords.push(specVal);
                        });
                        const searchText = keywords.join(' ').toLowerCase();
                        return {
                            id: item._id,
                            outboundName: outboundName || orderNo,
                            projectName,
                            projectKeywords: '',
                            createTime: this.formatTime(item.create_time),
                            status: this.getStatusText(item.status),
                            creator: item.creator,
                            approver: item.approver,
                            approvalTime: item.approval_time ? this.formatTime(item.approval_time) : '',
                            recipientTime: recipientTimeTs ? this.formatTime(recipientTimeTs) : '',
                            materials,
                            recipient,
                            rawStatus: item.status,
                            _docType: 'borrow',
                            warehouse_admin: warehouseAdmin,
                            written_off: !!item.written_off,
                            searchText
                        }
                    });

                    this.outbounds = [...outboundProcessed, ...borrowProcessed];
                    this.totalOutbounds = (typeof outboundData.total === 'number' ? outboundData.total : 0) + (typeof borrowData.total === 'number' ? borrowData.total : 0);
                    this.applyStatusFilter()

                    if (this.searchKeyword && this.searchKeyword.trim().length > 0) {
                        const total = this.filteredOutbounds.length;
                        uni.showToast({ title: `搜索到 ${total} 条相关单据`, icon: 'none' })
                    } else if (this.showAdvancedSearch && (this.advCreator.trim().length > 0 || this.advMaterial.trim().length > 0 || this.startDate.trim().length > 0 || this.endDate.trim().length > 0)) {
                        const total = this.filteredOutbounds.length;
                        uni.showToast({ title: `按条件搜索到 ${total} 条相关单据`, icon: 'none' })
                    }
                } catch (error) {
                    console.error('加载所有数据失败', error);
                    // 备用模拟数据
                    this.outbounds = [
                        { id: 1, outboundName: '2024-01-15 项目材料出库单', createTime: '2024-01-15 10:30:00', status: '已完成' },
                        { id: 2, outboundName: '2024-01-16 临时工具借料单', createTime: '2024-01-16 14:20:00', status: '已归还' },
                        { id: 3, outboundName: '2024-01-17 办公用品出库单', createTime: '2024-01-17 09:15:00', status: '已完成' },
                        { id: 4, outboundName: '2024-01-18 测试设备借料单', createTime: '2024-01-18 16:45:00', status: '借出中' },
                        { id: 5, outboundName: '2024-01-19 生产工具出库单', createTime: '2024-01-19 11:30:00', status: '已完成' }
                    ];
                    this.applyStatusFilter()
                }
            },

            // 切换标签页
            switchTab(tab) {
                if (this.activeTab !== tab) {
                    this.activeTab = tab;
                    this.selectedExportKeys = [];
                    this.loadDataByTab();
                }
            },

            // 搜索功能
            handleSearch() {
                this.currentPage = 1;
                if (this.batchExportMode) {
                    this.selectedExportKeys = [];
                }
                this.loadDataByTab();
            },

            // 高级搜索功能
            toggleAdvancedSearch() {
                this.showAdvancedSearch = !this.showAdvancedSearch;
            },
            
            // 高级搜索
            handleAdvancedSearch() {
                this.currentPage = 1;
                if (this.batchExportMode) {
                    this.selectedExportKeys = [];
                }
                this.loadDataByTab();
            },
            
            // 清空筛选条件
            handleClearFilters() {
                this.advCreator = '';
                this.advMaterial = '';
                this.startDate = '';
                this.endDate = '';
                this.statusFilterIndex = 0;
                this.statusFilter = '';
                this.currentPage = 1;
                if (this.batchExportMode) {
                    this.selectedExportKeys = [];
                }
                this.loadDataByTab();
            },
            
            applyPrivacyFilter(list) {
                if (!Array.isArray(list)) return [];
                let username = '';
                let roleNorm = '';
                try {
                    const curRaw = uni.getStorageSync('current_user');
                    const current = curRaw != null ? curRaw : {};
                    const rolesRaw = Array.isArray(current.roles) ? current.roles : [];
                    const normalizedRoles = [];
                    const addRole = (val) => {
                        const r0 = (val || '').toLowerCase();
                        let r = r0 === 'approver' || r0 === 'approve'
                            ? 'approve'
                            : (r0 === 'manager' || r0 === 'manger'
                                ? 'manger'
                                : (r0 === 'developer' || r0 === 'admin' || r0 === 'develop'
                                    ? 'developer'
                                    : r0));
                        if (r && !normalizedRoles.includes(r)) {
                            normalizedRoles.push(r);
                        }
                    };
                    rolesRaw.forEach(v => addRole(v));
                    if (current.role) {
                        addRole(current.role);
                    }
                    if (normalizedRoles.includes('developer')) {
                        roleNorm = 'developer';
                    } else if (normalizedRoles.length > 0) {
                        roleNorm = normalizedRoles[0];
                    } else {
                        roleNorm = '';
                    }
                    if (current.username != null) {
                        username = String(current.username).trim();
                    }
                } catch (e) {}
                if (roleNorm === 'developer' || username.length === 0) {
                    return list;
                }
                return list.filter((item) => {
                    if (!item) return false;
                    const creator = item.creator != null ? String(item.creator).trim() : '';
                    const recipient = item.recipient != null ? String(item.recipient).trim() : '';
                    const approver = item.approver != null ? String(item.approver).trim() : '';
                    const wa = item.warehouse_admin != null ? String(item.warehouse_admin).trim() : '';
                    return (
                        (creator && creator === username) ||
                        (recipient && recipient === username) ||
                        (approver && approver === username) ||
                        (wa && wa === username)
                    );
                });
            },
            
            applyStatusFilter() {
                const allList = this.applyPrivacyFilter(this.outbounds);
                const keywordRaw = this.searchKeyword ? this.searchKeyword.trim() : '';
                let baseList = allList;
                if (keywordRaw) {
                    const kw = keywordRaw.toLowerCase();
                    baseList = allList.filter(item => {
                        if (!item) return false;
                        const text = (item.searchText || item.outboundName || '').toLowerCase();
                        return text.includes(kw);
                    });
                }
                if (!this.statusFilter) {
                    this.filteredOutbounds = baseList;
                    this.totalOutbounds = baseList.length;
                    return;
                }
                const targetStatus = this.statusFilter;
                const filtered = baseList.filter(item => {
                    if (item && item.rawStatus) {
                        return item.rawStatus === targetStatus;
                    }
                    if (item && item.status) {
                        return item.status === this.getStatusText(targetStatus);
                    }
                    return false;
                });
                this.filteredOutbounds = filtered;
                this.totalOutbounds = filtered.length;
            },
            
            onStatusFilterChange(e) {
                const index = Number(e.detail.value || 0);
                this.statusFilterIndex = index;
                this.statusFilter = this.statusFilterValues[index] || '';
                this.applyStatusFilter();
                if (this.batchExportMode) {
                    this.selectedExportKeys = [];
                }
            },
            
            // 日期选择器事件
            onStartDateChange(e) {
                this.startDate = e.detail.value;
            },

            onEndDateChange(e) {
                this.endDate = e.detail.value;
            },

            // 展开/收起出库名称
            toggleOutboundName(index) {
                const idx = this.expandedOutbounds.indexOf(index);
                if (idx > -1) {
                    this.expandedOutbounds.splice(idx, 1);
                } else {
                    this.expandedOutbounds.push(index);
                }
            },

            // 查看详情
            viewDetails(outbound) {
                const url = outbound._docType === 'borrow'
                    ? `/pages/warehouse/outbound/borrow-order-detail?id=${outbound.id}`
                    : `/pages/warehouse/outbound/detail?id=${outbound.id}`;
                uni.navigateTo({ url });
            },

            // 分页功能
            prevPage() {
                if (this.currentPage > 1) {
                    this.currentPage--;
                    if (this.batchExportMode) {
                        this.selectedExportKeys = [];
                    }
                    this.loadDataByTab(false);
                }
            },

            nextPage() {
                if (this.currentPage < this.totalPages) {
                    this.currentPage++;
                    if (this.batchExportMode) {
                        this.selectedExportKeys = [];
                    }
                    this.loadDataByTab(false);
                }
            },

            // 格式化时间
            formatTime(timestamp) {
                if (!timestamp) return '';
                const date = new Date(timestamp);
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                const hours = String(date.getHours()).padStart(2, '0');
                const minutes = String(date.getMinutes()).padStart(2, '0');
                const seconds = String(date.getSeconds()).padStart(2, '0');
                return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
            },

            // 获取状态文本
            getStatusText(status) {
                const statusMap = {
                    'draft': '草稿',
                    'pending': '待审批',
                    'approved': '审批通过',
                    'rejected': '已拒绝',
                    'completed': '已完成',
                    'canceled': '已取消',
                    'borrowing': '借出中',
                    'returned': '已归还',
                    'overdue': '已逾期',
                    'outbounded': '已出库'
                };
                return statusMap[status] || status;
            },

            // 获取审批状态样式类
            getApprovalStatusClass(status, row) {
                const classMap = {
                    'draft': 'status-draft',
                    'pending': 'status-pending',
                    'approved': 'status-approved',
                    'rejected': 'status-rejected',
                    'completed': 'status-completed',
                    'borrowing': 'status-borrowing',
                    'returned': 'status-returned',
                    'overdue': 'status-overdue',
                    'outbounded': 'status-outbounded'
                };
                const s = status || '';
                
                // 对于出库单和借料单，当状态为completed时使用已出库的样式
                if (row && (row._docType === 'borrow' || row._docType === 'outbound') && s === 'completed') {
                    return 'status-outbounded';
                }
                
                if (row && (row._docType === 'borrow' || row._docType === 'outbound') && s === 'approved') {
                    try {
                        const curRaw = uni.getStorageSync('current_user');
                        const cur = curRaw != null ? curRaw : {};
                        const username = cur && cur.username ? String(cur.username) : '';
                        const wa = row && row.warehouse_admin ? String(row.warehouse_admin) : '';
                        const writtenOff = !!row.written_off;
                        if (writtenOff) {
                            return 'status-outbound';
                        }
                        if (!writtenOff && username && wa && username === wa) {
                            return 'status-confirm';
                        }
                    } catch (e) {}
                }
                return classMap[s] || '';
            },

            // 获取审批状态文本
            getApprovalStatusText(status, row) {
                const statusMap = {
                    'draft': '草稿',
                    'pending': '待审批',
                    'approved': '审批通过',
                    'rejected': '已拒绝',
                    'completed': '已完成',
                    'canceled': '已取消',
                    'borrowing': '借出中',
                    'returned': '已归还',
                    'overdue': '已逾期',
                    'outbounded': '已出库'
                };
                const s = status || '';
                
                // 对于出库单和借料单，当状态为completed时显示为"已出库"
                if (row && (row._docType === 'borrow' || row._docType === 'outbound') && s === 'completed') {
                    return '已出库';
                }
                
                if (row && (row._docType === 'borrow' || row._docType === 'outbound') && s === 'approved') {
                    try {
                        const curRaw = uni.getStorageSync('current_user');
                        const cur = curRaw != null ? curRaw : {};
                        const username = cur && cur.username ? String(cur.username) : '';
                        const wa = row && row.warehouse_admin ? String(row.warehouse_admin) : '';
                        const writtenOff = !!row.written_off;
                        if (writtenOff) {
                            return '已出库';
                        }
                        if (!writtenOff && username && wa && username === wa) {
                            return '待确认';
                        }
                    } catch (e) {}
                }
                return statusMap[s] || s;
            }
        },
        computed: {
            // 计算总页数
            totalPages() {
                return Math.ceil(this.totalOutbounds / this.pageSize);
            }
        }
    }
</script>

<style scoped>
/* 系统标题样式 */
.system-header {
    background-color: #f8f9fa;
    padding: 20px 0 25px;
    border-bottom: 1px solid #e9ecef;
    position: relative;
    overflow: hidden;
}

.title-container {
    display: flex;
    flex-direction: column;
    align-items: center;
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
}

.title-underline {
    width: 110px;
    height: 4px;
    background: linear-gradient(90deg, #4e73df, #00b4d8);
    border-radius: 2px;
}

/* 功能模块样式（参照入库页面） */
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

/* 内容区域样式（参照入库页面） */
.content {
    padding: 4rpx 0 10rpx;
    margin-top: 0;
    width: 100%;
}

/* 工具栏样式 */
.toolbar {
    display: flex;
    flex-direction: column;
    margin-bottom: 10px;
}

.search-row {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    width: calc(100% - 50px);
    margin: 0 25px 10px;
    box-sizing: border-box;
}

.toolbar .search-container {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    flex: 1;
    margin-right: 8px;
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

.toolbar .advanced-toggle {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    margin-left: 5px;
    margin-bottom: 0;
}

.edit-btn {
    padding: 0;
    border: 1px solid #4a90e2;
    background-color: #4a90e2;
    font-size: 10px;
    height: 32px;
    border-radius: 4px;
    color: #ffffff;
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
}

.search-icon {
    margin-left: 8px;
    font-size: 24rpx;
    color: #999;
}

.tab-row {
    display: flex;
    justify-content: center;
    margin-bottom: 10px;
}

.tab-btn {
    margin: 0 6px;
    width: 90px;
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

.status-header-filter {
    display: flex;
    align-items: center;
    justify-content: center;
}

.status-filter-arrow {
    font-size: 10px;
    margin-left: 4px;
}

.advanced-toggle {
    margin-bottom: 24px;
}

.edit-btn {
    padding: 0;
    border: 1px solid #ddd;
    background-color: #f5f5f5;
    font-size: 12px;
    height: 32px;
    border-radius: 4px;
    color: #333;
}

.toolbar .advanced-toggle .edit-btn {
    padding: 0 2px;
    border-color: #4a90e2;
    background-color: #4a90e2;
    color: #ffffff;
}

.toolbar .advanced-toggle .edit-btn + .edit-btn {
    margin-left: 6px;
}

.batch-export-bar {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 15px;
    margin-bottom: 10px;
}

.batch-export-btn {
    width: 80px;
    min-width: 80px;
    max-width: 80px;
    height: 27px;
    line-height: 27px;
    padding: 0;
    border: 1px solid #4a90e2;
    background-color: #4a90e2;
    color: #ffffff;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 500;
    display: block;
    text-align: center;
    white-space: nowrap;
}

.batch-export-btn[disabled] {
    border-color: #cccccc;
    background-color: #e0e0e0;
    color: #999999;
}

.batch-export-confirm-btn {
    border-color: #2f8f2f;
    background-color: #2f8f2f;
    color: #ffffff;
}

.advanced-panel {
    background-color: #f8f9fa;
    padding: 10px;
    border-radius: 8px;
    margin-bottom: 15px;
}

.advanced-row {
    display: flex;
    align-items: center;
    margin-bottom: 10px;
}

.advanced-actions-row {
    justify-content: center;
}

.advanced-actions-inner {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 30px;
}

.advanced-label {
    width: 80px;
    font-size: 14px;
    color: #333;
}

.advanced-input {
    flex: 1;
    height: 36px;
    padding: 0 10px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 14px;
}

.date-range-row .date-picker {
    flex: 1;
    min-width: 0;
}

.date-range-row .picker-display {
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
}

.picker-display {
    height: 36px;
    line-height: 36px;
    padding: 0 10px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 14px;
    background-color: #fff;
    min-width: 120px;
}

.advanced-sep {
    margin: 0 10px;
    color: #666;
}

.search-adv-btn, .clear-adv-btn {
    height: 30px;
    line-height: 30px;
    padding: 0 15px;
    border: none;
    border-radius: 4px;
    font-size: 13px;
    margin: 0;
    flex: 0 0 auto;
}

.search-adv-btn {
    background-color: #4e73df;
    color: white;
}

.clear-adv-btn {
    background-color: #f1f3f4;
    color: #5f6368;
}

/* 表格样式（参照入库页面） */
/* #ifndef H5 */
.table-container {
    width: calc(100% - 6px);
    max-width: 350px;
    margin: 0 auto 20px;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    overflow: hidden;
    box-sizing: border-box;
}
/* #endif */

/* #ifdef H5 */
.table-container {
    width: 70vw;
    min-width: 70vw;
    max-width: 70vw;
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
    min-width: 510px;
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
    width: 20px;
    flex: 0 0 20px;
}

.col-3 {
    width: 229px;
    flex: 0 0 229px;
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

.col-recipient {
    width: 70px;
    flex: 0 0 70px;
}

.col-recipient-time {
    width: 140px;
    flex: 0 0 140px;
}

.status-col {
    width: 45px;
    flex: 0 0 45px;
}

.col-select {
    width: 32px;
    flex: 0 0 32px;
    padding: 0;
}

/* #ifdef H5 */
.table-inner {
    width: 100%;
    min-width: 100%;
}

.col-2 {
    width: 6%;
    flex: 0 0 6%;
}

.status-col {
    width: 8%;
    flex: 0 0 8%;
}

.col-3 {
    width: 20%;
    flex: 0 0 20%;
}

.col-creator {
    width: 5%;
    flex: 0 0 5%;
}

.col-time {
    width: 15%;
    flex: 0 0 15%;
}

.col-approver {
    width: 8%;
    flex: 0 0 8%;
}

.col-approve-time {
    width: 15%;
    flex: 0 0 15%;
}

.col-recipient {
    width: 8%;
    flex: 0 0 8%;
}

.col-recipient-time {
    width: 15%;
    flex: 0 0 15%;
}

.header-cell,
.table-cell {
    box-sizing: border-box;
}

.search-row {
    width: 50vw;
    margin: 0 auto 10px;
}

.toolbar .search-container {
    flex: 0 0 50%;
    max-width: 50%;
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
}

/* 数据行的上边框（包含第一行，与表头之间也有横线） */
.table-content .table-row .table-cell {
    border-top: 1px solid #e0e0e0;
}

/* 同一行中单元格之间的竖线 */
.table-cell + .table-cell {
    border-left: 1px solid #e0e0e0;
}

/* 斑马纹 */
.row-even .table-cell {
    background-color: #f8f9fa;
}

.row-odd .table-cell {
    background-color: #ffffff;
}

.outbound-name-cell {
    cursor: pointer;
    justify-content: flex-start;
}

.outbound-name-text {
    display: inline-block;
    white-space: nowrap;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-left: 12rpx;
}

.outbound-name-text.expanded {
    white-space: nowrap;
}

.outbound-name-text.clickable {
    color: #4a90e2;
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

.status-draft {
    color: #333;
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

.status-completed {
    color: #333;
}

.status-borrowing {
    color: #333;
}

.status-returned {
    color: #333;
}

.status-overdue {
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
