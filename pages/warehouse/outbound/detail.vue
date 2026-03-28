<template>
  <view class="container">
    <view class="header">
      <text class="title">出库单详情</text>
    </view>

    <view class="info-section">
      <view class="section-title">基本信息</view>
      <view class="info-grid">
        <view class="info-row">
          <view class="info-cell">
            <text class="info-label-inline info-label-tight">出库单号：</text>
            <text class="info-value-inline">
              {{ getOrderNumber(order) }}
            </text>
          </view>
          <view class="info-cell info-cell-right">
            <text class="info-label-inline info-label-indent">领料人员：</text>
            <text class="info-value-inline">
              {{ String(order.recipient ?? '').length > 0 ? order.recipient : '-' }}
            </text>
          </view>
        </view>
        <view class="info-row">
          <view class="info-cell">
            <text class="info-label-inline info-label-tight">创建人员：</text>
            <text class="info-value-inline">
              {{ String(order.creator ?? '').length > 0 ? order.creator : '-' }}
            </text>
          </view>
          <view class="info-cell info-cell-right">
            <text class="info-label-inline info-label-indent">创建日期：</text>
            <text class="info-value-inline">
              {{ formatDate(order.create_time) }}
            </text>
          </view>
        </view>
        <view class="info-row">
          <view class="info-cell">
            <text class="info-label-inline info-label-tight">审批人员：</text>
            <text class="info-value-inline">
              {{ order.approver_name ? order.approver_name : (order.approver ?? '-') }}
            </text>
          </view>
          <view class="info-cell info-cell-right">
            <text class="info-label-inline info-label-indent">审批日期：</text>
            <text class="info-value-inline">
              {{ formatDate(order.approval_time) }}
            </text>
          </view>
        </view>
        <view class="info-row">
          <view class="info-cell">
            <text class="info-label-inline info-label-tight">物料状态：</text>
            <text class="info-value-inline">
              <text :class="['material-status-text', materialStatusClass(order.status)]">
                {{ materialStatus(order.status) }}
              </text>
            </text>
          </view>
          <view class="info-cell info-cell-right">
            <text class="info-label-inline info-label-indent">审批状态：</text>
            <text class="info-value-inline">
              <text :class="['status-text', getStatusClass(order.status)]">
                {{ statusLabel(order.status) }}
              </text>
            </text>
          </view>
        </view>
      </view>
    </view>

    <view class="section">
      <text class="section-title">物料汇总清单</text>
      <scroll-view class="table-scroll" scroll-x="true">
        <view class="table">
          <view class="thead">
            <text class="th idx">序号</text>
            <text class="th wh">仓库</text>
            <text class="th code">物料编码</text>
            <text class="th name">物料名称</text>
            <text class="th spec">规格型号</text>
            <text class="th unit">单位</text>
            <text class="th qty">申请数量</text>
          </view>
          <view class="tbody">
            <view class="tr" v-for="(m, i) in getOrderMaterials(order)" :key="getOrderMaterialKey(m, i)">
              <text class="td idx">{{ i + 1 }}</text>
              <text class="td wh">{{ getOrderMaterialText(m, 'warehouse') }}</text>
              <text class="td code">{{ getOrderMaterialText(m, 'material_code') }}</text>
              <text class="td name">{{ getOrderMaterialText(m, 'material_name') }}</text>
              <text class="td spec">{{ getOrderMaterialText(m, 'specification') }}</text>
              <text class="td unit">{{ getOrderMaterialText(m, 'unit') }}</text>
              <text class="td qty">{{ getOrderMaterialQuantity(m, 'requested_quantity') }}</text>
            </view>
          </view>
        </view>
      </scroll-view>
    </view>

    <view class="section">
      <text class="section-title">物料分解清单</text>
      <scroll-view class="table-scroll" scroll-x="true">
        <view class="table table-comp">
          <view class="thead">
            <text class="th idx">序号</text>
            <text class="th project">工程名称</text>
            <text class="th code">物料编码</text>
            <text class="th name">物料名称</text>
            <text class="th spec">规格型号</text>
            <text class="th unit">单位</text>
            <text class="th qty">数量</text>
            <text class="th remark">备注</text>
          </view>
          <view class="tbody">
            <view class="tr" v-for="(c, i) in (Array.isArray(order.composition_details) ? order.composition_details : [])" :key="String((c && c.materialCode) ?? '') + '_' + i">
              <text class="td idx">{{ i + 1 }}</text>
              <text class="td project" :class="isProjectExpanded(i) ? 'expanded' : ''" @click="toggleProjectExpand(i)">{{ String(c.projectName ?? '').length > 0 ? c.projectName : '-' }}</text>
              <text class="td code">{{ String(c.materialCode ?? '').length > 0 ? c.materialCode : '-' }}</text>
              <text class="td name">{{ String(c.materialName ?? '').length > 0 ? c.materialName : '-' }}</text>
              <text class="td spec">{{ String(c.specification ?? '').length > 0 ? c.specification : '-' }}</text>
              <text class="td unit">{{ String(c.unit ?? '').length > 0 ? c.unit : '-' }}</text>
              <text class="td qty">{{ c.quantity ?? 0 }}</text>
              <text class="td remark">{{ String(c.remark ?? '').length > 0 ? c.remark : '-' }}</text>
            </view>
          </view>
        </view>
      </scroll-view>
    </view>

    <view class="actions">
      <button class="btn back-btn" @click="goBack">返回</button>
      <button class="btn pdf-btn" v-if="canExport" @click="openPdfPreview">导出 PDF</button>
      <button class="btn excel-btn" v-if="canExport" @click="openExcelExport">导出 Excel</button>
      <button class="btn primary" v-if="getOrderStatus(order) === 'pending' && canApprove" @click="approve">审批通过</button>
      <button class="btn warn" v-if="getOrderStatus(order) === 'pending' && canApprove" @click="reject">驳回</button>
      <button class="btn success" v-if="getOrderStatus(order) === 'approved' && canComplete" @click="complete">确认出库</button>
      <button class="btn cancel" v-if="getOrderStatus(order) === 'approved' && canComplete" @click="cancel">取消出库</button>
      <button class="btn danger" v-if="canDeleteDraft" @click="deleteDraft">删除草稿</button>
      <!-- #ifdef MP-WEIXIN -->
      <button class="btn primary" open-type="share">分享</button>
      <!-- #endif -->
      <!-- #ifdef APP-PLUS -->
      <button class="btn primary" @click="handleAppShareOutbound">分享</button>
      <!-- #endif -->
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
      id: '',
      order: {},
      expandedProjectRows: [],
      canApprove: false,
      canComplete: false,
      canExport: false,
      canDeleteDraft: false
    }
  },
  onLoad(options) {
    this.id = options && options.id ? options.id : '';
    this.loadDetail();
  },
  onShareAppMessage() {
    const order = this.order || {}
    const id = this.id || order._id || ''
    const num = this.getOrderNumber(order)
    const title = num ? `出库单：${num}` : '出库单详情'
    return {
      title,
      path: '/pages/warehouse/outbound/detail?id=' + encodeURIComponent(id)
    }
  },
  methods: {
    getOrderNumber(order) {
      if (order == null) return '';
      const n1 = order.order_number;
      const n2 = order.order_no;
      const t1 = n1 != null ? n1 : '';
      const t2 = n2 != null ? n2 : '';
      if (t1.length > 0) return t1;
      if (t2.length > 0) return t2;
      return '';
    },
    materialStatus(st) {
      const s = st != null ? String(st) : '';
      if (s === 'pending') return '待审批';
      if (s === 'approved') return '待出库';
      if (s === 'completed') return '已出库';
      if (s === 'rejected') return '已拒绝';
      if (s === 'canceled') return '已取消';
      return '未知状态';
    },
    materialStatusClass(st) {
      const s = st != null ? String(st) : '';
      if (s === 'pending') return 'status-pending';
      if (s === 'approved') return 'status-confirm';
      if (s === 'completed') return 'status-outbound';
      if (s === 'rejected') return 'status-rejected';
      if (s === 'canceled') return 'status-canceled';
      return '';
    },
    getStatusClass(st) {
      const s = st != null ? String(st) : '';
      if (s === 'pending') return 'status-pending';
      if (s === 'approved') return 'status-approved';
      if (s === 'rejected') return 'status-rejected';
      return '';
    },
    getOrderField(order, key) {
      if (order == null) return null;
      return order[key];
    },
    getOrderStatus(order) {
      const v = this.getOrderField(order, 'status');
      return v != null ? String(v) : '';
    },
    getOrderMaterials(order) {
      const list = this.getOrderField(order, 'materials');
      if (list == null) return [];
      if (Array.isArray(list)) {
        return list;
      }
      return [];
    },
    getOrderMaterialKey(m, i) {
      if (m == null) return String(i);
      const raw = m && m.material_code !== null && m.material_code !== undefined ? m.material_code : null;
      const c = raw != null ? String(raw) : '';
      return `${c}_${i}`;
    },
    getOrderMaterialField(m, key) {
      if (m == null) return null;
      return m[key];
    },
    getOrderMaterialText(m, key) {
      const v = this.getOrderMaterialField(m, key);
      const s = v != null ? String(v) : '';
      return s.length > 0 ? s : '-';
    },
    getOrderMaterialQuantity(m, key) {
      const v = this.getOrderMaterialField(m, key);
      if (typeof v === 'number') return v;
      const s = v != null ? String(v) : '';
      const n = parseFloat(s);
      return isNaN(n) ? 0 : n;
    },
    getResultMessage(res, fallback) {
      let msg = fallback;
      if (res && res.result != null) {
        const rr = res.result;
        const m = rr && rr.message != null ? rr.message : null;
        if (m != null) {
          const ms = `${m}`;
          if (ms.length > 0) {
            msg = ms;
          }
        }
      }
      return msg;
    },
    async loadDetail() {
      const idStr = this.id != null ? String(this.id).trim() : '';
      if (idStr.length === 0) {
        uni.showToast({ title: '缺少出库单 ID', icon: 'none' });
        return;
      }
      try {
        const res = await uniCloud.callFunction({
          name: 'outbound-order',
          data: { action: 'detail', data: { id: this.id } }
        });
        if (res.result && res.result.code === 200) {
          let detail = {};
          const rr = res.result;
          const dataVal = rr && rr.data != null ? rr.data : null;
          if (dataVal != null) detail = dataVal;
          this.order = detail;
          const currentRaw = uni.getStorageSync('current_user');
          const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw : {};
          const roleStr = current && current.role ? String(current.role) : '';
          const r0 = roleStr.toLowerCase();
          const r = r0 === 'approver' || r0 === 'approve' ? 'approve' : (r0 === 'manager' || r0 === 'manger' ? 'manger' : (r0 === 'developer' || r0 === 'admin' || r0 === 'develop' ? 'developer' : (r0)));
          const companyStr = current && current.company ? String(current.company) : '';
          const sameCompany = companyStr === String((this.order && this.order.company) ?? '');
          const user = current && current.username ? String(current.username) : '';
          const statusStr = this.order && this.order.status ? String(this.order.status) : '';
          this.canApprove = sameCompany && statusStr === 'pending' && ['manger','developer'].includes(r) && String(this.order.approver ?? '') === user;
          this.canComplete = sameCompany && statusStr === 'approved' && r === 'approve' && String(this.order.warehouse_admin ?? '') === user;
          this.canExport = statusStr === 'completed';
          this.canDeleteDraft = sameCompany && statusStr === 'draft' && String(this.order.creator ?? '') === user;
        } else {
          const msg = this.getResultMessage(res, '获取详情失败');
          throw new Error(msg);
        }
      } catch (e) {
        console.error('获取出库单详情失败', e);
        uni.showToast({ title: (e && e.message) ? e.message : '获取详情失败', icon: 'none' });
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
      if (date == null) return '-';
      const year = date.getFullYear();
      const month = `${date.getMonth() + 1}`.padStart(2, '0');
      const day = `${date.getDate()}`.padStart(2, '0');
      return `${year}-${month}-${day}`;
    },
    statusLabel(st) {
      switch (st) {
        case 'draft': return '草稿';
        case 'pending': return '待审批';
        case 'approved': return '审批通过';
        case 'rejected': return '已拒绝';
        case 'completed': return '已完成';
        case 'canceled': return '已取消';
        default: return '未知状态';
      }
    },
    buildExportOrder() {
      const d = this.order || {};
      const mats = Array.isArray(d.materials) ? d.materials : [];
      const comps = Array.isArray(d.composition_details) ? d.composition_details : [];
      return {
        ...d,
        materials: mats,
        composition_details: comps
      };
    },
    async downloadServerPdf(order) {
      try {
        const res = await uniCloud.callFunction({ name: 'outbound-order', data: { action: 'export_pdf', data: { order } } });
        const ok = res && res.result && res.result.code === 200;
        if (!ok) {
          const msg = this.getResultMessage(res, '导出失败');
          uni.showToast({ title: msg, icon: 'none' });
          return;
        }
        let filename = '出库单.pdf';
        let base64 = '';
        let fileID = '';
        if (res && res.result != null) {
          const rr = res.result;
          const dataVal = rr && rr.data != null ? rr.data : null;
          if (dataVal != null) {
            const d = dataVal;
            const f = d && d.filename != null ? String(d.filename) : '';
            const b = d && d.base64 != null ? String(d.base64) : '';
            const fid = d && d.fileID != null ? String(d.fileID) : '';
            if (f.length > 0) {
              filename = f;
            }
            if (b.length > 0) {
              base64 = b;
            }
            if (fid.length > 0) {
              fileID = fid;
            }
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
        const msg = e && e.message ? e.message : '导出失败';
        uni.showToast({ title: msg, icon: 'none' });
      }
    },
    goBack() { uni.navigateBack(); },
    handleAppShareOutbound() {
      if (typeof uni === 'undefined' || !uni || typeof uni.share !== 'function') {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '当前端不支持分享',
            icon: 'none'
          });
        }
        return;
      }
      const order = this.order || {};
      const id = this.id || order._id || '';
      if (!id) {
        uni.showToast({
          title: '缺少出库单ID，无法分享',
          icon: 'none'
        });
        return;
      }
      const num = this.getOrderNumber(order);
      const status = this.statusLabel(order.status);
      const parts = [];
      if (num) parts.push(num);
      if (status) parts.push(status);
      const summary = parts.length ? '出库单：' + parts.join(' - ') : '出库单详情';
      const imageUrl = 'https://img-cdn-qiniu.dcloud.net.cn/uniapp/images/uni@2x.png';
      const base = 'https://static-mp-7d898714-5e3c-4cee-bbb9-a73144e7f440.next.bspapp.com/uni-universallinks/__UNI__773152B/';
      const href = base + '?type=outbound&id=' + encodeURIComponent(id);
      uni.share({
        provider: 'weixin',
        scene: 'WXSceneSession',
        type: 0,
        href,
        imageUrl,
        title: summary,
        summary,
        success() {},
        fail(e) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            const msg = e && e.errMsg ? String(e.errMsg) : '分享失败';
            uni.showToast({
              title: msg,
              icon: 'none'
            });
          }
        }
      });
    },
    openPdfPreview() {
      const st = this.order && this.order.status ? String(this.order.status) : '';
      if (st !== 'completed') {
        uni.showToast({ title: '只有已完成的单据可导出', icon: 'none' });
        return;
      }
      const order = this.buildExportOrder();
      this.downloadServerPdf(order);
    },
    openExcelExport() {
      const st = this.order && this.order.status ? String(this.order.status) : '';
      if (st !== 'completed') {
        uni.showToast({ title: '只有已完成的单据可导出', icon: 'none' });
        return;
      }
      const order = this.buildExportOrder();
      uniCloud.callFunction({ name: 'outbound-order', data: { action: 'export_excel', data: { order } } })
        .then(res => {
          if (res.result && res.result.code === 200) {
            let filename = '';
            let base64 = '';
            let fileID = '';
            const rr = res.result;
            const dataVal = rr && rr.data != null ? rr.data : null;
            if (dataVal != null) {
              const d = dataVal;
              if (d.filename != null) filename = `${d.filename}`;
              if (d.base64 != null) base64 = `${d.base64}`;
              if (d.fileID != null) fileID = `${d.fileID}`;
            }
            if (!base64) {
              uni.showToast({ title: '下载数据为空', icon: 'none' });
              return;
            }
            // #ifdef H5
            const binary = atob(base64 ?? '');
            const len = binary.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
            const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = (filename != null && String(filename).length > 0) ? filename : `出库单_${Date.now()}.xlsx`;
            document.body.appendChild(link); link.click();
            setTimeout(() => { URL.revokeObjectURL(link.href); link.remove(); }, 200);
            // #endif
            // #ifdef APP-PLUS
            if (fileID) {
              uni.showToast({ title: '正在下载Excel...', icon: 'none' });
              uniCloud.getTempFileURL({ fileList: [fileID] })
                .then(urlRes => {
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
                })
                .catch(() => {
                  uni.showToast({ title: '获取文件地址失败', icon: 'none' });
                });
            } else {
              uni.showToast({ title: 'APP未提供文件ID', icon: 'none' });
            }
            // #endif
            // #ifndef H5
            // #ifndef APP-PLUS
            uni.showToast({ title: '当前端暂不支持下载，请在H5或APP端使用', icon: 'none' });
            // #endif
            // #endif
          } else {
            const msg = this.getResultMessage(res, '导出失败');
            uni.showToast({ title: msg, icon: 'none' });
          }
        })
        .catch(e => {
          console.error('导出 Excel 失败', e);
          uni.showToast({ title: (e && e.message) ? e.message : '导出失败', icon: 'none' });
        });
    },
    toggleProjectExpand(idx) {
      const i = this.expandedProjectRows.indexOf(idx);
      if (i >= 0) {
        this.expandedProjectRows.splice(i, 1);
      } else {
        this.expandedProjectRows.push(idx);
      }
    },
    isProjectExpanded(idx) {
      return this.expandedProjectRows.indexOf(idx) >= 0;
    },
    async approve() {
      try {
        const currentRaw = uni.getStorageSync('current_user');
        const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw : {};
        const roleStr = current && current.role ? String(current.role) : '';
        const r0 = roleStr.toLowerCase();
        const r = r0 === 'approver' || r0 === 'approve' ? 'approve' : (r0 === 'manager' || r0 === 'manger' ? 'manger' : (r0 === 'developer' || r0 === 'admin' || r0 === 'develop' ? 'developer' : r0));
        if (!['manger', 'developer'].includes(r)) { uni.showToast({ title: '无权审批出库单', icon: 'none' }); return; }
        const username = current && current.username ? String(current.username) : '';
        if (username !== String(this.order.approver ?? '')) { uni.showToast({ title: '非指定审批人', icon: 'none' }); return; }
        const res = await uniCloud.callFunction({ name: 'outbound-order', data: { action: 'approve', data: { id: this.order._id, approver: username, comment: '' } } });
        if (res.result && res.result.code === 200) { uni.showToast({ title: '审批已通过', icon: 'success' }); this.loadDetail(); } else { const msg = this.getResultMessage(res, '审批失败'); throw new Error(msg); }
      } catch (e) { uni.showToast({ title: (e && e.message) ? e.message : '审批失败', icon: 'none' }); }
    },
    async reject() {
      try {
        const currentRaw = uni.getStorageSync('current_user');
        const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw : {};
        const roleStr = current && current.role ? String(current.role) : '';
        const r0 = roleStr.toLowerCase();
        const r = r0 === 'approver' || r0 === 'approve' ? 'approve' : (r0 === 'manager' || r0 === 'manger' ? 'manger' : (r0 === 'developer' || r0 === 'admin' || r0 === 'develop' ? 'developer' : r0));
        if (!['manger', 'developer'].includes(r)) { uni.showToast({ title: '无权审批出库单', icon: 'none' }); return; }
        const username = current && current.username ? String(current.username) : '';
        if (username !== String(this.order.approver ?? '')) { uni.showToast({ title: '非指定审批人', icon: 'none' }); return; }
        const res = await uniCloud.callFunction({ name: 'outbound-order', data: { action: 'reject', data: { id: this.order._id, approver: username, comment: '' } } });
        if (res.result && res.result.code === 200) { uni.showToast({ title: '已拒绝', icon: 'success' }); this.loadDetail(); } else { const msg = this.getResultMessage(res, '驳回失败'); throw new Error(msg); }
      } catch (e) { uni.showToast({ title: (e && e.message) ? e.message : '驳回失败', icon: 'none' }); }
    },
    async complete() {
      try {
        const currentRaw = uni.getStorageSync('current_user');
        const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw : {};
        const roleStr = current && current.role ? String(current.role) : '';
        const r0 = roleStr.toLowerCase();
        const r = r0 === 'approver' || r0 === 'approve' ? 'approve' : (r0 === 'manager' || r0 === 'manger' ? 'manger' : (r0 === 'developer' || r0 === 'admin' || r0 === 'develop' ? 'developer' : r0));
        if (r !== 'approve') { uni.showToast({ title: '仅仓库管理员可以完成出库', icon: 'none' }); return; }
        const username = current && current.username ? String(current.username) : '';
        if (username !== String(this.order.warehouse_admin ?? '')) { uni.showToast({ title: '非指定仓库管理员', icon: 'none' }); return; }
        const res = await uniCloud.callFunction({ name: 'outbound-order', data: { action: 'complete', data: { id: this.order._id, operator: username } } });
        if (res.result && res.result.code === 200) { uni.showToast({ title: '出库已完成', icon: 'success' }); this.loadDetail(); } else { const msg = this.getResultMessage(res, '出库失败'); throw new Error(msg); }
      } catch (e) { uni.showToast({ title: (e && e.message) ? e.message : '出库失败', icon: 'none' }); }
    },
    async cancel() {
      try {
        const currentRaw = uni.getStorageSync('current_user');
        const current = (currentRaw !== null && currentRaw !== undefined) ? currentRaw : {};
        const roleStr = current && current.role ? String(current.role) : '';
        const r0 = roleStr.toLowerCase();
        const r = r0 === 'approver' || r0 === 'approve' ? 'approve' : (r0 === 'manager' || r0 === 'manger' ? 'manger' : (r0 === 'developer' || r0 === 'admin' || r0 === 'develop' ? 'developer' : r0));
        if (r !== 'approve') { uni.showToast({ title: '仅仓库管理员可以取消出库', icon: 'none' }); return; }
        const username = current && current.username ? String(current.username) : '';
        if (String(username) !== String(this.order.warehouse_admin ?? '')) { uni.showToast({ title: '非指定仓库管理员', icon: 'none' }); return; }
            uni.showModal({
              title: '确认取消出库',
              content: '取消后库存将恢复，单据状态变为“已取消”。是否继续？',
              success: (res) => {
                if (!res.confirm) return;
                uniCloud.callFunction({ name: 'outbound-order', data: { action: 'cancel', data: { id: this.order._id, operator: username } } })
                  .then((r2) => {
                if (r2.result && r2.result.code === 200) { uni.showToast({ title: '出库已取消', icon: 'success' }); this.loadDetail(); }
                else { const msg = this.getResultMessage(r2, '取消失败'); uni.showToast({ title: msg, icon: 'none' }); }
                  })
              .catch((e) => {
                uni.showToast({ title: (e && e.message) ? e.message : '取消失败', icon: 'none' });
              });
          }
        });
      } catch (e) { uni.showToast({ title: (e && e.message) ? e.message : '取消失败', icon: 'none' }); }
    },
    async deleteDraft() {
      try {
        const st = this.order && this.order.status ? String(this.order.status) : '';
        if (st !== 'draft') {
          uni.showToast({ title: '仅草稿单可删除', icon: 'none' });
          return;
        }
        const idVal = this.order && (this.order._id || this.order.id) ? (this.order._id || this.order.id) : this.id;
        if (!idVal) {
          uni.showToast({ title: '缺少草稿ID', icon: 'none' });
          return;
        }
        uni.showModal({
          title: '确认删除草稿',
          content: '删除后无法恢复，是否继续？',
          success: async (res) => {
            if (!res.confirm) return;
            try {
              const delRes = await uniCloud.callFunction({
                name: 'outbound-order',
                data: { action: 'delete', data: { id: idVal } }
              });
              if (delRes.result && delRes.result.code === 200) {
                uni.showToast({ title: '草稿已删除', icon: 'success' });
                setTimeout(() => {
                  uni.navigateBack();
                }, 500);
              } else {
                const msg = this.getResultMessage(delRes, '删除失败');
                uni.showToast({ title: msg, icon: 'none' });
              }
            } catch (e) {
              uni.showToast({ title: (e && e.message) ? e.message : '删除失败', icon: 'none' });
            }
          }
        });
      } catch (e) {
        uni.showToast({ title: (e && e.message) ? e.message : '删除失败', icon: 'none' });
      }
    }
  }
}
</script>

<style>
.container {
  padding: 12px;
  padding-bottom: 80px;
  min-height: 100vh;
  box-sizing: border-box;
}
.header { margin-bottom: 10px; text-align: center; }
.title { font-size: 20px; font-weight: 700; }
.subtitle { margin-top:10px; color:#666; }
.meta { background:#fff; padding:12px; border-radius:12px; margin-bottom:10px; }
.meta-row { margin-bottom:10px; }
.meta-row.two { display:flex; flex-direction: row; flex-wrap: nowrap; }
.meta-row.two .cell { }
.meta-row.one { }
.pair { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color:#333; }
.meta .pair { font-size: 13px; }
.section { background:#fff; padding:12px; border-radius:8px; }
.section-title {
  display: block;
  font-size: 16px;
  font-weight: 700;
  color: #333;
  margin-bottom: 10px;
  padding-bottom: 5px;
  border-bottom: 1px solid #e0e0e0;
  text-align: center;
}
.info-section {
  background-color: #fff;
  margin-bottom: 10px;
  border-radius: 5px;
  padding: 15px 10px;
  box-shadow: 0 1px 5px rgba(170, 85, 255, 0.1);
}
.info-grid {
  display: flex;
  flex-direction: column;
  margin-bottom: 5px;
}
.info-row {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  margin-bottom: 6px;
}
.info-row .info-cell:first-child {
  padding-left: 10px;
}
.info-cell-right {
  padding-left: 40px;
}
.info-cell {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  flex-wrap: nowrap;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
}
.info-cell .info-label-inline { margin-right: 0px; }
.info-label-inline {
  font-size: 11px;
  color: #666;
  white-space: nowrap;
  display: flex;
  width: 60px;
  flex-shrink: 0;
}
.info-cell-right .info-label-inline {
  width: 45px;
}
.info-label-tight {
  width: 45px;
}
.info-label-indent {
  margin-left: 0;
}
.info-value-inline {
  font-size: 11px;
  color: #333;
  margin-left: 6px;
  display: flex;
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.material-status-text {
  font-weight: 700;
}
.status-text {
  font-weight: 700;
}
.status-pending {
  color: #ff9500;
}
.status-approved {
  color: #333333;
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
.table-scroll { width: 100%; }
.table {
	/* 表格宽度 */
  min-width: 520px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  overflow: hidden;
}
.thead, .tr {
  display:flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: stretch;
  padding:0;
  margin-bottom:0;
}
.th, .td {
  font-size: 11px;
  color: #666;
  text-align: center;
  padding: 7px 6px;
  box-sizing: border-box;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  border-right: 1px solid #e0e0e0;
}
.thead .th {
  font-size: 12px;
  font-weight: 700;
  color: #333;
}
.table-comp .td.project.expanded { white-space: normal; overflow: visible; text-overflow: clip; }
.thead {
  background-color: #dadada;
  border-left: 1px solid #e0e0e0;
}
.tr {
  background-color: #fff;
  border-left: 1px solid #e0e0e0;
}
.tbody .tr {
  border-top: 1px solid #e0e0e0;
}
.td.idx, .th.idx { text-align: center; }
.td.qty, .th.qty { text-align: center; }
.actions {
  display:flex;
  flex-direction: row;
  flex-wrap: nowrap;
  justify-content: space-between;
  align-items: center;
  margin-top:15px;
  overflow-x: auto;
}
.btn {
  flex:1;
  height:40px;
  padding:0 4px;
  margin:0 4px;
  border-radius:6px;
  background:#eee;
  text-align:center;
  white-space: nowrap;
}
.btn.back-btn { background:#fffae8; color:#333; }
.btn.pdf-btn { background:#f56c6c; color:#fff; }
.btn.excel-btn { background:#55a130; color:#fff; }
.btn.primary { background:#55aaff; color:#fff; }
.btn.warn { background:#e20000; color:#fff; }
.btn.success { background:#67c23a; color:#fff; }
.btn.danger { background:#f56c6c; color:#fff; }

/* 特殊状态样式 */
.status-section { margin-top:12px; }
.status-row { margin-bottom:8px; }
.status-pill { padding:4px 10px; border-radius:14px; font-size:13px; background:#f5f5f5; color:#333; }
.status-pill.st-pending { color:#ff9500; border:1px solid #ff9500; }
.status-pill.st-approved { color:#333; border:1px solid #333; }
.status-pill.st-rejected { color:#ff3b30; border:1px solid #ff3b30; }
.status-pill.st-completed { color:#55aaff; border:1px solid #55aaff; }
.status-pill.st-canceled { color:#999; border:1px solid #999; }
.status-grid { display:flex; flex-direction: row; flex-wrap: wrap; }
.status-item { background:#fafafa; padding:8px; border-radius:6px; }
.btn.cancel { background:#800080; color:#fff; }

/* 列宽度定义 */
.th.idx, .td.idx { min-width: 40px; max-width: 40px; width: 40px; }
.th.wh, .td.wh { min-width: 80px; max-width: 80px; width: 80px; }
.th.code, .td.code { min-width: 90px; max-width: 90px; width: 90px; }
.th.name, .td.name { min-width: 90px; max-width: 90px; width: 90px; }
.th.spec, .td.spec { min-width: 90px; max-width: 90px; width: 90px; }
.th.unit, .td.unit { min-width: 40px; max-width: 40px; width: 40px; }
.th.qty, .td.qty { min-width: 90px; max-width: 90px; width: 90px; }

/* 组成明细表列宽度 */
.table-comp .th.idx, .table-comp .td.idx { min-width: 40px; max-width: 40px; width: 40px; }
.table-comp .th.project, .table-comp .td.project { min-width: 110px; max-width: 110px; width: 110px; }
.table-comp .th.code, .table-comp .td.code { min-width: 70px; max-width: 70px; width: 70px; }
.table-comp .th.name, .table-comp .td.name { min-width: 70px; max-width: 70px; width: 70px; }
.table-comp .th.spec, .table-comp .td.spec { min-width: 90px; max-width: 0px; width: 90px; }
.table-comp .th.unit, .table-comp .td.unit { min-width: 40px; max-width: 40px; width: 40px; }
.table-comp .th.qty, .table-comp .td.qty { min-width: 60px; max-width: 60px; width: 60px; }
.table-comp .th.remark, .table-comp .td.remark { min-width: 40px; max-width: 40px; width: 40px; }

/* #ifdef H5 */
.table-scroll {
  width: 70vw;
  max-width: 70vw;
  margin: 0 auto;
}

.table,
.table.table-comp {
  width: 100%;
  min-width: 100%;
}

.th.idx, .td.idx { width: 10%; min-width: 10%; max-width: 10%; flex: 0 0 10%; }
.th.wh, .td.wh { width: 10%; min-width: 10%; max-width: 10%; flex: 0 0 10%; }
.th.code, .td.code { width: 15%; min-width: 15%; max-width: 15%; flex: 0 0 15%; }
.th.name, .td.name { width: 10%; min-width: 10%; max-width: 10%; flex: 0 0 10%; }
.th.spec, .td.spec { width: 15%; min-width: 15%; max-width: 15%; flex: 0 0 15%; }
.th.unit, .td.unit { width: 10%; min-width: 10%; max-width: 10%; flex: 0 0 10%; }
.th.qty, .td.qty { width: 10%; min-width: 10%; max-width: 10%; flex: 0 0 10%; }

.table-comp .th.idx, .table-comp .td.idx { width: 5%; min-width: 5%; max-width: 5%; flex: 0 0 5%; }
.table-comp .th.project, .table-comp .td.project { width: 30%; min-width: 30%; max-width: 30%; flex: 0 0 30%; }
.table-comp .th.code, .table-comp .td.code { width: 15%; min-width: 15%; max-width: 15%; flex: 0 0 15%; }
.table-comp .th.name, .table-comp .td.name { width: 10%; min-width: 10%; max-width: 10%; flex: 0 0 10%; }
.table-comp .th.spec, .table-comp .td.spec { width: 10%; min-width: 10%; max-width: 10%; flex: 0 0 10%; }
.table-comp .th.unit, .table-comp .td.unit { width: 10%; min-width: 10%; max-width: 10%; flex: 0 0 10%; }
.table-comp .th.qty, .table-comp .td.qty { width: 10%; min-width: 10%; max-width: 10%; flex: 0 0 10%; }
.table-comp .th.remark, .table-comp .td.remark { width: 10%; min-width: 10%; max-width: 10%; flex: 0 0 10%; }
/* #endif */
</style>
