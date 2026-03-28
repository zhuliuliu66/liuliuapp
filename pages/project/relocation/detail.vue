<template>
  <view class="container">
    <view class="system-header">
      <view class="title-container">
        <view class="title-side"></view>
        <view class="title-main">
          <text class="system-title">隐患工单详情</text>
          <view class="title-underline"></view>
        </view>
        <view class="title-side right">
          <button
            v-if="canAdvancedOperate"
            class="advanced-btn"
            type="warn"
            @click="handleAdvancedAction"
          >
            <text class="advanced-btn-text">高级操作</text>
          </button>
        </view>
      </view>
    </view>
    <view class="content">
      <view v-if="loading" class="loading-text">正在加载...</view>
      <view v-else-if="!detail" class="empty-text">未找到工单数据</view>
      <view v-else>
        <view class="section card">
          <text class="section-title title-center">基本信息</text>
          <view class="info-row single">
            <text class="info-text">隐患名称：{{ detail.projectName || '-' }}</text>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">隐患区域：{{ detail.workArea || '-' }}</text>
            </view>
            <view class="info-col half">
              <text class="info-text">隐患类别：{{ detail.projectType || '-' }}</text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">创建人员：{{ detail.creator || detail.creatorUsername || '-' }}</text>
            </view>
            <view class="info-col half">
              <text class="info-text">创建时间：{{ formatDateShort(detail.createTime) }}</text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">施工人员：{{ getConstructionWorkerLabel(detail) }}</text>
            </view>
            <view class="info-col half">
              <text class="info-text">施工时间：{{ formatDateShort(constructionTime) }}</text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">当前处理人：{{ getCurrentHandler(detail) }}</text>
            </view>
            <view class="info-col half">
              <text class="info-text">工单状态：{{ getStatusText(detail.status) }}</text>
            </view>
          </view>
          <view v-if="!isCancelledStatus(detail.status)" class="order-flow">
            <view
              v-for="(step, idx) in flowSteps"
              :key="step.key"
              class="order-flow-step"
            >
              <view
                class="order-flow-pill"
                :class="getOrderFlowStepClass(idx)"
              >
                <text class="order-flow-pill-text">{{ step.label }}</text>
              </view>
              <view v-if="idx < flowSteps.length - 1" class="order-flow-arrow">
                <text class="order-flow-arrow-text">→</text>
              </view>
            </view>
          </view>
          <view v-if="!isCancelledStatus(detail.status)" class="order-flow-current">
            <text class="order-flow-current-text">当前阶段：{{ currentOrderFlowLabel }}</text>
          </view>
          <view v-if="isCancelledStatus(detail.status)" class="cancelled-stamp-wrap">
            <text class="cancelled-stamp-text">已取消</text>
          </view>
          <view v-if="isSpecialStatus(detail.status) && !isCancelledStatus(detail.status)" class="special-status">
            <text>当前为特殊状态：{{ getStatusText(detail.status) }}</text>
          </view>
        </view>

        <view class="section card hazard-card">
          <text class="section-title hazard-title">隐患工单概况</text>
          <view class="hazard-item">
            <text class="hazard-label">涉及业务：</text>
            <text class="hazard-value">{{ relocationMeta.businessImpact || '-' }}</text>
          </view>
          <view class="hazard-item">
            <text class="hazard-label">隐患原因：</text>
            <text class="hazard-value">{{ relocationMeta.relocationReason || '-' }}</text>
          </view>
          <view class="hazard-item">
            <text class="hazard-label">主要工程量：</text>
            <text class="hazard-value">{{ relocationMeta.mainWorkload || '-' }}</text>
          </view>
          <text class="section-title hazard-subtitle">隐患附件：</text>
          <view v-if="attachments.length" class="attachment-grid">
            <view
              v-for="(att, idx) in attachments"
              :key="att.fileID || idx"
              class="attachment-item"
            >
              <view v-if="getAttachmentThumb(att)" class="attach-thumb-wrapper">
                <image
                  class="attach-thumb"
                  :src="getAttachmentThumb(att)"
                  mode="aspectFill"
                  @click="handleAttachmentPreview(att, attachments, idx)"
                  @error="handleThumbError(att)"
                />
                <view class="attach-download-badge" @click.stop="handleAttachmentDownload(att)">
                  <text class="attach-download-icon">↓</text>
                </view>
              </view>
              <view v-else :class="['attach-icon', getAttachmentIconClass(att)]" @click="handleAttachmentDownload(att)">
                <text class="attach-icon-text">{{ getAttachmentIconText(att) }}</text>
                <view class="attach-download-badge" @click.stop="handleAttachmentDownload(att)">
                  <text class="attach-download-icon">↓</text>
                </view>
              </view>
            </view>
          </view>
          <view v-else class="empty-text attachment-empty">暂无附件</view>
        </view>

        <view
          v-for="card in operationRecordCards"
          :key="card.key"
          class="section card operation-record-card"
        >
          <text :class="['section-title', card.titleCentered ? 'title-center' : '']">{{ card.title }}</text>
          <view v-if="card.kind === 'hazard_reported'" class="info-row">
            <view class="info-col half">
              <text class="info-text">上报人员：{{ card.submitter || '-' }}</text>
            </view>
            <view class="info-col half">
              <text class="info-text">提交时间：{{ formatDateShort(card.time) }}</text>
            </view>
          </view>
          <view v-else class="info-row">
            <view class="info-col half">
              <text class="info-text">{{ card.operatorLabel || '操作人' }}：{{ card.operator || '-' }}</text>
            </view>
            <view class="info-col half">
              <text class="info-text">{{ card.timeLabel || '操作时间' }}：{{ formatDateShort(card.time) }}</text>
            </view>
          </view>


          <view v-if="card.opinion" class="info-row single">
            <text class="info-text">{{ card.opinionLabel || '审批意见' }}：{{ card.opinion }}</text>
          </view>
          <view v-if="card.reviewResult" class="info-row single">
            <text class="info-text">审核结果：{{ card.reviewResult }}</text>
          </view>
          <view v-if="card.archiveName" class="info-row single">
            <text class="info-text">归档名称：{{ card.archiveName }}</text>
          </view>
          <view v-if="card.dingTalkApprovalNo" class="info-row single">
            <text class="info-text">钉钉审批单号：{{ card.dingTalkApprovalNo }}</text>
          </view>
          <view v-if="card.kind !== 'hazard_reported' && card.remark" class="info-row single">
            <text class="info-text">{{ card.remarkLabel || '记录内容' }}：{{ card.remark }}</text>
          </view>
          <view
            v-if="card.kind === 'finish_record' && card.attachmentSections && card.attachmentSections.length"
          >
            <text class="section-title hazard-subtitle">相关附件：</text>
            <view
              v-for="section in card.attachmentSections"
              :key="card.key + '_' + section.key"
              class="attachment-group"
            >
              <text class="section-title hazard-subtitle attachment-group-title">{{ section.title }}：</text>
              <view class="attachment-grid">
                <view
                  v-for="(att, idx) in section.items"
                  :key="card.key + '_' + section.key + '_' + (att.fileID || idx)"
                  class="attachment-item"
                >
                  <view v-if="getAttachmentThumb(att)" class="attach-thumb-wrapper">
                    <image
                      class="attach-thumb"
                      :src="getAttachmentThumb(att)"
                      mode="aspectFill"
                      @click="handleAttachmentPreview(att, section.items, idx)"
                      @error="handleThumbError(att)"
                    />
                    <view class="attach-download-badge" @click.stop="handleAttachmentDownload(att)">
                      <text class="attach-download-icon">↓</text>
                    </view>
                  </view>
                  <view v-else :class="['attach-icon', getAttachmentIconClass(att)]" @click="handleAttachmentDownload(att)">
                    <text class="attach-icon-text">{{ getAttachmentIconText(att) }}</text>
                    <view class="attach-download-badge" @click.stop="handleAttachmentDownload(att)">
                      <text class="attach-download-icon">↓</text>
                    </view>
                  </view>
                </view>
              </view>
            </view>
          </view>
          <view v-else-if="card.kind !== 'hazard_reported' && card.attachments && card.attachments.length">
            <text class="section-title hazard-subtitle">相关附件：</text>
            <view class="attachment-grid">
              <view
                v-for="(att, idx) in card.attachments"
                :key="card.key + '_' + (att.fileID || idx)"
                class="attachment-item"
              >
                <view v-if="getAttachmentThumb(att)" class="attach-thumb-wrapper">
                  <image
                    class="attach-thumb"
                    :src="getAttachmentThumb(att)"
                    mode="aspectFill"
                    @click="handleAttachmentPreview(att, card.attachments, idx)"
                    @error="handleThumbError(att)"
                  />
                  <view class="attach-download-badge" @click.stop="handleAttachmentDownload(att)">
                    <text class="attach-download-icon">↓</text>
                  </view>
                </view>
                <view v-else :class="['attach-icon', getAttachmentIconClass(att)]" @click="handleAttachmentDownload(att)">
                  <text class="attach-icon-text">{{ getAttachmentIconText(att) }}</text>
                  <view class="attach-download-badge" @click.stop="handleAttachmentDownload(att)">
                    <text class="attach-download-icon">↓</text>
                  </view>
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>
    <view class="bottom-actions">
      <button class="btn cancel" @click="handleBack">返回</button>
      <button v-if="canAudit" class="btn submit" @click="goAudit">审核工单</button>
      <button v-if="canRegister" class="btn submit" @click="goRegister">登记审批</button>
      <button v-if="canSubmitFinishInfo" class="btn submit" @click="goFinishPage">上传完工资料</button>
      <button v-if="canArchiveReview" class="btn submit" @click="goArchiveReviewPage">完工审核</button>
      <button v-if="canUploadDrawing" class="btn submit" @click="goUploadDrawingPage">上传图纸</button>
      <button v-if="canDrawingReview" class="btn submit" @click="goDrawingReviewPage">图纸审核</button>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      id: '',
      loading: false,
      detail: null,
      currentUsername: '',
      currentRoles: [],
      currentUserDepartment: '',
      currentUserDepartments: [],
      attachmentImageUrls: {},
      thumbErrorMap: {},
      advancedSubmitting: false
    }
  },
  computed: {
    flowSteps() {
      return [
        { key: 'hazard_reported', label: '隐患上报' },
        { key: 'internal_review', label: '内部审核' },
        { key: 'unicom_approval', label: '联通审批' },
        { key: 'relocation_construction', label: '迁改施工' },
        { key: 'completion_review', label: '完工审核' },
        { key: 'upload_drawing', label: '上传图纸' },
        { key: 'drawing_review', label: '图纸审核' },
        { key: 'archived', label: '已归档' }
      ]
    },
    currentOrderFlowLabel() {
      const steps = this.flowSteps || []
      const idx = this.getOrderFlowCurrentIndex()
      const s = steps[idx]
      return s && s.label ? s.label : this.getStatusText(this.detail && this.detail.status)
    },
    relocationMeta() {
      const raw = this.detail && this.detail.relocationMeta ? this.detail.relocationMeta : null
      if (raw && typeof raw === 'object') {
        return {
          businessImpact: raw.businessImpact ? String(raw.businessImpact) : '',
          relocationReason: raw.relocationReason ? String(raw.relocationReason) : '',
          mainWorkload: raw.mainWorkload ? String(raw.mainWorkload) : ''
        }
      }
      const content = this.detail && this.detail.content ? String(this.detail.content) : ''
      const lines = content.split('\n')
      const parseLine = (prefix) => {
        const row = lines.find((it) => String(it || '').startsWith(prefix))
        return row ? String(row).replace(prefix, '').trim() : ''
      }
      return {
        businessImpact: parseLine('涉及业务：'),
        relocationReason: parseLine('迁改原因：'),
        mainWorkload: parseLine('主要工程量：')
      }
    },
    attachments() {
      const base = Array.isArray(this.detail && this.detail.attachments) ? this.detail.attachments : []
      if (!base.length) return []
      const registerAttachments = Array.isArray(this.detail && this.detail.registerAttachments)
        ? this.detail.registerAttachments
        : []
      const finishAttachments =
        this.detail && this.detail.finishInfo && Array.isArray(this.detail.finishInfo.attachments)
          ? this.detail.finishInfo.attachments
          : []
      const archiveReviewAttachments =
        this.detail && this.detail.archiveReviewInfo && Array.isArray(this.detail.archiveReviewInfo.attachments)
          ? this.detail.archiveReviewInfo.attachments
          : []
      const drawingAttachments =
        this.detail && this.detail.drawingInfo && Array.isArray(this.detail.drawingInfo.attachments)
          ? this.detail.drawingInfo.attachments
          : []
      const drawingReviewAttachments =
        this.detail && this.detail.drawingReviewInfo && Array.isArray(this.detail.drawingReviewInfo.attachments)
          ? this.detail.drawingReviewInfo.attachments
          : []
      const excluded = {}
      const appendExcluded = (list) => {
        if (!Array.isArray(list)) return
        list.forEach((att) => {
          const fid = att && att.fileID != null ? String(att.fileID) : ''
          if (!fid) return
          excluded[fid] = true
        })
      }
      appendExcluded(registerAttachments)
      appendExcluded(finishAttachments)
      appendExcluded(archiveReviewAttachments)
      appendExcluded(drawingAttachments)
      appendExcluded(drawingReviewAttachments)
      return base.filter((att) => {
        const fid = att && att.fileID != null ? String(att.fileID) : ''
        if (!fid) return true
        return !excluded[fid]
      })
    },
    registerAttachments() {
      return Array.isArray(this.detail && this.detail.registerAttachments)
        ? this.detail.registerAttachments
        : []
    },
    constructionTime() {
      if (!this.detail) return 0
      // 优先使用完工记录卡片的操作时间
      const finishInfo = this.detail && this.detail.finishInfo ? this.detail.finishInfo : null
      const constructionRecord = this.findTrailRecord((it) => {
        return (
          String(it && it.fromStatus ? it.fromStatus : '') === 'relocation_construction' &&
          String(it && it.toStatus ? it.toStatus : '') === 'completion_review'
        )
      })
      if (finishInfo && typeof finishInfo.time === 'number') {
        return finishInfo.time
      }
      if (constructionRecord && typeof constructionRecord.time === 'number') {
        return constructionRecord.time
      }
      // 否则使用原始的施工时间
      return this.detail.workTime || 0
    },
    operationRecordCards() {
      if (!this.detail) return []
      const list = []
      const step = this.getStepData()
      list.push({
        key: 'hazard-reported',
        kind: 'hazard_reported',
        title: '隐患上报记录',
        titleCentered: true,
        time: this.detail.createTime || 0,
        submitter: this.detail.creator || this.detail.creatorUsername || '-',
        operator: '',
        receiver: '',
        flowText: '',
        opinion: '',
        remark: '',
        attachments: []
      })
      const step1 = step && step.step1 ? step.step1 : {}
      const internalReviewTime = step1 && typeof step1.time === 'number' ? step1.time : 0
      const internalReviewOpinion = step1 && step1.opinion != null ? String(step1.opinion) : ''
      const internalReviewName = step1 && step1.name != null ? String(step1.name) : ''
      const internalReviewUsername = step1 && step1.username != null ? String(step1.username) : ''
      if (internalReviewTime > 0 || internalReviewOpinion || internalReviewUsername || internalReviewName) {
        list.push({
          key: 'internal-review',
          kind: 'internal_review_record',
          title: '内部审核记录',
          titleCentered: true,
          timeLabel: '审核时间',
          operatorLabel: '审核人员',
          opinionLabel: '审核意见',
          time: internalReviewTime,
          operator: internalReviewName || internalReviewUsername || '-',
          receiver: '',
          flowText: '内部审核 → 联通审批',
          opinion: internalReviewOpinion,
          reviewResult: '',
          archiveName: '',
          remark: '',
          attachments: []
        })
      } else {
        const internalReview = this.findTrailRecord((it) => {
          return (
            String(it && it.action ? it.action : '') === 'submit' &&
            String(it && it.fromStatus ? it.fromStatus : '') === 'internal_review'
          )
        })
        if (internalReview) {
          const card = this.buildTrailCard('internal-review', '内部审核记录', internalReview, [], 'internal_review', true)
          card.timeLabel = '审核时间'
          card.operatorLabel = '审核人员'
          card.opinionLabel = '审核意见'
          card.remarkLabel = '审核备注'
          list.push(card)
        }
      }
      const step2 = step && step.step2 ? step.step2 : {}
      const registerTime = step2 && typeof step2.time === 'number' ? step2.time : 0
      const registerOpinion = step2 && step2.opinion != null ? String(step2.opinion) : ''
      const registerName = step2 && step2.name != null ? String(step2.name) : ''
      const registerUsername = step2 && step2.username != null ? String(step2.username) : ''
      const registerDingTalkApprovalNo =
        step2 && step2.dingTalkApprovalNo != null ? String(step2.dingTalkApprovalNo) : ''
      if (registerTime > 0 || registerOpinion || registerUsername || registerName) {
        list.push({
          key: 'register-record',
          kind: 'register_record',
          title: '登记报批记录',
          titleCentered: true,
          timeLabel: '审批时间',
          operatorLabel: '审批人员',
          opinionLabel: '审批意见',
          time: registerTime,
          operator: registerName || registerUsername || '-',
          receiver: this.detail && this.detail.workerName
            ? String(this.detail.workerName)
            : (this.detail && this.detail.workerUsername ? String(this.detail.workerUsername) : ''),
          flowText: '联通审批 → 迁改施工',
          opinion: registerOpinion,
          dingTalkApprovalNo: registerDingTalkApprovalNo,
          reviewResult: '',
          archiveName: '',
          remark: '',
          attachments: this.registerAttachments
        })
      } else {
        const registerRecord = this.findTrailRecord((it) => {
          const action = String(it && it.action ? it.action : '')
          const fromStatus = String(it && it.fromStatus ? it.fromStatus : '')
          const toStatus = String(it && it.toStatus ? it.toStatus : '')
          if (action === 'register_submit') return true
          return fromStatus === 'unicom_approval' && toStatus === 'relocation_construction'
        })
        if (registerRecord) {
          const card = this.buildTrailCard('register-record', '登记报批记录', registerRecord, this.registerAttachments, 'register_record', true)
          card.timeLabel = '审批时间'
          card.operatorLabel = '审批人'
          card.opinionLabel = '审批意见'
          card.remarkLabel = '审批备注'
          list.push(card)
        }
      }
      const constructionRecord = this.findTrailRecord((it) => {
        return (
          String(it && it.fromStatus ? it.fromStatus : '') === 'relocation_construction' &&
          String(it && it.toStatus ? it.toStatus : '') === 'completion_review'
        )
      })
      const finishInfo = this.detail && this.detail.finishInfo ? this.detail.finishInfo : null
      const step3 = step && step.step3 ? step.step3 : {}
      const finishAttachments = finishInfo && Array.isArray(finishInfo.attachments) ? finishInfo.attachments : []
      const finishTime = this.detail.workTime
        ? this.detail.workTime
        : (step3 && typeof step3.time === 'number' && step3.time
          ? step3.time
          : (finishInfo && typeof finishInfo.time === 'number'
            ? finishInfo.time
            : (constructionRecord && typeof constructionRecord.time === 'number' ? constructionRecord.time : 0)))
      const finishOperator = (step3 && step3.name ? String(step3.name) : '')
        || (step3 && step3.username ? String(step3.username) : '')
        || (finishInfo && finishInfo.operatorUsername ? String(finishInfo.operatorUsername) : '')
        || (constructionRecord && constructionRecord.operatorUsername ? String(constructionRecord.operatorUsername) : '-')
      const finishRemark = (step3 && step3.remark ? String(step3.remark) : '')
        || (finishInfo && finishInfo.remark ? String(finishInfo.remark) : '')
      if (finishInfo || finishTime > 0 || finishRemark || finishOperator !== '-') {
        const receiver = this.detail && this.detail.archiverName
          ? String(this.detail.archiverName)
          : (this.detail && this.detail.archiverUsername ? String(this.detail.archiverUsername) : '')
        list.push({
          key: 'finish-record',
          kind: 'finish_record',
          title: '施工信息记录',
          titleCentered: true,
          timeLabel: '施工时间',
          operatorLabel: '施工人员',
          time: finishTime,
          operator: finishOperator,
          receiver,
          flowText: '迁改施工 → 完工审核',
          opinion: '',
          reviewResult: '',
          archiveName: '',
          remarkLabel: '施工说明',
          remark: finishRemark,
          attachments: finishAttachments,
          attachmentSections: this.buildFinishAttachmentSections(finishAttachments)
        })
      } else if (constructionRecord) {
        const card = this.buildTrailCard('construction-record', '迁改施工记录', constructionRecord)
        card.remarkLabel = '施工说明'
        list.push(card)
      }
      const archiveReviewInfo = this.detail && this.detail.archiveReviewInfo ? this.detail.archiveReviewInfo : null
      const step4 = step && step.step4 ? step.step4 : {}
      const archiveReviewAttachments =
        archiveReviewInfo && Array.isArray(archiveReviewInfo.attachments) ? archiveReviewInfo.attachments : []
      const completionReviewTime = step4 && typeof step4.time === 'number' ? step4.time : (archiveReviewInfo && typeof archiveReviewInfo.time === 'number' ? archiveReviewInfo.time : 0)
      const completionReviewOperator = (step4 && step4.name ? String(step4.name) : '')
        || (step4 && step4.username ? String(step4.username) : '')
        || (archiveReviewInfo && archiveReviewInfo.operatorUsername ? String(archiveReviewInfo.operatorUsername) : '-')
      const completionReviewOpinion = (step4 && step4.opinion ? String(step4.opinion) : '')
        || (archiveReviewInfo && archiveReviewInfo.remark ? String(archiveReviewInfo.remark) : '')
      if (archiveReviewInfo || completionReviewTime > 0 || completionReviewOpinion || completionReviewOperator !== '-') {
        const reviewResultRaw = archiveReviewInfo && archiveReviewInfo.result != null ? String(archiveReviewInfo.result) : ''
        const reviewPassed = reviewResultRaw === 'approved'
        list.push({
          key: 'completion-review-record',
          kind: 'completion_review_record',
          title: '完工审核记录',
          titleCentered: true,
          timeLabel: '审核时间',
          operatorLabel: '审核人员',
          opinionLabel: '审核意见',
          time: completionReviewTime,
          operator: completionReviewOperator,
          receiver: reviewPassed
            ? (this.detail && this.detail.archiverName ? String(this.detail.archiverName) : (this.detail && this.detail.archiverUsername ? String(this.detail.archiverUsername) : ''))
            : (this.detail && this.detail.workerName ? String(this.detail.workerName) : (this.detail && this.detail.workerUsername ? String(this.detail.workerUsername) : '')),
          flowText: reviewPassed ? '完工审核 → 上传图纸' : '完工审核 → 迁改施工',
          opinion: completionReviewOpinion,
          reviewResult: reviewPassed ? '通过' : '驳回',
          archiveName: '',
          remark: '',
          attachments: archiveReviewAttachments
        })
      }
      const drawingInfo = this.detail && this.detail.drawingInfo ? this.detail.drawingInfo : null
      const step5 = step && step.step5 ? step.step5 : {}
      const drawingAttachments = drawingInfo && Array.isArray(drawingInfo.attachments) ? drawingInfo.attachments : []
      const drawingTime =
        step5 && typeof step5.time === 'number' && step5.time
          ? step5.time
          : (drawingInfo && typeof drawingInfo.time === 'number' ? drawingInfo.time : 0)
      const drawingOperator = (step5 && step5.name ? String(step5.name) : '')
        || (step5 && step5.username ? String(step5.username) : '')
        || (drawingInfo && drawingInfo.operatorName ? String(drawingInfo.operatorName) : '')
        || (drawingInfo && drawingInfo.operatorUsername ? String(drawingInfo.operatorUsername) : '-')
      const drawingRemark = (step5 && step5.remark ? String(step5.remark) : '')
        || (drawingInfo && drawingInfo.remark ? String(drawingInfo.remark) : '')
      if (drawingInfo || drawingTime > 0 || drawingRemark || drawingOperator !== '-') {
        list.push({
          key: 'drawing-upload-record',
          kind: 'drawing_upload_record',
          title: '图纸上传记录',
          titleCentered: true,
          timeLabel: '上传时间',
          operatorLabel: '上传人员',
          time: drawingTime,
          operator: drawingOperator,
          receiver:
            this.detail && this.detail.archiverName
              ? String(this.detail.archiverName)
              : (this.detail && this.detail.archiverUsername ? String(this.detail.archiverUsername) : ''),
          flowText: '上传图纸 → 图纸审核',
          opinion: '',
          reviewResult: '',
          archiveName: '',
          remarkLabel: '图纸说明',
          remark: drawingRemark,
          attachments: drawingAttachments
        })
      }
      const drawingReviewInfo = this.detail && this.detail.drawingReviewInfo ? this.detail.drawingReviewInfo : null
      const step6 = step && step.step6 ? step.step6 : {}
      const drawingReviewAttachments =
        drawingReviewInfo && Array.isArray(drawingReviewInfo.attachments) ? drawingReviewInfo.attachments : []
      const drawingReviewTime =
        step6 && typeof step6.time === 'number' && step6.time
          ? step6.time
          : (drawingReviewInfo && typeof drawingReviewInfo.time === 'number' ? drawingReviewInfo.time : 0)
      const drawingReviewer = (step6 && step6.name ? String(step6.name) : '')
        || (step6 && step6.username ? String(step6.username) : '')
        || (drawingReviewInfo && drawingReviewInfo.operatorName ? String(drawingReviewInfo.operatorName) : '')
        || (drawingReviewInfo && drawingReviewInfo.operatorUsername ? String(drawingReviewInfo.operatorUsername) : '-')
      const drawingReviewOpinion = (step6 && step6.opinion ? String(step6.opinion) : '')
        || (drawingReviewInfo && drawingReviewInfo.remark ? String(drawingReviewInfo.remark) : '')
      if (drawingReviewInfo || drawingReviewTime > 0 || drawingReviewOpinion || drawingReviewer !== '-') {
        const drawingReviewResultRaw = drawingReviewInfo && drawingReviewInfo.result != null ? String(drawingReviewInfo.result) : ''
        const drawingReviewPassed =
          drawingReviewResultRaw === 'approved' || (drawingReviewResultRaw === '' && String(this.detail && this.detail.status || '') === 'archived')
        list.push({
          key: 'drawing-review-record',
          kind: 'drawing_review_record',
          title: '图纸审核记录',
          titleCentered: true,
          timeLabel: '审核时间',
          operatorLabel: '审核人员',
          opinionLabel: '审核意见',
          time: drawingReviewTime,
          operator: drawingReviewer,
          receiver: drawingReviewPassed
            ? ''
            : (this.detail && this.detail.workerName ? String(this.detail.workerName) : (this.detail && this.detail.workerUsername ? String(this.detail.workerUsername) : '')),
          flowText: drawingReviewPassed ? '图纸审核 → 已归档' : '图纸审核 → 上传图纸',
          opinion: drawingReviewOpinion,
          reviewResult: drawingReviewPassed ? '通过' : '驳回',
          archiveName: '',
          remark: '',
          attachments: drawingReviewAttachments
        })
      }
      const legacyArchived = archiveReviewInfo && String(archiveReviewInfo.result || '') === 'approved'
      const drawingArchived = drawingReviewInfo && String(drawingReviewInfo.result || '') === 'approved'
      if (this.detail && (this.detail.archiveTime || drawingArchived || (legacyArchived && !drawingReviewInfo))) {
        list.push({
          key: 'archive-review-record',
          kind: 'archive_review_record',
          title: '归档审核',
          titleCentered: true,
          timeLabel: '归档时间',
          operatorLabel: '归档人员',
          time: this.detail && typeof this.detail.archiveTime === 'number' && this.detail.archiveTime
            ? this.detail.archiveTime
            : (drawingReviewInfo && typeof drawingReviewInfo.time === 'number'
              ? drawingReviewInfo.time
              : (archiveReviewInfo && typeof archiveReviewInfo.time === 'number' ? archiveReviewInfo.time : 0)),
          operator: this.detail && this.detail.archiverName
            ? String(this.detail.archiverName)
            : (this.detail && this.detail.archiverUsername ? String(this.detail.archiverUsername) : '-'),
          receiver: '',
          flowText: '已归档',
          opinion: '',
          reviewResult: '',
          archiveName: this.detail && this.detail.archiveName ? String(this.detail.archiveName) : '',
          remark: '',
          attachments: []
        })
      }
      const currentPauseRequest =
        this.detail && this.detail.pauseCancelRequest && typeof this.detail.pauseCancelRequest === 'object'
          ? this.detail.pauseCancelRequest
          : null
      const pauseHistory =
        this.detail && Array.isArray(this.detail.pauseCancelHistory) ? this.detail.pauseCancelHistory : []
      const cancelledCandidates = []
      if (currentPauseRequest) {
        cancelledCandidates.push(currentPauseRequest)
      }
      pauseHistory.forEach((it) => {
        cancelledCandidates.push(it)
      })
      const cancelledRequest = cancelledCandidates
        .filter((it) => String(it && it.type ? it.type : '').toLowerCase() === 'cancelled')
        .sort((a, b) => {
          const at = (typeof a.decisionTime === 'number' ? a.decisionTime : 0) || (typeof a.createTime === 'number' ? a.createTime : 0)
          const bt = (typeof b.decisionTime === 'number' ? b.decisionTime : 0) || (typeof b.createTime === 'number' ? b.createTime : 0)
          return bt - at
        })[0]
      const currentStatus = this.detail && this.detail.status != null ? String(this.detail.status) : ''
      if (cancelledRequest && currentStatus === 'cancelled') {
        list.push({
          key: 'cancel-record',
          kind: 'cancel_record',
          title: '取消工单记录',
          titleCentered: true,
          timeLabel: '取消时间',
          operatorLabel: '取消人',
          time:
            (typeof cancelledRequest.decisionTime === 'number' ? cancelledRequest.decisionTime : 0) ||
            (typeof cancelledRequest.createTime === 'number' ? cancelledRequest.createTime : 0),
          operator:
            (cancelledRequest.applicantName ? String(cancelledRequest.applicantName) : '') ||
            (cancelledRequest.applicantUsername ? String(cancelledRequest.applicantUsername) : '-') ||
            '-',
          receiver: '',
          flowText: '工单已取消',
          opinion: '',
          reviewResult: '',
          archiveName: '',
          remarkLabel: '取消原因',
          remark:
            cancelledRequest.reason != null && String(cancelledRequest.reason).trim()
              ? String(cancelledRequest.reason)
              : '-',
          attachments:
            cancelledRequest && Array.isArray(cancelledRequest.attachments)
              ? cancelledRequest.attachments
              : []
        })
      }
      if (this.isReporterOnly) {
        return list.filter((card) => {
          const kind = card && card.kind ? String(card.kind) : ''
          return kind === 'internal_review_record' || kind === 'register_record'
        })
      }
      return list
    },
    isReporterOnly() {
      const roleList = Array.isArray(this.currentRoles)
        ? this.currentRoles.map((it) => this.normalizeRole(it)).filter((it) => !!it)
        : []
      return roleList.length === 1 && roleList[0] === 'reporter'
    },
    canAudit() {
      if (!this.detail) return false
      const status = String(this.detail.status || '')
      if (status !== 'internal_review') return false
      const roleList = Array.isArray(this.currentRoles)
        ? this.currentRoles.map((it) => String(it).toLowerCase())
        : []
      const isAuditor = roleList.includes('auditor')
      const isDeveloper = roleList.includes('developer')
      const ownerUsername = this.detail.currentProcessorUsername || this.detail.workerUsername || ''
      const isOwner = String(ownerUsername) === String(this.currentUsername || '')
      if (isDeveloper) return true
      return isAuditor && isOwner
    },
    canRegister() {
      if (!this.detail) return false
      const status = String(this.detail.status || '')
      if (status !== 'unicom_approval') return false
      const roleList = Array.isArray(this.currentRoles)
        ? this.currentRoles.map((it) => String(it).toLowerCase())
        : []
      const isDeveloper = roleList.includes('developer')
      const isRecorder = roleList.includes('recorder')
      const ownerUsername = this.detail.currentProcessorUsername || this.detail.workerUsername || ''
      const isOwner = String(ownerUsername) === String(this.currentUsername || '')
      if (isDeveloper) return true
      return isRecorder && isOwner
    },
    canSubmitFinishInfo() {
      if (!this.detail) return false
      const status = String(this.detail.status || '')
      if (status !== 'relocation_construction') return false
      const roleList = Array.isArray(this.currentRoles)
        ? this.currentRoles.map((it) => String(it).toLowerCase())
        : []
      const isDeveloper = roleList.includes('developer')
      if (isDeveloper) return true
      const isWorker = roleList.includes('worker')
      const ownerUsername = this.detail.currentProcessorUsername || this.detail.workerUsername || ''
      const isOwner = String(ownerUsername) === String(this.currentUsername || '')
      return isWorker && isOwner
    },
    canArchiveReview() {
      if (!this.detail) return false
      const status = String(this.detail.status || '')
      if (!(status === 'completion_review' || status === 'archive_review')) return false
      const roleList = Array.isArray(this.currentRoles)
        ? this.currentRoles.map((it) => String(it).toLowerCase())
        : []
      const isDeveloper = roleList.includes('developer')
      if (isDeveloper) return true
      const isArchiver = roleList.includes('achive')
      const ownerUsername = this.detail.currentProcessorUsername || this.detail.archiverUsername || ''
      const isOwner = String(ownerUsername) === String(this.currentUsername || '')
      return isArchiver && isOwner
    },
    canUploadDrawing() {
      if (!this.detail) return false
      const status = String(this.detail.status || '')
      if (status !== 'upload_drawing') return false
      const roleList = Array.isArray(this.currentRoles)
        ? this.currentRoles.map((it) => String(it).toLowerCase())
        : []
      const isDeveloper = roleList.includes('developer')
      if (isDeveloper) return true
      const isWorker = roleList.includes('worker')
      const ownerUsername = this.detail.currentProcessorUsername || this.detail.workerUsername || ''
      const isOwner = String(ownerUsername) === String(this.currentUsername || '')
      return isWorker && isOwner
    },
    canDrawingReview() {
      if (!this.detail) return false
      const status = String(this.detail.status || '')
      if (status !== 'drawing_review') return false
      const roleList = Array.isArray(this.currentRoles)
        ? this.currentRoles.map((it) => String(it).toLowerCase())
        : []
      const isDeveloper = roleList.includes('developer')
      if (isDeveloper) return true
      const isArchiver = roleList.includes('achive')
      const ownerUsername = this.detail.currentProcessorUsername || this.detail.archiverUsername || ''
      const isOwner = String(ownerUsername) === String(this.currentUsername || '')
      return isArchiver && isOwner
    },
    canAdvancedOperate() {
      const roleList = Array.isArray(this.currentRoles)
        ? this.currentRoles.map((it) => String(it).toLowerCase())
        : []
      return roleList.includes('developer')
    }
  },
  onLoad(options) {
    if (options && options.id) {
      this.id = String(options.id)
    }
    this.initCurrentUser()
    if (!this.isEngineeringDepartment()) {
      this.handleDepartmentDenied()
      return
    }
    this.loadDetail()
  },
  onShow() {
    if (!this.isEngineeringDepartment()) {
      return
    }
    if (this.id) {
      this.loadDetail()
    }
  },
  onBackPress() {
    this.handleBack()
    return true
  },
  methods: {
    normalizeDepartmentList(rawDepartments, primaryDepartment) {
      const result = []
      const append = (value) => {
        if (value == null) return
        const text = String(value).trim()
        if (!text) return
        text
          .split(/[，,、/;\s]+/)
          .map((it) => it.trim())
          .filter((it) => !!it)
          .forEach((it) => {
            if (!result.includes(it)) {
              result.push(it)
            }
          })
      }
      if (Array.isArray(rawDepartments)) {
        rawDepartments.forEach((it) => append(it))
      } else {
        append(rawDepartments)
      }
      append(primaryDepartment)
      return result
    },
    isEngineeringDepartment() {
      const list = this.normalizeDepartmentList(
        this.currentUserDepartments,
        this.currentUserDepartment
      )
      return list.includes('维护部')
    },
    handleDepartmentDenied() {
      if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
        uni.showToast({
          title: '您当前的部门或角色无权访问，请切换相应部门或角色',
          icon: 'none'
        })
      }
      setTimeout(() => {
        if (typeof uni !== 'undefined' && uni && typeof uni.navigateBack === 'function') {
          uni.navigateBack({
            fail: () => {
              if (typeof uni !== 'undefined' && uni && typeof uni.reLaunch === 'function') {
                uni.reLaunch({ url: '/pages/project/home' })
              }
            }
          })
        } else if (typeof uni !== 'undefined' && uni && typeof uni.reLaunch === 'function') {
          uni.reLaunch({ url: '/pages/project/home' })
        }
      }, 300)
    },
    normalizeRole(role) {
      const r = String(role || '').toLowerCase()
      if (r === 'approver' || r === 'approve') return 'approve'
      if (r === 'manager' || r === 'manger') return 'manger'
      if (r === 'developer' || r === 'develop' || r === 'admin') return 'developer'
      if (r === 'admin_2' || r === 'admin_3') return 'developer'
      if (r === 'report' || r === 'reporter') return 'reporter'
      if (r === 'achive' || r === 'archive') return 'achive'
      return r
    },
    initCurrentUser() {
      try {
        if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
          const cur = uni.getStorageSync('current_user') || {}
          this.currentUsername = cur && cur.username ? String(cur.username) : ''
          const department = cur && cur.department ? String(cur.department) : ''
          const departments = this.normalizeDepartmentList(
            cur && cur.departments ? cur.departments : null,
            department
          )
          this.currentUserDepartment = department
          this.currentUserDepartments = departments
          const roles = []
          if (Array.isArray(cur && cur.roles)) {
            cur.roles.forEach((v) => {
              const nr = this.normalizeRole(v)
              if (nr && !roles.includes(nr)) roles.push(nr)
            })
          }
          if (cur && cur.role != null) {
            const nr = this.normalizeRole(cur.role)
            if (nr && !roles.includes(nr)) roles.push(nr)
          }
          this.currentRoles = roles
        }
      } catch (e) {
        this.currentUsername = ''
        this.currentRoles = []
        this.currentUserDepartment = ''
        this.currentUserDepartments = []
      }
    },
    async loadDetail() {
      if (!this.id) return
      this.loading = true
      try {
        const res = await uniCloud.callFunction({
          name: 'relocation-work-order',
          data: {
            action: 'detail',
            data: {
              id: this.id,
              username: this.currentUsername || ''
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && rr.data) {
          this.detail = rr.data
          this.thumbErrorMap = {}
          await this.prepareAttachmentThumbnails(rr.data)
        } else {
          this.detail = null
          this.attachmentImageUrls = {}
          this.thumbErrorMap = {}
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: rr && rr.message ? String(rr.message) : '加载失败',
              icon: 'none'
            })
          }
        }
      } catch (e) {
        this.detail = null
        this.attachmentImageUrls = {}
        this.thumbErrorMap = {}
      } finally {
        this.loading = false
      }
    },
    getOrderFlowCurrentIndex() {
      const rawStatus = this.detail && this.detail.status ? String(this.detail.status) : ''
      const status = this.normalizeDisplayStatus(rawStatus)
      const idx = this.flowSteps.findIndex((it) => it.key === status)
      if (idx >= 0) return idx
      if (status === 'cancelled' || status === 'rejected') return this.flowSteps.length - 1
      return 0
    },
    getOrderFlowStepClass(idx) {
      const cur = this.getOrderFlowCurrentIndex()
      if (idx < cur) return 'order-flow-step-done'
      if (idx === cur) return 'order-flow-step-current'
      return 'order-flow-step-todo'
    },
    isSpecialStatus(status) {
      const s = this.normalizeDisplayStatus(status)
      return s === 'cancelled' || s === 'rejected'
    },
    isCancelledStatus(status) {
      const s = this.normalizeDisplayStatus(status)
      return s === 'cancelled'
    },
    normalizeDisplayStatus(status) {
      const s = String(status || '')
      if (s === 'in_progress') return 'relocation_construction'
      if (s === 'not_started' || s === 'pending') return 'internal_review'
      if (s === 'archive_review' || s === 'preparing' || s === 'debugging' || s === 'testing' || s === 'debugged' || s === 'judged') {
        return 'completion_review'
      }
      return s
    },
    getFlowNodeText(status) {
      const map = {
        hazard_reported: '隐患上报',
        internal_review: '内部审核',
        unicom_approval: '联通审批',
        relocation_construction: '迁改施工',
        completion_review: '完工审核',
        upload_drawing: '上传图纸',
        drawing_review: '图纸审核',
        archived: '已归档',
        cancelled: '已取消',
        rejected: '已驳回'
      }
      const key = status != null ? String(status) : ''
      return map[key] || key || '-'
    },
    getStatusText(status) {
      const map = {
        hazard_reported: '隐患上报',
        internal_review: '内部审核',
        unicom_approval: '联通审批',
        relocation_construction: '迁改施工',
        completion_review: '完工审核',
        upload_drawing: '上传图纸',
        drawing_review: '图纸审核',
        archived: '已归档',
        cancelled: '已取消',
        rejected: '已驳回'
      }
      return map[this.normalizeDisplayStatus(status)] || '-'
    },
    getCurrentHandler(detail) {
      const d = detail || this.detail || null
      if (!d) return '-'
      const currentProcessor = d.currentProcessorUsername != null ? String(d.currentProcessorUsername) : ''
      if (currentProcessor) return currentProcessor
      const status = this.normalizeDisplayStatus(d.status)
      const workerUsername = d.workerUsername != null ? String(d.workerUsername) : ''
      const creatorUsername = d.creatorUsername != null ? String(d.creatorUsername) : ''
      const archiverUsername = d.archiverUsername != null ? String(d.archiverUsername) : ''
      if (status === 'hazard_reported') {
        return creatorUsername || '-'
      }
      if (status === 'archived') {
        return archiverUsername || workerUsername || '-'
      }
      if (status === 'cancelled' || status === 'rejected') {
        return '-'
      }
      return workerUsername || creatorUsername || '-'
    },
    getConstructionWorkerLabel(detail) {
      const d = detail || this.detail || null
      if (!d) return '-'
      const status = this.normalizeDisplayStatus(d.status)
      const stageMatched =
        status === 'relocation_construction' ||
        status === 'completion_review' ||
        status === 'upload_drawing' ||
        status === 'drawing_review' ||
        status === 'archived' ||
        status === 'cancelled' ||
        status === 'rejected'
      if (!stageMatched) return '-'
      const workerName = d.workerName != null ? String(d.workerName) : ''
      const workerUsername = d.workerUsername != null ? String(d.workerUsername) : ''
      return workerName || workerUsername || '-'
    },
    getAuditTrailList() {
      const raw = this.detail && Array.isArray(this.detail.auditTrail) ? this.detail.auditTrail : []
      return raw.slice().sort((a, b) => {
        const ta = a && typeof a.time === 'number' ? a.time : 0
        const tb = b && typeof b.time === 'number' ? b.time : 0
        return ta - tb
      })
    },
    getStepData() {
      const raw = this.detail && this.detail.step && typeof this.detail.step === 'object' ? this.detail.step : {}
      const readBase = (key) => {
        const src = raw && raw[key] && typeof raw[key] === 'object' ? raw[key] : {}
        return {
          username: src.username != null ? String(src.username) : '',
          name: src.name != null ? String(src.name) : '',
          time: typeof src.time === 'number' ? src.time : 0
        }
      }
      const step0 = readBase('step0')
      const step1 = readBase('step1')
      const step2 = readBase('step2')
      const step3 = readBase('step3')
      const step4 = readBase('step4')
      step1.opinion = raw && raw.step1 && raw.step1.opinion != null ? String(raw.step1.opinion) : ''
      step2.opinion = raw && raw.step2 && raw.step2.opinion != null ? String(raw.step2.opinion) : ''
      step3.remark = raw && raw.step3 && raw.step3.remark != null ? String(raw.step3.remark) : ''
      step4.opinion = raw && raw.step4 && raw.step4.opinion != null ? String(raw.step4.opinion) : ''
      return { step0, step1, step2, step3, step4 }
    },
    findTrailRecord(predicate) {
      const trail = this.getAuditTrailList()
      for (let i = trail.length - 1; i >= 0; i--) {
        const row = trail[i]
        if (typeof predicate === 'function' && predicate(row)) return row
      }
      return null
    },
    buildTrailCard(key, title, row, attachments, kind, titleCentered) {
      const fromStatus = row && row.fromStatus != null ? String(row.fromStatus) : ''
      const toStatus = row && row.toStatus != null ? String(row.toStatus) : ''
      const fromText = this.getFlowNodeText(fromStatus)
      const toText = this.getFlowNodeText(toStatus)
      const flowText = fromStatus || toStatus ? `${fromText} → ${toText}` : ''
      const receiverName = row && row.toUserName != null ? String(row.toUserName) : ''
      const receiverUsername = row && row.toUserUsername != null ? String(row.toUserUsername) : ''
      const operatorUsername = row && row.operatorUsername != null ? String(row.operatorUsername) : ''
      return {
        key,
        kind: kind || 'generic',
        title,
        titleCentered: !!titleCentered,
        time: row && typeof row.time === 'number' ? row.time : 0,
        operator: operatorUsername || '-',
        receiver: receiverName || receiverUsername || '',
        flowText,
        opinion: row && row.opinion ? String(row.opinion) : '',
        reviewResult: '',
        archiveName: '',
        remark: row && row.remark ? String(row.remark) : '',
        remarkLabel: '记录内容',
        attachments: Array.isArray(attachments) ? attachments : []
      }
    },
    formatDateTime(ts) {
      const n = typeof ts === 'number' ? ts : 0
      if (!n) return '-'
      const d = new Date(n)
      if (isNaN(d.getTime())) return '-'
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      const hh = String(d.getHours()).padStart(2, '0')
      const mm = String(d.getMinutes()).padStart(2, '0')
      return `${y}-${m}-${day} ${hh}:${mm}`
    },
    formatDateShort(ts) {
      const n = typeof ts === 'number' ? ts : 0
      if (!n) return '-'
      const d = new Date(n)
      if (isNaN(d.getTime())) return '-'
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
    },
    formatAttachmentName(att, idx) {
      const base = att && att.filename ? String(att.filename) : '附件' + (idx + 1)
      const max = 60
      if (base.length <= max) return base
      return base.slice(0, max) + '...'
    },
    buildFinishAttachmentSections(list) {
      const attachments = Array.isArray(list) ? list : []
      const buckets = {
        plan: [],
        construction: [],
        finish: [],
        other: []
      }
      attachments.forEach((att) => {
        const raw = att && att.category != null ? String(att.category).toLowerCase() : ''
        if (raw === 'plan') {
          buckets.plan.push(att)
          return
        }
        if (raw === 'construction' || raw === 'test') {
          buckets.construction.push(att)
          return
        }
        if (raw === 'finish' || raw === 'end') {
          buckets.finish.push(att)
          return
        }
        buckets.other.push(att)
      })
      const sections = [
        { key: 'plan', title: '完工图纸', items: buckets.plan },
        { key: 'construction', title: '施工照片', items: buckets.construction },
        { key: 'finish', title: '完工照片', items: buckets.finish },
        { key: 'other', title: '其他照片', items: buckets.other }
      ]
      return sections.filter((it) => Array.isArray(it.items) && it.items.length)
    },
    isImageName(value) {
      const src = String(value || '').toLowerCase()
      if (!src) return false
      return /\.(png|jpe?g|bmp|gif|webp)(\?.*)?$/.test(src)
    },
    isImageType(value) {
      const mt = String(value || '').toLowerCase()
      if (!mt) return false
      if (mt.indexOf('image/') === 0) return true
      if (mt === 'image') return true
      if (mt === 'jpg' || mt === 'jpeg') return true
      if (mt === 'png' || mt === 'gif') return true
      if (mt === 'bmp' || mt === 'webp') return true
      return false
    },
    isImageAttachment(item) {
      if (!item) return false
      if (item.isImage === true) return true
      if (this.isImageType(item.type)) return true
      if (this.isImageType(item.mimeType)) return true
      if (this.isImageType(item.contentType)) return true
      if (this.isImageType(item.fileType)) return true
      if (this.isImageName(item.filename)) return true
      if (this.isImageName(item.localPath)) return true
      if (this.isImageName(item.cloudPath)) return true
      if (this.isImageName(item.fileID)) return true
      return false
    },
    getAttachmentThumb(item) {
      const fid = item && item.fileID ? String(item.fileID) : ''
      if (fid && this.thumbErrorMap && this.thumbErrorMap[fid]) return ''
      const localPath = this.normalizePreviewUrl(item && item.localPath ? String(item.localPath) : '')
      const cloudPath = this.normalizePreviewUrl(item && item.cloudPath ? String(item.cloudPath) : '')
      const map = this.attachmentImageUrls || {}
      const tempUrl = this.normalizePreviewUrl(fid ? map[fid] || '' : '')
      const fileIdUrl = this.normalizePreviewUrl(fid)
      const url = localPath || cloudPath || tempUrl || fileIdUrl
      if (!url) return ''
      if (this.isImageAttachment(item)) return url
      if (this.isKnownDocAttachment(item)) return ''
      return url
    },
    normalizePreviewUrl(value) {
      const src = String(value || '')
      if (!src) return ''
      const s = src.toLowerCase()
      if (s.indexOf('http://') === 0 || s.indexOf('https://') === 0) return src
      if (s.indexOf('data:image/') === 0) return src
      return ''
    },
    isKnownDocAttachment(item) {
      const name = item && item.filename ? String(item.filename).toLowerCase() : ''
      const extDoc = /\.(pdf|doc|docx|xls|xlsx|csv|zip|rar|7z|txt)(\?.*)?$/.test(name)
      if (extDoc) return true
      const typeList = [
        item && item.type ? String(item.type).toLowerCase() : '',
        item && item.mimeType ? String(item.mimeType).toLowerCase() : '',
        item && item.contentType ? String(item.contentType).toLowerCase() : '',
        item && item.fileType ? String(item.fileType).toLowerCase() : ''
      ]
      return typeList.some((mt) => {
        if (!mt) return false
        if (mt.indexOf('pdf') >= 0) return true
        if (mt.indexOf('word') >= 0) return true
        if (mt.indexOf('excel') >= 0) return true
        if (mt.indexOf('sheet') >= 0) return true
        if (mt.indexOf('csv') >= 0) return true
        if (mt.indexOf('zip') >= 0) return true
        if (mt.indexOf('rar') >= 0) return true
        if (mt.indexOf('7z') >= 0) return true
        if (mt.indexOf('text') >= 0) return true
        return false
      })
    },
    handleThumbError(item) {
      const fid = item && item.fileID ? String(item.fileID) : ''
      if (!fid) return
      this.$set(this.thumbErrorMap, fid, true)
    },
    getAttachmentIconText(item) {
      const name = item && item.filename ? String(item.filename).toLowerCase() : ''
      if (!name) return 'FILE'
      if (name.endsWith('.pdf')) return 'PDF'
      if (name.endsWith('.xls') || name.endsWith('.xlsx') || name.endsWith('.csv')) return 'EXCL'
      if (name.endsWith('.zip') || name.endsWith('.rar') || name.endsWith('.7z')) return 'ZIP'
      if (name.endsWith('.doc') || name.endsWith('.docx')) return 'WORD'
      return 'FILE'
    },
    getAttachmentIconClass(item) {
      const name = item && item.filename ? String(item.filename).toLowerCase() : ''
      if (!name) return 'file'
      if (name.endsWith('.pdf')) return 'pdf'
      if (name.endsWith('.xls') || name.endsWith('.xlsx') || name.endsWith('.csv')) return 'excel'
      if (name.endsWith('.zip') || name.endsWith('.rar') || name.endsWith('.7z')) return 'zip'
      if (name.endsWith('.doc') || name.endsWith('.docx')) return 'word'
      return 'file'
    },
    async prepareAttachmentThumbnails(detail) {
      if (!detail) {
        this.attachmentImageUrls = {}
        return
      }
      const list = []
      const baseAttachments = Array.isArray(detail.attachments) ? detail.attachments : []
      const finishAttachments =
        detail && detail.finishInfo && Array.isArray(detail.finishInfo.attachments)
          ? detail.finishInfo.attachments
          : []
      const registerAttachments =
        detail && Array.isArray(detail.registerAttachments)
          ? detail.registerAttachments
          : []
      const archiveReviewAttachments =
        detail && detail.archiveReviewInfo && Array.isArray(detail.archiveReviewInfo.attachments)
          ? detail.archiveReviewInfo.attachments
          : []
      list.push(...baseAttachments, ...registerAttachments, ...finishAttachments, ...archiveReviewAttachments)
      const ids = []
      list.forEach((att) => {
        const fid = att && att.fileID ? String(att.fileID) : ''
        if (!fid) return
        if (ids.indexOf(fid) >= 0) return
        ids.push(fid)
      })
      if (!ids.length || typeof uniCloud === 'undefined' || !uniCloud || typeof uniCloud.getTempFileURL !== 'function') {
        this.attachmentImageUrls = {}
        return
      }
      try {
        const res = await uniCloud.getTempFileURL({
          fileList: ids
        })
        const map = {}
        const payload = res && res.result ? res.result : res
        const dataList = payload && Array.isArray(payload.fileList) ? payload.fileList : []
        dataList.forEach((it, index) => {
          const fid = it && it.fileID ? String(it.fileID) : ids[index] || ''
          const u1 = it && it.tempFileURL ? String(it.tempFileURL) : ''
          const u2 = it && it.download_url ? String(it.download_url) : ''
          const u3 = it && it.url ? String(it.url) : ''
          const url = this.normalizePreviewUrl(u1) || this.normalizePreviewUrl(u2) || this.normalizePreviewUrl(u3)
          if (fid && url) map[fid] = url
        })
        ids.forEach((fid) => {
          if (!map[fid]) {
            const fileUrl = this.normalizePreviewUrl(fid)
            if (fileUrl) map[fid] = fileUrl
          }
        })
        this.attachmentImageUrls = map
      } catch (e) {
        this.attachmentImageUrls = {}
      }
    },
    async getAttachmentTempUrlByFileId(fileId) {
      if (!fileId) return ''
      if (typeof uniCloud === 'undefined' || !uniCloud || typeof uniCloud.getTempFileURL !== 'function') return ''
      try {
        const res = await uniCloud.getTempFileURL({ fileList: [fileId] })
        const payload = res && res.result ? res.result : res
        const dataList = payload && Array.isArray(payload.fileList) ? payload.fileList : []
        const first = dataList && dataList.length ? dataList[0] : null
        const u1 = first && first.tempFileURL ? String(first.tempFileURL) : ''
        const u2 = first && first.download_url ? String(first.download_url) : ''
        const u3 = first && first.url ? String(first.url) : ''
        return this.normalizePreviewUrl(u1) || this.normalizePreviewUrl(u2) || this.normalizePreviewUrl(u3)
      } catch (e) {
        return ''
      }
    },
    async resolveAttachmentDownloadUrl(att) {
      const localPath = this.normalizePreviewUrl(att && att.localPath ? String(att.localPath) : '')
      if (localPath) return localPath
      const cloudPath = this.normalizePreviewUrl(att && att.cloudPath ? String(att.cloudPath) : '')
      if (cloudPath) return cloudPath
      const fid = att && att.fileID ? String(att.fileID) : ''
      const map = this.attachmentImageUrls || {}
      const tempUrl = this.normalizePreviewUrl(fid ? map[fid] || '' : '')
      if (tempUrl) return tempUrl
      const directIdUrl = this.normalizePreviewUrl(fid)
      if (directIdUrl) return directIdUrl
      const fetchedUrl = await this.getAttachmentTempUrlByFileId(fid)
      if (fetchedUrl) return fetchedUrl
      return ''
    },
    handleAttachmentPreview(att, sourceList, idx) {
      if (!att) return
      const currentUrl = this.getAttachmentThumb(att)
      if (!currentUrl) {
        this.handleAttachmentDownload(att)
        return
      }
      const list = Array.isArray(sourceList) ? sourceList : []
      const urls = list
        .filter((item) => this.getAttachmentThumb(item))
        .map((item) => this.getAttachmentThumb(item))
      const finalUrls = urls.length ? urls : [currentUrl]
      if (typeof uni !== 'undefined' && uni && typeof uni.previewImage === 'function') {
        uni.previewImage({
          current: currentUrl,
          urls: finalUrls
        })
      }
    },
    async handleAttachmentDownload(att) {
      if (!att) return
      const fileId = att && att.fileID ? String(att.fileID) : ''
      const filename = att && att.filename ? String(att.filename) : '附件'
      const url = await this.resolveAttachmentDownloadUrl(att)
      if (!url) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({ title: '获取文件地址失败', icon: 'none' })
        }
        return
      }
      try {
        if (typeof window !== 'undefined' && window && typeof window.open === 'function') {
          window.open(url, '_blank')
          return
        }
      } catch (e) {}
      if (
        typeof uni !== 'undefined' &&
        uni &&
        typeof uni.downloadFile === 'function' &&
        typeof uni.openDocument === 'function'
      ) {
        if (typeof uni.showToast === 'function') {
          uni.showToast({ title: '正在下载附件...', icon: 'none' })
        }
        await new Promise((resolve) => {
          uni.downloadFile({
            url,
            success: (dlRes) => {
              if (dlRes && dlRes.statusCode === 200 && dlRes.tempFilePath) {
                uni.openDocument({
                  filePath: dlRes.tempFilePath,
                  showMenu: true,
                  fileType: this.getOpenDocType(filename),
                  fail: () => {
                    if (typeof uni.showToast === 'function') {
                      uni.showToast({ title: '打开附件失败', icon: 'none' })
                    }
                  },
                  complete: () => resolve(true)
                })
                return
              }
              if (typeof uni.showToast === 'function') {
                uni.showToast({ title: '下载失败', icon: 'none' })
              }
              resolve(false)
            },
            fail: () => {
              if (typeof uni.showToast === 'function') {
                uni.showToast({ title: '下载失败', icon: 'none' })
              }
              resolve(false)
            }
          })
        })
        return
      }
      if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
        uni.showToast({ title: fileId ? '当前端暂不支持下载，请在H5或APP端使用' : '附件不可下载', icon: 'none' })
      }
    },
    getOpenDocType(filename) {
      const name = String(filename || '').toLowerCase()
      if (name.endsWith('.pdf')) return 'pdf'
      if (name.endsWith('.doc') || name.endsWith('.docx')) return 'doc'
      if (name.endsWith('.xls') || name.endsWith('.xlsx') || name.endsWith('.csv')) return 'xls'
      if (name.endsWith('.ppt') || name.endsWith('.pptx')) return 'ppt'
      return ''
    },
    goAudit() {
      if (!this.id) return
      if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
        uni.navigateTo({
          url: '/pages/project/relocation/audit?id=' + encodeURIComponent(this.id)
        })
      }
    },
    goRegister() {
      if (!this.id) return
      if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
        uni.navigateTo({
          url: '/pages/project/relocation/audit?id=' + encodeURIComponent(this.id) + '&mode=register'
        })
      }
    },
    goFinishPage() {
      if (!this.id) return
      if (!this.canSubmitFinishInfo) return
      if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
        uni.navigateTo({
          url: '/pages/project/relocation/finish?id=' + encodeURIComponent(this.id)
        })
      }
    },
    goArchiveReviewPage() {
      if (!this.id) return
      if (!this.canArchiveReview) return
      if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
        uni.navigateTo({
          url: '/pages/project/relocation/archive-review?id=' + encodeURIComponent(this.id)
        })
      }
    },
    goUploadDrawingPage() {
      if (!this.id) return
      if (!this.canUploadDrawing) return
      if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
        uni.navigateTo({
          url: '/pages/project/relocation/upload-drawing?id=' + encodeURIComponent(this.id)
        })
      }
    },
    goDrawingReviewPage() {
      if (!this.id) return
      if (!this.canDrawingReview) return
      if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
        uni.navigateTo({
          url: '/pages/project/relocation/drawing-review?id=' + encodeURIComponent(this.id)
        })
      }
    },
    async handleAdvancedAction() {
      if (!this.canAdvancedOperate || this.advancedSubmitting) return
      const idx = await this.pickActionSheetIndex([
        '回退到任一阶段',
        '编辑隐患工单概况',
        '编辑隐患附件',
        '编辑施工记录'
      ])
      if (idx < 0) return
      if (idx === 0) {
        await this.handleAdvancedRollback()
        return
      }
      if (idx === 1) {
        await this.handleAdvancedEditMeta()
        return
      }
      if (idx === 2) {
        await this.handleAdvancedEditHazardAttachments()
        return
      }
      if (idx === 3) {
        await this.handleAdvancedEditFinishRecord()
      }
    },
    async handleAdvancedRollback() {
      if (!this.detail) return
      const options = [
        { key: 'hazard_reported', label: '隐患上报' },
        { key: 'internal_review', label: '内部审核' },
        { key: 'unicom_approval', label: '联通审批' },
        { key: 'relocation_construction', label: '迁改施工' },
        { key: 'completion_review', label: '完工审核' },
        { key: 'upload_drawing', label: '上传图纸' },
        { key: 'drawing_review', label: '图纸审核' },
        { key: 'archived', label: '已归档' },
        { key: 'cancelled', label: '已取消' }
      ]
      const idx = await this.pickActionSheetIndex(options.map((it) => it.label))
      if (idx < 0) return
      const target = options[idx] || null
      if (!target || !target.key) return
      const ok = await this.confirmDialog('高级操作', '确定将工单回退到“' + target.label + '”吗？')
      if (!ok) return
      await this.callAdvancedOperate(
        {
          targetStatus: target.key
        },
        '已回退到' + target.label
      )
    },
    async handleAdvancedEditMeta() {
      if (!this.detail) return
      const currentMeta = this.relocationMeta || {}
      const businessImpact = await this.promptTextInput('编辑隐患工单概况', '涉及业务', currentMeta.businessImpact || '')
      if (businessImpact == null) return
      const relocationReason = await this.promptTextInput('编辑隐患工单概况', '隐患原因', currentMeta.relocationReason || '')
      if (relocationReason == null) return
      const mainWorkload = await this.promptTextInput('编辑隐患工单概况', '主要工程量', currentMeta.mainWorkload || '')
      if (mainWorkload == null) return
      await this.callAdvancedOperate(
        {
          relocationMeta: {
            businessImpact,
            relocationReason,
            mainWorkload
          }
        },
        '隐患工单概况已更新'
      )
    },
    async handleAdvancedEditHazardAttachments() {
      const list = await this.editAttachmentList(this.attachments)
      if (!list) return
      await this.callAdvancedOperate(
        {
          hazardAttachments: list
        },
        '隐患附件已更新'
      )
    },
    async handleAdvancedEditFinishRecord() {
      const finishInfo = this.detail && this.detail.finishInfo && typeof this.detail.finishInfo === 'object'
        ? this.detail.finishInfo
        : {}
      const remarkRaw = finishInfo && finishInfo.remark != null ? String(finishInfo.remark) : ''
      const remark = await this.promptTextInput('编辑施工记录', '施工说明', remarkRaw)
      if (remark == null) return
      const baseAttachments = Array.isArray(finishInfo && finishInfo.attachments) ? finishInfo.attachments : []
      const attachments = await this.editAttachmentList(baseAttachments)
      if (!attachments) return
      await this.callAdvancedOperate(
        {
          finishRemark: remark,
          finishAttachments: attachments
        },
        '施工记录已更新'
      )
    },
    normalizeEditAttachments(list) {
      const arr = Array.isArray(list) ? list : []
      return arr
        .map((it) => {
          const fid = it && it.fileID != null ? String(it.fileID) : ''
          if (!fid) return null
          const filename = it && it.filename != null ? String(it.filename) : ''
          const cloudPath = it && it.cloudPath != null ? String(it.cloudPath) : ''
          const localPath = it && it.localPath != null ? String(it.localPath) : ''
          const type = it && it.type != null ? String(it.type) : ''
          const size = Number(it && it.size ? it.size : 0)
          return {
            fileID: fid,
            filename: filename || this.getNameFromPath(localPath) || '附件',
            cloudPath,
            localPath,
            type,
            size: isNaN(size) ? 0 : size
          }
        })
        .filter((it) => !!it)
        .slice(0, 32)
    },
    dedupeAttachmentsByFileId(list) {
      const arr = Array.isArray(list) ? list : []
      const map = {}
      const out = []
      arr.forEach((it) => {
        const fid = it && it.fileID != null ? String(it.fileID) : ''
        if (!fid || map[fid]) return
        map[fid] = true
        out.push(it)
      })
      return out.slice(0, 32)
    },
    getNameFromPath(path) {
      const p = String(path || '')
      if (!p) return ''
      const seg = p.split(/[\\/]/)
      return seg.length ? String(seg[seg.length - 1] || '') : ''
    },
    async editAttachmentList(initialList) {
      let list = this.normalizeEditAttachments(initialList)
      while (true) {
        const idx = await this.pickActionSheetIndex([
          '上传附件',
          '删除附件',
          '清空附件',
          '保存'
        ])
        if (idx < 0) return null
        if (idx === 0) {
          const uploaded = await this.pickAndUploadAttachments()
          if (uploaded && uploaded.length) {
            list = this.dedupeAttachmentsByFileId(list.concat(uploaded))
            if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
              uni.showToast({ title: '已添加' + uploaded.length + '个附件', icon: 'none' })
            }
          }
          continue
        }
        if (idx === 1) {
          if (!list.length) {
            if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
              uni.showToast({ title: '当前没有附件', icon: 'none' })
            }
            continue
          }
          const removeIdx = await this.pickActionSheetIndex(
            list.map((it, i) => {
              const name = it && it.filename ? String(it.filename) : '附件' + (i + 1)
              return (i + 1) + '.' + name
            })
          )
          if (removeIdx >= 0 && removeIdx < list.length) {
            const next = list.slice(0)
            next.splice(removeIdx, 1)
            list = next
          }
          continue
        }
        if (idx === 2) {
          list = []
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({ title: '附件已清空', icon: 'none' })
          }
          continue
        }
        if (idx === 3) {
          return this.normalizeEditAttachments(list).map((it) => ({
            fileID: it.fileID,
            filename: it.filename,
            cloudPath: it.cloudPath,
            size: Number(it.size || 0)
          }))
        }
      }
    },
    async pickAndUploadAttachments() {
      const choice = await this.pickActionSheetIndex(['上传图片', '上传文件'])
      if (choice < 0) return []
      const files = await this.pickLocalFiles(choice === 0 ? 'image' : 'file')
      if (!files.length) return []
      return await this.uploadPickedFiles(files)
    },
    pickLocalFiles(mode) {
      return new Promise((resolve) => {
        const safeResolve = (list) => resolve(Array.isArray(list) ? list : [])
        const chooseFromFile = () => {
          if (typeof uni === 'undefined' || !uni || typeof uni.chooseFile !== 'function') return false
          uni.chooseFile({
            count: 9,
            type: 'all',
            success: (res) => safeResolve(res && Array.isArray(res.tempFiles) ? res.tempFiles : []),
            fail: () => safeResolve([])
          })
          return true
        }
        const chooseFromMessageFile = () => {
          if (typeof uni === 'undefined' || !uni || typeof uni.chooseMessageFile !== 'function') return false
          uni.chooseMessageFile({
            count: 9,
            type: 'file',
            success: (res) => safeResolve(res && Array.isArray(res.tempFiles) ? res.tempFiles : []),
            fail: () => safeResolve([])
          })
          return true
        }
        const chooseFromImage = () => {
          if (typeof uni === 'undefined' || !uni || typeof uni.chooseImage !== 'function') return false
          uni.chooseImage({
            count: 9,
            sizeType: ['compressed'],
            sourceType: ['camera', 'album'],
            success: (res) => {
              const paths = res && Array.isArray(res.tempFilePaths) ? res.tempFilePaths : []
              const tempFiles = res && Array.isArray(res.tempFiles) ? res.tempFiles : []
              const out = paths.map((p, i) => {
                const path = String(p || '')
                const tf = tempFiles[i] || {}
                return {
                  name: this.getNameFromPath(path) || `图片${i + 1}.jpg`,
                  path,
                  tempFilePath: path,
                  type: 'image/*',
                  size: Number(tf && tf.size ? tf.size : 0)
                }
              })
              safeResolve(out)
            },
            fail: () => safeResolve([])
          })
          return true
        }
        if (mode === 'image') {
          if (!chooseFromImage()) safeResolve([])
          return
        }
        if (!chooseFromFile() && !chooseFromMessageFile() && !chooseFromImage()) {
          safeResolve([])
        }
      })
    },
    async uploadPickedFiles(files) {
      const picked = Array.isArray(files) ? files : []
      if (!picked.length) return []
      if (typeof uniCloud === 'undefined' || !uniCloud || typeof uniCloud.uploadFile !== 'function') {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({ title: '当前环境不支持上传', icon: 'none' })
        }
        return []
      }
      const uploaded = []
      for (let i = 0; i < picked.length && uploaded.length < 32; i++) {
        const raw = picked[i] || {}
        const filePath = raw.path != null ? String(raw.path) : (raw.tempFilePath != null ? String(raw.tempFilePath) : '')
        const filenameRaw = raw.name != null ? String(raw.name) : this.getNameFromPath(filePath)
        const filename = filenameRaw || ('附件' + (i + 1))
        if (!filePath) continue
        try {
          const ext = filename.indexOf('.') >= 0 ? filename.slice(filename.lastIndexOf('.')) : ''
          const cloudPath = `relocation/advanced/${Date.now()}_${Math.random().toString(36).slice(2)}${ext}`
          const upRes = await uniCloud.uploadFile({
            cloudPath,
            filePath
          })
          const fid = upRes && upRes.fileID ? String(upRes.fileID) : ''
          if (!fid) continue
          uploaded.push({
            fileID: fid,
            filename,
            cloudPath,
            localPath: filePath,
            size: Number(raw && raw.size ? raw.size : 0),
            type: raw && raw.type != null ? String(raw.type) : ''
          })
        } catch (e) {}
      }
      return uploaded
    },
    pickActionSheetIndex(itemList) {
      const list = Array.isArray(itemList) ? itemList.filter((it) => !!String(it || '').trim()) : []
      if (!list.length || typeof uni === 'undefined' || !uni || typeof uni.showActionSheet !== 'function') {
        return Promise.resolve(-1)
      }
      return new Promise((resolve) => {
        uni.showActionSheet({
          itemList: list,
          success: (res) => resolve(typeof res.tapIndex === 'number' ? res.tapIndex : -1),
          fail: () => resolve(-1)
        })
      })
    },
    confirmDialog(title, content) {
      if (typeof uni === 'undefined' || !uni || typeof uni.showModal !== 'function') {
        return Promise.resolve(false)
      }
      return new Promise((resolve) => {
        uni.showModal({
          title,
          content,
          success: (res) => resolve(!!(res && res.confirm)),
          fail: () => resolve(false)
        })
      })
    },
    promptTextInput(title, placeholder, initialValue) {
      if (typeof uni === 'undefined' || !uni || typeof uni.showModal !== 'function') {
        return Promise.resolve(null)
      }
      return new Promise((resolve) => {
        uni.showModal({
          title,
          editable: true,
          placeholderText: placeholder || '',
          content: initialValue != null ? String(initialValue) : '',
          success: (res) => {
            if (!res || !res.confirm) {
              resolve(null)
              return
            }
            resolve(res.content != null ? String(res.content).trim() : '')
          },
          fail: () => resolve(null)
        })
      })
    },
    async callAdvancedOperate(payload, successTitle) {
      if (!this.id || !this.currentUsername) return
      this.advancedSubmitting = true
      try {
        const res = await uniCloud.callFunction({
          name: 'relocation-work-order',
          data: {
            action: 'advancedOperate',
            data: Object.assign(
              {
                id: this.id,
                operatorUsername: this.currentUsername
              },
              payload || {}
            )
          }
        })
        const rr = res && res.result ? res.result : null
        if (!rr || rr.code !== 200) {
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: rr && rr.message ? String(rr.message) : '操作失败',
              icon: 'none'
            })
          }
          return
        }
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({ title: successTitle || '操作成功', icon: 'success' })
        }
        await this.loadDetail()
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({ title: '操作失败', icon: 'none' })
        }
      } finally {
        this.advancedSubmitting = false
      }
    },
    handleBack() {
      if (typeof uni !== 'undefined' && uni) {
        const targetUrl = '/pages/project/relocation/index'
        if (typeof uni.reLaunch === 'function') {
          uni.reLaunch({ url: targetUrl })
        } else if (typeof uni.redirectTo === 'function') {
          uni.redirectTo({ url: targetUrl })
        } else if (typeof uni.navigateTo === 'function') {
          uni.navigateTo({ url: targetUrl })
        }
      }
    }
  }
}
</script>

<style>
text {
  user-select: text;
  -webkit-user-select: text;
}
.container {
  background-color: #ffffff;
  padding: 0 20px 20px;
  min-height: 100vh;
  box-sizing: border-box;
}
/* #ifdef H5 */
.container {
  width: 100%;
  max-width: 100%;
  margin: 0 auto;
}
@media screen and (min-width: 768px) {
  .container {
    width: 85vw;
    max-width: 85vw;
  }
}
@media screen and (min-width: 1200px) {
  .container {
    width: 70vw;
    max-width: 70vw;
  }
}
/* #endif */
.system-header {
  background-color: #f8f9fa;
  padding: 12px 0 16px;
  border-bottom: 1px solid #e9ecef;
}
.title-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.title-main {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.title-side {
  width: 96px;
  min-height: 32px;
}
.title-side.right {
  display: flex;
  justify-content: flex-end;
}
.advanced-btn {
  width: 40px;
  height: 18px;
  line-height: 13px;
  min-height: 0;
  padding: 1px;
  border-radius: 5px;
  border: 1px solid #ff0000 !important;
  color: #ffffff !important;
  background: #ff0000 !important;
  background-color: #ff0000 !important;
  font-size: 8px;
}
.advanced-btn-text {
  font-size: 8px;
  line-height: 1.2;
  color: #ffffff !important;
}
.advanced-btn::after {
  border: 0;
}
.system-title {
  font-size: 24px;
  font-weight: 700;
  color: #2c3e50;
}
.title-underline {
  width: 150px;
  height: 4px;
  background: linear-gradient(90deg, #4e73df, #00b4d8);
  border-radius: 2px;
  margin-top: 4px;
}
.content {
  padding: 16px 0 88px;
}
.loading-text,
.empty-text {
  text-align: center;
  color: #6c757d;
  padding: 24px 0;
}
.card {
  background: #ffffff;
  border: 1px solid #e9ecef;
  border-radius: 10px;
  padding: 8px;
  margin-bottom: 5px;
}
.section-title {
  font-size: 16px;
  font-weight: 700;
  color: #06080b;
  margin-bottom: 8px;
}
.title-center {
  display: block;
  width: 100%;
  text-align: center;
}
.hazard-title {
  display: block;
  width: 100%;
  text-align: center;
}
.info-row {
  display: flex;
  gap: 10px;
  margin-bottom: 2px;
}
.info-row.single {
  display: block;
}
.info-col.half {
  width: 50%;
}
.info-text {
  font-size: 12px;
  color: #495057;
  line-height: 1.6;
}
.order-flow {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed #e0e0e0;
  display: flex;
  flex-direction: row;
  justify-content: space-between;
}

.order-flow-step {
  flex: 1;
  padding: 0 2px;
  display: flex;
  flex-direction: row;
  align-items: center;
}

.order-flow-pill {
  border-radius: 12px;
  padding: 4px 2px;
  text-align: center;
  flex: 1;
}

.order-flow-pill-text {
  font-size: 10px;
}

.order-flow-step-done {
  background-color: #a0c2ff;
  color: #ffffff;
}

.order-flow-step-current {
  background-color: #4f8dff;
  color: #ffffff;
  font-weight: 700;
}

.order-flow-step-todo {
  background-color: #f1f1f1;
  color: #999999;
}

.order-flow-arrow {
  width: 14px;
  text-align: center;
}

.order-flow-arrow-text {
  font-size: 12px;
  color: #cccccc;
}

.order-flow-current {
  margin-top: 4px;
  text-align: center;
}

.order-flow-current-text {
  font-size: 11px;
  color: #ff5500;
  font-weight: 700;
}
.special-status {
  margin-top: 8px;
  font-size: 12px;
  color: #e67e22;
}
.cancelled-stamp-wrap {
  margin-top: 10px;
  display: flex;
  justify-content: center;
}
.cancelled-stamp-text {
  padding: 8px 26px;
  border: 3px solid #e74c3c;
  color: #e74c3c;
  border-radius: 22px;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 4px;
  transform: rotate(-14deg);
}

.hazard-card {
  padding: 10px;
}
.operation-record-card {
  padding: 10px;
}
.hazard-subtitle {
  margin-top: 10px;
  font-size: 13px;
  padding-left: 10px;
}
.attachment-group {
  margin-top: 4px;
}
.attachment-group-title {
  margin-top: 8px;
}
.attachment-empty {
  padding: 12px 0 4px;
}

.hazard-item {
  padding: 4px 10px;
  border-radius: 8px;
  border: 1px solid #eef2f7;
  background-color: #fafcff;
  margin-bottom: 6px;
}

.hazard-item:last-child {
  margin-bottom: 0;
}

.hazard-label {
  font-size: 13px;
  color: #21242a;
  display: block;
  font-weight: 700;
  margin-bottom: 2px;
}

.hazard-value {
  font-size: 12px;
  color: #2c3e50;
  line-height: 1.5;
}

.attachment-grid {
  display: flex;
  flex-wrap: wrap;
  margin: 0 -4px;
}

.attachment-item {
  width: 25%;
  padding: 8px 4px;
  box-sizing: border-box;
  align-items: center;
  justify-content: center;
}

.attach-thumb-wrapper {
  width: 100%;
  padding-top: 75%;
  height: 0;
  border-radius: 4px;
  overflow: hidden;
  margin: 0 0 4px;
  position: relative;
}

.attach-thumb {
  width: 100%;
  height: 100%;
  display: block;
  position: absolute;
  top: 0;
  left: 0;
}

/* #ifdef H5 */
.attach-thumb-wrapper {
  width: 100px;
  height: 100px;
  padding-top: 0;
}
/* #endif */

.attach-icon {
  width: 100%;
  padding-top: 75%;
  height: 0;
  border-radius: 4px;
  border: 1px solid #4a90e2;
  background-color: #f0f6ff;
  color: #4a90e2;
  margin: 0 0 4px;
  position: relative;
}
/* #ifdef H5 */
.attach-icon {
  width: 100px;
  height: 100px;
  padding-top: 0;
}
/* #endif */

.attach-icon-text {
  font-size: 10px;
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}
.attach-download-badge {
  position: absolute;
  bottom: -2px;
  right: -2px;
  width: 16px;
  height: 16px;
  border-radius: 8px;
  background-color: rgba(74, 144, 226, 0.95);
  display: flex;
  align-items: center;
  justify-content: center;
}
.attach-download-icon {
  font-size: 12px;
  color: #ffffff;
  line-height: 16px;
}

.attach-icon.pdf {
  border-color: #e74c3c;
  background-color: #fdeceb;
  color: #e74c3c;
}

.attach-icon.excel {
  border-color: #27ae60;
  background-color: #e7f7ee;
  color: #27ae60;
}

.attach-icon.zip {
  border-color: #e67e22;
  background-color: #fdf0e4;
  color: #e67e22;
}

.attach-icon.word {
  border-color: #2980b9;
  background-color: #e7f1fb;
  color: #2980b9;
}

.attach-icon.file {
  border-color: #999999;
  background-color: #f5f5f5;
  color: #666666;
}

.attachment-name {
  font-size: 12px;
  color: #333;
  text-align: center;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  word-break: break-all;
}
.bottom-actions {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  background: #fff;
  border-top: 1px solid #e9ecef;
  padding: 10px 20px;
  display: flex;
  gap: 10px;
}
.btn {
  flex: 1;
  border-radius: 8px;
  font-size: 15px;
}
.btn.cancel {
  background: #f1f3f5;
  color: #495057;
}
.btn.submit {
  background: #2f80ed;
  color: #fff;
}
</style>
