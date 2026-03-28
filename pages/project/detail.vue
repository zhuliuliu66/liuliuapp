<template>
  <view class="container">
    <view class="system-header">
      <view class="header-inner">
        <view class="title-container">
          <text class="system-title">工单详情</text>
          <view class="title-underline"></view>
        </view>
        <view class="header-actions">
          <!-- #ifdef MP-WEIXIN -->
          <button class="header-icon-btn" open-type="share">
            分享
          </button>
          <!-- #endif -->
          <!-- #ifdef APP-PLUS -->
          <button class="header-icon-btn" @click="handleAppShareWorkOrder">
            分享
          </button>
          <!-- #endif -->
        </view>
      </view>
    </view>

    <view class="content">
      <view v-if="loading" class="loading-text">正在加载...</view>
      <view v-else-if="!detail">
        <text class="empty-text">未找到工单数据</text>
      </view>
      <view v-else>
        <view class="section card basic-card">
          <text class="section-title basic-title">基本信息</text>
          <view
            v-if="detail.timeout || detail.willTimeoutSoon"
            class="order-stamp-basic-wrapper"
          >
            <view
              class="order-stamp"
              :class="detail.timeout ? 'order-stamp-timeout' : 'order-stamp-warning'"
            >
              <text class="order-stamp-text">
                {{ detail.timeout ? '已超时' : '即将超时' }}
              </text>
            </view>
          </view>
          <view class="info-row single-row">
            <text class="info-text">
              工程名称：{{ detail.projectName || '-' }}
            </text>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                工程类别：{{ detail.projectType || '-' }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                施工区域：{{ detail.workArea || '-' }}
              </text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                施工人员：{{ detail.workerName || '-' }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                调试人员：{{ detail.debuggername || '-' }}
              </text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                施工时间：{{ formatDate(detail.workTime) }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                调试时间：{{ formatDate(detail.testTime) }}
              </text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                工单状态：
                <text class="status-tag" :class="getStatusClass(detail.status)">
                  {{ getStatusText(detail.status) }}
                </text>
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                调试状态：
                <text
                  class="status-tag"
                  :class="[getDebugStatusClass(detail.debugStatus), canJumpDebugDetail() ? 'status-tag-link' : '']"
                  @click="onClickDebugStatus"
                >
                  {{ getDebugStatusText(detail.debugStatus) }}
                </text>
              </text>
            </view>
          </view>
          <view class="info-row single-row">
            <text class="info-text">
              当前处理人：{{ getCurrentHandler(detail) }}
            </text>
          </view>
          <view
            v-if="isPausedOrCancelledStatus()"
            class="order-stamp-wrapper"
          >
            <view
              :class="[
                'order-stamp',
                detail.status === 'paused' ? 'order-stamp-paused' : 'order-stamp-cancelled'
              ]"
            >
              <text class="order-stamp-text">
                {{ detail.status === 'paused' ? '已暂停' : '已取消' }}
              </text>
            </view>
          </view>
          <view v-else-if="!detail.skipWork" class="order-flow">
            <view
              v-for="(step, idx) in orderFlowSteps"
              :key="step.key"
              class="order-flow-step"
            >
              <view
                class="order-flow-pill"
                :class="getOrderFlowStepClass(idx)"
              >
                <text class="order-flow-pill-text">
                  {{ step.label }}
                </text>
              </view>
              <view
                v-if="idx < orderFlowSteps.length - 1"
                class="order-flow-arrow"
              >
                <text class="order-flow-arrow-text">→</text>
              </view>
            </view>
          </view>
          <view
            v-if="!isPausedOrCancelledStatus() && !detail.skipWork"
            class="order-flow-current"
          >
            <text class="order-flow-current-text">
              当前阶段：{{ currentOrderFlowLabel }}
            </text>
          </view>
        </view>

        <view
          v-for="(request, requestIndex) in pauseRequestRecords"
          :key="getPauseRequestRecordKey(request, requestIndex)"
          class="section card pause-request-card"
        >
          <text class="section-title">暂停/取消申请记录</text>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                申请类型：{{ getPauseRequestTypeText(request.type) }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                当前状态：
                <text
                  class="status-tag"
                  :class="getPauseRequestStatusClass(request.status)"
                >
                  {{ getPauseRequestStatusText(request.status) }}
                </text>
              </text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                申请人：{{ request.applicantName || request.applicantUsername || '-' }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                申请时间：{{ formatDateTime(request.createTime) }}
              </text>
            </view>
          </view>
          <view
            class="info-row"
            v-if="request.decisionTime"
          >
            <view class="info-col half">
              <text class="info-text">
                审批人：{{ request.approvedBy || detail.creator || detail.creatorUsername || '-' }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                审批时间：{{ formatDateTime(request.decisionTime) }}
              </text>
            </view>
          </view>
          <view
            class="info-row"
            v-if="request.resumeTime"
          >
            <view class="info-col half">
              <text class="info-text">
                恢复时间：{{ formatDateTimeFull(request.resumeTime) }}
              </text>
            </view>
            <view class="info-col half"></view>
          </view>
          <view class="info-row single-row">
            <text class="info-text">
              申请原因：{{ request.reason || '-' }}
            </text>
          </view>
        </view>

        <view class="section card">
          <text class="section-title content-title">工程内容及附件</text>
          <view class="attachment-block">
            <view class="attachment-split">
              <view class="attachment-panel">
                <text class="attachment-label">设计附件：</text>
                <view
                  v-if="detail.attachments && detail.attachments.length"
                  class="attachment-grid attachment-grid-design-2"
                >
                  <view
                    v-for="(att, idx) in detail.attachments"
                    :key="att.fileID || idx"
                    class="attachment-item"
                  >
                    <view
                      v-if="getAttachmentThumb(att)"
                      class="attach-thumb-wrapper"
                    >
                      <image
                        class="attach-thumb"
                        :src="getAttachmentThumb(att)"
                        mode="aspectFill"
                        @click="handleThumbClick(att, idx, 'content')"
                        @longpress="handleThumbLongPress(att)"
                      />
                      <view
                        class="attach-download-badge"
                        @click.stop="handleDownloadAttachment(att)"
                      >
                        <text class="attach-download-icon">↓</text>
                      </view>
                    </view>
                    <view
                      v-else
                      :class="['attach-icon', getAttachmentIconClass(att)]"
                    >
                      <text class="attach-icon-text">{{ getAttachmentIconText(att) }}</text>
                      <view
                        class="attach-download-badge"
                        @click.stop="handleDownloadAttachment(att)"
                      >
                        <text class="attach-download-icon">↓</text>
                      </view>
                    </view>
                    <text
                      v-if="!isImageAttachment(att)"
                      class="attachment-name"
                    >
                      {{ formatAttachmentName(att, idx) }}
                    </text>
                  </view>
                </view>
                <view v-else>
                  <text class="empty-text">暂无附件</text>
                </view>
              </view>
              <view class="attachment-panel">
                <text class="attachment-label">完工图纸：</text>
                <view
                  v-if="getFinishAttachmentsByCategory('plan').length"
                  class="attachment-grid attachment-grid-plan-3"
                >
                  <view
                    v-for="(att, idx) in getFinishAttachmentsByCategory('plan')"
                    :key="att.fileID || idx"
                    class="attachment-item"
                  >
                    <view
                      v-if="getAttachmentThumb(att)"
                      class="attach-thumb-wrapper"
                    >
                      <image
                        class="attach-thumb"
                        :src="getAttachmentThumb(att)"
                        mode="aspectFill"
                        @click="handleThumbClick(att, idx, 'finish')"
                        @longpress="handleThumbLongPress(att)"
                      />
                      <view
                        class="attach-download-badge"
                        @click.stop="handleDownloadAttachment(att)"
                      >
                        <text class="attach-download-icon">↓</text>
                      </view>
                    </view>
                    <view
                      v-else
                      :class="['attach-icon', getAttachmentIconClass(att)]"
                    >
                      <text class="attach-icon-text">{{ getAttachmentIconText(att) }}</text>
                      <view
                        class="attach-download-badge"
                        @click.stop="handleDownloadAttachment(att)"
                      >
                        <text class="attach-download-icon">↓</text>
                      </view>
                    </view>
                    <text
                      v-if="!isImageAttachment(att)"
                      class="attachment-name"
                    >
                      {{ formatAttachmentName(att, idx) }}
                    </text>
                  </view>
                </view>
                <view v-else>
                  <text class="empty-text">暂无完工图纸</text>
                </view>
              </view>
            </view>
          </view>
        </view>

        <view
          v-if="isResumedPausedRequest()"
          class="section card event-record-card"
        >
          <text class="section-title">暂停工单事件记录</text>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                申请类型：{{ getPauseRequestTypeText(resumedPausedRequest.type) }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                申请原因：{{ resumedPausedRequest.reason || '-' }}
              </text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                申请人：{{ resumedPausedRequest.applicantName || resumedPausedRequest.applicantUsername || '-' }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                申请时间：{{ formatDateTime(resumedPausedRequest.createTime) }}
              </text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                审批时间：{{ formatDateTime(resumedPausedRequest.decisionTime) }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                恢复时间：{{ formatDateTimeFull(resumedPausedRequest.resumeTime) }}
              </text>
            </view>
          </view>
        </view>
        <view
          v-if="isResumedCancelledRequest()"
          class="section card event-record-card"
        >
          <text class="section-title">取消工单事件记录</text>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                申请类型：{{ getPauseRequestTypeText(resumedCancelledRequest.type) }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                申请原因：{{ resumedCancelledRequest.reason || '-' }}
              </text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                申请人：{{ resumedCancelledRequest.applicantName || resumedCancelledRequest.applicantUsername || '-' }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                申请时间：{{ formatDateTime(resumedCancelledRequest.createTime) }}
              </text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                审批时间：{{ formatDateTime(resumedCancelledRequest.decisionTime) }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                恢复时间：{{ formatDateTimeFull(resumedCancelledRequest.resumeTime) }}
              </text>
            </view>
          </view>
        </view>

        <view v-if="!detail.skipWork && detail.startInfo" class="section card">
          <text class="section-title">开工信息</text>
          <view v-if="detail.startInfo">
            <view class="info-row">
              <view class="info-col half">
                <text class="info-text">
                  开工时间：{{ formatDateTime(detail.startInfo.time) }}
                </text>
              </view>
              <view class="info-col half">
                <text class="info-text">
                  操作人：{{ detail.startInfo.operatorUsername || '-' }}
                </text>
              </view>
            </view>
            <view class="info-row single-row">
              <text class="info-text">
                开工说明：{{ detail.startInfo.remark || '-' }}
              </text>
            </view>
            <view class="attachment-block">
              <text class="attachment-label">开工附件：</text>
              <view
                v-if="detail.startInfo.attachments && detail.startInfo.attachments.length"
                class="attachment-grid"
              >
                <view
                  v-for="(att, idx) in detail.startInfo.attachments"
                  :key="att.fileID || idx"
                  class="attachment-item"
                >
                  <view
                    v-if="getAttachmentThumb(att)"
                    class="attach-thumb-wrapper"
                  >
                    <image
                      class="attach-thumb"
                      :src="getAttachmentThumb(att)"
                      mode="aspectFill"
                      @click="handleThumbClick(att, idx, 'start')"
                      @longpress="handleThumbLongPress(att)"
                    />
                    <view
                      class="attach-download-badge"
                      @click.stop="handleDownloadAttachment(att)"
                    >
                      <text class="attach-download-icon">↓</text>
                    </view>
                  </view>
                  <view v-else class="attach-icon file">
                    <text class="attach-icon-text">IMG</text>
                    <view
                      class="attach-download-badge"
                      @click.stop="handleDownloadAttachment(att)"
                    >
                      <text class="attach-download-icon">↓</text>
                    </view>
                  </view>
                  <text
                    v-if="!isImageAttachment(att)"
                    class="attachment-name"
                  >
                    {{ formatAttachmentName(att, idx) }}
                  </text>
                </view>
              </view>
              <view v-else>
                <text class="empty-text">暂无开工附件</text>
              </view>
            </view>
          </view>
        </view>

        <view v-if="!detail.skipWork && detail.judgeInfo" class="section card">
          <text class="section-title">稽核信息</text>
          <view v-if="detail.judgeInfo">
            <view class="info-row">
              <view class="info-col half">
                <text class="info-text">
                  稽核时间：{{ formatDateTime(detail.judgeInfo.time) }}
                </text>
              </view>
              <view class="info-col half">
                <text class="info-text">
                  操作人：{{ detail.judgeInfo.operatorUsername || '-' }}
                </text>
              </view>
            </view>
            <view class="info-row single-row">
              <text class="info-text">
                标准化地址信息：
              </text>
            </view>
            <view class="info-row single-row">
              <text class="info-text">
                {{ getStandardAddressInfo() }}
              </text>
            </view>
            <view class="info-row single-row">
              <text class="info-text">
                处理意见：{{ detail.judgeInfo.remark || '-' }}
              </text>
            </view>
          </view>
        </view>

        <view
          v-if="!detail.skipWork && detail.archiveReviewInfo"
          class="section card"
        >
          <text class="section-title">归档审核记录</text>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                审核时间：{{ formatDateTime(detail.archiveReviewInfo.time) }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                审核人：{{ detail.archiveReviewInfo.operatorUsername || '-' }}
              </text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                审核结果：
                <text
                  :class="
                    isArchiveReviewRejected(detail.archiveReviewInfo)
                      ? 'archive-review-highlight-rejected'
                      : ''
                  "
                >
                  {{ getArchiveReviewResultText(detail.archiveReviewInfo.result) }}
                </text>
              </text>
            </view>
          </view>
          <view class="info-row single-row">
            <text class="info-text">
              审核意见：
              <text
                :class="
                  isArchiveReviewRejected(detail.archiveReviewInfo)
                    ? 'archive-review-highlight-rejected'
                    : ''
                "
              >
                {{ detail.archiveReviewInfo.remark || '-' }}
              </text>
            </text>
          </view>
        </view>

        <view v-if="!detail.skipWork && detail.finishInfo" class="section card">
          <text class="section-title">完工资料</text>
          <view v-if="detail.finishInfo">
            <view class="info-row">
              <view class="info-col half">
                <text class="info-text">
                  提交时间：{{ formatDateTime(detail.finishInfo.time) }}
                </text>
              </view>
              <view class="info-col half">
                <text class="info-text">
                  操作人：{{ detail.finishInfo.operatorUsername || '-' }}
                </text>
              </view>
            </view>
            <view class="info-row single-row">
              <text class="info-text">
                说明：{{ detail.finishInfo.remark || '-' }}
              </text>
            </view>
            <view class="attachment-block">
              <view class="finish-attachments-group">
              <view class="attachment-panel">
                <text class="attachment-label">完工图纸：</text>
                <view
                  v-if="getFinishAttachmentsByCategory('plan').length"
                  class="attachment-grid"
                >
                  <view
                    v-for="(att, idx) in getFinishAttachmentsByCategory('plan')"
                    :key="att.fileID || idx"
                    class="attachment-item"
                  >
                    <view
                      v-if="getAttachmentThumb(att)"
                      class="attach-thumb-wrapper"
                    >
                      <image
                        class="attach-thumb"
                        :src="getAttachmentThumb(att)"
                        mode="aspectFill"
                        @click="handleThumbClick(att, idx, 'finish')"
                        @longpress="handleThumbLongPress(att)"
                      />
                      <view
                        class="attach-download-badge"
                        @click.stop="handleDownloadAttachment(att)"
                      >
                        <text class="attach-download-icon">↓</text>
                      </view>
                    </view>
                    <view
                      v-else
                      :class="['attach-icon', getAttachmentIconClass(att)]"
                    >
                      <text class="attach-icon-text">
                        {{ getAttachmentIconText(att) }}
                      </text>
                      <view
                        class="attach-download-badge"
                        @click.stop="handleDownloadAttachment(att)"
                      >
                        <text class="attach-download-icon">↓</text>
                      </view>
                    </view>
                    <text
                      v-if="!isImageAttachment(att)"
                      class="attachment-name"
                    >
                      {{ formatAttachmentName(att, idx) }}
                    </text>
                  </view>
                </view>
                <view v-else>
                  <text class="empty-text">暂无完工图纸</text>
                </view>
              </view>

              <view class="attachment-panel">
                <text class="attachment-label">测试照片：</text>
                <view
                  v-if="getFinishAttachmentsByCategory('test').length"
                  class="attachment-grid"
                >
                  <view
                    v-for="(att, idx) in getFinishAttachmentsByCategory('test')"
                    :key="att.fileID || idx"
                    class="attachment-item"
                  >
                    <view
                      v-if="getAttachmentThumb(att)"
                      class="attach-thumb-wrapper"
                    >
                      <image
                        class="attach-thumb"
                        :src="getAttachmentThumb(att)"
                        mode="aspectFill"
                        @click="handleThumbClick(att, idx, 'finish')"
                        @longpress="handleThumbLongPress(att)"
                      />
                      <view
                        class="attach-download-badge"
                        @click.stop="handleDownloadAttachment(att)"
                      >
                        <text class="attach-download-icon">↓</text>
                      </view>
                    </view>
                    <view
                      v-else
                      :class="['attach-icon', getAttachmentIconClass(att)]"
                    >
                      <text class="attach-icon-text">
                        {{ getAttachmentIconText(att) }}
                      </text>
                      <view
                        class="attach-download-badge"
                        @click.stop="handleDownloadAttachment(att)"
                      >
                        <text class="attach-download-icon">↓</text>
                      </view>
                    </view>
                    <text
                      v-if="!isImageAttachment(att)"
                      class="attachment-name"
                    >
                      {{ formatAttachmentName(att, idx) }}
                    </text>
                  </view>
                </view>
                <view v-else>
                  <text class="empty-text">暂无测试照片</text>
                </view>
              </view>

              <view class="attachment-panel">
                <text class="attachment-label">成端照片：</text>
                <view
                  v-if="getFinishAttachmentsByCategory('end').length"
                  class="attachment-grid"
                >
                  <view
                    v-for="(att, idx) in getFinishAttachmentsByCategory('end')"
                    :key="att.fileID || idx"
                    class="attachment-item"
                  >
                    <view
                      v-if="getAttachmentThumb(att)"
                      class="attach-thumb-wrapper"
                    >
                      <image
                        class="attach-thumb"
                        :src="getAttachmentThumb(att)"
                        mode="aspectFill"
                        @click="handleThumbClick(att, idx, 'finish')"
                        @longpress="handleThumbLongPress(att)"
                      />
                      <view
                        class="attach-download-badge"
                        @click.stop="handleDownloadAttachment(att)"
                      >
                        <text class="attach-download-icon">↓</text>
                      </view>
                    </view>
                    <view
                      v-else
                      :class="['attach-icon', getAttachmentIconClass(att)]"
                    >
                      <text class="attach-icon-text">
                        {{ getAttachmentIconText(att) }}
                      </text>
                      <view
                        class="attach-download-badge"
                        @click.stop="handleDownloadAttachment(att)"
                      >
                        <text class="attach-download-icon">↓</text>
                      </view>
                    </view>
                    <text
                      v-if="!isImageAttachment(att)"
                      class="attachment-name"
                    >
                      {{ formatAttachmentName(att, idx) }}
                    </text>
                  </view>
                </view>
                <view v-else>
                  <text class="empty-text">暂无成端照片</text>
                </view>
              </view>

              <view class="attachment-panel">
                <text class="attachment-label">其他照片：</text>
                <view
                  v-if="getFinishAttachmentsByCategory('other').length"
                  class="attachment-grid"
                >
                  <view
                    v-for="(att, idx) in getFinishAttachmentsByCategory('other')"
                    :key="att.fileID || idx"
                    class="attachment-item"
                  >
                    <view
                      v-if="getAttachmentThumb(att)"
                      class="attach-thumb-wrapper"
                    >
                      <image
                        class="attach-thumb"
                        :src="getAttachmentThumb(att)"
                        mode="aspectFill"
                        @click="handleThumbClick(att, idx, 'finish')"
                        @longpress="handleThumbLongPress(att)"
                      />
                      <view
                        class="attach-download-badge"
                        @click.stop="handleDownloadAttachment(att)"
                      >
                        <text class="attach-download-icon">↓</text>
                      </view>
                    </view>
                    <view
                      v-else
                      :class="['attach-icon', getAttachmentIconClass(att)]"
                    >
                      <text class="attach-icon-text">
                        {{ getAttachmentIconText(att) }}
                      </text>
                      <view
                        class="attach-download-badge"
                        @click.stop="handleDownloadAttachment(att)"
                      >
                        <text class="attach-download-icon">↓</text>
                      </view>
                    </view>
                    <text
                      v-if="!isImageAttachment(att)"
                      class="attachment-name"
                    >
                      {{ formatAttachmentName(att, idx) }}
                    </text>
                  </view>
                </view>
                <view v-else>
                  <text class="empty-text">暂无其他照片</text>
                </view>
              </view>
              </view>
            </view>
          </view>
        </view>

        <view class="section card" v-if="!detail.skipWork && detail.status === 'archived'">
          <text class="section-title">归档信息</text>
          <view class="info-row">
            <view class="info-col half">
              <text class="info-text">
                归档时间：{{ formatDateTime(detail.archiveTime) }}
              </text>
            </view>
            <view class="info-col half">
              <text class="info-text">
                归档人：{{ detail.archiverName || detail.archiverUsername || '-' }}
              </text>
            </view>
          </view>
        </view>
        <view
          v-if="detail.skipWork"
          class="section card remark-card"
        >
          <text class="section-title">说明</text>
          <view class="info-row single-row">
            <text class="info-text">
              本工程无需施工，只要调试。详见
              <text class="link-text" @click="goDebugDetail">调试详情</text>
            </text>
          </view>
        </view>
      </view>
    </view>

    <view class="bottom-actions" v-if="detail && !detail.skipWork">
      <button class="btn cancel" @click="handleBack">返回</button>
      <button
        v-if="canShowResumeButton()"
        class="btn submit"
        @click="handleResumeOrder"
      >
        恢复工单
      </button>
      <button
        v-if="!hasPendingPauseCancelRequest() && !isPausedOrCancelledStatus() && canEditStartWork() && !detail.startInfo"
        class="btn submit start-work-btn"
        @click="goStartPage"
      >
        填写开工信息
      </button>
      <button
        v-if="!hasPendingPauseCancelRequest() && !isPausedOrCancelledStatus() && canEditJudge() && !detail.judgeInfo"
        class="btn submit"
        @click="goJudgePage"
      >
        工单稽核
      </button>
      <button
        v-if="!hasPendingPauseCancelRequest() && !isPausedOrCancelledStatus() && canEditFinish() && !detail.finishInfo"
        class="btn submit finish-submit-btn"
        @click="goFinishPage"
      >
        提交完工资料
      </button>
      <button
        v-if="!hasPendingPauseCancelRequest() && !isPausedOrCancelledStatus() && canShowEditFinishAfterReject()"
        class="btn submit"
        @click="goFinishPage"
      >
        修改资料
      </button>
      <button
        v-if="!hasPendingPauseCancelRequest() && !isPausedOrCancelledStatus() && canArchiveOrder()"
        class="btn submit"
        @click="goArchiveReviewPage"
      >
        归档审核
      </button>
      <button
        v-if="!hasPendingPauseCancelRequest() && !isPausedOrCancelledStatus() && canApplyPauseCancel()"
        class="btn cancel danger pause-apply-btn"
        @click="goPauseRequestPage"
      >
        申请暂停/取消
      </button>
      <button
        v-if="canHandlePauseCancelRequest()"
        class="btn submit"
        @click="handleApprovePauseCancel"
      >
        {{ getPauseApproveButtonText() }}
      </button>
      <button
        v-if="canHandlePauseCancelRequest()"
        class="btn cancel danger"
        @click="handleRejectPauseCancel"
      >
        {{ getPauseRejectButtonText() }}
      </button>
      <button
        v-if="canShowTransferWorkerButton()"
        class="btn submit transfer-worker-btn"
        @click="handleTransferWorker"
      >
        转派施工人员
      </button>
      <button
        v-if="canShowCancelOrderButton()"
        class="btn cancel danger"
        @click="handleCancelOrderByCreator"
      >
        撤销工单
      </button>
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
      currentUser: null,
      currentRoles: [],
      currentUserDepartment: '',
      currentUserDepartments: [],
      requestUsername: '',
      attachmentImageUrls: {}
    }
  },
  onLoad(options) {
    if (options && options.id) {
      this.id = String(options.id)
      const optName = options.username != null ? String(options.username).trim() : ''
      let cachedName = ''
      try {
        if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
          const raw = uni.getStorageSync('project_detail_request_username')
          cachedName = raw != null ? String(raw).trim() : ''
        }
      } catch (e) {}
      this.requestUsername = optName || cachedName
      this.initCurrentUser()
      if (!this.isEngineeringDepartment()) {
        this.handleDepartmentDenied()
        return
      }
      this.loadDetail()
    }
  },
  onShareAppMessage() {
    const d = this.detail || {}
    const id = this.id || d.id || d._id || ''
    const projectName = d.projectName || ''
    const orderNo = d.orderNo || d.orderNumber || ''
    const parts = []
    if (projectName) parts.push(projectName)
    if (orderNo) parts.push(orderNo)
    const title = parts.length ? `工单：${parts.join(' - ')}` : '工单详情'
    return {
      title,
      path: '/pages/project/detail?id=' + encodeURIComponent(id)
    }
  },
  onShow() {
    if (!this.isEngineeringDepartment()) {
      return
    }
    if (this.id) {
      this.loadDetail()
    }
  },
  computed: {
    orderFlowSteps() {
      return [
        { key: 'not_started', label: '未进场' },
        { key: 'in_progress', label: '施工中' },
        { key: 'judge', label: '工单稽核' },
        { key: 'preparing', label: '待交图' },
        { key: 'archive_review', label: '归档审核' },
        { key: 'archived', label: '已归档' }
      ]
    },
    currentOrderFlowLabel() {
      const steps = this.orderFlowSteps || []
      const idx = this.getOrderFlowCurrentIndex()
      const s = steps[idx]
      return s && s.label ? s.label : ''
    },
    pauseRequestRecords() {
      return this.getPauseRequestRecords()
    },
    resumedPausedRequest() {
      return this.getLatestResumedRequest('paused')
    },
    resumedCancelledRequest() {
      return this.getLatestResumedRequest('cancelled')
    }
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
      return list.includes('工程部')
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
    getStatusText(status) {
      const d = this.detail || null
      const workerName = d && d.workerName != null ? String(d.workerName).trim() : ''
      if (d && (d.skipWork || workerName === '无需施工')) {
        return '无需施工'
      }
      const map = {
        not_started: '未施工',
        in_progress: '待稽核',
        preparing: '待交图',
        archive_review: '归档审核',
        archived: '已归档',
        paused: '已暂停',
        cancelled: '已取消'
      }
      return map[status] || status || '-'
    },
    getCurrentHandler(detail) {
      const d = detail || this.detail || null
      if (!d) return '-'
      const status = d.status != null ? String(d.status) : ''
      const worker = d.workerName != null ? String(d.workerName) : (d.workerUsername != null ? String(d.workerUsername) : '')
      const archiver = d.archiverName != null ? String(d.archiverName) : (d.archiverUsername != null ? String(d.archiverUsername) : '')
      const creator = d.creator != null ? String(d.creator) : (d.creatorUsername != null ? String(d.creatorUsername) : '')
      if (status === 'archive_review' || status === 'archived') {
        return archiver || worker || creator || '-'
      }
      if (status === 'cancelled') {
        return '-'
      }
      return worker || creator || '-'
    },
    getDebugStatusText(status) {
      const d = this.detail || null
      const debuggername = d && d.debuggername != null ? String(d.debuggername).trim() : ''
      if (d && (d.skipDebug || debuggername === '无需调试')) {
        return '无需调试'
      }
      const s = String(status || '').toLowerCase()
      if (s === 'debugged') return '已调试'
      return '未调试'
    },
    getDebugStatusClass(status) {
      const d = this.detail || null
      const debuggername = d && d.debuggername != null ? String(d.debuggername).trim() : ''
      if (d && (d.skipDebug || debuggername === '无需调试')) return 'status-archived'
      const s = String(status || '').toLowerCase()
      if (s === 'debugged') return 'status-archived'
      return 'status-not-started'
    },
    canJumpDebugDetail() {
      const d = this.detail || null
      if (!d) return false
      const debuggername = d && d.debuggername != null ? String(d.debuggername).trim() : ''
      if (d.skipDebug || debuggername === '无需调试') return false
      const s = d && d.debugStatus != null ? String(d.debugStatus).toLowerCase() : ''
      if (s !== 'debugged') return false
      const id = d && d.id != null ? String(d.id) : ''
      return !!id
    },
    onClickDebugStatus() {
      if (!this.canJumpDebugDetail()) return
      this.goDebugDetail()
    },
    getStatusClass(status) {
      const map = {
        not_started: 'status-not-started',
        in_progress: 'status-in-progress',
        preparing: 'status-preparing',
        archive_review: 'status-preparing',
        archived: 'status-archived',
        paused: 'status-archived',
        cancelled: 'status-archived'
      }
      return map[status] || ''
    },
    getPauseRequestTypeText(type) {
      const t = String(type || '').toLowerCase()
      if (t === 'paused') return '暂停工单'
      if (t === 'cancelled') return '取消工单'
      return '-'
    },
    normalizePauseRequestRecord(request) {
      if (!request || typeof request !== 'object') return null
      const type = String(request.type || '').toLowerCase()
      const status = String(request.status || '').toLowerCase()
      const reason = request.reason != null ? String(request.reason) : ''
      const createTime = typeof request.createTime === 'number' ? request.createTime : 0
      if (!type && !status && !reason.trim() && !createTime) return null
      return {
        ...request,
        type: type === 'cancelled' ? 'cancelled' : 'paused',
        status
      }
    },
    getPauseRequestRecordKey(request, index) {
      const item = this.normalizePauseRequestRecord(request)
      if (!item) return String(index)
      const createTime = typeof item.createTime === 'number' ? item.createTime : 0
      const decisionTime = typeof item.decisionTime === 'number' ? item.decisionTime : 0
      const resumeTime = typeof item.resumeTime === 'number' ? item.resumeTime : 0
      const reason = item.reason != null ? String(item.reason) : ''
      return [item.type || '', item.status || '', createTime, decisionTime, resumeTime, reason].join('|')
    },
    getPauseRequestRecords() {
      const d = this.detail || null
      if (!d || d.skipWork) return []
      const source = Array.isArray(d.pauseCancelHistory) ? d.pauseCancelHistory : []
      const list = []
      const seen = {}
      source.forEach((raw, idx) => {
        const item = this.normalizePauseRequestRecord(raw)
        if (!item) return
        const key = this.getPauseRequestRecordKey(item, idx)
        if (seen[key]) return
        seen[key] = true
        list.push(item)
      })
      const current = this.normalizePauseRequestRecord(d.pauseCancelRequest || null)
      if (current) {
        const key = this.getPauseRequestRecordKey(current, source.length + 1)
        if (!seen[key]) {
          seen[key] = true
          list.push(current)
        }
      }
      return list.sort((a, b) => {
        const aTime = typeof a.createTime === 'number' ? a.createTime : 0
        const bTime = typeof b.createTime === 'number' ? b.createTime : 0
        if (aTime !== bTime) return bTime - aTime
        const aDecision = typeof a.decisionTime === 'number' ? a.decisionTime : 0
        const bDecision = typeof b.decisionTime === 'number' ? b.decisionTime : 0
        return bDecision - aDecision
      })
    },
    getLatestResumedRequest(type) {
      if (this.isPausedOrCancelledStatus()) return null
      const target = type === 'cancelled' ? 'cancelled' : 'paused'
      const list = this.pauseRequestRecords || []
      const matched = list
        .filter((item) => {
          const status = String(item && item.status ? item.status : '').toLowerCase()
          const itemType = String(item && item.type ? item.type : '').toLowerCase()
          const resumeTime = item && typeof item.resumeTime === 'number' ? item.resumeTime : 0
          return status === 'approved' && itemType === target && !!resumeTime
        })
        .sort((a, b) => {
          const aResumeTime = typeof a.resumeTime === 'number' ? a.resumeTime : 0
          const bResumeTime = typeof b.resumeTime === 'number' ? b.resumeTime : 0
          return bResumeTime - aResumeTime
        })
      return matched.length ? matched[0] : null
    },
    isResumedPausedRequest() {
      return !!this.resumedPausedRequest
    },
    isResumedCancelledRequest() {
      return !!this.resumedCancelledRequest
    },
    getPauseRequestStatusText(status) {
      const s = String(status || '').toLowerCase()
      if (s === 'pending') return '待审批'
      if (s === 'approved') return '已同意'
      if (s === 'rejected') return '已拒绝'
      return '-'
    },
    getPauseRequestStatusClass(status) {
      const s = String(status || '').toLowerCase()
      if (s === 'pending') return 'pause-status-pending'
      if (s === 'approved') return 'pause-status-approved'
      if (s === 'rejected') return 'pause-status-rejected'
      return ''
    },
    getPauseApproveButtonText() {
      if (!this.detail || !this.detail.pauseCancelRequest) {
        return '同意暂停/取消'
      }
      const t = String(this.detail.pauseCancelRequest.type || '').toLowerCase()
      if (t === 'cancelled') return '同意取消'
      return '同意暂停'
    },
    getPauseRejectButtonText() {
      if (!this.detail || !this.detail.pauseCancelRequest) {
        return '拒绝申请'
      }
      const t = String(this.detail.pauseCancelRequest.type || '').toLowerCase()
      if (t === 'cancelled') return '拒绝取消'
      return '拒绝暂停'
    },
    getOrderFlowCurrentIndex() {
      const d = this.detail
      if (!d) return 0
      const status = String(d.status || '').toLowerCase()
      if (status === 'not_started') return 0
      if (status === 'in_progress') return 2
      if (status === 'preparing') return 3
      if (status === 'archive_review') return 4
      if (status === 'archived') return 5
      if (status === 'paused') return 5
      if (status === 'cancelled') return 5
      return 0
    },
    getOrderFlowStepClass(idx) {
      const cur = this.getOrderFlowCurrentIndex()
      if (idx < cur) return 'order-flow-step-done'
      if (idx === cur) return 'order-flow-step-current'
      return 'order-flow-step-todo'
    },
    formatDate(ts) {
      const n = typeof ts === 'number' ? ts : 0
      if (!n) return '-'
      const d = new Date(n)
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
    },
    formatDateTime(ts) {
      const n = typeof ts === 'number' ? ts : 0
      if (!n) return '-'
      const d = new Date(n)
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
    },
    formatDateTimeFull(ts) {
      const n = typeof ts === 'number' ? ts : 0
      if (!n) return '-'
      const d = new Date(n)
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      const h = String(d.getHours()).padStart(2, '0')
      const mm = String(d.getMinutes()).padStart(2, '0')
      const s = String(d.getSeconds()).padStart(2, '0')
      return `${y}-${m}-${day} ${h}:${mm}:${s}`
    },
    getArchiveReviewResultText(result) {
      const r = String(result || '').toLowerCase()
      if (r === 'approved') return '审核通过'
      if (r === 'rejected') return '审核不通过，重新提交资料'
      return r || '-'
    },
    isArchiveReviewRejected(info) {
      const r = info && info.result ? String(info.result).toLowerCase() : ''
      return r === 'rejected'
    },
    formatAttachmentName(att, idx) {
      const base = att && att.filename ? String(att.filename) : '附件' + (idx + 1)
      const max = 60
      if (base.length <= max) return base
      return base.slice(0, max) + '...'
    },
    isImageAttachment(item) {
      const name = item && item.filename ? String(item.filename).toLowerCase() : ''
      if (!name) return false
      if (name.endsWith('.jpg')) return true
      if (name.endsWith('.jpeg')) return true
      if (name.endsWith('.png')) return true
      return false
    },
    getAttachmentThumb(item) {
      const fid = item && item.fileID ? String(item.fileID) : ''
      if (!fid) return ''
      const map = this.attachmentImageUrls || {}
      const url = map[fid]
      return url || ''
    },
    getFinishAttachmentsByCategory(category) {
      const fi = this.detail && this.detail.finishInfo ? this.detail.finishInfo : null
      if (!fi || !Array.isArray(fi.attachments)) {
        return []
      }
      const list = fi.attachments
      const key = String(category || '').toLowerCase()
      return list.filter((att) => {
        const c = att && att.category ? String(att.category).toLowerCase() : ''
        if (key === 'plan') return c === 'plan'
        if (key === 'test') return c === 'test'
        if (key === 'end') return c === 'end'
        if (key === 'other') return c !== 'plan' && c !== 'test' && c !== 'end'
        return true
      })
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
    getStandardAddressInfo() {
      const d = this.detail
      if (!d) return ''
      const ji = d.judgeInfo || null
      const addr =
        ji && ji.addressInfo != null ? String(ji.addressInfo).trim() : ''
      if (addr) return addr
      const di = d.debugInfo || null
      const jump =
        di && di.remark != null ? String(di.remark).trim() : ''
      if (jump) return jump
      return '暂无跳纤信息'
    },
    handleThumbClick(item, index, group) {
      if (typeof uni === 'undefined' || !uni || typeof uni.previewImage !== 'function') {
        return
      }
      const url = this.getAttachmentThumb(item)
      if (!url) return
      let list = []
      if (group === 'start' && this.detail && this.detail.startInfo) {
        list = Array.isArray(this.detail.startInfo.attachments)
          ? this.detail.startInfo.attachments
          : []
      } else if (group === 'finish' && this.detail && this.detail.finishInfo) {
        list = Array.isArray(this.detail.finishInfo.attachments)
          ? this.detail.finishInfo.attachments
          : []
      } else if (group === 'content' && this.detail) {
        list = Array.isArray(this.detail.attachments) ? this.detail.attachments : []
      }
      const images = list
        .map((att) => this.getAttachmentThumb(att))
        .filter((u) => u && typeof u === 'string')
      if (!images.length) return
      uni.previewImage({
        current: url,
        urls: images
      })
    },
    async handleThumbLongPress(item) {
      const url = this.getAttachmentThumb(item)
      if (!url) return
      if (typeof uni === 'undefined' || !uni) return
      if (typeof uni.showActionSheet === 'function') {
        uni.showActionSheet({
          itemList: ['保存图片到相册'],
          success: async (res) => {
            if (res && res.tapIndex === 0) {
              await this.saveImageToAlbum(url)
            }
          }
        })
      } else {
        await this.saveImageToAlbum(url)
      }
    },
    async saveImageToAlbum(url) {
      if (typeof uni === 'undefined' || !uni) return
      try {
        if (typeof uni.downloadFile !== 'function' || typeof uni.saveImageToPhotosAlbum !== 'function') {
          return
        }
        const downloadRes = await new Promise((resolve, reject) => {
          uni.downloadFile({
            url,
            success: (r) => resolve(r),
            fail: () => reject(new Error('下载失败'))
          })
        })
        const filePath =
          downloadRes &&
          (downloadRes.tempFilePath ||
            (downloadRes.tempFile && downloadRes.tempFile.tempFilePath)) ?
            downloadRes.tempFilePath || downloadRes.tempFile.tempFilePath :
            ''
        if (!filePath) {
          return
        }
        await new Promise((resolve, reject) => {
          uni.saveImageToPhotosAlbum({
            filePath,
            success: () => resolve(true),
            fail: () => reject(new Error('保存失败'))
          })
        })
        if (typeof uni.showToast === 'function') {
          uni.showToast({
            title: '已保存到相册',
            icon: 'success'
          })
        }
      } catch (e) {
        if (typeof uni.showToast === 'function') {
          uni.showToast({
            title: '保存失败',
            icon: 'none'
          })
        }
      }
    },
    goDebugDetail() {
      const id = this.detail && this.detail.id ? String(this.detail.id) : ''
      if (!id) return
      if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
        uni.navigateTo({
          url: '/pages/project/debug-detail?id=' + encodeURIComponent(id)
        })
      }
    },
    async handleDownloadAttachment(att) {
      if (!att) return
      const fileId = att && att.fileID ? String(att.fileID) : ''
      const filename = att && att.filename ? String(att.filename) : '附件'
      if (!fileId) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '暂无可下载的附件',
            icon: 'none'
          })
        }
        return
      }
      if (
        typeof uniCloud === 'undefined' ||
        !uniCloud ||
        typeof uniCloud.getTempFileURL !== 'function'
      ) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '当前端暂不支持下载，请在H5或APP端使用',
            icon: 'none'
          })
        }
        return
      }
      try {
        if (typeof window !== 'undefined' && window && typeof window.open === 'function') {
          const urlRes = await uniCloud.getTempFileURL({ fileList: [fileId] })
          let url = ''
          if (urlRes && urlRes.fileList && urlRes.fileList.length > 0) {
            const item = urlRes.fileList[0]
            url = item.tempFileURL || item.url || ''
          }
          if (!url) {
            if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
              uni.showToast({
                title: '获取文件地址失败',
                icon: 'none'
              })
            }
            return
          }
          window.open(url, '_blank')
          return
        }
        if (
          typeof uni !== 'undefined' &&
          uni &&
          typeof uni.downloadFile === 'function' &&
          typeof uni.openDocument === 'function'
        ) {
          if (typeof uni.showToast === 'function') {
            uni.showToast({
              title: '正在下载附件...',
              icon: 'none'
            })
          }
          const urlRes = await uniCloud.getTempFileURL({ fileList: [fileId] })
          let url = ''
          if (urlRes && urlRes.fileList && urlRes.fileList.length > 0) {
            const item = urlRes.fileList[0]
            url = item.tempFileURL || item.url || ''
          }
          if (!url) {
            if (typeof uni.showToast === 'function') {
              uni.showToast({
                title: '获取文件地址失败',
                icon: 'none'
              })
            }
            return
          }
          await new Promise((resolve, reject) => {
            uni.downloadFile({
              url,
              success: (dlRes) => {
                if (dlRes.statusCode === 200) {
                  uni.openDocument({
                    filePath: dlRes.tempFilePath,
                    showMenu: true,
                    success: () => {
                      resolve(true)
                    },
                    fail: () => {
                      if (typeof uni.showToast === 'function') {
                        uni.showToast({
                          title: '打开附件失败',
                          icon: 'none'
                        })
                      }
                      reject(new Error('open fail'))
                    }
                  })
                } else {
                  if (typeof uni.showToast === 'function') {
                    uni.showToast({
                      title: '下载失败',
                      icon: 'none'
                    })
                  }
                  reject(new Error('status error'))
                }
              },
              fail: () => {
                if (typeof uni.showToast === 'function') {
                  uni.showToast({
                    title: '下载失败',
                    icon: 'none'
                  })
                }
                reject(new Error('download fail'))
              }
            })
          })
          return
        }
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '当前端暂不支持下载，请在H5或APP端使用',
            icon: 'none'
          })
        }
      } catch (e) {
        if (typeof uni.showToast === 'function') {
          uni.showToast({
            title: '下载失败',
            icon: 'none'
          })
        }
      }
    },
    async prepareAttachmentThumbnails(detail) {
      if (!detail) {
        this.attachmentImageUrls = {}
        return
      }
      const map = this.attachmentImageUrls || {}
      const fileIds = []
      const collect = (list, assumeImage) => {
        const arr = Array.isArray(list) ? list : []
        arr.forEach((att) => {
          const fid = att && att.fileID ? String(att.fileID) : ''
          if (!fid) return
          if (!assumeImage && !this.isImageAttachment(att)) return
          if (map[fid]) return
          if (fileIds.indexOf(fid) !== -1) return
          fileIds.push(fid)
        })
      }
      collect(detail.attachments, false)
      if (detail.startInfo && detail.startInfo.attachments) {
        collect(detail.startInfo.attachments, true)
      }
      if (detail.finishInfo && detail.finishInfo.attachments) {
        collect(detail.finishInfo.attachments, false)
      }
      if (
        !fileIds.length ||
        typeof uniCloud === 'undefined' ||
        !uniCloud ||
        typeof uniCloud.getTempFileURL !== 'function'
      ) {
        return
      }
      try {
        const res = await uniCloud.getTempFileURL({
          fileList: fileIds
        })
        const list = res && res.fileList ? res.fileList : []
        const next = Object.assign({}, map)
        list.forEach((item) => {
          if (!item) return
          const fid =
            (item.fileID != null ? item.fileID : null) != null
              ? item.fileID
              : item.fileId != null
              ? item.fileId
              : ''
          const url = item.tempFileURL || item.url || ''
          if (!fid || !url) return
          next[String(fid)] = url
        })
        this.attachmentImageUrls = next
      } catch (e) {}
    },
    normalizeRole(role) {
      const r = String(role || '').toLowerCase()
      if (r === 'approver' || r === 'approve') return 'approve'
      if (r === 'manager' || r === 'manger') return 'manger'
      if (r === 'developer' || r === 'develop' || r === 'admin') return 'developer'
      if (r === 'in_house') return 'in_house'
      if (r === 'out_house') return 'out_house'
      if (r === 'worker') return 'worker'
      if (r === 'debugger') return 'debugger'
      if (r === 'judge') return 'judge'
      if (r === 'achive' || r === 'archive') return 'achive'
      return r
    },
    initCurrentUser() {
      try {
        let cur = {}
        if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
          const raw = uni.getStorageSync('current_user')
          cur = raw != null ? raw : {}
        }
        const hasUsername = cur && cur.username != null ? String(cur.username).trim() : ''
        if (!hasUsername && typeof localStorage !== 'undefined') {
          try {
            const s = localStorage.getItem('current_user')
            const parsed = s != null ? JSON.parse(String(s)) : {}
            cur = parsed && typeof parsed === 'object' ? parsed : cur
          } catch (e) {}
        }
        this.currentUser = cur
        const department = cur && cur.department ? String(cur.department) : ''
        const departments = this.normalizeDepartmentList(
          cur && cur.departments ? cur.departments : null,
          department
        )
        this.currentUserDepartment = department
        this.currentUserDepartments = departments
        const roles = []
        if (Array.isArray(cur.roles)) {
          cur.roles.forEach((v) => {
            const nr = this.normalizeRole(v)
            if (nr && !roles.includes(nr)) {
              roles.push(nr)
            }
          })
        }
        if (cur.role != null) {
          const nr = this.normalizeRole(cur.role)
          if (nr && !roles.includes(nr)) {
            roles.push(nr)
          }
        }
        this.currentRoles = roles
      } catch (e) {
        this.currentUser = null
        this.currentRoles = []
        this.currentUserDepartment = ''
        this.currentUserDepartments = []
      }
    },
    getCurrentUsername() {
      const u = this.currentUser
      if (!u) return ''
      const v = u.username != null ? String(u.username).trim() : ''
      return v
    },
    resolveRequestUsername() {
      const uname = this.getCurrentUsername()
      if (uname) return uname
      return this.requestUsername != null ? String(this.requestUsername).trim() : ''
    },
    canEditStartWork() {
      if (!this.detail) return false
      const status = this.detail.status || ''
      if (status !== 'not_started') return false
      const roles = this.currentRoles || []
      if (roles.includes('developer') || roles.includes('manger')) return true
      const uname = this.getCurrentUsername()
      if (!uname) return false
      if (roles.includes('worker') && this.detail.workerUsername === uname) return true
      return false
    },
    canEditJudge() {
      if (!this.detail) return false
      const status = this.detail.status || ''
      if (status !== 'in_progress') return false
      const roles = this.currentRoles || []
      if (roles.includes('developer') || roles.includes('manger') || roles.includes('judge')) {
        return true
      }
      return false
    },
    canEditFinish() {
      if (!this.detail) return false
      const status = this.detail.status || ''
      if (status !== 'preparing') return false
      const roles = this.currentRoles || []
      if (roles.includes('developer') || roles.includes('manger')) return true
      const uname = this.getCurrentUsername()
      if (!uname) return false
      if (roles.includes('worker') && this.detail.workerUsername === uname) return true
      return false
    },
    canShowEditFinishAfterReject() {
      if (!this.detail) return false
      if (!this.detail.finishInfo) return false
      const info = this.detail.archiveReviewInfo || null
      const r = info && info.result ? String(info.result).toLowerCase() : ''
      if (r !== 'rejected') return false
      return this.canEditFinish()
    },
    canArchiveOrder() {
      if (!this.detail) return false
      const status = String(this.detail.status || '').toLowerCase()
      if (status !== 'archive_review') return false
      const roles = this.currentRoles || []
      if (roles.includes('achive') || roles.includes('developer')) {
        return true
      }
      return false
    },
    canApplyPauseCancel() {
      if (!this.detail) return false
      const status = String(this.detail.status || '').toLowerCase()
      if (status === 'archive_review' || status === 'archived' || status === 'cancelled') return false
      const roles = this.currentRoles || []
      const uname = this.getCurrentUsername()
      if (!uname) return false
      const info = this.detail.archiveReviewInfo || null
      if (
        this.isArchiveReviewRejected(info) &&
        roles.includes('worker') &&
        this.detail.workerUsername &&
        String(this.detail.workerUsername) === uname
      ) {
        return false
      }
      if (this.detail && this.detail.creatorUsername && String(this.detail.creatorUsername) === uname) {
        return false
      }
      if (roles.includes('developer')) return true
      if (roles.includes('worker') && this.detail.workerUsername === uname) return true
      return false
    },
    goArchiveReviewPage() {
      if (!this.canArchiveOrder()) return
      if (!this.id) return
      if (typeof uni === 'undefined' || !uni || typeof uni.navigateTo !== 'function') return
      uni.navigateTo({
        url: `/pages/project/archive-review?id=${encodeURIComponent(this.id)}`
      })
    },
    hasPendingPauseCancelRequest() {
      const d = this.detail
      if (!d || !d.pauseCancelRequest) return false
      const req = d.pauseCancelRequest
      const status = String(req.status || '').toLowerCase()
      return status === 'pending'
    },
    isPausedOrCancelledStatus() {
      if (!this.detail) return false
      const status = String(this.detail.status || '').toLowerCase()
      return status === 'paused' || status === 'cancelled'
    },
    isCurrentUserCreator() {
      const uname = this.getCurrentUsername()
      if (!uname || !this.detail) return false
      const creator = this.detail.creatorUsername || this.detail.creator || ''
      return String(creator) === uname
    },
    isCurrentUserDeveloper() {
      const roles = this.currentRoles || []
      return roles.includes('developer')
    },
    canShowTransferWorkerButton() {
      if (!this.detail) return false
      if (!this.isCurrentUserCreator() && !this.isCurrentUserDeveloper()) return false
      const status = String(this.detail.status || '').toLowerCase()
      if (status !== 'not_started') return false
      if (this.detail.skipWork) return false
      return true
    },
    canShowCancelOrderButton() {
      if (!this.detail) return false
      if (!this.isCurrentUserCreator() && !this.isCurrentUserDeveloper()) return false
      const status = String(this.detail.status || '').toLowerCase()
      const debugStatus = String(this.detail.debugStatus || '').toLowerCase()
      const skipDebug = !!this.detail.skipDebug
      if (status === 'archived' || status === 'archive_review' || status === 'cancelled') return false
      if (status === 'not_started') return true
      if (!skipDebug && debugStatus !== 'debugged') return true
      return false
    },
    canShowResumeButton() {
      if (!this.isPausedOrCancelledStatus()) return false
      return this.isCurrentUserCreator() || this.isCurrentUserDeveloper()
    },
    async handleResumeOrder() {
      if (!this.canShowResumeButton()) return
      if (!this.id) return
      if (typeof uni !== 'undefined' && uni && typeof uni.showModal === 'function') {
        const confirmRes = await new Promise((resolve) => {
          uni.showModal({
            title: '确认恢复工单',
            content: '恢复后工单将继续按原流程处理，是否继续？',
            success: (res) => resolve(res),
            fail: () => resolve(null)
          })
        })
        if (!confirmRes || !confirmRes.confirm) {
          return
        }
      }
      const uname = this.getCurrentUsername()
      if (!uname) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '未获取到当前用户信息',
            icon: 'none'
          })
        }
        return
      }
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'resumeWorkOrder',
            data: {
              id: this.id,
              operatorUsername: uname
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (!rr || rr.code !== 200) {
          const msg = rr && rr.message ? String(rr.message) : '操作失败'
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: msg,
              icon: 'none'
            })
          }
          return
        }
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '您的工单已恢复',
            icon: 'success'
          })
        }
        if (typeof uni !== 'undefined' && uni && typeof uni.showModal === 'function') {
          uni.showModal({
            title: '提示',
            content: '您的工单已恢复，如果需要更改施工人员，请在工单详情页转派施工人员。',
            showCancel: false
          })
        }
        await this.loadDetail()
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '操作失败',
            icon: 'none'
          })
        }
      }
    },
    async handleTransferWorker() {
      if (!this.canShowTransferWorkerButton()) return
      if (!this.id) return
      const uname = this.getCurrentUsername()
      if (!uname) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '未获取到当前用户信息',
            icon: 'none'
          })
        }
        return
      }
      let company = ''
      try {
        if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
          const raw = uni.getStorageSync('current_user')
          const cur = raw != null ? raw : {}
          company = cur && cur.company ? String(cur.company) : ''
        }
      } catch (e) {}
      let options = []
      try {
        const res = await uniCloud.callFunction({
          name: 'users',
          data: {
            action: 'getByRole',
            data: {
              role: 'worker',
              company
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && Array.isArray(rr.data)) {
          options = rr.data
            .map((u) => {
              const nameStr = u && u.name != null ? String(u.name) : ''
              const userStr = u && u.username != null ? String(u.username) : ''
              const base = nameStr.trim().length > 0 ? nameStr.trim() : userStr.trim()
              return {
                label: base,
                username: userStr
              }
            })
            .filter((it) => it && it.username)
        }
      } catch (e) {}
      if (!Array.isArray(options) || options.length === 0) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '暂无可用施工人员',
            icon: 'none'
          })
        }
        return
      }
      const currentWorker = this.detail && this.detail.workerUsername ? String(this.detail.workerUsername) : ''
      const itemList = options.map((it) => it.label || it.username)
      let selectIndex = -1
      if (typeof uni !== 'undefined' && uni && typeof uni.showActionSheet === 'function') {
        try {
          const res = await new Promise((resolve) => {
            uni.showActionSheet({
              itemList,
              success: (r) => resolve(r),
              fail: () => resolve(null)
            })
          })
          if (!res || typeof res.tapIndex === 'undefined') {
            return
          }
          selectIndex = res.tapIndex
        } catch (e) {
          selectIndex = -1
        }
      }
      if (selectIndex == null || selectIndex < 0 || selectIndex >= options.length) {
        return
      }
      const selected = options[selectIndex]
      if (!selected || !selected.username) {
        return
      }
      const targetUsername = String(selected.username)
      const targetName = selected.label || targetUsername
      if (currentWorker && currentWorker === targetUsername) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '请选择不同的施工人员',
            icon: 'none'
          })
        }
        return
      }
      if (typeof uni !== 'undefined' && uni && typeof uni.showModal === 'function') {
        const confirmRes = await new Promise((resolve) => {
          uni.showModal({
            title: '确认转派施工人员',
            content: '确定将施工人员转派为：' + targetName + '？',
            success: (r) => resolve(r),
            fail: () => resolve(null)
          })
        })
        if (!confirmRes || !confirmRes.confirm) {
          return
        }
      }
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'transferWorker',
            data: {
              id: this.id,
              operatorUsername: uname,
              workerUsername: targetUsername,
              workerName: targetName
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (!rr || rr.code !== 200) {
          const msg = rr && rr.message ? String(rr.message) : '转派失败'
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: msg,
              icon: 'none'
            })
          }
          return
        }
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '施工人员已转派',
            icon: 'success'
          })
        }
        await this.loadDetail()
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '转派失败',
            icon: 'none'
          })
        }
      }
    },
    async handleCancelOrderByCreator() {
      if (!this.canShowCancelOrderButton()) return
      if (!this.id) return
      const uname = this.getCurrentUsername()
      if (!uname) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '未获取到当前用户信息',
            icon: 'none'
          })
        }
        return
      }
      if (typeof uni !== 'undefined' && uni && typeof uni.showModal === 'function') {
        const confirmRes = await new Promise((resolve) => {
          uni.showModal({
            title: '确认撤销工单',
            content: '撤销后施工工单和调试工单将同时作废，是否继续？',
            success: (r) => resolve(r),
            fail: () => resolve(null)
          })
        })
        if (!confirmRes || !confirmRes.confirm) {
          return
        }
      }
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'cancelOrderByCreator',
            data: {
              id: this.id,
              operatorUsername: uname
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (!rr || rr.code !== 200) {
          const msg = rr && rr.message ? String(rr.message) : '撤销失败'
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: msg,
              icon: 'none'
            })
          }
          return
        }
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '工单已撤销',
            icon: 'success'
          })
        }
        await this.loadDetail()
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '撤销失败',
            icon: 'none'
          })
        }
      }
    },
    canHandlePauseCancelRequest() {
      return this.hasPendingPauseCancelRequest() && (this.isCurrentUserCreator() || this.isCurrentUserDeveloper())
    },
    async handleApprovePauseCancel() {
      if (!this.canHandlePauseCancelRequest()) return
      if (!this.id) return
      const uname = this.getCurrentUsername()
      if (!uname) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '未获取到当前用户信息',
            icon: 'none'
          })
        }
        return
      }
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'approvePauseOrCancel',
            data: {
              id: this.id,
              operatorUsername: uname
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (!rr || rr.code !== 200) {
          const msg = rr && rr.message ? String(rr.message) : '操作失败'
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: msg,
              icon: 'none'
            })
          }
          return
        }
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '已同意申请',
            icon: 'success'
          })
        }
        await this.loadDetail()
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '操作失败',
            icon: 'none'
          })
        }
      }
    },
    async handleRejectPauseCancel() {
      if (!this.canHandlePauseCancelRequest()) return
      if (!this.id) return
      const uname = this.getCurrentUsername()
      if (!uname) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '未获取到当前用户信息',
            icon: 'none'
          })
        }
        return
      }
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'rejectPauseOrCancel',
            data: {
              id: this.id,
              operatorUsername: uname
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (!rr || rr.code !== 200) {
          const msg = rr && rr.message ? String(rr.message) : '操作失败'
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: msg,
              icon: 'none'
            })
          }
          return
        }
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '已拒绝申请',
            icon: 'success'
          })
        }
        await this.loadDetail()
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '操作失败',
            icon: 'none'
          })
        }
      }
    },
    goPauseRequestPage() {
      if (!this.canApplyPauseCancel()) return
      if (!this.id) return
      if (typeof uni === 'undefined' || !uni || typeof uni.navigateTo !== 'function') return
      uni.navigateTo({
        url: `/pages/project/pause-request?id=${encodeURIComponent(this.id)}`
      })
    },
    goStartPage() {
      if (!this.canEditStartWork()) return
      if (!this.id) return
      if (typeof uni === 'undefined' || !uni || typeof uni.navigateTo !== 'function') return
      uni.navigateTo({
        url: `/pages/project/start?id=${encodeURIComponent(this.id)}`
      })
    },
    goJudgePage() {
      if (!this.canEditJudge()) return
      if (!this.id) return
      if (typeof uni === 'undefined' || !uni || typeof uni.navigateTo !== 'function') return
      uni.navigateTo({
        url: `/pages/project/judge?id=${encodeURIComponent(this.id)}`
      })
    },
    goFinishPage() {
      if (!this.canEditFinish()) return
      if (!this.id) return
      if (typeof uni === 'undefined' || !uni || typeof uni.navigateTo !== 'function') return
      uni.navigateTo({
        url: `/pages/project/finish?id=${encodeURIComponent(this.id)}`
      })
    },
    async handleArchiveOrder() {
      if (!this.getCanArchive()) return
      if (!this.id) return
      const uname = this.getCurrentUsername()
      if (!uname) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '未获取到当前用户信息',
            icon: 'none'
          })
        }
        return
      }
      try {
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'archive',
            data: {
              id: this.id,
              operatorUsername: uname
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (!rr || rr.code !== 200) {
          const msg = rr && rr.message ? String(rr.message) : '归档失败'
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: msg,
              icon: 'none'
            })
          }
          return
        }
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '工单已归档',
            icon: 'success'
          })
        }
        await this.loadDetail()
      } catch (e) {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '归档失败',
            icon: 'none'
          })
        }
      }
    },
    handleBack() {
      if (typeof uni !== 'undefined' && uni && typeof uni.navigateBack === 'function') {
        uni.navigateBack()
      } else if (typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
        uni.navigateTo({ url: '/pages/project/index' })
      }
    },
    handleAppShareWorkOrder() {
      if (typeof uni === 'undefined' || !uni || typeof uni.share !== 'function') {
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '当前端不支持分享',
            icon: 'none'
          })
        }
        return
      }
      const d = this.detail || {}
      const id = this.id || d.id || d._id || ''
      if (!id) {
        uni.showToast({
          title: '缺少工单ID，无法分享',
          icon: 'none'
        })
        return
      }
      const projectName = d.projectName || ''
      const orderStatus = this.getStatusText(d.status)
      const parts = []
      if (projectName) parts.push(projectName)
      if (orderStatus) parts.push(orderStatus)
      const summary = parts.length ? '工单：' + parts.join(' - ') : '工单详情'
      const imageUrl = 'https://img-cdn-qiniu.dcloud.net.cn/uniapp/images/uni@2x.png'
      const base =
        'https://static-mp-7d898714-5e3c-4cee-bbb9-a73144e7f440.next.bspapp.com/uni-universallinks/__UNI__773152B/'
      const href = base + '?type=work&id=' + encodeURIComponent(id)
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
            const msg = e && e.errMsg ? String(e.errMsg) : '分享失败'
            uni.showToast({
              title: msg,
              icon: 'none'
            })
          }
        }
      })
    },
    async enrichDetailWithProjectInfo(detail) {
      if (!detail) return detail
      const company =
        detail.creatorCompany != null ? String(detail.creatorCompany) : ''
      const projectInfoId =
        detail.projectInfoId != null ? String(detail.projectInfoId).trim() : ''
      try {
        let item = null
        if (projectInfoId) {
          const byIdRes = await uniCloud.callFunction({
            name: 'project-info',
            data: {
              action: 'getById',
              data: {
                id: projectInfoId
              }
            }
          })
          const byId = byIdRes && byIdRes.result ? byIdRes.result : null
          if (byId && byId.code === 200 && byId.data) {
            item = byId.data
          }
        }
        if (!item) {
          const nameRaw =
            detail.projectName != null ? String(detail.projectName) : ''
          const keyword = nameRaw.trim()
          if (!keyword) return detail
          const res = await uniCloud.callFunction({
            name: 'project-info',
            data: {
              action: 'search',
              data: {
                keyword,
                company,
                limit: 1
              }
            }
          })
          const rr = res && res.result ? res.result : null
          if (!rr || rr.code !== 200 || !Array.isArray(rr.data) || !rr.data.length) {
            return detail
          }
          item = rr.data[0] || null
        }
        if (!item) return detail
        const next = Object.assign({}, detail)
        const latestName = item.name != null ? String(item.name) : ''
        if (latestName) {
          next.projectName = latestName
        }
        const latestType =
          item.projectType != null ? String(item.projectType) : ''
        if (latestType) {
          next.projectType = latestType
        }
        const latestArea =
          item.workArea != null ? String(item.workArea) : ''
        if (latestArea) {
          next.workArea = latestArea
        }
        const attachments = Array.isArray(item.attachments)
          ? item.attachments
          : []
        if (attachments.length) {
          next.attachments = attachments
        }
        return next
      } catch (e) {
        return detail
      }
    },
    async loadDetail() {
      if (!this.id) return
      try {
        this.loading = true
        const res = await uniCloud.callFunction({
          name: 'work-order',
          data: {
            action: 'detail',
            data: {
              id: this.id,
              username: this.resolveRequestUsername()
            }
          }
        })
        const rr = res && res.result ? res.result : null
        if (rr && rr.code === 200 && rr.data) {
          let detail = rr.data
          detail = await this.enrichDetailWithProjectInfo(detail)
          this.detail = detail
          await this.prepareAttachmentThumbnails(detail)
        } else {
          this.detail = null
          if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
            uni.showToast({
              title: rr && rr.message ? String(rr.message) : '未找到工单',
              icon: 'none'
            })
          }
        }
      } catch (e) {
        this.detail = null
        if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
          uni.showToast({
            title: '加载失败',
            icon: 'none'
          })
        }
      } finally {
        this.loading = false
      }
    }
  }
}
</script>

<style>
  .container {
    background-color: #ffffff;
    padding: 0 20px 20px;
    box-sizing: border-box;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }

  /* #ifdef H5 */
  .container {
    margin: 0 auto;
  }

  @media screen and (min-width: 768px) {
    .container {
      max-width: 50%;
    }
  }
  /* #endif */

  .system-header {
    background-color: #f8f9fa;
    padding: 12px 0 16px;
    border-bottom: 1px solid #e9ecef;
    width: 100%;
  }

  .header-inner {
    position: relative;
    padding: 0 16px;
    box-sizing: border-box;
    height: 40px;
  }

  .header-actions {
    position: absolute;
    right: 16px;
    top: 50%;
    transform: translateY(-50%);
    display: flex;
    flex-direction: row;
    align-items: center;
  }

  .title-container {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .system-title {
    font-size: 24px;
    font-weight: 700;
    color: #2c3e50;
    margin-bottom: 4px;
    text-align: center;
  }

  .title-underline {
    width: 80px;
    height: 4px;
    background: linear-gradient(90deg, #4e73df, #00b4d8);
    border-radius: 2px;
  }

  .header-icon-btn {
    padding: 3px 8px;
    border-radius: 5px;
    background-color: #52a760;
    border: none;
    color: #ffffff;
    font-size: 10px;
    line-height: 1.2;
  }

  .content {
    padding-top: 8px;
  }

  .section {
    margin-bottom: 16px;
  }

  .section-title {
    display: block;
    text-align: center;
    font-size: 12px;
    font-weight: 700;
    margin-bottom: 8px;
    color: #333;
  }

  .content-title {
    display: block;
    text-align: center;
    font-weight: 700;
  }

  .card {
    padding: 10px 12px;
    border-radius: 8px;
    background-color: #ffffff;
    border: 1px solid #ddd;
  }

  /* #ifdef H5 */
  .card {
    background-color: #fffcf6;
  }

  .card .section-title,
  .card .basic-title {
    font-size: 16px;
  }

  .card .info-text,
  .card .info-label,
  .card .info-value {
    font-size: 13px;
  }

  .card .status-tag {
    font-size: 13px;
  }

  .card .order-flow-pill-text {
    font-size: 13px;
  }

  .card .order-flow-arrow-text {
    font-size: 16px;
  }

  .card .order-flow-current-text {
    font-size: 13px;
  }

  .card .order-stamp-text {
    font-size: 12px;
  }

  .card .attachment-label {
    font-size: 14px;
    color: #000000;
  }

  .card .empty-text {
    font-size: 18px;
  }

  .card .loading-text {
    font-size: 18px;
  }

  .card .edit-textarea {
    font-size: 12px;
  }

  .card .attachment-count,
  .card .small-btn {
    font-size: 16px;
  }

  .card .btn {
    font-size: 16px;
  }

  .card .pause-apply-btn {
    font-size: 15px;
  }

  .card .attach-icon-text {
    font-size: 14px;
  }
  /* #endif */

  .pause-request-card {
    border: 1px solid #ffe58f;
    background-color: #f1f1e6;
  }

  .event-record-card {
    border: 1px solid #ffe58f;
    background-color: #fffbe6;
  }

  .basic-title {
    display: block;
    text-align: center;
    font-weight: 700;
    margin-bottom: 10px;
  }

  .info-row {
    display: flex;
    flex-direction: row;
    margin-bottom: 6px;
  }

  .info-text {
    font-size: 10px;
    color: #222;
  }

  .info-row.single-row .info-label {
    width: 80px;
  }

  .info-row.single-row .info-value {
    flex: 1;
  }

  .info-col {
    flex: 1;
  }

  .info-col .info-label {
    display: inline-block;
    width: 70px;
  }

  .info-col .info-value {
    font-size: 10px;
    color: #222;
  }

  .basic-card .info-label,
  .basic-card .info-value {
    font-size: 10px;
  }

  .basic-card .info-text {
    font-size: 10px;
    color: #222;
  }

  /* #ifdef H5 */
  .basic-card .info-label,
  .basic-card .info-value,
  .basic-card .info-text {
    font-size: 14px;
  }
  /* #endif */

  .order-stamp-basic-wrapper {
    position: absolute;
    top: 6px;
    right: 10px;
  }

  .basic-card {
    position: relative;
  }

  .order-stamp-timeout {
    border-color: #ff3b30;
    color: #ff3b30;
  }

  .order-stamp-warning {
    border-color: #ffc107;
    color: #ffc107;
  }

  .status-tag {
    padding: 0;
    border-radius: 0;
    font-size: 11px;
    color: #333;
    text-align: center;
    background-color: transparent;
  }

  .status-tag-link {
    text-decoration: underline;
  }

  .status-not-started {
    color: #ff3b30;
  }

  .status-in-progress {
    color: #ff9500;
    font-weight: 700;
  }

  .status-preparing {
    color: #007bff;
  }

  .status-archived {
    color: #28a745;
  }

  .archive-review-highlight-rejected {
    color: #ff3b30;
    font-weight: 700;
  }

  .pause-status-pending {
    color: #ff9500;
  }

  .pause-status-approved {
    color: #28a745;
  }

  .pause-status-rejected {
    color: #ff3b30;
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

  .order-stamp-wrapper {
    margin-top: 8px;
    display: flex;
    justify-content: center;
  }

  .order-stamp {
    padding: 5px 15px;
    border-radius: 4px;
    border-width: 2px;
    border-style: solid;
    transform: rotate(-8deg);
    opacity: 0.9;
  }

  .order-stamp-paused {
    border-color: #8e44ad;
    color: #8e44ad;
  }

  .order-stamp-cancelled {
    border-color: #ff3b30;
    color: #ff3b30;
  }

  .order-stamp-text {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 2px;
  }

  .attachment-grid {
    display: flex;
    flex-wrap: wrap;
    margin: 0 -4px;
  }

  .attachment-block {
    margin-top: 10px;
  }

  .finish-attachments-group .attachment-panel + .attachment-panel {
    margin-top: 8px;
    padding-top: 8px;
    border-top: 1px dashed #e0e0e0;
  }

  .attachment-split {
    display: flex;
    flex-direction: row;
    justify-content: space-between;
  }

  .attachment-panel {
    flex: 1;
  }

  .attachment-label {
    font-size: 14px;
  color: #333;
    margin-bottom: 4px;
    display: block;
  }

  .attachment-item {
    width: 25%;
    padding: 8px 4px;
    box-sizing: border-box;
    align-items: center;
    justify-content: center;
  }

  .attachment-grid-plan-3 .attachment-item {
    width: 33.3333%;
  }

  .attachment-grid-design-2 .attachment-item {
    width: 50%;
  }

  .attachment-grid-design-2 .attachment-name {
    font-size: 10px;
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
    width: 32px;
    height: 32px;
    border-radius: 4px;
    border: 1px solid #4a90e2;
    background-color: #f0f6ff;
    color: #4a90e2;
    margin: 0 auto 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
  }

  .attach-icon-text {
    font-size: 10px;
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

  .content-box {
    padding: 4px 10px;
    border-radius: 4px;
    border: 1px solid #ddd;
    background-color: #fafafa;
    min-height: 30px;
  }

  .content-text {
    font-size: 14px;
    color: #333;
    line-height: 1.5;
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

  .empty-text {
    font-size: 14px;
    color: #999;
  }

  .link-text {
    color: #1a64bf;
    text-decoration: underline;
  }

  .remark-card .info-text {
    font-size: 12px;
  }

  .loading-text {
    font-size: 14px;
    color: #666;
  }

  .edit-block {
    margin-top: 8px;
  }

  .edit-textarea {
    width: 100%;
    min-height: 70px;
    padding: 6px 8px;
    border-radius: 4px;
    border: 1px solid #ddd;
    font-size: 13px;
    box-sizing: border-box;
    background-color: #fff;
    margin-bottom: 8px;
  }

  .edit-attachment-header {
    display: flex;
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 4px;
  }

  .attachment-count {
    font-size: 12px;
    color: #666;
  }

  .small-btn {
    margin-top: 6px;
    padding: 6px 10px;
    border-radius: 4px;
    border: 1px solid #4e73df;
    background-color: #4e73df;
    color: #ffffff;
    font-size: 12px;
  }

  .small-btn.primary {
    border-color: #4e73df;
    background-color: #4e73df;
  }

  .bottom-actions {
    padding: 8px 12px;
    background-color: rgba(255, 255, 255, 0.95);
    display: flex;
    justify-content: center;
    box-sizing: border-box;
    flex-wrap: wrap;
  }

  /* #ifdef H5 */
  .bottom-actions {
    width: 50%;
    margin: 0 auto;
  }
  /* #endif */

  .btn {
    flex: 0 0 calc((100% - 8px) / 3);
    height: 36px;
    line-height: 36px;
    text-align: center;
    border-radius: 4px;
    font-size: 12px;
    margin: 4px 0;
  }

  .btn:not(:nth-child(3n)) {
    margin-right: 4px;
  }

  .btn.cancel {
    border: 1px solid #ccc;
    background-color: #f1f3f4;
    color: #333;
  }

  .btn.submit {
    border: none;
    background-color: #4e73df;
    color: #fff;
  }

  .share-btn {
    background-color: #1cc88a;
    border-color: #1cc88a;
    color: #fff;
  }

  .btn.cancel.danger {
    border-color: #ff3b30;
    background-color: #ff3b30;
    color: #fff;
  }

  .pause-apply-btn {
    font-size: 11px;
    padding: 0 2px;
  }

  .finish-submit-btn {
    padding: 0 1px;
    white-space: nowrap;
    font-size: 11px;
  }

  .start-work-btn,
  .transfer-worker-btn {
    padding: 0 2px;
    white-space: nowrap;
    font-size: 11px;
  }
</style>
