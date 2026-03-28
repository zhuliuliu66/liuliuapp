<template>
	<view class="detail-container">
		<!-- 页面标题 -->
		<view class="page-header">
			<text class="page-title">入库单详情</text>
		</view>
		
		<view class="info-section">
			<view class="section-title">基本信息</view>
			<view class="info-grid">
				<view class="info-row">
					<view class="info-cell">
						<text class="info-label-inline">入库单号：</text>
						<text class="info-value-inline">
							{{ getOrderNumber(orderDetail) }}
						</text>
					</view>
					<view class="info-cell">
						<text class="info-label-inline">项目经理：</text>
						<text class="info-value-inline">
							{{ projectManagerName }}
						</text>
					</view>
				</view>
				<view class="info-row">
					<view class="info-cell">
						<text class="info-label-inline">创建人员：</text>
						<text class="info-value-inline">
							{{ getText(getDetailField(orderDetail, 'creator')) }}
						</text>
					</view>
					<view class="info-cell">
						<text class="info-label-inline">创建日期：</text>
						<text class="info-value-inline">
							{{ formatDate(getDetailField(orderDetail, 'create_time') ?? '') }}
						</text>
					</view>
				</view>
				<view class="info-row">
					<view class="info-cell">
						<text class="info-label-inline">审批人员：</text>
						<text class="info-value-inline">
							{{ getText(getDetailField(orderDetail, 'approver')) }}
						</text>
					</view>
					<view class="info-cell">
						<text class="info-label-inline">审批日期：</text>
						<text class="info-value-inline">
							{{ formatDate(getDetailField(orderDetail, 'approval_time') ?? '') }}
						</text>
					</view>
				</view>
				<view class="info-row">
					<view class="info-cell">
						<text class="info-label-inline">附件数量：</text>
						<text class="info-value-inline">
							{{ getAttachmentCount() }}
						</text>
					</view>
					<view class="info-cell">
						<text class="info-label-inline">审批状态：</text>
						<text class="info-value-inline" :class="getStatusClass(orderDetail)">
							{{ getStatusText(orderDetail) }}
						</text>
					</view>
				</view>
			</view>
		</view>
		
		<view class="materials-section">
			<view class="section-title">材料清单</view>
			<scroll-view class="materials-scroll" scroll-x="true">
				<view class="materials-table">
				<view class="table-header">
					<text class="header-cell col-1">申请仓库</text>
					<text class="header-cell col-2">材料编码</text>
					<text class="header-cell col-3">材料名称</text>
					<text class="header-cell col-4">规格型号</text>
					<text class="header-cell col-5">单位</text>
					<text class="header-cell qty col-6">数量</text>
					<text class="header-cell col-7">项目经理</text>
				</view>
				<view
					class="table-row"
					:class="index % 2 === 0 ? 'row-odd' : 'row-even'"
					v-for="(material, index) in displayMaterials"
					:key="index"
				>
					<text class="table-cell col-1">{{ getText(getMaterialField(material, 'warehouse')) }}</text>
					<text class="table-cell col-2">{{ getText(getMaterialField(material, 'materialCode', 'material_code')) }}</text>
					<text class="table-cell col-3">{{ getText(getMaterialField(material, 'materialName', 'material_name')) }}</text>
					<text class="table-cell col-4">{{ getText(getMaterialField(material, 'specification', 'spec')) }}</text>
					<text class="table-cell col-5">{{ getText(getMaterialField(material, 'unit')) }}</text>
					<text class="table-cell qty col-6">{{ getText(getMaterialField(material, 'quantity')) }}</text>
					<text class="table-cell col-7">{{ getText(getMaterialField(material, 'remark')) }}</text>
				</view>
				</view>
			</scroll-view>
		</view>
		
		<!-- 附件信息 -->
		<view class="attachments-section" v-if="hasAttachments()">
			<view class="section-title">附件</view>
			<view class="attachments-list">
				<view 
					class="attachment-item" 
					v-for="(url, index) in attachmentUrls" 
					:key="url"
					@click="previewAttachment(index)"
				>
					<image 
						class="attachment-image"
						:src="url"
						mode="aspectFill"
					/>
					<text class="attachment-index">附件 {{ index + 1 }}</text>
				</view>
			</view>
		</view>
		
		<!-- 审批操作 -->
		<view class="approval-section" v-if="getStatusValue(orderDetail) === 'pending' && canApprove">
			<view class="section-title">审批操作</view>
			<view class="approval-form">
				<view class="form-item">
					<text class="form-label">审批意见：</text>
					<textarea 
						class="approval-textarea" 
						v-model="approvalComment" 
						placeholder="请输入审批意见"
						maxlength="200"
					></textarea>
				</view>
				<view class="approval-buttons">
					<button class="approve-btn" @click="approveOrder">通过</button>
					<button class="reject-btn" @click="rejectOrder">拒绝</button>
				</view>
			</view>
		</view>
		
		<view class="bottom-actions">
			<button class="back-btn" @click="goBack">返回</button>
			<button
				class="download-btn pdf-btn"
				v-if="getStatusValue(orderDetail) === 'approved'"
				@click="downloadPdf"
			>
				导出PDF
			</button>
			<button
				class="download-btn excel-btn"
				v-if="getStatusValue(orderDetail) === 'approved'"
				@click="exportExcel"
			>
				导出Excel
			</button>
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
			orderId: '',
			orderDetail: {},
			approvalComment: '',
			attachmentUrls: [],
			canApprove: false, // 是否可以审批
			loading: false
		}
	},
	computed: {
		displayMaterials() {
			const list = this.getDetailMaterials(this.orderDetail) || [];
			return list.filter((material) => {
				const code = this.getText(this.getMaterialField(material, 'materialCode', 'material_code')).trim();
				const name = this.getText(this.getMaterialField(material, 'materialName', 'material_name')).trim();
				const qty = this.getText(this.getMaterialField(material, 'quantity')).trim();
				const warehouse = this.getText(this.getMaterialField(material, 'warehouse')).trim();
				return code.length > 0 || name.length > 0 || qty.length > 0 || warehouse.length > 0;
			});
		},
		projectManagerName() {
			const list = this.getDetailMaterials(this.orderDetail) || [];
			for (let i = 0; i < list.length; i++) {
				const material = list[i];
				const pm = this.getText(this.getMaterialField(material, 'remark')).trim();
				if (pm.length > 0) {
					return pm;
				}
			}
			return '-';
		}
	},
	onLoad(options) {
		if (options != null) {
			const v = options.id;
			if (v != null) {
				this.orderId = `${v}`;
				this.loadOrderDetail();
			}
		}
	},
	methods: {
		// 加载入库单详情
		async loadOrderDetail() {
			try {
				this.loading = true;
				const result = await uniCloud.callFunction({
					name: 'inbound-order',
					data: { action: 'detail', data: { id: this.orderId } }
				});
				
				if (result.result.code === 200) {
					let detail = {};
					if (result.result != null) {
						const dataVal = result.result.data;
						if (dataVal != null) {
							detail = dataVal;
						}
					}
					this.orderDetail = detail;
					await this.prepareAttachmentUrls();
					// 检查当前用户是否可以审批
					this.checkApprovalPermission();
				} else {
					let msg = '加载详情失败';
					if (result.result != null) {
						const m = result.result.message;
						if (m != null) {
							const ms = `${m}`;
							if (ms.length > 0) {
								msg = ms;
							}
						}
					}
					uni.showToast({
						title: msg,
						icon: 'none'
					});
				}
			} catch (error) {
				console.error('加载入库单详情失败', error);
				uni.showToast({
					title: '加载详情失败',
					icon: 'none'
				});
			} finally {
				this.loading = false;
			}
		},
		
		async prepareAttachmentUrls() {
			const attachmentsVal = this.getDetailField(this.orderDetail, 'attachments');
			let files = [];
			if (attachmentsVal != null && Array.isArray(attachmentsVal)) {
				files = attachmentsVal;
			}
			if (files.length == 0) {
				this.attachmentUrls = [];
				return;
			}
			try {
				// 确保files是字符串数组
				const fileIds = [];
				for (let i = 0; i < files.length; i++) {
					const item = files[i];
					if (typeof item === 'string') {
						fileIds.push(item);
					} else if (item != null && typeof item === 'object') {
						// 尝试获取对象的fileID属性
						const fileId = item.fileID;
						if (fileId != null) {
							fileIds.push(fileId);
						} else {
							// 如果没有fileID，尝试将整个对象转为字符串
							fileIds.push(JSON.stringify(item));
						}
					} else {
						// 其他类型转为字符串
						fileIds.push(JSON.stringify(item));
					}
				}
				
				const res = await uniCloud.getTempFileURL({
					fileList: fileIds
				});
				let list = [];
				if (res != null) {
					if (res.fileList != null) list = res.fileList;
				}
				
				// 处理返回的文件URL列表
				const resultUrls = [];
				for (let i = 0; i < list.length; i++) {
					const item = list[i];
					let url = item.tempFileURL;
					if (url == null || url === '') url = item.download_url;
					if (url == null || url === '') url = item.url;
					if (url == null || url === '') url = item.fileID;
					if (url != null && url !== '') {
						resultUrls.push(url);
					}
				}
				this.attachmentUrls = resultUrls;
			} catch (e) {
				this.attachmentUrls = files;
			}
		},
		
		getOrderNumber(detail) {
			if (detail == null) return '';
			const n1 = detail.order_number;
			const n2 = detail.order_no;
			const t1 = n1 != null ? n1 : '';
			const t2 = n2 != null ? n2 : '';
			if (t1.length > 0) return t1;
			if (t2.length > 0) return t2;
			return '';
		},
		
		getDetailField(detail, key) {
			if (detail == null) return null;
			const v = detail[key];
			return v;
		},
		
		getDetailMaterials(detail) {
			if (detail == null) return [];
			const v = detail.materials;
			if (v == null) return [];
			if (Array.isArray(v)) {
				return v;
			}
			return [];
		},
		
		getMaterialField(material, key, altKey = null) {
			if (material == null) return null;
			let v = material[key];
			if (v == null && altKey != null) {
				v = material[altKey];
			}
			return v;
		},
		
		// 检查审批权限
		checkApprovalPermission() {
			const curRaw = uni.getStorageSync('current_user');
			let current = {};
			if (curRaw != null) { current = curRaw; }
			
			const role = current.role ?? '';
			const r0 = role.toLowerCase();
			const r = r0 === 'approver' || r0 === 'approve' ? 'approve' : (r0 === 'manager' || r0 === 'manger' ? 'manger' : (r0 === 'developer' || r0 === 'admin' || r0 === 'develop' ? 'developer' : r0))
			
			const curCompany = current.company ?? '';
			const detailCompany = this.getDetailField(this.orderDetail, 'company');
			const orderCompany = `${detailCompany != null ? detailCompany : ''}`;
			const sameCompany = curCompany === orderCompany;
			
			const curUsername = current.username ?? '';
			const detailApprover = this.getDetailField(this.orderDetail, 'approver');
			const orderApprover = `${detailApprover != null ? detailApprover : ''}`;
			const isAssignee = curUsername === orderApprover;
			
			const status = this.getStatusValue(this.orderDetail);
			this.canApprove = status === 'pending' && sameCompany && (r === 'manger' || r === 'developer') && isAssignee;
		},
		
		// 审批通过
		async approveOrder() {
			if (!this.canApprove) { uni.showToast({ title: '无审批权限', icon: 'none' }); return }
			if (this.approvalComment.trim().length == 0) {
				uni.showToast({
					title: '请输入审批意见',
					icon: 'none'
				});
				return;
			}
			
			const curRaw = uni.getStorageSync('current_user');
			let current = {};
			if (curRaw != null) { current = curRaw; }
			
			const company = current.company ?? '';
			const username = current.username ?? '';
			
			if (company.length == 0 || username.length == 0) { uni.showToast({ title: '请先登录', icon: 'none' }); return }
			const detailCompany = this.getDetailField(this.orderDetail, 'company');
			if (company !== `${detailCompany != null ? detailCompany : ''}`) { uni.showToast({ title: '公司不一致，无法审批', icon: 'none' }); return }
			try {
				const result = await uniCloud.callFunction({
					name: 'inbound-order',
					data: { action: 'approve', data: { id: this.orderId, comment: this.approvalComment.trim(), approver: username } }
				});
				
				if (result.result.code === 200) {
					uni.showToast({
						title: '审批成功',
						icon: 'success'
					});
					// 重新加载详情
					this.loadOrderDetail();
					this.approvalComment = '';
				} else {
					let msg = '审批失败';
					if (result.result != null) {
						const m = result.result.message;
						if (m != null) {
							const ms = `${m}`;
							if (ms.length > 0) {
								msg = ms;
							}
						}
					}
					uni.showToast({
						title: msg,
						icon: 'none'
					});
				}
			} catch (error) {
				console.error('审批失败:', error);
				uni.showToast({
					title: '审批失败',
					icon: 'none'
				});
			}
		},
		
		// 审批拒绝
		async rejectOrder() {
			if (!this.canApprove) { uni.showToast({ title: '无审批权限', icon: 'none' }); return }
			if (this.approvalComment.trim().length == 0) {
				uni.showToast({
					title: '请输入拒绝原因',
					icon: 'none'
				});
				return;
			}
			
			const curRaw = uni.getStorageSync('current_user');
			let current = {};
			if (curRaw != null) { current = curRaw; }
			
			const company = current.company ?? '';
			const username = current.username ?? '';
			
			if (company.length == 0 || username.length == 0) { uni.showToast({ title: '请先登录', icon: 'none' }); return }
			const detailCompany = this.getDetailField(this.orderDetail, 'company');
			if (company !== `${detailCompany != null ? detailCompany : ''}`) { uni.showToast({ title: '公司不一致，无法审批', icon: 'none' }); return }
			try {
				const result = await uniCloud.callFunction({
					name: 'inbound-order',
					data: { action: 'reject', data: { id: this.orderId, comment: this.approvalComment.trim(), approver: username } }
				});
				
				if (result.result.code === 200) {
					uni.showToast({
						title: '已拒绝',
						icon: 'success'
					});
					// 重新加载详情
					this.loadOrderDetail();
					this.approvalComment = '';
				} else {
					let msg = '操作失败';
					if (result.result != null) {
						const m = result.result.message;
						if (m != null) {
							const ms = `${m}`;
							if (ms.length > 0) {
								msg = ms;
							}
						}
					}
					uni.showToast({
						title: msg,
						icon: 'none'
					});
				}
			} catch (error) {
				console.error('拒绝失败:', error);
				uni.showToast({
					title: '操作失败',
					icon: 'none'
				});
			}
		},
		
		parseToDate(timestamp) {
			if (timestamp == null) return null;
			if (timestamp instanceof Date) {
				if (isNaN(timestamp.getTime())) return null;
				return timestamp;
			}
			if (typeof timestamp === 'number') {
				const d = new Date(timestamp);
				if (isNaN(d.getTime())) return null;
				return d;
			}
			const str = `${timestamp}`.trim();
			if (str.length === 0) return null;
			let d = null;
			if (/^\d{13}$/.test(str)) {
				const n = parseInt(str, 10);
				d = new Date(n);
			} else if (/^\d{10}$/.test(str)) {
				const n = parseInt(str, 10) * 1000;
				d = new Date(n);
			} else {
				d = new Date(str);
			}
			if (isNaN(d.getTime())) return null;
			return d;
		},
		
		formatTime(timestamp) {
			const date = this.parseToDate(timestamp);
			if (date == null) return '';
			const year = date.getFullYear();
			const month = `${date.getMonth() + 1}`.padStart(2, '0');
			const day = `${date.getDate()}`.padStart(2, '0');
			const hours = `${date.getHours()}`.padStart(2, '0');
			const minutes = `${date.getMinutes()}`.padStart(2, '0');
			const seconds = `${date.getSeconds()}`.padStart(2, '0');
			return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
		},
		
		formatDate(timestamp) {
			const date = this.parseToDate(timestamp);
			if (date == null) return '--';
			const year = date.getFullYear();
			const month = `${date.getMonth() + 1}`.padStart(2, '0');
			const day = `${date.getDate()}`.padStart(2, '0');
			return `${year}-${month}-${day}`;
		},
		
		getStatusValue(detail) {
			if (detail == null) return '';
			const s = detail.status;
			return s != null ? s : '';
		},
		
		// 获取状态文本
		getStatusText(detail) {
			const status = this.getStatusValue(detail);
			const statusMap = {
				'pending': '待审批',
				'approved': '审批通过',
				'rejected': '已拒绝'
			};
			const text = statusMap[status];
			return text != null ? text : status;
		},
		
		// 获取状态样式类
		getStatusClass(detail) {
			const status = this.getStatusValue(detail);
			return status.length > 0 ? `status-${status}` : '';
		},
		
		// 返回
		goBack() {
			uni.navigateBack();
		},
		
		// 预览附件图片
		previewAttachment(index) {
			const list = this.attachmentUrls || [];
			if (list.length == 0) return;
			uni.previewImage({
				urls: list,
				current: index
			});
		},
		
		getText(val, def = '--') {
			if (val == null) return def;
			const str = `${val}`;
			return str.length > 0 ? str : def;
		},
		
		getAttachmentCount() {
			if (this.orderDetail == null) return 0;
			const v = this.getDetailField(this.orderDetail, 'attachments');
			if (v == null) return 0;
			if (Array.isArray(v)) {
				return v.length;
			}
			return 0;
		},
		
		hasAttachments() {
			const list = this.attachmentUrls;
			if (list == null) return false;
			if (Array.isArray(list)) {
				return list.length > 0;
			}
			return false;
		},
		
		async downloadPdf() {
			if (!this.orderId) {
				uni.showToast({ title: '单据ID缺失', icon: 'none' });
				return;
			}
			this.loading = true;
			try {
				const res = await uniCloud.callFunction({
					name: 'inbound-order',
					data: { action: 'export_pdf', data: { id: this.orderId } }
				});
				const ok = res && res.result && res.result.code === 200;
				if (!ok) {
					const msg = res && res.result && res.result.message ? res.result.message : '下载失败';
					uni.showToast({ title: msg, icon: 'none' });
					return;
				}
				let filename = '入库单.pdf';
				let base64 = '';
				let fileID = '';
				if (res && res.result && res.result.data) {
					const d = res.result.data;
					if (d.filename) {
						filename = `${d.filename}`;
					}
					if (d.base64) {
						base64 = `${d.base64}`;
					}
					if (d.fileID) {
						fileID = `${d.fileID}`;
					}
				}
				if (!base64) {
					uni.showToast({ title: '下载数据为空', icon: 'none' });
					return;
				}
				// #ifdef H5
				try {
					const a = document.createElement('a');
					a.href = 'data:application/pdf;base64,' + base64;
					a.download = filename;
					document.body.appendChild(a);
					a.click();
					a.remove();
				} catch (e) {
					window.open('data:application/pdf;base64,' + base64, '_blank');
				}
				// #endif
				// #ifdef APP-PLUS
				if (fileID) {
					uni.showToast({ title: '正在下载PDF...', icon: 'none' });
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
											uni.showToast({ title: '打开PDF失败', icon: 'none' });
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
			} catch (e) {
				const msg = e && e.message ? e.message : '下载失败';
				uni.showToast({ title: msg, icon: 'none' });
			} finally {
				this.loading = false;
			}
		},
		
		async exportExcel() {
			if (!this.orderId) {
				uni.showToast({ title: '单据ID缺失', icon: 'none' });
				return;
			}
			const status = this.getStatusValue(this.orderDetail);
			if (status !== 'approved') {
				uni.showToast({ title: '仅审批通过的单据可导出', icon: 'none' });
				return;
			}
			this.loading = true;
			try {
				const res = await uniCloud.callFunction({
					name: 'inbound-order',
					data: { action: 'export_excel', data: { id: this.orderId } }
				});
				const ok = res && res.result && res.result.code === 200;
				if (!ok) {
					const msg = res && res.result && res.result.message ? res.result.message : '导出失败';
					uni.showToast({ title: msg, icon: 'none' });
					return;
				}
				let filename = '入库单.xlsx';
				let base64 = '';
				let fileID = '';
				if (res && res.result && res.result.data) {
					const d = res.result.data;
					if (d.filename) {
						filename = `${d.filename}`;
					}
					if (d.base64) {
						base64 = `${d.base64}`;
					}
					if (d.fileID) {
						fileID = `${d.fileID}`;
					}
				}
				if (!base64) {
					uni.showToast({ title: '下载数据为空', icon: 'none' });
					return;
				}
				// #ifdef H5
				const binary = atob(base64 || '');
				const len = binary.length;
				const bytes = new Uint8Array(len);
				for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
				const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
				const link = document.createElement('a');
				link.href = URL.createObjectURL(blob);
				link.download = filename && filename.length > 0 ? filename : `入库单_${Date.now()}.xlsx`;
				document.body.appendChild(link);
				link.click();
				setTimeout(() => { URL.revokeObjectURL(link.href); link.remove(); }, 200);
				// #endif
				// #ifdef APP-PLUS
				if (fileID) {
					uni.showToast({ title: '正在下载Excel...', icon: 'none' });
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
											uni.showToast({ title: '打开Excel失败', icon: 'none' });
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
						uni.showToast({ title: '获取文件地址失败', icon: 'none' });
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
			} catch (e) {
				const msg = e && e.message ? e.message : '导出失败';
				uni.showToast({ title: msg, icon: 'none' });
			} finally {
				this.loading = false;
			}
		}
	}
}
</script>

<style scoped>
.detail-container {
	padding: 20px 20px 80px;
	background-color: #f1f1f1;
	min-height: 100vh;
	box-sizing: border-box;
}

.page-header {
	background-color: #fff;
	padding: 15px 10px;
	margin-bottom: 10px;
	border-radius: 5px;
	box-shadow: 0 1px 5px rgba(0, 0, 0, 0.1);
	text-align: center;
}

.page-title {
	font-size: 18px;
	font-weight: bold;
	color: #333;
}

.info-section, .materials-section, .attachments-section, .approval-section {
	background-color: #fff;
	margin-bottom: 10px;
	border-radius: 5px;
	padding: 15px 10px;
	box-shadow: 0 1px 5px rgba(170, 85, 255, 0.1);
}

.info-section .info-label-inline { text-align: right; }
.info-section .info-value-inline { text-align: left; }

.section-title {
	font-size: 16px;
	font-weight: 700;
	color: #333;
	margin-bottom: 10px;
	padding-bottom: 5px;
	border-bottom: 1px solid #e0e0e0;
	text-align: center;
}

.info-grid {
	display: flex;
	flex-direction: column;
	margin-bottom: 5px;
}
.info-grid .info-row { margin-bottom: 6px; }

.info-row {
	display: flex;
	flex-direction: row;
	flex-wrap: wrap;
}

.info-cell {
	flex: 0 0 50%;
	max-width: 50%;
	display: flex;
	align-items: center;
	justify-content: flex-start;
	flex-wrap: nowrap;
	min-width: 0;
	white-space: nowrap;
	overflow: hidden;
}
.info-cell .info-label-inline { margin-right: 0; }

.info-cell-full {
	width: 100%;
}

.info-label {
	font-size: 10px;
	color: #666;
	width: 80px;
	flex-shrink: 0;
}

.info-value {
	font-size: 10px;
	color: #333;
	flex: 1;
}

.info-label-inline {
	font-size: 11px;
	color: #666;
	white-space: nowrap;
	display: flex;
	width: auto;
	flex-shrink: 0;
}

.info-value-inline {
	font-size: 11px;
	color: #333;
	margin-left: 2px;
	display: flex;
	flex: 1;
	min-width: 0;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}


.status-pending {
	color: #ff9500;
}

.status-approved {
	color: #333;
}

.status-rejected {
	color: #ff3b30;
	text-decoration: line-through;
}

.materials-scroll {
	width: 100%;
}

.materials-table {
	min-width: 460px;
	border: 1px solid #e0e0e0;
	border-radius: 4px;
	overflow: hidden;
}

/* #ifdef H5 */
.materials-scroll {
	width: 1100px;
	max-width: 1100px;
	margin: 0 auto;
}

.materials-table {
	width: 1000px;
	min-width: 1000px;
	margin: 0 auto;
}
/* #endif */

.table-header {
	display: flex;
	flex-direction: row;
	flex-wrap: nowrap;
	align-items: stretch;
	background-color: #dadada;
	padding: 0;
	margin-bottom: 0;
}

.header-cell {
	font-size: 12px;
	font-weight: 700;
	color: #333;
	text-align: center;
	padding: 8px 6px;
	box-sizing: border-box;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.table-row {
	display: flex;
	flex-direction: row;
	flex-wrap: nowrap;
	align-items: stretch;
	border-top: 1px solid #e0e0e0;
	background-color: #fff;
}

.table-row.row-odd {
	background-color: #f7f7f7;
}

.table-header,
.table-row {
	border-left: 1px solid #e0e0e0;
}

.header-cell,
.table-cell {
	border-right: 1px solid #e0e0e0;
}

.table-cell {
	font-size: 11px;
	color: #666;
	text-align: center;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 7px 6px;
	box-sizing: border-box;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.header-cell.col-2,
.header-cell.col-3,
.header-cell.col-4 {
	text-align: left;
}

.table-cell.col-2,
.table-cell.col-3,
.table-cell.col-4 {
	justify-content: flex-start;
	text-align: left;
}

/* 列宽度定义（替代 grid-template-columns）*/
.header-cell.col-1, .table-cell.col-1 { min-width: 70px; max-width: 70px; width: 70px; }
.header-cell.col-2, .table-cell.col-2 { min-width: 70px; max-width: 70px; width: 70px; }
.header-cell.col-3, .table-cell.col-3 { min-width: 80px; max-width: 80px; width: 80px; }
.header-cell.col-4, .table-cell.col-4 { min-width: 85px; max-width: 85px; width: 85px; }
.header-cell.col-5, .table-cell.col-5 { min-width: 44px; max-width: 44px; width: 44px; }
.header-cell.col-6, .table-cell.col-6 { min-width: 44px; max-width: 44px; width: 44px; }
.header-cell.col-7, .table-cell.col-7 { min-width: 70px; max-width: 70px; width: 70px; }

/* #ifdef H5 */
.header-cell.col-1, .table-cell.col-1 { min-width: 23%; max-width: 23%; width: 23%; }
.header-cell.col-2, .table-cell.col-2 { min-width: calc((100% - 23%) / 6); max-width: calc((100% - 23%) / 6); width: calc((100% - 23%) / 6); }
.header-cell.col-3, .table-cell.col-3 { min-width: calc((100% - 23%) / 6); max-width: calc((100% - 23%) / 6); width: calc((100% - 23%) / 6); }
.header-cell.col-4, .table-cell.col-4 { min-width: calc((100% - 23%) / 6); max-width: calc((100% - 23%) / 6); width: calc((100% - 23%) / 6); }
.header-cell.col-5, .table-cell.col-5 { min-width: calc((100% - 23%) / 6); max-width: calc((100% - 23%) / 6); width: calc((100% - 23%) / 6); }
.header-cell.col-6, .table-cell.col-6 { min-width: calc((100% - 23%) / 6); max-width: calc((100% - 23%) / 6); width: calc((100% - 23%) / 6); }
.header-cell.col-7, .table-cell.col-7 { min-width: calc((100% - 23%) / 6); max-width: calc((100% - 23%) / 6); width: calc((100% - 23%) / 6); }
/* #endif */

.table-cell.qty,
.header-cell.qty {
	text-align: center;
}

.attachments-list {
	display: flex;
	flex-wrap: wrap;
	margin: -5px;
}
.attachment-item {
	width: 25%;
	padding: 5px;
	box-sizing: border-box;
	display: flex;
	flex-direction: column;
	align-items: center;
}

.attachment-image {
	width: 45px;
	height: 45px;
	border-radius: 4px;
	background-color: #f5f5f5;
}

.attachment-index {
	margin-top: 5px;
	font-size: 12px;
	color: #666;
}

.approval-form {
	margin-top: 10px;
}

.form-item {
	margin-bottom: 15px;
}

.form-label {
	font-size: 14px;
	color: #333;
	margin-bottom: 5px;
}

.approval-textarea {
	width: 100%;
	height: 50px;
	padding: 10px;
	border: 1px solid #e0e0e0;
	border-radius: 4px;
	font-size: 13px;
	color: #333;
	background-color: #fff;
	box-sizing: border-box;
}

.approval-buttons {
	display: flex;
}
.approval-buttons .approve-btn { margin-right: 10px; }

.approve-btn, .reject-btn {
	flex: 1;
	height: 40px;
	border-radius: 4px;
	font-size: 14px;
	border: none;
}

.approve-btn {
	background-color: #55aaff;
	color: #fff;
}

.reject-btn {
	background-color: #e20000;
	color: #fff;
}

.bottom-actions {
	padding: 15px 0;
	display: flex;
	justify-content: center;
	align-items: center;
}

.back-btn {
	width: 100px;
	height: 40px;
	background-color: #fffae8;
	color: #333;
	border: none;
	border-radius: 4px;
	font-size: 14px;
	font-weight: 700;
	display: flex;
	align-items: center;
	justify-content: center;
	text-align: center;
}

.download-btn {
	margin-left: 10px;
	width: 100px;
	height: 40px;
	color: #ffffff;
	border: none;
	border-radius: 4px;
	font-size: 14px;
	font-weight: 700;
	display: flex;
	align-items: center;
	justify-content: center;
	text-align: center;
}

.download-btn.pdf-btn {
	background-color: #f56c6c;
}

.download-btn.excel-btn {
	background-color: #55a130;
}

/* 添加点击效果 */
.approve-btn:active, .reject-btn:active, .back-btn:active {
	transform: scale(0.95);
	transition: transform 0.1s;
}

.attachment-item:active {
	transform: scale(0.98);
	transition: transform 0.1s;
}
</style>
