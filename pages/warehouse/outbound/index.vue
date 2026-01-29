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
                <view class="tab-row">
                    <button :class="['tab-btn', activeTab==='all' ? 'active' : '']" @click="switchTab('all')">全部</button>
                    <button :class="['tab-btn', activeTab==='outbound' ? 'active' : '']" @click="switchTab('outbound')">出库单</button>
                    <button :class="['tab-btn', activeTab==='borrow' ? 'active' : '']" @click="switchTab('borrow')">借料单</button>
                </view>
                <view class="advanced-toggle">
                    <button class="edit-btn" @click="toggleAdvancedSearch">{{ showAdvancedSearch ? '收起高级搜索' : '高级搜索' }}</button>
                </view>
                <view v-if="showAdvancedSearch" class="advanced-panel">
                    <view class="advanced-row">
                        <text class="advanced-label">创建人</text>
                        <input class="advanced-input" v-model="advCreator" placeholder="输入创建人关键词" />
                    </view>
                    <view class="advanced-row">
                        <text class="advanced-label">物料</text>
                        <input class="advanced-input" v-model="advMaterial" placeholder="输入物料名称或编码关键词" />
                    </view>
                    <view class="advanced-row">
                        <text class="advanced-label">创建时间</text>
                        <picker mode="date" @change="onStartDateChange">
                            <view class="picker-display">{{ (startDate != null && `${startDate}`.length > 0) ? startDate : '开始日期' }}</view>
                        </picker>
                        <text class="advanced-sep">至</text>
                        <picker mode="date" @change="onEndDateChange">
                            <view class="picker-display">{{ (endDate != null && `${endDate}`.length > 0) ? endDate : '结束日期' }}</view>
                        </picker>
                    </view>
                    <view class="advanced-row">
                        <button class="search-adv-btn" @click="handleAdvancedSearch">按条件搜索</button>
                        <button class="clear-adv-btn" @click="handleClearFilters">清空条件</button>
                    </view>
                </view>
            </view>

            <!-- 列表表格容器 -->
            <view class="table-container">
                <!-- 表格头部 -->
                <view class="table-header">
                    <view class="header-cell col-2">序号</view>
                    <view class="header-cell status-col">
                        <picker mode="selector" :range="statusFilterRange" @change="onStatusFilterChange">
                            <view class="status-header-filter">
                                <text>单据状态</text>
                                <text class="status-filter-arrow">▼</text>
                            </view>
                        </picker>
                    </view>
                    <view class="header-cell col-3">单据名称</view>
                    <view class="header-cell col-4">详情查看</view>
                </view>

                <!-- 表格内容 -->
                <scroll-view class="table-content" scroll-y="true" scroll-x="true">
                    <view :class="['table-row', (index % 2 === 0) ? 'row-even' : 'row-odd']" v-for="(outbound, index) in filteredOutbounds" :key="index">
                        <view class="table-cell col-2">{{ index + 1 }}</view>
                        <view class="table-cell status-col">
                            <text class="status-tag" :class="getApprovalStatusClass(outbound.rawStatus, outbound)">{{ getApprovalStatusText(outbound.rawStatus, outbound) }}</text>
                        </view>
                        <view class="table-cell outbound-name-cell col-3" @click="toggleOutboundName(index)">
                            <text class="outbound-name-text" :class="{ 'expanded': expandedOutbounds.includes(index) }">{{ outbound.outboundName }}</text>
                        </view>
                        <view class="table-cell col-4">
                            <button class="btn-detail" @click="viewDetails(outbound)">详情查看</button>
                        </view>
                    </view>

                    <!-- 空状态 -->
                    <view class="empty-state" v-if="filteredOutbounds.length === 0">
                        <text class="empty-text">{{ searchKeyword ? '未找到匹配的单据' : '暂无单据数据' }}</text>
                    </view>
                </scroll-view>
            </view>

            <!-- 分页组件 -->
            <view class="pagination" v-if="filteredOutbounds.length > 0">
                <button class="page-btn" :disabled="currentPage === 1" @click="prevPage">上一页</button>
                <view class="page-info">
                    <text class="page-text">第 {{ currentPage }} 页 / 共 {{ totalPages }} 页</text>
                    <text class="total-text">共 {{ totalOutbounds }} 条</text>
                </view>
                <button class="page-btn" :disabled="currentPage === totalPages" @click="nextPage">下一页</button>
            </view>
            <view class="refresh-bar">
                <button class="refresh-btn" :loading="loading" @click="loadDataByTab">刷新</button>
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
                loading: false
            }
        },
        computed: {},
        onLoad() {
            this.loadDataByTab()
        },
        methods: {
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
                        keyword: this.searchKeyword.trim(),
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
                                approvalComment,
                                materials,
                                recipient,
                                rawStatus: item.status,
                                warehouse_admin: item.warehouse_admin || '',
                                written_off: !!item.written_off,
                                _docType: 'outbound'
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
                        keyword: this.searchKeyword.trim(),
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
                            return {
                                id: item._id,
                                outboundName: outboundName || orderNo,
                                projectName: '',
                                projectKeywords: '',
                                createTime: this.formatTime(item.create_time),
                                status: this.getStatusText(item.status),
                                creator: item.creator,
                                approver: item.approver,
                                materials,
                                recipient,
                                rawStatus: item.status,
                                _docType: 'borrow',
                                warehouse_admin: item.warehouse_admin || '',
                                written_off: !!item.written_off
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
                        keyword: this.searchKeyword.trim(),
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
                            approvalComment: item.approval_comment,
                            materials,
                            recipient,
                            rawStatus: item.status,
                            _docType: 'outbound',
                            warehouse_admin: item.warehouse_admin || '',
                            written_off: !!item.written_off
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
                        return {
                            id: item._id,
                            outboundName: outboundName || orderNo,
                            projectName: '',
                            projectKeywords: '',
                            createTime: this.formatTime(item.create_time),
                            status: this.getStatusText(item.status),
                            creator: item.creator,
                            approver: item.approver,
                            materials,
                            recipient,
                            rawStatus: item.status,
                            _docType: 'borrow',
                            warehouse_admin: item.warehouse_admin || '',
                            written_off: !!item.written_off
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
                    this.loadDataByTab();
                }
            },

            // 搜索功能
            handleSearch() {
                this.currentPage = 1;
                this.loadDataByTab();
            },

            // 高级搜索功能
            toggleAdvancedSearch() {
                this.showAdvancedSearch = !this.showAdvancedSearch;
            },
            
            // 高级搜索
            handleAdvancedSearch() {
                this.currentPage = 1;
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
                this.loadDataByTab();
            },
            
            applyPrivacyFilter(list) {
                if (!Array.isArray(list)) return [];
                let username = '';
                let roleNorm = '';
                try {
                    const curRaw = uni.getStorageSync('current_user');
                    const current = curRaw != null ? curRaw : {};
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
                const baseList = this.applyPrivacyFilter(this.outbounds);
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
                    this.loadDataByTab(false);
                }
            },

            nextPage() {
                if (this.currentPage < this.totalPages) {
                    this.currentPage++;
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
    font-size: 28px;
    font-weight: 700;
    color: #2c3e50;
    margin-bottom: 8px;
    text-align: center;
    letter-spacing: 1px;
}

.title-underline {
    width: 80px;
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
    margin-bottom: 10px;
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

.advanced-panel {
    background-color: #f8f9fa;
    padding: 15px;
    border-radius: 8px;
    margin-bottom: 15px;
}

.advanced-row {
    display: flex;
    align-items: center;
    margin-bottom: 10px;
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
    padding: 8px 15px;
    border: none;
    border-radius: 4px;
    font-size: 14px;
    margin-right: 10px;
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
.table-container {
    width: 350px;
    max-width: 100%;
    margin: 0 auto;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    overflow: hidden;
    margin-bottom: 20px;
}

.table-header {
    display: flex;
    background-color: #f5f5f5;
    border-bottom: 1px solid #e0e0e0;
}

.header-cell {
    padding: 0 8px;
    text-align: center;
    font-weight: bold;
    font-size: 12px;
    border-right: 1px solid #e0e0e0;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
}

.header-cell:last-child {
    border-right: none;
}

.col-1 {
    width: 40px;
    flex: 0 0 40px;
}

.col-2 {
    width: 35px;
    flex: 0 0 35px;
}

.col-3 {
    width: 100px;
    flex: 0 0 100px;
}

.col-4 {
    width: 60px;
    flex: 0 0 60px;
}

.status-col {
    width: 75px;
    flex: 0 0 75px;
}

.table-content {
    max-height: 600rpx;
}

.table-row {
    display: flex;
    border-bottom: 1px solid #f0f0f0;
}

.row-even {
    background-color: #fafafa;
}

.row-odd {
    background-color: #ffffff;
}

.table-cell {
    padding: 0 8px;
    text-align: center;
    font-size: 11px;
    border-right: 1px solid #f0f0f0;
    display: flex;
    justify-content: center;
    align-items: center;
    word-break: break-all;
    height: 32px;
}

.table-cell:last-child {
    border-right: none;
}

.outbound-name-cell {
    cursor: pointer;
    justify-content: flex-start;
    padding-left: 20rpx;
}

.outbound-name-text {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
    display: inline-block;
}

.outbound-name-text.expanded {
    white-space: normal;
    word-break: break-all;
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
.pagination {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 20px;
}

.page-btn {
    padding: 8px 15px;
    background-color: #4e73df;
    color: white;
    border: none;
    border-radius: 4px;
    font-size: 14px;
}

.page-btn[disabled] {
    background-color: #cccccc;
    color: #666666;
}

.page-info {
    display: flex;
    flex-direction: column;
    align-items: center;
}

.page-text {
    font-size: 14px;
    color: #495057;
    margin-bottom: 4px;
}

.total-text {
    font-size: 12px;
    color: #6c757d;
}
</style>
