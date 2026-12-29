<template>
  <!-- 投审议题材料只弹出系统文件选择框，不展示生成页面 -->
  <input
    v-if="visible && props.actionKey === 'upload-audit-topic'"
    ref="auditTopicFileInputRef"
    type="file"
    accept=".zip,application/zip,application/x-zip-compressed"
    style="display: none"
    @change="onAuditTopicFileChange"
    @cancel="emit('close')"
  />
  <div
    v-if="visible && props.actionKey === 'upload-audit-topic' && generating"
    class="audit-topic-upload-mask"
  >
    <div class="audit-topic-upload-card">
      <div class="audit-topic-upload-title">正在上传投审议题材料</div>
      <div class="audit-topic-upload-filename">{{ auditTopicFileName }}</div>
      <el-progress :percentage="auditTopicProgress" :stroke-width="10" />
      <div class="audit-topic-upload-status">{{ auditTopicStatusText }}</div>
      <div class="audit-topic-upload-tip">请保持页面开启，上传完成后会自动保存文件记录</div>
    </div>
  </div>
  <transition name="slide-up">
    <div v-if="visible && props.actionKey !== 'upload-audit-topic'" class="generate-panel">
      <!-- 顶部 Header -->
      <div class="gp-header">
        <div class="gp-header-left">
          <el-button link class="gp-back-btn" @click="handleClose">
            <el-icon><ArrowLeft /></el-icon>
          </el-button>
          <span class="gp-title">{{ title }}</span>
        </div>
        <div class="gp-header-right">
          <el-button v-if="props.actionKey !== 'upload-audit-topic'" link type="primary" :disabled="!generated" @click="handlePrint">
            打印
          </el-button>
          <el-button link type="primary" :disabled="!generated || !generatedFilePath" @click="handleDownloadAll">
            下载所有文件
          </el-button>
        </div>
      </div>

      <!-- 主体内容 -->
      <div class="gp-body">
        <!-- ================= 左侧表单区 ================= -->
        <div class="gp-form-side">
          
          <!-- ★ 情况 A：竞配申请文件专属表单 -->
          <div v-if="isCompetitive" class="gp-form-inner comp-form-inner">
            
            <!-- 竞配申报 -->
            <div class="form-row">
              <span class="form-label required" style="color:#e6a23c;">竞配申报</span>
              <div class="form-control flex-between">
                <el-select 
                  v-model="compForm.competitiveFileId" 
                  filterable remote 
                  :remote-method="(q) => fetchCompReportList(q)" 
                  :loading="compReportLoading" 
                  placeholder="请选择申报文件" 
                  class="flex-1"
                  @visible-change="(v) => handleDropdownVisibleChange(v, 'comp')"
                  @change="checkAndFetchScore"
                >
                  <el-option v-for="item in compReportOptions" :key="item.id" :label="item.reportProjectName || item.fileName" :value="item.id">
                    <template #default>
                      <span class="report-option-content">
                        <span class="report-option-name">{{ item.reportProjectName || item.fileName }}</span>
                        <span v-if="item.createTime || item.extraFields?.createTime" class="report-option-date">{{ formatReportCreateDate(item.createTime || item.extraFields?.createTime) }}</span>
                      </span>
                    </template>
                  </el-option>
                </el-select>
                <span class="link-text" @click="handleUploadCompetitiveFile">添加申报文件</span>
              </div>
            </div>

            <!-- 可研报告（★ 修改点：竞配这里用 reportProjectId） -->
            <div class="form-row">
              <span class="form-label">可研报告</span>
              <div class="form-control report-ref-row">
                <el-select 
                  v-model="compForm.reportId" 
                  filterable remote 
                  :remote-method="(q) => fetchReportList(q)" 
                  :loading="reportLoading" 
                  placeholder="请选择可研报告" 
                  class="flex-1"
                  @visible-change="(v) => handleDropdownVisibleChange(v, 'feasibility')"
                  @change="checkAndFetchScore"
                >
                  <el-option
                    v-for="item in reportOptions"
                    :key="item.id"
                    :label="item.reportProjectName || item.fileName"
                    :value="item.reportProjectId || item.id"
                  >
                    <template #default>
                      <span class="report-option-content">
                        <span class="report-option-name">{{ item.reportProjectName || item.fileName }}</span>
                        <span v-if="item.createTime || item.extraFields?.createTime" class="report-option-date">{{ formatReportCreateDate(item.createTime || item.extraFields?.createTime) }}</span>
                      </span>
                    </template>
                  </el-option>
                </el-select>
              </div>
            </div>

            <!-- 资源报告：引用当前 AI 项目已生成的风资源评估报告 -->
            <div class="form-row">
              <span class="form-label required">资源报告</span>
              <div class="form-control">
                <el-select
                  v-model="compForm.resourceId"
                  filterable remote
                  :remote-method="fetchResourceReportList"
                  :loading="resourceReportLoading"
                  placeholder="请选择风资源评估报告"
                  class="flex-1"
                  @visible-change="(v) => handleDropdownVisibleChange(v, 'resource')"
                  @change="checkAndFetchScore"
                >
                  <el-option
                    v-for="item in resourceReportOptions"
                    :key="item.id"
                    :label="item.reportProjectName || item.fileName"
                    :value="item.reportProjectId || item.id"
                  >
                    <template #default>
                      <span class="report-option-content">
                        <span class="report-option-name">{{ item.reportProjectName || item.fileName }}</span>
                        <span v-if="item.createTime || item.extraFields?.createTime" class="report-option-date">{{ formatReportCreateDate(item.createTime || item.extraFields?.createTime) }}</span>
                      </span>
                    </template>
                  </el-option>
                </el-select>
              </div>
            </div>

            <!-- 是否取得测风塔 -->
            <div class="form-row">
              <span class="form-label" style="width: 260px; line-height: 1.4; padding-top: 4px; text-align: left;">
                是否已取得测风塔服务采购合同<br/>(包括测风塔坐标描述)及发票复印件
              </span>
              <el-select v-model="compForm.hasContract" style="width: 120px" @change="checkAndFetchScore">
                <el-option label="是" value="1" />
                <el-option label="否" value="0" />
              </el-select>
            </div>

            <!-- 申报企业 -->
            <div class="form-row">
              <span class="form-label required" style="color:#e6a23c;">申报企业</span>
              <div class="form-control flex-between">
                <el-select v-model="compForm.companyId" placeholder="请选择企业" class="flex-1" :loading="companyOptionsLoading" @change="checkAndFetchScore">
                  <el-option v-for="item in companyOptions" :key="item.id" :label="item.name" :value="String(item.id)" />
                </el-select>
                <span class="link-text" @click="handleOpenCompanyInfo">企业信息</span>
              </div>
            </div>

            <!-- 竞配评分表格 -->
                        <!-- 竞配评分表格 -->
            <div class="form-row mt-4">
              <span class="form-label required" style="color:#e6a23c;">竞配评分</span>
            </div>
            <div class="score-table-wrap" v-loading="fetchingScore">
              <table class="score-table">
                <thead v-if="scoreTableData.length > 1">
                  <tr>
                    <th width="45">{{ scoreTableData[0][0] }}</th>
                    <th width="120">{{ scoreTableData[0][1] }}</th>
                    <th width="120">{{ scoreTableData[0][2] }}</th>
                    <th>{{ scoreTableData[0][3] }}</th>
                    <th width="50">{{ scoreTableData[0][4] }}</th>
                  </tr>
                </thead>
                <tbody>
                  <!-- 渲染数据行（跳过第一行表头） -->
                  <template v-if="scoreTableData.length > 1">
                    <tr v-for="(row, index) in scoreTableData.slice(1)" :key="index">
                      <td align="center">{{ row[0] }}</td>
                      <td
                        v-if="shouldShowScoreProjectCell(index)"
                        :rowspan="getScoreProjectRowSpan(index)"
                        class="score-project-cell"
                      >
                        {{ row[1] }}
                      </td>
                      <td align="center">{{ row[2] }}</td>
                      <td>
                        <div class="desc-text">{{ row[3] }}</div>
                      </td>
                      <td align="center">{{ row[4] }}</td>
                    </tr>
                  </template>
                  <tr v-else>
                    <td colspan="5" align="center" class="empty-tip">请先完善上方必填项以获取评分数据</td>
                  </tr>
                  <!-- 总计行 -->
                  <tr class="total-row">
                    <td colspan="3" align="center">总计</td>
                    <td align="center">/</td>
                    <td align="center">{{ totalScore }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- 申报承诺书 -->
            <div class="form-row mt-4">
              <span class="form-label required" style="color:#e6a23c;">申报承诺书</span>
              <div class="form-control">
                <span class="link-text" style="margin-right: 12px;">上传附件</span>
                <span class="danger-text">严禁上传国家秘密文件，违规必究</span>
                <div class="upload-tip">支持pdf格式数据（最多上传1个），非必填</div>
              </div>
            </div>

            <div class="gp-form-actions">
              <el-button type="primary" class="generate-btn" :loading="generating" @click="handleGenerate">
                开始生成
              </el-button>
            </div>
          </div>

          <!-- ★ 情况 B：常规表单（立项、投决、请示等，这里用 item.id） -->
          <div v-else class="gp-form-inner">
            <div class="form-row">
              <span class="form-label required">{{ ['gen-filing-report', 'gen-approval-doc'].includes(props.actionKey) ? '选择可研报告' : '引用项目报告' }}</span>
              <div class="form-control report-ref-row">
                <el-select v-model="form.reportType" class="report-type-select" disabled>
                  <el-option label="可研报告" value="FEASIBILITY_STUDY" />
                </el-select>
                <el-select v-model="selectedReportId" class="report-ref-select" filterable remote :remote-method="fetchReportList" :loading="reportLoading || feasibilityRateLoading" placeholder="请选择可研报告" @visible-change="(v) => handleDropdownVisibleChange(v, 'feasibility')" @change="handleFeasibilityReportChange">
                  <el-option
                    v-for="item in reportOptions"
                    :key="item.id"
                    :label="`${item.reportProjectName || item.fileName} (${item.reportProjectCode || '-'})`"
                    :value="item.id"
                  >
                    <template #default>
                      <span class="report-option-content">
                        <span class="report-option-name">{{ item.reportProjectName || item.fileName }} ({{ item.reportProjectCode || '-' }})</span>
                        <span v-if="item.createTime || item.extraFields?.createTime" class="report-option-date">{{ formatReportCreateDate(item.createTime || item.extraFields?.createTime) }}</span>
                      </span>
                    </template>
                  </el-option>
                </el-select>
              </div>
            </div>

            <template v-if="props.actionKey === 'gen-audit-notice'">
              <div class="form-section-title">投审会通知信息</div>
              <div class="form-row">
                <span class="form-label">生成日期</span>
                <el-date-picker
                  v-model="meetingForm.generateDate"
                  type="date"
                  value-format="YYYY-MM-DD"
                  format="YYYY年MM月DD日"
                  placeholder="不填写则默认当前日期"
                  class="form-control"
                  style="width: 100%"
                />
              </div>
              <div class="form-row meeting-time-row">
                <span class="form-label">会议时间</span>
                <div class="form-control meeting-time-inline">
                  <el-date-picker
                    v-model="meetingForm.meetingDate"
                    type="date"
                    value-format="YYYY-MM-DD"
                    format="YYYY年MM月DD日"
                    placeholder="选择会议日期"
                    class="meeting-date-picker"
                  />
                  <el-time-picker
                    v-model="meetingForm.timeRange"
                    is-range
                    range-separator="至"
                    start-placeholder="开始时间"
                    end-placeholder="截止时间"
                    value-format="HH:mm:ss"
                    format="HH:mm:ss"
                    class="meeting-range-picker"
                  />
                </div>
              </div>
              <div class="form-row">
                <span class="form-label">会议地点</span>
                <el-select
                  v-model="meetingForm.meetingLocation"
                  placeholder="请选择会议地点"
                  class="form-control"
                  clearable
                >
                  <el-option
                    v-for="item in MEETING_LOCATION_OPTIONS"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </div>
              <div class="form-row">
                <span class="form-label">参会人员</span>
                <el-input
                  v-model="meetingForm.attendees"
                  type="textarea"
                  :rows="4"
                  maxlength="1000"
                  show-word-limit
                  resize="vertical"
                  placeholder="请输入参会人员，多个姓名可用顿号、逗号或换行分隔"
                  class="form-control"
                />
              </div>
            </template>

            <div class="form-row" v-if="props.actionKey !== 'gen-audit-notice' && props.actionKey !== 'gen-filing-report'">
              <span class="form-label required">{{ companyLabel1 }}</span>
              <el-select v-model="form.applyCompany" placeholder="请选择" class="form-control" value-key="id" :loading="companyOptionsLoading">
                <el-option v-for="item in companyOptions" :key="item.id" :label="item.name" :value="item" />
              </el-select>
            </div>

            <div class="form-row" v-if="props.actionKey !== 'gen-audit-notice' && !['gen-invest-commitment', 'gen-approval-doc', 'gen-filing-report'].includes(props.actionKey)">
              <span class="form-label required">{{ companyLabel2 }}</span>
              <el-select v-model="form.requestCompany" placeholder="请选择" class="form-control" value-key="id" :loading="companyOptionsLoading">
                <el-option v-for="item in companyOptions" :key="item.id" :label="item.name" :value="item" />
              </el-select>
            </div>

            <template v-if="['gen-application', 'gen-letter'].includes(props.actionKey)">
              <div class="form-section-title">前期工作计划</div>
              <div class="form-row"><span class="form-label">取得项目核准日期</span><el-date-picker v-model="form.approvalDate" type="date" value-format="YYYY-MM-DD" class="form-control" style="width: 100%" /></div>
              <div class="form-row"><span class="form-label">取得可研审查日期</span><el-date-picker v-model="form.reviewDate" type="date" value-format="YYYY-MM-DD" class="form-control" style="width: 100%" /></div>
              <div class="form-row"><span class="form-label">完成项目投资决策日期</span><el-date-picker v-model="form.decisionDate" type="date" value-format="YYYY-MM-DD" class="form-control" style="width: 100%" /></div>
              <div class="form-section-title">前期费用计划</div>
              <div class="form-row"><span class="form-label">拟申请前期费用</span><div class="form-control with-unit"><el-input v-model="form.applyFee" type="number" /><span class="unit">万元</span></div></div>
              <div class="form-row"><span class="form-label">本年预计发送费用</span><div class="form-control with-unit"><el-input v-model="form.estimateFee" type="number" /><span class="unit">万元</span></div></div>
            </template>

            <div class="form-row" v-if="! ['gen-invest-commitment', 'gen-audit-notice', 'gen-filing-report', 'gen-approval-doc'].includes(props.actionKey)">
              <span class="form-label">联系人</span>
              <div class="contact-row">
                <el-input v-model="form.contactName" placeholder="姓名" />
                <el-input v-model="form.contactPhone" placeholder="电话" />
              </div>
            </div>

            <div class="gp-form-actions">
              <el-button type="primary" class="generate-btn" :loading="generating" @click="handleGenerate">
                开始生成
              </el-button>
            </div>
          </div>
        </div>

        <!-- ================= 右侧预览区 ================= -->
        <div class="gp-preview-side">
          <div class="gp-preview-header">
            <span class="preview-title">文件预览</span>
          </div>
          <div class="gp-preview-body">
            <div v-if="!generating && !generated" class="preview-empty">
              点击「开始生成」后预览文件
            </div>
            <!-- 生成内容一旦就绪，立即挂载预览容器；此时 OSS 上传/落库可能仍在进行 -->
            <div v-else-if="generated" class="preview-content">
              <div class="preview-word-wrap">
                <div ref="wordContainer" class="docx-preview-container"></div>
              </div>
            </div>
            <div v-else-if="generating" class="preview-loading">
              <el-skeleton :rows="10" animated />
              <div class="loading-tip">正在生成文件，请稍候...</div>
            </div>
          </div>
        </div>
      </div>

      <!-- ★ 隐藏的竞配文件上传 input -->
      <input
        ref="compFileInputRef"
        type="file"
        accept=".doc,.docx,.pdf"
        style="display: none"
        @change="onCompFileChange"
      />

      <!-- ★ 新增：引入的企业信息弹窗 -->
      <CompanyInfoModal
        v-model:visible="showCompanyModal"
        :company-id="currentCompanyId"
        :company-name="currentCompanyName"
      />
    </div>
  </transition>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick } from 'vue'
import { ArrowLeft, Upload, Document } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { renderAsync } from 'docx-preview'
import Docxtemplater from 'docxtemplater'
import PizZip from 'pizzip'
import { useOssUpload } from '@/components/ossClient/index'
import { downloadFileByUrl } from '@/utils/downloadFile'
import { pageReport, createReport, uploadReport, getParamsData } from '@/api/modules/aiProject'
import * as fileApi from '@/api/modules/projectFile'
import { useStageConfig } from '../js/useStageConfig'
import { createLXReport, createCNSReport, createTZJCReport, createTSHReport, createJPReport } from '@/api/modules/report'
// 引入刚刚写的企业弹窗组件
import CompanyInfoModal from '@/components/companyDialog/index.vue'

const props = defineProps({
  visible: { type: Boolean, default: false },
  project: { type: Object, default: null },
  actionKey: { type: String, default: '' },
  subCode: { type: String, default: '' },
  aiDetail: { type: Object, default: null },
  source: { type: String, default: '' },                    // ★
  firstBusinessTitle: { type: String, default: '' },        // ★
  secondaryBusinessTitle: { type: String, default: '' },    // ★
  fileTypeTag: { type: String, default: '' },               // ★
})

const emit = defineEmits(['close', 'generated'])

const isCompetitive = computed(() => ['gen-competitive', 'bidding'].includes(props.actionKey))

const REPORT_TITLE_MAP = {
  'gen-application': '立项申请报告生成',
  'gen-letter': '立项请示函生成',
  'gen-report': '可研审查报告生成',
  'gen-invest-apply': '投资决策申请报告生成',
  'gen-invest-letter': '投资决策请示函生成',
  'gen-invest-commitment': '项目承诺书生成',
  'gen-audit-notice': '投审会通知文件生成',
  'upload-audit-topic': '投审议题材料上传',
  'gen-filing-report': '投资决策备案申请生成',
  'gen-approval-doc': '投资决策批复文件生成',
  'bidding': '竞配申请文件生成',
  'gen-competitive': '竞配申请文件生成',
}

const TEMPLATE_MAP = {
  'gen-application': '/templates/initiation-application.docx',
  'gen-letter': '/templates/initiation-letter.docx',
  'gen-report': '/templates/feasibility-review.docx',
  'gen-invest-apply': '/templates/investment-application.docx',
  'gen-invest-letter': '/templates/investment-letter.docx',
  'gen-invest-commitment': '/templates/investment-commitment.docx',
  'gen-audit-notice': '/templates/投资评审会通知模板.docx',
  'upload-audit-topic': '/templates/audit-topic.docx',
  'gen-filing-report': '/templates/filing-report.docx',
  'gen-approval-doc': '/templates/approval-document.docx',
  'bidding': '/templates/competitive-application.docx',
  'gen-competitive': '/templates/competitive-application.docx',
}

const REPORT_TYPE_MAP = {
  'gen-application': 'PROJECT_INITIATION',
  'gen-letter': 'PROJECT_INITIATION',
  'gen-approval-doc': 'INVESTMENT_DECISION',
  'gen-report': 'FEASIBILITY_STUDY',
  'gen-invest-apply': 'INVESTMENT_DECISION',
  'gen-invest-letter': 'INVESTMENT_DECISION',
  'gen-filing-report': 'INVESTMENT_DECISION',
  'gen-invest-commitment': 'PROJECT_COMMITMENT',
  'gen-audit-notice': 'INVESTMENT_REVIEW_NOTICE',
  'upload-audit-topic': 'INVESTMENT_REVIEW_NOTICE',
  'bidding': 'COMPETITIVE_ALLOCATION',
  'gen-competitive': 'COMPETITIVE_ALLOCATION',
}

const title = computed(() => REPORT_TITLE_MAP[props.actionKey] || '报告生成')
const aiProjectId = computed(
  () => props.project?.aiProjectId ?? props.aiDetail?.rawAiData?.aiProjectId ?? props.project?.id ?? null
)
const templatePath = computed(() => TEMPLATE_MAP[props.actionKey] || '/templates/wind-proposal.docx')

const companyLabel1 = computed(() => {
  if (props.actionKey === 'gen-approval-doc') return '选择公司'
  if (props.actionKey === 'gen-invest-commitment') return '建设公司'
  return '申请公司'
})
const companyLabel2 = computed(() => (props.actionKey === 'gen-invest-commitment' ? '投资公司' : '请示公司'))

// 投资决策阶段所有生成类报告均需先校验所选可研报告的税后资本金内部收益率。
const INVESTMENT_DECISION_ACTIONS = [
  'gen-invest-apply',
  'gen-invest-letter',
  'gen-invest-commitment',
  'gen-audit-notice',
  'gen-filing-report',
  'gen-approval-doc',
]
const needsInvestmentRateCheck = computed(() => INVESTMENT_DECISION_ACTIONS.includes(props.actionKey))
const { getStageIdByCode, getFileItemsByStageId } = useStageConfig()

function unwrapFilePage(response) {
  const payload = response?.data?.code != null
    ? response.data
    : response?.code != null
      ? response
      : response?.data ?? response
  if (payload?.code != null && Number(payload.code) !== 200) {
    throw new Error(payload.msg || '查询投资决策支持性文件失败')
  }
  const data = payload?.data ?? payload
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.list)) return data.list
  if (Array.isArray(data?.records)) return data.records
  if (Array.isArray(data?.rows)) return data.rows
  if (Array.isArray(data?.items)) return data.items
  return []
}

function hasUploadedFile(record) {
  let files = record?.fileUrlList ?? record?.filelist ?? record?.fileList ?? []
  if (typeof files === 'string') {
    try { files = JSON.parse(files) } catch { files = [] }
  }
  if (Array.isArray(files) && files.some(file => {
    if (typeof file === 'string') return !!file.trim()
    return !!(file?.filePath || file?.url || file?.fileUrl || file?.objectKey)
  })) return true
  return !!(record?.filePath || record?.fileUrl || record?.objectKey)
}

async function validateInvestmentDecisionSupportFiles() {
  if (!needsInvestmentRateCheck.value) return true

  try {
    const stageId = await getStageIdByCode('INVESTMENT_DECISION')
    if (!stageId) throw new Error('未获取到投资决策阶段的必要支持性文件配置')

    const configuredItems = await getFileItemsByStageId(stageId)
    const requiredNames = [...new Set(
      (Array.isArray(configuredItems) ? configuredItems : [])
        .map(item => String(item?.name || '').trim())
        .filter(Boolean)
    )]
    if (!requiredNames.length) {
      throw new Error('未配置投资决策阶段的必要支持性文件，暂不能生成报告')
    }

    const response = await fileApi.pageFile({
      pageNo: 1,
      pageSize: 200,
      aiProjectId: aiProjectId.value,
      projectStage: 'INVESTMENT_DECISION',
      firstBusinessTitle: 'INVESTMENT_DECISION_MATERIALS',
    })
    const records = unwrapFilePage(response)
    const uploadedNames = new Set(
      records
        .filter(record => {
          const required = record?.isRequiredUpload
          return required === true || required === 1 || required === '1' || required === 'true'
        })
        .filter(hasUploadedFile)
        .map(record => String(record?.fileTypeTag || '').trim())
        .filter(Boolean)
    )
    const missingNames = requiredNames.filter(name => !uploadedNames.has(name))
    if (missingNames.length) {
      ElMessage.warning(`投资决策阶段必要支持性文件尚未全部上传，请先上传：${missingNames.join('、')}`)
      return false
    }
    return true
  } catch (error) {
    console.error('[投资决策支持性文件校验] 查询失败:', error)
    ElMessage.error(error?.message || '投资决策阶段必要支持性文件校验失败，暂不能生成报告')
    return false
  }
}
const feasibilityRateLoading = ref(false)
const feasibilityRate = ref(null)
const feasibilityRateReportId = ref('')

// ================= 状态管理 =================
// 1. 常规表单
const selectedReportId = ref('')
const form = reactive({
  reportType: 'FEASIBILITY_STUDY',
  applyCompany: null,
  requestCompany: null,
  approvalDate: '',
  reviewDate: '',
  decisionDate: '',
  applyFee: '',
  estimateFee: '',
  contactName: '',
  contactPhone: '',
})

// 投审会通知表单：地点先使用模拟选项，后续可直接替换为字典/接口数据。
const MEETING_LOCATION_OPTIONS = [
  { label: '西安市高新区会议中心', value: '西安市高新区会议中心' },
  { label: '陕西省西安市雁塔区会议室', value: '陕西省西安市雁塔区会议室' },
  { label: '项目单位会议室', value: '项目单位会议室' },
]
const meetingForm = reactive({
  generateDate: '',
  meetingDate: '',
  timeRange: [],
  meetingLocation: '',
  attendees: '',
})

// 2. 竞配表单
const compForm = reactive({
  competitiveFileId: '',
  reportId: '',
  resourceId: '',
  hasContract: '0',
  companyId: '',
})
const scoreTableData = ref([])
const totalScore = ref('0')
const fetchingScore = ref(false)
const compResParams = ref(null)

// 3. 弹窗及下拉列表
const showCompanyModal = ref(false)
const currentCompanyId = ref('')
const currentCompanyName = ref('')

const reportOptions = ref([])
const reportLoading = ref(false)
const compReportOptions = ref([])
const compReportLoading = ref(false)
const resourceReportOptions = ref([])
const resourceReportLoading = ref(false)

const companyOptions = ref([])
const companyOptionsLoading = ref(false)

const generating = ref(false)
const generated = ref(false)
const wordContainer = ref(null)
const generatedFilePath = ref('')
const generatedFileName = ref('')
const compFileInputRef = ref(null)
const auditTopicFileInputRef = ref(null)
const auditTopicUploadService = useOssUpload()
const auditTopicProgress = auditTopicUploadService.processSize
const auditTopicFileName = ref('')
const auditTopicStatusText = ref('正在上传文件...')

watch(() => props.visible, (val) => {
  if (val) {
    generated.value = false
    generating.value = false
    generatedFilePath.value = ''
    generatedFileName.value = ''
    auditTopicFileName.value = ''
    auditTopicStatusText.value = '正在上传文件...'
    auditTopicProgress.value = 0

    if (props.actionKey === 'upload-audit-topic') {
      nextTick(() => auditTopicFileInputRef.value?.click())
      return
    }

    // 重置数据
    selectedReportId.value = ''
    feasibilityRate.value = null
    feasibilityRateReportId.value = ''
    feasibilityRateLoading.value = false
    reportOptions.value = []
    form.applyCompany = null
    form.requestCompany = null
    form.contactName = ''
    form.contactPhone = ''
    meetingForm.generateDate = ''
    meetingForm.meetingDate = ''
    meetingForm.timeRange = []
    meetingForm.meetingLocation = ''
    meetingForm.attendees = ''
    void fetchCompanyOptions().then(() => {
      form.applyCompany = props.actionKey === 'gen-approval-doc' ? null : (companyOptions.value[0] || null)
      form.requestCompany = companyOptions.value[1] || companyOptions.value[0] || null
    })
    
    compForm.competitiveFileId = ''
    compForm.reportId = ''
    compForm.companyId = ''
    compForm.resourceId = ''
    compReportOptions.value = []
    resourceReportOptions.value = []
    scoreTableData.value = []
    totalScore.value = '0'
    compResParams.value = null
  }
})

// 双重保险：1. 使用 watch 深度监听
watch(
  () => [compForm.competitiveFileId, compForm.reportId, compForm.resourceId, compForm.companyId],
  ([fileId, reportId, resourceId, companyId]) => {
    if (fileId && reportId && resourceId && companyId) {
      fetchScoreTable()
    }
  }
)

// 双重保险：2. 在 @change 中直接触发的方法
function checkAndFetchScore() {
  setTimeout(() => {
    const { competitiveFileId, reportId, resourceId, companyId } = compForm
    if (competitiveFileId && reportId && resourceId && companyId) {
      fetchScoreTable()
    }
  }, 50)
}

// 企业列表接口暂时无可用数据，先使用历史竞配流程中的模拟企业数据。
const MOCK_COMPANY_OPTIONS = [
  { id: 1, name: '陕西华电永寿新能源有限公司' },
  { id: 2, name: '华电陕西能源有限公司' },
  { id: 3, name: '陕西华电新能源发电有限公司' },
]

async function fetchCompanyOptions() {
  companyOptionsLoading.value = true
  try {
    companyOptions.value = MOCK_COMPANY_OPTIONS.map(item => ({ ...item }))
  } finally {
    companyOptionsLoading.value = false
  }
}

// ================= 接口请求 =================
function unwrapReportParams(response) {
  const payload = response?.data?.code != null
    ? response.data
    : response?.code != null
      ? response
      : response?.data ?? response
  if (payload?.code != null && Number(payload.code) !== 200) {
    throw new Error(payload.msg || '获取可研报告参数失败')
  }
  const result = payload?.data ?? payload
  return result?.params ?? result
}

function parseRateValue(value) {
  if (value === undefined || value === null || String(value).trim() === '') return null
  const rate = Number.parseFloat(String(value).replace('%', '').trim())
  return Number.isFinite(rate) ? rate : null
}

function readFeasibilityRate(params) {
  if (!params || typeof params !== 'object') return null
  const keys = [
    '${equity_after_tax_internal_rate}',
    'equity_after_tax_internal_rate',
  ]
  for (const key of keys) {
    const rate = parseRateValue(params[key])
    if (rate !== null) return rate
  }
  return null
}

// 报告列表已经返回 capitalFinancialRate，选择时直接使用列表字段展示/校验，
// 不在下拉选择阶段请求 /params。
function readReportListRate(report) {
  return parseRateValue(report?.capitalFinancialRate)
}

function handleFeasibilityReportChange(reportId) {
  feasibilityRate.value = null
  feasibilityRateReportId.value = ''
  if (!reportId || !needsInvestmentRateCheck.value) return

  const selected = reportOptions.value.find(item => String(item.id) === String(reportId))
  if (!selected?.id) {
    ElMessage.warning('未找到所选可研报告，请重新选择')
    return
  }

  const rate = readReportListRate(selected)
  if (rate === null) {
    // 列表未返回收益率时先允许选择，生成时再请求 params 获取完整参数并校验。
    return
  }

  feasibilityRate.value = rate
  feasibilityRateReportId.value = String(reportId)
  if (rate < 6.5) {
    ElMessage.warning('当前收益率不足6.5，请选择其他')
  }
}

// 仅在用户点击“生成”时请求可研报告 params，避免选择报告时产生额外请求。
async function validateInvestmentFeasibilityRate() {
  if (!needsInvestmentRateCheck.value) return true
  const currentReportId = String(selectedReportId.value || '')
  if (!currentReportId) return false

  const selected = reportOptions.value.find(item => String(item.id) === currentReportId)
  if (!selected?.id) {
    ElMessage.warning('未找到所选可研报告，请重新选择')
    return false
  }

  feasibilityRateLoading.value = true
  try {
    const res = await getParamsData(selected.id)
    // 请求期间如果切换了报告，不能使用旧报告的参数继续生成。
    if (String(selectedReportId.value) !== currentReportId) return false

    const params = unwrapReportParams(res)
    const paramsRate = readFeasibilityRate(params)
    const rate = paramsRate ?? readReportListRate(selected)
    if (rate === null) {
      throw new Error('未获取到所选可研报告的收益率，请重新选择可研报告')
    }

    feasibilityRate.value = rate
    feasibilityRateReportId.value = currentReportId
    if (rate < 6.5) {
      ElMessage.warning('当前收益率不足6.5，请选择其他')
      return false
    }
    return true
  } catch (error) {
    if (String(selectedReportId.value) === currentReportId) {
      feasibilityRate.value = null
      feasibilityRateReportId.value = ''
      ElMessage.error(error?.message || '获取可研报告收益率失败')
    }
    return false
  } finally {
    if (String(selectedReportId.value) === currentReportId) {
      feasibilityRateLoading.value = false
    }
  }
}

function formatReportCreateDate(value) {
  if (value === null || value === undefined || value === '') return ''
  const numeric = Number(value)
  const date = new Date(Number.isFinite(numeric) ? numeric : value)
  if (Number.isNaN(date.getTime())) return ''
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}年${month}月${day}日`
}

async function fetchReportList(keyword = '') {
  if (!aiProjectId.value) return
  reportLoading.value = true
  try {
    const res = await pageReport({
      aiProjectId: aiProjectId.value, pageNo: 1, pageSize: 20,
      status: 'COMPLETED', reportType: 'FEASIBILITY_STUDY', fileName: keyword,
    })
    reportOptions.value = res.data?.list || res.list || []
  } catch (error) {
    ElMessage.error('获取可研报告列表失败')
  } finally {
    reportLoading.value = false
  }
}

async function fetchResourceReportList(keyword = '') {
  if (!aiProjectId.value) return
  resourceReportLoading.value = true
  try {
    const res = await pageReport({
      aiProjectId: aiProjectId.value, pageNo: 1, pageSize: 20,
      status: 'COMPLETED', reportType: 'WIND_RESOURCE_ASSESSMENT', fileName: keyword,
    })
    resourceReportOptions.value = res.data?.list || res.list || []
  } catch (error) {
    ElMessage.error('获取风资源评估报告列表失败')
  } finally {
    resourceReportLoading.value = false
  }
}

async function fetchCompReportList(keyword = '') {
  if (!aiProjectId.value) return
  compReportLoading.value = true
  try {
    const res = await pageReport({
      aiProjectId: aiProjectId.value, pageNo: 1, pageSize: 20,
      status: 'COMPLETED', reportType: 'COMPETITIVE_ALLOCATION', fileName: keyword,
    })
    compReportOptions.value = res.data?.list || res.list || []
  } catch (error) {
    ElMessage.error('获取竞配申报列表失败')
  } finally {
    compReportLoading.value = false
  }
}

function handleDropdownVisibleChange(visible, type) {
  if (!visible) return
  if (type === 'feasibility' && reportOptions.value.length === 0) {
    fetchReportList()
  }
  if (type === 'comp' && compReportOptions.value.length === 0) {
    fetchCompReportList()
  }
  if (type === 'resource' && resourceReportOptions.value.length === 0) {
    fetchResourceReportList()
  }
}

// ================= 投审议题 ZIP 上传 =================
// 页面打开时直接弹出文件选择框；不关联可研报告，也不触发文件解析。
async function onAuditTopicFileChange(event) {
  const file = event.target.files?.[0]
  if (!file) return
  const ext = file.name.split('.').pop()?.toLowerCase()
  if (ext !== 'zip') {
    ElMessage.warning('投审议题材料仅支持 ZIP 文件')
    event.target.value = ''
    emit('close')
    return
  }
  if (!aiProjectId.value) {
    ElMessage.warning('当前项目缺少 AI 项目 ID，无法上传')
    event.target.value = ''
    emit('close')
    return
  }

  generating.value = true
  auditTopicFileName.value = file.name
  auditTopicStatusText.value = '正在上传 ZIP 文件...'
  auditTopicProgress.value = 0
  try {
    const uploadResult = await auditTopicUploadService.uploadFile(file)
    const fileUrl = uploadResult?.obsPath || uploadResult?.url
    if (!fileUrl) throw new Error(uploadResult?.msg || 'ZIP 文件上传失败，未获取到文件地址')

    auditTopicProgress.value = 100
    auditTopicStatusText.value = '文件上传完成，正在保存文件记录...'
    const recognitionContent = {}
    // 投审议题材料属于投决上会，保存时必须带与列表查询一致的项目阶段编码。
    const projectStage = await fileApi.getProjectStageCode('INVESTMENT_DECISION')
    if (!projectStage) throw new Error('无法识别投决阶段，投审议题材料未保存')
    const saveRes = await fileApi.addFileType({
      aiProjectId: aiProjectId.value,
      projectStage,
      firstBusinessTitle: props.firstBusinessTitle || '',
      secondaryBusinessTitle: props.secondaryBusinessTitle || props.subCode || '',
      fileTypeTag: props.fileTypeTag || title.value,
      isRequiredUpload: false,
      recognitionContent,
      fileUrlList: [{
        fileName: file.name,
        filePath: fileUrl,
        fileSuffix: 'zip',
        recognitionContent,
      }],
    })
    if (saveRes?.code !== undefined && Number(saveRes.code) !== 200) {
      throw new Error(saveRes?.msg || '投审议题材料记录保存失败')
    }

    ElMessage.success('投审议题 ZIP 文件上传成功')
    emit('generated', {
      actionKey: props.actionKey,
      subCode: props.subCode,
      project: props.project,
    })
  } catch (error) {
    console.error('[投审议题 ZIP 上传失败]', error)
    ElMessage.error(error.message || '投审议题 ZIP 上传失败')
    emit('close')
  } finally {
    event.target.value = ''
  }
}

// ================= 竞配特定逻辑 =================
function handleUploadCompetitiveFile() {
  compFileInputRef.value?.click()
}

async function onCompFileChange(e) {
  const file = e.target.files?.[0]
  if (!file) return

  const ext = file.name.split('.').pop()?.toLowerCase()
  if (!['doc', 'docx', 'pdf'].includes(ext)) {
    ElMessage.warning('仅支持 doc、docx、pdf 格式的文件')
    e.target.value = ''
    return
  }

  compReportLoading.value = true
  try {
    const ossUpload = useOssUpload()
    const uploadRes = await ossUpload.uploadFile(file)
    const fileUrl = uploadRes?.obsPath || uploadRes?.url
    
    if (!fileUrl) throw new Error('文件上传失败，未获取到URL')

    const payload = {
      aiProjectId: aiProjectId.value,
      fileName: file.name,
      fileSize: file.size,
      fileSuffix: ext,
      fileUrl: fileUrl,
      remark: '竞配申报文件追加',
      reportType: 'COMPETITIVE_ALLOCATION'
    }

    const res = await uploadReport(payload)
    
    if (res?.code === 200 || res?.code === '200' || res?.success) {
      ElMessage.success('申报文件上传成功')
      await fetchCompReportList()
      
      const newRecordId = res.data?.id || res.data?.reportId
      if (newRecordId) {
        compForm.competitiveFileId = newRecordId
      } else if (compReportOptions.value.length > 0) {
        compForm.competitiveFileId = compReportOptions.value[0].id
      }
      checkAndFetchScore()
    } else {
      ElMessage.error(res?.msg || '保存文件记录失败')
    }
  } catch (err) {
    console.error('上传申报文件异常:', err)
    ElMessage.error(err.message || '上传失败')
  } finally {
    compReportLoading.value = false
    e.target.value = ''
  }
}

// 点击“企业信息”
function handleOpenCompanyInfo() {
  if (!compForm.companyId) {
    return ElMessage.warning('请先选择申报企业')
  }
  const selectedCompany = companyOptions.value.find(item => String(item.id) === String(compForm.companyId))
  if (!selectedCompany) return ElMessage.warning('未找到对应企业信息')
  currentCompanyId.value = selectedCompany.id
  currentCompanyName.value = selectedCompany.name
  
  showCompanyModal.value = true
}

// ★ 调用接口获取评分表格及 Word 渲染参数
// ★ 调用接口获取评分表格及 Word 渲染参数
async function fetchScoreTable() {
  if (fetchingScore.value) return
  fetchingScore.value = true
  console.log('【开始请求评分表格】数据已准备齐全')
  try {
    const selectedEnterprise = companyOptions.value.find(item => String(item.id) === String(compForm.companyId))
    const enterpriseName = selectedEnterprise?.name || ''
    if (!enterpriseName) throw new Error('未找到申报企业信息，请重新选择企业')

    const selectedResource = resourceReportOptions.value.find(item => String(item.reportProjectId || item.id) === String(compForm.resourceId)) || {}
    const payload = {
      aiProjectId: aiProjectId.value,
      // 强制转 String 防精度丢失
      fsProjectId: compForm.reportId,
      enterpriseId: String(compForm.companyId),
      enterpriseName: enterpriseName,
      resourceReportId: compForm.resourceId,
      resourceReportName: selectedResource.reportProjectName || selectedResource.fileName || '',
      contractObj:1,
      declarationLevel: 'province',
    }

    const res = await createJPReport(payload)
    console.log('【评分接口返回】', res)

    if (res.code === 200 && res.data) {
      const data = res.data
      
      // 1. 整个 data 就是 Word 的渲染参数（里面全是 "${xxx}" 的 key）
      compResParams.value = data 

      // 2. 获取表格数据（注意 key 带有 ${}）
      // 优先取带 ${} 的，如果没有，再取普通的 selfScoreTable
      const rawTable = data['${selfScoreTable}'] || data.selfScoreTable
      
      if (rawTable && Array.isArray(rawTable)) {
        // 左侧评分表与 Word 使用相同的业绩描述清洗规则，避免展示原始 JSON/标记内容。
        scoreTableData.value = rawTable.map((row, index) => {
          const displayRow = Array.isArray(row) ? [...row] : [row]
          if (index > 0 && displayRow.length > 3) {
            displayRow[3] = cleanPerformanceDescription(displayRow[3])
          }
          return displayRow
        })
        
        // 3. 自动计算总分（跳过第 0 行表头，从第 1 行开始累加第 4 列得分）
        let sum = 0
        for (let i = 1; i < rawTable.length; i++) {
          const row = rawTable[i]
          const scoreStr = row[4] // 第 5 列是得分
          if (scoreStr !== undefined && scoreStr !== null && scoreStr !== '') {
            const val = Number(scoreStr)
            if (!isNaN(val)) sum += val
          }
        }
        totalScore.value = String(sum)
        console.log('【解析表格成功】总得分为:', sum, '行数:', rawTable.length)
      } else {
        scoreTableData.value = []
        totalScore.value = '0'
        console.warn('【警告】接口返回中没有找到 ${selfScoreTable} 或 selfScoreTable')
      }
      
      ElMessage.success('评分数据获取成功')
    } else {
      ElMessage.error(res.msg || '评分计算失败')
    }
  } catch (error) {
    console.error('获取评分数据失败:', error)
    ElMessage.error('获取评分数据失败')
  } finally {
    fetchingScore.value = false
  }
}

// ================= 通用渲染与上传逻辑 =================
function parseWordTableRows(value, fallbackRows) {
  if (Array.isArray(value)) return value.map(row => Array.isArray(row) ? [...row] : [row])
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value)
      if (Array.isArray(parsed)) return parsed.map(row => Array.isArray(row) ? [...row] : [row])
    } catch (error) {
      console.warn('[竞配表格] 表格数据不是有效 JSON，使用空表格结构', error)
    }
  }
  return fallbackRows.map(row => [...row])
}

function cleanPerformanceDescription(value) {
  if (typeof value !== 'string') return value == null ? '' : String(value)
  const source = value.trim()
  if (!source.startsWith('[')) return source
  let depth = 0
  let inString = false
  let escaped = false
  let endIndex = -1
  for (let i = 0; i < source.length; i++) {
    const char = source[i]
    if (inString) {
      if (escaped) escaped = false
      else if (char === '\\') escaped = true
      else if (char === '"') inString = false
      continue
    }
    if (char === '"') inString = true
    else if (char === '[') depth++
    else if (char === ']') {
      depth--
      if (depth === 0) { endIndex = i; break }
    }
  }
  if (endIndex < 0) return source
  return source.slice(endIndex + 1).replace(/^[\s;；、]+/, '').trim()
}

function wordXmlEscape(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;')
}

function wordCellText(value, fontSize = 18) {
  const text = value == null || value === 'null' || value === 'undefined' ? '' : String(value)
  const runProperties = '<w:rPr><w:sz w:val="' + fontSize + '"/><w:szCs w:val="' + fontSize + '"/></w:rPr>'
  return text.split(/\\r?\\n/).map((line, index) => {
    const breakXml = index ? '<w:r><w:br/></w:r>' : ''
    return breakXml + '<w:r>' + runProperties + '<w:t xml:space="preserve">' + wordXmlEscape(line) + '</w:t></w:r>'
  }).join('') || '<w:r>' + runProperties + '<w:t></w:t></w:r>'
}

// 从 Word 模板的节属性中读取页面正文宽度（单位：twips）。
// 动态表格统一按正文可用宽度缩放，避免固定列宽超出页面边距。
function getWordPageContentWidth(documentXml) {
  const sections = [...documentXml.matchAll(/<w:sectPr\b[\s\S]*?<\/w:sectPr>/g)]
  const sectionXml = sections.length ? sections[sections.length - 1][0] : documentXml
  const pageSize = sectionXml.match(/<w:pgSz\b[^>]*\bw="(\d+)"/)
  const pageMargins = sectionXml.match(/<w:pgMar\b[^>]*>/)
  const pageWidth = pageSize ? Number(pageSize[1]) : 11906
  const marginXml = pageMargins?.[0] || ''
  const left = Number(marginXml.match(/\bw:left="(\d+)"/)?.[1] ?? 1440)
  const right = Number(marginXml.match(/\bw:right="(\d+)"/)?.[1] ?? 1440)
  const availableWidth = pageWidth - left - right
  // 预留约 2% 安全空间，避免边框、单元格内边距及 Word 排版取整造成轻微溢出。
  return Math.max(1, Math.floor(availableWidth * 0.98))
}

function fitWordTableWidths(widths, availableWidth) {
  const sourceWidths = widths.map(width => Math.max(1, Number(width) || 1))
  const sourceTotal = sourceWidths.reduce((sum, width) => sum + width, 0)
  const targetTotal = Math.min(sourceTotal, availableWidth)
  const scaled = sourceWidths.map(width => Math.max(1, Math.floor(width * targetTotal / sourceTotal)))
  // 将取整产生的差额补到最后一列，确保 tblW 与 tblGrid 总宽完全一致。
  scaled[scaled.length - 1] += targetTotal - scaled.reduce((sum, width) => sum + width, 0)
  return scaled
}

function buildWordTableXml(sourceRows, options = {}) {
  const columnCount = options.columnCount
  const rows = (sourceRows && sourceRows.length ? sourceRows : options.fallbackRows || []).map(row => {
    const values = Array.isArray(row) ? row : [row]
    return Array.from({ length: columnCount }, (_, index) => values[index] == null ? '' : values[index])
  })
  const widths = options.widths || Array(columnCount).fill(Math.floor(9000 / columnCount))
  const totalWidth = widths.reduce((sum, width) => sum + width, 0)
  const borders = '<w:tblBorders><w:top w:val="single" w:sz="6" w:color="7F8C9A"/><w:left w:val="single" w:sz="6" w:color="7F8C9A"/><w:bottom w:val="single" w:sz="6" w:color="7F8C9A"/><w:right w:val="single" w:sz="6" w:color="7F8C9A"/><w:insideH w:val="single" w:sz="4" w:color="B8C2CC"/><w:insideV w:val="single" w:sz="4" w:color="B8C2CC"/></w:tblBorders>'
  const grid = widths.map(width => '<w:gridCol w:w="' + width + '"/>').join('')
  const titleRowIndex = options.hasTitleRow ? 0 : -1
  const headerRowIndex = options.headerRowIndex == null ? (options.hasTitleRow ? 1 : 0) : options.headerRowIndex
  const mergeStates = rows.map(() => ({}))

  ;(options.mergeColumns || []).forEach(colIndex => {
    let index = headerRowIndex + 1
    while (index < rows.length) {
      if (!String(rows[index][colIndex] == null ? '' : rows[index][colIndex]).trim()) { index++; continue }
      const first = index
      index++
      while (index < rows.length && !String(rows[index][colIndex] == null ? '' : rows[index][colIndex]).trim()) index++
      if (index > first + 1) {
        mergeStates[first][colIndex] = 'restart'
        for (let rowIndex = first + 1; rowIndex < index; rowIndex++) mergeStates[rowIndex][colIndex] = 'continue'
      }
    }
  })

  // 按连续相同的实际值纵向合并单元格；空值不参与合并，非连续的相同值也不合并。
  ;(options.mergeSameValueColumns || []).forEach(colIndex => {
    let index = headerRowIndex + 1
    while (index < rows.length) {
      const currentValue = String(rows[index][colIndex] == null ? '' : rows[index][colIndex]).trim()
      if (!currentValue) {
        index += 1
        continue
      }

      const first = index
      index += 1
      while (
        index < rows.length &&
        String(rows[index][colIndex] == null ? '' : rows[index][colIndex]).trim() === currentValue
      ) {
        index += 1
      }

      if (index - first > 1) {
        mergeStates[first][colIndex] = 'restart'
        for (let rowIndex = first + 1; rowIndex < index; rowIndex += 1) {
          mergeStates[rowIndex][colIndex] = 'continue'
        }
      }
    }
  })

  const tableRows = rows.map((row, rowIndex) => {
    const cells = row.map((value, colIndex) => {
      if (rowIndex === titleRowIndex) {
        if (colIndex > 0) return ''
        return '<w:tc><w:tcPr><w:tcW w:w="' + totalWidth + '" w:type="dxa"/><w:gridSpan w:val="' + columnCount + '"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="22"/></w:rPr><w:t>' + wordXmlEscape(value) + '</w:t></w:r></w:p></w:tc>'
      }
      const isHeader = rowIndex === headerRowIndex
      const shading = isHeader ? '<w:shd w:fill="EAF1F7"/>' : ''
      const bold = isHeader ? '<w:b/>' : ''
      const merge = mergeStates[rowIndex][colIndex]
      const mergeXml = merge ? '<w:vMerge w:val="' + merge + '"/>' : ''
      const width = widths[colIndex] || 900
      const verticalAlign = (merge || (options.mergeSameValueColumns || []).includes(colIndex))
        ? '<w:vAlign w:val="center"/>'
        : ''
      const tcPr = '<w:tcPr><w:tcW w:w="' + width + '" w:type="dxa"/>' + shading + mergeXml + verticalAlign + '</w:tcPr>'
      const align = isHeader || (options.centerColumns || []).includes(colIndex) ? 'center' : 'left'
      const fontSize = Number(options.fontSize) || 18
      const paragraph = '<w:p><w:pPr><w:jc w:val="' + align + '"/><w:spacing w:before="40" w:after="40"/><w:wordWrap/></w:pPr>' + (isHeader ? '<w:r><w:rPr><w:b/><w:sz w:val="' + fontSize + '"/><w:szCs w:val="' + fontSize + '"/></w:rPr><w:t>' + wordXmlEscape(value) + '</w:t></w:r>' : wordCellText(value, fontSize)) + '</w:p>'
      return '<w:tc>' + tcPr + paragraph + '</w:tc>'
    }).join('')
    const headerFlag = rowIndex === headerRowIndex ? '<w:tblHeader/>' : ''
    return '<w:tr><w:trPr><w:cantSplit/>' + headerFlag + '</w:trPr>' + cells + '</w:tr>'
  }).join('')

  const tablePr = '<w:tblPr><w:tblW w:w="' + totalWidth + '" w:type="dxa"/><w:tblLayout w:type="fixed"/>' + borders + '<w:tblCellMar><w:top w:w="80" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr>'
  return '<w:tbl>' + tablePr + '<w:tblGrid>' + grid + '</w:tblGrid>' + tableRows + '</w:tbl>'
}

function injectWordTable(documentXml, marker, tableXml) {
  const markerIndex = documentXml.indexOf(marker)
  if (markerIndex < 0) {
    throw new Error('Word 模板中未找到表格占位符：' + marker)
  }

  // 只替换 marker 所在的 w:p，不能使用跨段落的非贪婪正则，
  // 否则正则可能从文档开头一直匹配到 marker，破坏前面的 Word XML。
  let paragraphStart = markerIndex
  while (paragraphStart >= 0) {
    paragraphStart = documentXml.lastIndexOf('<w:p', paragraphStart - 1)
    if (paragraphStart < 0) break
    const nextChar = documentXml.charAt(paragraphStart + 4)
    if (nextChar === '>' || /\s/.test(nextChar)) break
  }
  const paragraphEnd = documentXml.indexOf('</w:p>', markerIndex)
  if (paragraphStart < 0 || paragraphEnd < 0) {
    throw new Error('Word 表格占位符所在段落结构不完整：' + marker)
  }

  const paragraphCloseEnd = paragraphEnd + '</w:p>'.length
  return documentXml.slice(0, paragraphStart) + tableXml + documentXml.slice(paragraphCloseEnd)
}

function getWordImageExtension(blob, sourcePath) {
  const mime = String(blob?.type || '').toLowerCase()
  if (mime === 'image/png') return 'png'
  if (mime === 'image/jpeg' || mime === 'image/jpg') return 'jpg'

  const pathExtension = String(sourcePath || '').split('?')[0].split('#')[0].split('.').pop()?.toLowerCase()
  if (pathExtension === 'png') return 'png'
  if (pathExtension === 'jpg' || pathExtension === 'jpeg') return 'jpg'
  throw new Error('营业执照图片格式不支持，请使用 PNG 或 JPG 图片')
}

async function getWordImageDimensions(blob, maxWidthCm = 15, maxHeightCm = 20) {
  let width = 0
  let height = 0
  let bitmap

  try {
    if (typeof createImageBitmap === 'function') {
      bitmap = await createImageBitmap(blob)
      width = bitmap.width
      height = bitmap.height
    } else {
      const objectUrl = URL.createObjectURL(blob)
      try {
        const image = new Image()
        await new Promise((resolve, reject) => {
          image.onload = resolve
          image.onerror = () => reject(new Error('无法读取营业执照图片尺寸'))
          image.src = objectUrl
        })
        width = image.naturalWidth
        height = image.naturalHeight
      } finally {
        URL.revokeObjectURL(objectUrl)
      }
    }
  } finally {
    bitmap?.close?.()
  }

  if (!width || !height) throw new Error('营业执照图片无效或无法读取')
  // 图片像素转 Word 使用的 EMU（96 DPI 下每像素 9525 EMU）。
  // 直接用目标 EMU 尺寸除以原始 EMU 尺寸计算缩放比例，避免图片超出页面宽度。
  const maxWidth = maxWidthCm * 360000
  const maxHeight = maxHeightCm * 360000
  const originalWidth = width * 9525
  const originalHeight = height * 9525
  const scale = Math.min(
    1,
    maxWidth / originalWidth,
    maxHeight / originalHeight,
  )
  return {
    width: Math.round(originalWidth * scale),
    height: Math.round(originalHeight * scale),
  }
}

function normalizeBizLicensePlaceholder(documentXml, marker) {
  if (documentXml.includes(marker)) return documentXml

  const paragraphs = [...documentXml.matchAll(/<w:p\b[^>]*>[\s\S]*?<\/w:p>/g)]
  const target = paragraphs.find(match => {
    const text = match[0]
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
    return text.includes('${bizLicense}')
  })
  if (!target) {
    throw new Error('竞配申请报告模板未识别到 ${bizLicense} 占位符，请确认占位符位于正文段落中')
  }

  const paragraphProperties = target[0].match(/<w:pPr[\s\S]*?<\/w:pPr>/)?.[0] || ''
  const markerRun = `<w:r><w:t xml:space="preserve">${marker}</w:t></w:r>`
  return documentXml.replace(target[0], `<w:p>${paragraphProperties}${markerRun}</w:p>`)
}

function injectWordImage(documentXml, marker, relationshipId, imageName, dimensions) {
  const markerIndex = documentXml.indexOf(marker)
  if (markerIndex < 0) throw new Error('竞配申请报告模板中未找到营业执照图片占位符：${bizLicense}')

  let paragraphStart = markerIndex
  while (paragraphStart >= 0) {
    paragraphStart = documentXml.lastIndexOf('<w:p', paragraphStart - 1)
    if (paragraphStart < 0) break
    const nextChar = documentXml.charAt(paragraphStart + 4)
    if (nextChar === '>' || /\s/.test(nextChar)) break
  }
  const paragraphEnd = documentXml.indexOf('</w:p>', markerIndex)
  if (paragraphStart < 0 || paragraphEnd < 0) {
    throw new Error('营业执照图片占位符所在段落结构不完整')
  }

  const paragraph = documentXml.slice(paragraphStart, paragraphEnd + 6)
  const paragraphProperties = paragraph.match(/<w:pPr[\s\S]*?<\/w:pPr>/)?.[0] || ''
  const drawing = `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${dimensions.width}" cy="${dimensions.height}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="1" name="${imageName}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="${imageName}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${relationshipId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${dimensions.width}" cy="${dimensions.height}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`
  const replacement = `<w:p>${paragraphProperties}${drawing}</w:p>`
  return documentXml.slice(0, paragraphStart) + replacement + documentXml.slice(paragraphEnd + 6)
}

function addWordImageToPackage(docZip, imageBytes, extension, dimensions) {
  const imageName = `bizLicense.${extension}`
  const mediaPath = `word/media/${imageName}`
  docZip.file(mediaPath, imageBytes)

  let relationships = docZip.file('word/_rels/document.xml.rels')?.asText()
  if (!relationships) {
    relationships = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>'
  }
  const usedIds = [...relationships.matchAll(/Id="rId(\d+)"/g)].map(match => Number(match[1]))
  const relationshipId = `rId${Math.max(0, ...usedIds) + 1}`
  const relationship = `<Relationship Id="${relationshipId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${imageName}"/>`
  relationships = relationships.replace('</Relationships>', `${relationship}</Relationships>`)
  docZip.file('word/_rels/document.xml.rels', relationships)

  let contentTypes = docZip.file('[Content_Types].xml')?.asText()
  if (!contentTypes) throw new Error('Word 模板缺少 [Content_Types].xml')
  if (!new RegExp(`<Default[^>]+Extension=["']${extension}["']`, 'i').test(contentTypes)) {
    const mimeType = extension === 'png' ? 'image/png' : 'image/jpeg'
    contentTypes = contentTypes.replace('</Types>', `<Default Extension="${extension}" ContentType="${mimeType}"/></Types>`)
    docZip.file('[Content_Types].xml', contentTypes)
  }

  let documentXml = docZip.file('word/document.xml')?.asText()
  if (!documentXml) throw new Error('Word 模板缺少 document.xml')
  const namespaceAttributes = {
    'xmlns:r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
    'xmlns:wp': 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing',
    'xmlns:a': 'http://schemas.openxmlformats.org/drawingml/2006/main',
    'xmlns:pic': 'http://schemas.openxmlformats.org/drawingml/2006/picture',
  }
  const rootMatch = documentXml.match(/<w:document\b[^>]*>/)
  if (rootMatch) {
    let root = rootMatch[0]
    Object.entries(namespaceAttributes).forEach(([attribute, uri]) => {
      if (!root.includes(`${attribute}=`)) root = root.replace(/>$/, ` ${attribute}="${uri}">`)
    })
    documentXml = documentXml.replace(rootMatch[0], root)
  }
  return { documentXml, relationshipId, imageName, dimensions }
}

async function renderTemplateToBlob(data) {
  const res = await fetch(templatePath.value)
  if (!res.ok) throw new Error('模板加载失败')
  const buf = await res.arrayBuffer()
  const zip = new PizZip(buf)
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    delimiters: { start: '$' + '{', end: '}' },
    nullGetter: () => '',
  })

  const renderData = JSON.parse(JSON.stringify(data || {}))
  // 营业执照可能未上传：为空时直接留空，不请求 OSS；有路径时才下载并嵌入 Word。
  // 接口可能返回普通字段 bizLicense，也可能直接使用带模板定界符的键名 ${bizLicense}。
  const bizLicenseEntry = Object.entries(renderData).find(([key]) =>
    String(key).trim().replace(/^\\$\\{/, '').replace(/\\}$/, '') === 'bizLicense'
  )
  const bizLicensePath = String(bizLicenseEntry?.[1] ?? renderData.bizLicense ?? '').trim()
  const bizLicenseMarker = 'CHATGPT_WORD_IMAGE_BIZ_LICENSE_2026'
  let bizLicenseImage = null
  if (isCompetitive.value && bizLicensePath) {
    const obsUpload = useOssUpload()
    const imageBlob = await fetchOssFileBlob(bizLicensePath, obsUpload)
    const extension = getWordImageExtension(imageBlob, bizLicensePath)
    const dimensions = await getWordImageDimensions(imageBlob)
    bizLicenseImage = {
      bytes: new Uint8Array(await imageBlob.arrayBuffer()),
      extension,
      dimensions,
    }
    renderData.bizLicense = bizLicenseMarker
  } else if (isCompetitive.value) {
    renderData.bizLicense = ''
  }
  renderData.performanceDesc = cleanPerformanceDescription(renderData.performanceDesc)
  // 支持性文件和承诺中的所有附件共用一个连续序号，按模板字段顺序从 1 开始。
  const supportFileSequence = { value: 0 }
  ;['localGov', 'natResDept', 'forestryDept', 'envDept', 'otherDept'].forEach(key => {
    renderData[key] = formatSupportFiles(renderData[key], supportFileSequence)
  })

  // 投资决策申请报告和投资决策请示函共用支持性文件、财务指标及敏感性分析表的 Word 表格渲染逻辑。
  if (['gen-invest-apply', 'gen-invest-letter'].includes(props.actionKey)) {
    const isInvestLetter = props.actionKey === 'gen-invest-letter'
    const tableRequired = !isInvestLetter
    const tableDefinitions = [
      {
        keys: ['supDocList'],
        marker: 'CHATGPT_WORD_TABLE_INVEST_SUPPORT_DOCS_2026',
        rows: parseWordTableRows(renderData.supDocList, [
          ['文件名称', '文号', '取得时间', '批准单位'],
        ]),
        options: {
          columnCount: 4,
          widths: [2100, 3000, 1500, 3000],
          headerRowIndex: 0,
          centerColumns: [2],
          fontSize: 16,
        },
        label: '支持性文件清单',
        required: tableRequired,
      },
      {
        // 两个字段是同一张财务指标表的兼容别名，模板使用哪个占位符就替换哪个。
        keys: ['主要财务指标汇总表', 'SX_financial_table'],
        marker: 'CHATGPT_WORD_TABLE_INVEST_FINANCIAL_2026',
        rows: parseWordTableRows(
          renderData['主要财务指标汇总表'] ?? renderData.SX_financial_table,
          [['序号', '项目', '单位', '数值']],
        ),
        options: {
          columnCount: 4,
          widths: [900, 5200, 1400, 2100],
          headerRowIndex: 0,
          centerColumns: [0, 2, 3],
          fontSize: 16,
        },
        label: '主要财务指标汇总表',
        required: tableRequired,
      },
      {
        keys: ['sensitivity_analysis_table'],
        marker: 'CHATGPT_WORD_TABLE_INVEST_SENSITIVITY_2026',
        rows: parseWordTableRows(renderData.sensitivity_analysis_table, [
          ['财务敏感性分析表', '', '', '', '', ''],
          ['方案类型', '变化幅度', '数值', '项目投资财务内部收益率(所得税前)(%)', '项目投资财务内部收益率(所得税后)(%)', '资本金财务内部收益率（%）'],
        ]),
        options: {
          columnCount: 6,
          widths: [2100, 1100, 1500, 2600, 2600, 2600],
          hasTitleRow: true,
          headerRowIndex: 1,
          // 接口数据按分组只在首行返回“方案类型”，后续行为空；
          // 将首个非空值与其后的连续空白单元格纵向合并。
          mergeColumns: [0],
          centerColumns: [0, 1, 2, 3, 4, 5],
          fontSize: 14,
        },
        label: '财务敏感性分析表',
        required: tableRequired,
      },
    ]

    // 先把占位符替换成唯一标记，避免 Docxtemplater 将二维数组转成普通文本。
    tableDefinitions.forEach(table => {
      table.keys.forEach(key => { renderData[key] = table.marker })
    })
    doc.render(renderData)

    let documentXml = doc.getZip().file('word/document.xml')?.asText()
    if (!documentXml) throw new Error('Word 模板缺少 document.xml')
    const availableTableWidth = getWordPageContentWidth(documentXml)

    tableDefinitions.forEach(table => {
      const markerCount = documentXml.split(table.marker).length - 1
      if (!markerCount) {
        if (table.required) {
          const placeholderNames = table.keys.map(key => '${' + key + '}').join(' 或 ')
          const reportName = isInvestLetter ? '投资决策请示函' : '投资决策申请报告'
          throw new Error(`${reportName}模板中未找到占位符：${placeholderNames}`)
        }
        return
      }

      const tableOptions = {
        ...table.options,
        widths: fitWordTableWidths(table.options.widths, availableTableWidth),
      }
      const tableXml = buildWordTableXml(table.rows, tableOptions)
      // 同一财务指标表可能在模板中通过两个兼容字段重复引用，逐个替换。
      for (let index = 0; index < markerCount; index += 1) {
        documentXml = injectWordTable(documentXml, table.marker, tableXml)
      }
    })
    doc.getZip().file('word/document.xml', documentXml)
  } else if (props.actionKey === 'gen-invest-commitment') {
    // 项目承诺书中的净资产收益率表：ROETable 与“净资产收益率表”为同一数据的兼容字段。
    const roeRows = parseWordTableRows(
      renderData.ROETable ?? renderData['净资产收益率表'],
      [['项目', '第1年', '第2年', '第3年'], ['净资产收益率（%）', '', '', '']],
    )
    const roeMarker = 'CHATGPT_WORD_TABLE_INVEST_COMMITMENT_ROE_2026'
    const roeKeys = ['ROETable', '净资产收益率表']
    roeKeys.forEach(key => { renderData[key] = roeMarker })
    doc.render(renderData)

    let documentXml = doc.getZip().file('word/document.xml')?.asText()
    if (!documentXml) throw new Error('Word 模板缺少 document.xml')
    const markerCount = documentXml.split(roeMarker).length - 1
    if (markerCount) {
      const roeOptions = {
        columnCount: 4,
        widths: fitWordTableWidths([3000, 1800, 1800, 1800], getWordPageContentWidth(documentXml)),
        headerRowIndex: 0,
        centerColumns: [1, 2, 3],
        fontSize: 16,
      }
      const roeTableXml = buildWordTableXml(roeRows, roeOptions)
      for (let index = 0; index < markerCount; index += 1) {
        documentXml = injectWordTable(documentXml, roeMarker, roeTableXml)
      }
      doc.getZip().file('word/document.xml', documentXml)
    }
  } else if (isCompetitive.value) {
    const domesticFallback = [
      ['国内装机情况(部分)', '', '', '', '', '', ''],
      ['序号', '项目名称', '类型', '装机容量(万KW)', '电力业务许可证编号', '并网协议编号', '购售电合同编号'],
    ]
    const provinceFallback = [
      ['省内装机情况(部分)', '', '', '', '', '', ''],
      ['序号', '项目名称', '类型', '装机容量(万KW)', '电力业务许可证编号', '并网协议编号', '购售电合同编号'],
    ]
    const scoreRows = parseWordTableRows(renderData.selfScoreTable, [['序号', '项目', '子项', '内容描述', '得分']])
    scoreRows.slice(1).forEach(row => { if (row.length > 3) row[3] = cleanPerformanceDescription(row[3]) })

    const tables = [
      { key: 'selfScoreTable', marker: 'CHATGPT_WORD_TABLE_SELF_SCORE_2026', rows: scoreRows,
        options: { columnCount: 5, widths: [700, 2100, 1700, 5800, 900], mergeColumns: [0, 1], centerColumns: [0, 1, 2, 4], headerRowIndex: 0 } },
      { key: 'domPerfTbl', marker: 'CHATGPT_WORD_TABLE_DOM_PERF_2026',
        rows: parseWordTableRows(renderData.domPerfTbl, domesticFallback),
        options: { columnCount: 7, widths: [700, 1900, 1100, 1500, 1900, 1900, 2200], hasTitleRow: true, headerRowIndex: 1, centerColumns: [0, 2, 3] } },
      { key: 'provPerfTbl', marker: 'CHATGPT_WORD_TABLE_PROV_PERF_2026',
        rows: parseWordTableRows(renderData.provPerfTbl, provinceFallback),
        options: { columnCount: 7, widths: [700, 1900, 1100, 1500, 1900, 1900, 2200], hasTitleRow: true, headerRowIndex: 1, centerColumns: [0, 2, 3] } },
    ]

    tables.forEach(table => { renderData[table.key] = table.marker })
    doc.render(renderData)

    let documentXml = doc.getZip().file('word/document.xml')?.asText()
    if (!documentXml) throw new Error('Word 模板缺少 document.xml')
    const availableTableWidth = getWordPageContentWidth(documentXml)
    tables.forEach(table => {
      const tableOptions = {
        ...table.options,
        widths: fitWordTableWidths(table.options.widths, availableTableWidth),
      }
      documentXml = injectWordTable(documentXml, table.marker, buildWordTableXml(table.rows, tableOptions))
    })
    doc.getZip().file('word/document.xml', documentXml)

    if (bizLicenseImage) {
      // 某些 Word 模板会把占位符拆成多个文本 run，Docxtemplater 无法命中时在段落级兜底合并。
      documentXml = normalizeBizLicensePlaceholder(documentXml, bizLicenseMarker)
      const imagePackage = addWordImageToPackage(
        doc.getZip(),
        bizLicenseImage.bytes,
        bizLicenseImage.extension,
        bizLicenseImage.dimensions,
      )
      documentXml = injectWordImage(
        imagePackage.documentXml,
        bizLicenseMarker,
        imagePackage.relationshipId,
        imagePackage.imageName,
        imagePackage.dimensions,
      )
      doc.getZip().file('word/document.xml', documentXml)
    }
  } else {
    // Docxtemplater 不会递归解析替换值，因此这些字符串会原样留在普通报告中。
    ;['selfScoreTable', 'domPerfTbl', 'provPerfTbl'].forEach(key => {
      renderData[key] = '$' + '{' + key + '}'
    })
    doc.render(renderData)
  }
  return doc.getZip().generate({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  })
}

function mergeFillData(params, aiDetail) {
  const normalized = {}
  for (const [k, v] of Object.entries(params || {})) {
    const key = k.replace(/^\$\{/, '').replace(/\}$/, '')
    normalized[key] = v === null || v === 'null' || v === 'nullnull' ? '' : v
  }
  const rawAi = aiDetail?.rawAiData || aiDetail || {}
  const p = rawAi.reportParamResult || {}
  
  return {
    ...normalized,
    project_name: normalized.project_name || rawAi.reportProjectName || props.project?.projectName || '',
    project_construction_site: normalized.project_construction_site || p.projectAddress || '',
    total_turbine_count: normalized.total_turbine_count || p.turbineCount || '',
    rated_power: normalized.rated_power || p.ratedPower || '',
    projectSelectedDeviceInstallCapacity: normalized.projectSelectedDeviceInstallCapacity || p.actualCapacity || '',
    hub_height: normalized.hub_height || p.hubHeight || '',
    wheel_diameter: normalized.wheel_diameter || p.rotorDiameter || '',
  }
}

function getNatResDeptPaths(value) {
  let files = value
  if (typeof files === 'string') {
    const trimmed = files.trim()
    if (!trimmed) return []
    try {
      const parsed = JSON.parse(trimmed)
      files = Array.isArray(parsed) ? parsed : [trimmed]
    } catch {
      files = [trimmed]
    }
  }
  if (!Array.isArray(files)) files = files ? [files] : []
  return files
    .map(item => {
      if (typeof item === 'string') return item.trim()
      if (item && typeof item === 'object') return String(item.filePath || item.fileUrl || item.url || '').trim()
      return ''
    })
    .filter(Boolean)
}

function formatSupportFiles(value, sequence = { value: 0 }) {
  return getNatResDeptPaths(value)
    .map(path => {
      sequence.value += 1
      return String(sequence.value) + '. ' + path.replace(/\\/g, '/').split('/').pop()
    })
    .join('\n')
}

function getSafeZipFileName(name, fallback = '文件') {
  const safeName = String(name || fallback).replace(/[\\/:*?"<>|]/g, '_').trim()
  return safeName || fallback
}

async function fetchOssFileBlob(path, obsUpload) {
  const url = await obsUpload.getFileUrl(path)
  if (!url) throw new Error(`获取文件下载地址失败：${path.split('/').pop()}`)
  const response = await fetch(url)
  if (!response.ok) throw new Error(`下载文件失败：${path.split('/').pop()}`)
  return await response.blob()
}

function triggerZipDownload(zip, fileName) {
  const zipBlob = zip.generate({ type: 'blob', mimeType: 'application/zip' })
  const objectUrl = URL.createObjectURL(zipBlob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500)
}

async function uploadGeneratedFile(blob, fileName) {
  try {
    const file = new File([blob], fileName, { type: blob.type })
    const obsUpload = useOssUpload()
    const uploadResult = await obsUpload.uploadFile(file, '', { isPublic: false })
    return uploadResult.obsPath
  } catch (err) {
    throw new Error('文件上传至云端失败')
  }
}

async function submitReport({ fileUrl, fileName, resData }) {
  const selectedItem = reportOptions.value.find(r => String(r.id) === String(selectedReportId.value)) || {}
  
  const finalReportType = REPORT_TYPE_MAP[props.actionKey]
  if (!finalReportType) {
    throw new Error(`当前报告类型未配置归档分类：${props.actionKey || '未知类型'}`)
  }

  const payload = {
    aiProjectId: aiProjectId.value,
    reportType: finalReportType,
    sourceType: 'SYSTEM_GENERATE',
    fileUrl: fileUrl,
    fileName,
    fileSuffix: 'docx',
    status: 'COMPLETED',
    parseStatus: 'NOT_REQUIRED',
    parseResultJson: resData?.params ? JSON.stringify(resData.params) : null,
    totalCapacityMw: selectedItem.totalCapacityMw ?? null,
    currentCapacityMw: selectedItem.currentCapacityMw ?? null,
    capitalFinancialRate: selectedItem.capitalFinancialRate ?? null,
    declaringUnit: form.applyCompany?.name || '',
    remark: `AI项目${aiProjectId.value} / ${props.subCode || 'N/A'} 生成`,
    paramSourceReportId: isCompetitive.value ? compForm.reportId : selectedReportId.value,
  }
  return await createReport(payload)
}

async function syncToMeetingTab(fileUrl, fileName, fileSuffix) {
  // 只有从阶段面板上会材料 Tab 发起的报告，才同步归档到项目阶段文件。
  const meetingStageMap = {
    PROJECT_INITIATION_MEETING_MATERIALS: 'PROJECT_INITIATION',
    FEASIBILITY_REVIEW_MATERIALS: 'FEASIBILITY_REVIEW',
    INVESTMENT_DECISION_MEETING_MATERIALS: 'INVESTMENT_DECISION',
  }
  const stageCode = meetingStageMap[props.firstBusinessTitle]
  if (!stageCode) return

  if (!aiProjectId.value) {
    throw new Error('缺少 AI 项目 ID，无法归档阶段报告')
  }

  const secondaryBusinessTitle = props.secondaryBusinessTitle || props.subCode || ''
  if (!secondaryBusinessTitle) {
    throw new Error('缺少上会材料二级分类，无法归档阶段报告')
  }

  const projectStage = await fileApi.getProjectStageCode(stageCode)
  if (!projectStage) {
    throw new Error('无法识别当前报告所属项目阶段，阶段文件归档失败')
  }

  const saveRes = await fileApi.addFileType({
    aiProjectId: aiProjectId.value,
    projectStage,
    firstBusinessTitle: props.firstBusinessTitle,
    secondaryBusinessTitle,
    fileTypeTag: props.fileTypeTag || title.value,
    isRequiredUpload: false,
    recognitionContent: {},
    fileUrlList: [{
      fileName,
      filePath: fileUrl,
      fileSuffix: fileSuffix || fileName.split('.').pop()?.toLowerCase() || '',
      recognitionContent: {},
    }],
  })

  if (saveRes?.code !== undefined && Number(saveRes.code) !== 200) {
    throw new Error(saveRes?.msg || '报告已生成，但阶段文件归档失败')
  }
}

// ================= 核心生成逻辑 =================


function unwrapGeneratedParams(response, reportTitle) {
  const payload = response?.data?.code != null
    ? response.data
    : response?.code != null
      ? response
      : response?.data ?? response
  if (payload?.code != null && Number(payload.code) !== 200) {
    throw new Error(payload.msg || `${reportTitle}参数计算失败`)
  }
  const result = payload?.data ?? payload
  // 兼容两种接口结构：
  // 1. { code: 200, data: { params: { ... } } }
  // 2. { code: 200, data: { "${placeholder}": value, ... } }
  const params = result?.params ?? result
  if (!params || typeof params !== 'object' || Array.isArray(params)) {
    throw new Error(`${reportTitle}接口未返回有效的 Word 填充参数`)
  }
  return { ...result, params }
}

// 评分表“项目”列仅合并相邻且项目名称相同的行。
function getScoreProjectRowSpan(index) {
  const rows = scoreTableData.value.slice(1)
  const projectName = String(rows[index]?.[1] ?? '').trim()
  if (!projectName) return 1

  let span = 1
  for (let i = index + 1; i < rows.length; i += 1) {
    if (String(rows[i]?.[1] ?? '').trim() !== projectName) break
    span += 1
  }
  return span
}

function shouldShowScoreProjectCell(index) {
  const rows = scoreTableData.value.slice(1)
  if (index === 0) return true
  const currentProject = String(rows[index]?.[1] ?? '').trim()
  const previousProject = String(rows[index - 1]?.[1] ?? '').trim()
  return currentProject !== previousProject || !currentProject
}

async function handleGenerate() {
  if (generating.value) return
  if (!aiProjectId.value) return ElMessage.warning('当前项目缺少 AI 项目 ID，无法生成报告')
  // ========== ① 校验 ==========
  if (isCompetitive.value) {
    if (!compForm.competitiveFileId) return ElMessage.warning('请选择竞配申报文件')
    if (!compForm.reportId) return ElMessage.warning('请选择可研报告')
    if (!compForm.resourceId) return ElMessage.warning('请选择风资源评估报告')
    if (!compForm.companyId) return ElMessage.warning('请选择申报企业')
    if (!compResParams.value) return ElMessage.warning('请等待评分数据加载完毕再生成')
  } else {
    if (!selectedReportId.value) return ElMessage.warning('请选择引用的可研报告')
    if (!(await validateInvestmentFeasibilityRate())) return
    if (!(await validateInvestmentDecisionSupportFiles())) return
    if (props.actionKey === 'gen-audit-notice') {
      const hasAnyMeetingTime = meetingForm.meetingDate || meetingForm.timeRange.length
      if (hasAnyMeetingTime && !(meetingForm.meetingDate && meetingForm.timeRange.length === 2 && meetingForm.timeRange[0] && meetingForm.timeRange[1])) {
        return ElMessage.warning('会议日期、开始时间和截止时间请填写完整')
      }
      if (meetingForm.timeRange.length === 2 && meetingForm.timeRange[1] <= meetingForm.timeRange[0]) {
        return ElMessage.warning('会议截止时间必须晚于开始时间')
      }
    } else {
      if (props.actionKey !== 'gen-filing-report' && !form.applyCompany) return ElMessage.warning(`请选择${companyLabel1.value}`)
      if (!['gen-invest-commitment', 'gen-approval-doc', 'gen-filing-report'].includes(props.actionKey) && !form.requestCompany) {
        return ElMessage.warning(`请选择${companyLabel2.value}`)
      }
    }
  }

  // 新增的备案申请、批复文件暂未接入生成接口；先完成收益率及必要支持文件校验，再明确阻止错误接口调用。
  if (['gen-report', 'gen-filing-report', 'gen-approval-doc', 'upload-audit-topic'].includes(props.actionKey)) {
    return ElMessage.error(`${title.value}对应的参数生成接口尚未接入，已阻止调用其他报告接口`)
  }

  generating.value = true
  generated.value = false
  generatedFilePath.value = ''

  try {
    // ========== ② 获取 Word 渲染参数 ==========
    let resData = null
    const selectedFeasibilityReport =
      reportOptions.value.find(item => String(item.id) === String(selectedReportId.value)) || {}
    // 投决相关接口统一使用可研报告的长 ID，而不是列表记录的短 id。
    const fsProjectId = selectedFeasibilityReport.reportProjectId

    if (isCompetitive.value) {
      resData = { params: compResParams.value }
    } else if (['gen-application', 'gen-letter'].includes(props.actionKey)) {
      const submitData = {
        aiProjectId: aiProjectId.value, reportProjectId: selectedReportId.value,
        toNode: getToNodeLabel(), applyCompanyId: form.applyCompany.id, applyCompanyName: form.applyCompany.name,
        requestCompanyId: form.requestCompany.id, requestCompanyName: form.requestCompany.name,
        contactName: form.contactName, contactPhone: form.contactPhone,
        applyEarlyCost: form.applyFee ? Number(form.applyFee) : undefined,
        thisYearEarlyCost: form.estimateFee ? Number(form.estimateFee) : undefined,
        planApprovalTime: formatToMonth(form.approvalDate), planFeasibilityTime: formatToMonth(form.reviewDate),
        planInvestmentDecisionTime: formatToMonth(form.decisionDate),
      }
      const res = await createLXReport(submitData)
      resData = unwrapGeneratedParams(res, title.value)
    } else if (props.actionKey === 'gen-invest-commitment') {
      if (!fsProjectId) throw new Error('所选可研报告缺少 reportProjectId，无法生成项目承诺书')
      const submitData = { aiProjectId: aiProjectId.value, fsProjectId, constructProjectName: form.applyCompany?.name }
      const res = await createCNSReport(submitData)
      resData = unwrapGeneratedParams(res, title.value)
    } else if (props.actionKey === 'gen-audit-notice') {
      const feasibilityProjectId = selectedFeasibilityReport.id
      if (!feasibilityProjectId) throw new Error('所选可研报告缺少项目 ID，无法生成投审会通知文件')
      const meetingDateParts = meetingForm.meetingDate?.split('-')
      const formattedMeetingDate = meetingDateParts?.length === 3
        ? `${meetingDateParts[0]}年${Number(meetingDateParts[1])}月${Number(meetingDateParts[2])}日`
        : ''
      const meetingTime = formattedMeetingDate && meetingForm.timeRange.length === 2
        ? `${formattedMeetingDate} ${meetingForm.timeRange[0]}至${meetingForm.timeRange[1]}`
        : undefined
      const attendees = meetingForm.attendees
        .split(/[、，,\n\r]+/)
        .map(item => item.trim())
        .filter(Boolean)
        .join('、')
      const submitData = {
        aiProjectId: aiProjectId.value,
        reportProjectId: feasibilityProjectId,
        attendees: attendees || undefined,
        generateDate: meetingForm.generateDate || undefined,
        meetingLocation: meetingForm.meetingLocation || undefined,
        meetingTime,
      }
      const res = await createTSHReport(submitData)
      resData = unwrapGeneratedParams(res, title.value)
    } else {
      if (!fsProjectId) throw new Error('所选可研报告缺少 reportProjectId，无法生成投资决策报告')
      const submitData = {
        // aiProjectId 使用当前 AI 项目 ID；fsProjectId 使用所选可研报告的 reportProjectId
        aiProjectId: aiProjectId.value,
        fsProjectId,
        companyName: form.applyCompany?.name, requestCompanyId: String(form.requestCompany?.id || ''),
        requestCompanyName: form.requestCompany?.name, nickname: form.contactName,
        mobile: form.contactPhone, toNode: getToNodeLabel(),
      }
      const res = await createTZJCReport(submitData)
      resData = unwrapGeneratedParams(res, title.value)
    }

    // ========== ③ 渲染 Word 并展示 ==========
    const fillData = mergeFillData(resData.params || {}, props.aiDetail)
    const blob = await renderTemplateToBlob(fillData)

    generated.value = true
    await nextTick()

    if (wordContainer.value) {
      wordContainer.value.innerHTML = ''
      await renderAsync(blob, wordContainer.value, null, {
        className: 'docx-preview', inWrapper: true, ignoreWidth: false, breakPages: true,
      })
    }

    // ========== ④ 上传 OSS ==========
    const fileName = `${title.value}_${props.subCode || 'R'}_${Date.now()}.docx`
    const fileUrl = await uploadGeneratedFile(blob, fileName)
    generatedFilePath.value = fileUrl
    generatedFileName.value = fileName

    // ========== ⑤ createReport 落库 ==========
    const createRes = await submitReport({ fileUrl, fileName, resData })
    if (Number(createRes?.code) !== 200) {
      throw new Error(createRes?.msg || '报告记录保存失败，请稍后重试')
    }

    // 报告函件弹窗生成的文件不再调用项目文件 upload/update 接口归档。

    // ========== ⑥ 同步上会流程（占位） ==========
    await syncToMeetingTab(fileUrl, fileName, 'docx')

    generating.value = false
    // 竞配报告采用隐式上传，右侧已展示生成内容，不再弹出成功提示打断当前操作。
    if (!isCompetitive.value) {
      ElMessage.success('报告生成成功，可在右侧预览并下载')
    }
    const createdData = createRes?.data
    const createdReportId = createdData == null
      ? null
      : typeof createdData === 'number' || typeof createdData === 'string'
        ? createdData
        : (createdData.id ?? createdData.reportId ?? createdData.recordId ?? null)
    emit('generated', {
      actionKey: props.actionKey,
      subCode: props.subCode,
      reportType: REPORT_TYPE_MAP[props.actionKey] || '',
      reportId: createdReportId,
      project: props.project,
    })
  } catch (err) {
    console.error('[生成失败]', err)
    ElMessage.error(err.message || '生成报告失败')
    generating.value = false
    generated.value = false
  }
}

function getToNodeLabel() {
  const sub = props.subCode
  if (sub === 'PIM_TO_NEW_ENERGY_COMPANY' || sub === 'IDM_TO_NEW_ENERGY_COMPANY') return 'to新能源公司'
  if (sub === 'PIM_TO_SHAANXI_COMPANY' || sub === 'IDM_TO_SHAANXI_COMPANY') return 'to陕西公司'
  if (sub === 'IDM_TO_GROUP') return 'to集团公司'
  return 'to陕西公司'
}

function formatToMonth(dateStr) {
  if (!dateStr) return undefined
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return dateStr
  return `${date.getFullYear()}年${date.getMonth() + 1}月`
}

function handlePrint() { window.print() }
async function handleDownloadAll() {
  if (!generatedFilePath.value) return ElMessage.warning('暂无可下载的文件')
  try {
    const obsUpload = useOssUpload()
    if (!isCompetitive.value) {
      const url = await obsUpload.getFileUrl(generatedFilePath.value)
      if (!url) throw new Error('获取文件下载地址失败')
      await downloadFileByUrl(url, generatedFileName.value || '报告文件')
      return
    }

    const zip = new PizZip()

    // 当前生成的 Word 报告必须与附件放在同一个 ZIP 中。
    const wordBlob = await fetchOssFileBlob(generatedFilePath.value, obsUpload)
    zip.file(getSafeZipFileName(generatedFileName.value, '竞配申请报告.docx'), new Uint8Array(await wordBlob.arrayBuffer()))

    // 五类支持性文件全部打包，附件序号与 Word 模板中的连续序号保持一致。
    const supportFileFields = [
      { key: 'localGov', label: '地方政府意见' },
      { key: 'natResDept', label: '自然资源部门意见' },
      { key: 'forestryDept', label: '林业部门意见' },
      { key: 'envDept', label: '生态环境部门意见' },
      { key: 'otherDept', label: '其他支持性文件和承诺' },
    ]
    let attachmentIndex = 0
    for (const field of supportFileFields) {
      const value = compResParams.value?.[`\u0024{${field.key}}`] ?? compResParams.value?.[field.key]
      const paths = getNatResDeptPaths(value)
      for (const path of paths) {
        attachmentIndex += 1
        const originalName = path.replace(/\\/g, '/').split('/').pop() || `附件${attachmentIndex}`
        const blob = await fetchOssFileBlob(path, obsUpload)
        const numberedName = `${String(attachmentIndex).padStart(2, '0')}_${getSafeZipFileName(originalName, `附件${attachmentIndex}`)}`
        zip.file(`${field.label}/${numberedName}`, new Uint8Array(await blob.arrayBuffer()))
      }
    }

    triggerZipDownload(zip, `${getSafeZipFileName(title.value, '竞配申请报告')}_文件汇总_${new Date().toISOString().slice(0, 10)}.zip`)
    ElMessage.success(`已打包报告及 ${attachmentIndex} 个支持性文件附件`)
  } catch (error) {
    console.error('[GenerateReportPanel] 竞配报告 ZIP 下载失败:', error)
    ElMessage.error(error?.message || '打包下载失败')
  }
}
function handleClose() {
  if (generating.value) return ElMessage.warning('正在生成中，请稍候')
  emit('close')
}
</script>

<style scoped>
.audit-topic-upload-mask {
  position: fixed;
  inset: 0;
  z-index: 500;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(15, 23, 42, 0.28);
}
.audit-topic-upload-card {
  width: min(440px, 100%);
  padding: 28px 30px 24px;
  border: 1px solid #e5eaf1;
  border-radius: 10px;
  background: #fff;
  box-shadow: 0 12px 36px rgba(15, 23, 42, 0.16);
}
.audit-topic-upload-title {
  margin-bottom: 12px;
  color: #303133;
  font-size: 16px;
  font-weight: 600;
}
.audit-topic-upload-filename {
  margin-bottom: 18px;
  overflow: hidden;
  color: #606266;
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.audit-topic-upload-status {
  margin-top: 12px;
  color: #606266;
  font-size: 13px;
}
.audit-topic-upload-tip {
  margin-top: 8px;
  color: #909399;
  font-size: 12px;
}
/* ===== 原有基础样式 ===== */
.generate-panel { position: fixed; top: 65px; left: 0; right: 0; bottom: 0; z-index: 300; display: flex; flex-direction: column; background: #fff; }
.gp-header { display: flex; align-items: center; justify-content: space-between; height: 48px; padding: 0 20px; border-bottom: 1px solid #ebeef5; flex-shrink: 0; }
.gp-header-left { display: flex; align-items: center; gap: 8px; }
.gp-back-btn { font-size: 16px; }
.gp-title { color: #303133; font-size: 15px; font-weight: 600; }
.gp-header-right { display: flex; gap: 16px; }
.gp-body { flex: 1; display: flex; min-height: 0; }
.gp-form-side { width: 50%; min-width: 600px; overflow-y: auto; border-right: 1px solid #ebeef5; background: #fff; }
.gp-form-inner { padding: 24px 40px; display: flex; flex-direction: column; gap: 16px; }
.form-row { display: flex; align-items: flex-start; gap: 16px; }
.form-label { width: 140px; flex-shrink: 0; color: #606266; font-size: 13px; text-align: right; padding-top: 8px; }
.form-label.required::before { content: '*'; color: #f56c6c; margin-right: 4px; }
.form-control { flex: 1; }
.form-control.with-unit { display: flex; align-items: center; gap: 8px; }
.form-control.with-unit .el-input { flex: 1; }
.unit { color: #909399; font-size: 13px; }
.report-ref-row { display: flex; gap: 8px; }
.meeting-time-inline { display: flex; align-items: center; gap: 10px; min-width: 0; }
.meeting-date-picker, .meeting-range-picker { width: calc(50% - 5px); min-width: 0; }
.selected-upload-file { display: flex; align-items: center; gap: 8px; margin-top: 12px; color: #606266; font-size: 13px; }
.selected-upload-file > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.uploaded-zip-preview { display: flex; height: 100%; min-height: 220px; flex-direction: column; align-items: center; justify-content: center; gap: 12px; color: #606266; }
.uploaded-zip-preview > .el-icon { font-size: 48px; color: #e6a23c; }
.uploaded-zip-name { max-width: 80%; overflow-wrap: anywhere; font-size: 14px; }
.report-type-select { width: 120px; flex-shrink: 0; }
.report-ref-select { flex: 1; }
.form-section-title { margin-top: 8px; margin-bottom: -4px; color: #303133; font-size: 13px; font-weight: 600; }
.contact-row { flex: 1; display: flex; gap: 12px; }
.contact-row .el-input { flex: 1; }
.gp-form-actions { display: flex; justify-content: center; margin-top: 24px; }
.generate-btn { width: 200px; height: 40px; border-radius: 4px; font-size: 14px; }
.gp-preview-side { flex: 1; display: flex; flex-direction: column; background: #f5f7fa; min-width: 0; min-height: 0; }
.gp-preview-header { height: 40px; padding: 0 20px; display: flex; align-items: center; border-bottom: 1px solid #ebeef5; background: #fff; flex-shrink: 0; }
.preview-title { color: #303133; font-size: 13px; font-weight: 600; }
.gp-preview-body { flex: 1; overflow: auto; padding: 20px; min-height: 0; box-sizing: border-box; }
.preview-empty { height: 100%; display: flex; align-items: center; justify-content: center; color: #909399; font-size: 13px; }
.preview-loading { background: #fff; padding: 40px; border-radius: 4px; height: 100%; box-sizing: border-box; }
.loading-tip { margin-top: 24px; text-align: center; color: #909399; font-size: 13px; }
.preview-content { width: 100%; height: 100%; display: flex; justify-content: center; }
.preview-word-wrap { width: 100%; height: 100%; display: flex; flex-direction: column; background: #fff; box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1); }
.docx-preview-container { flex: 1; width: 100%; display: flex; flex-direction: column; align-items: center; background: #f5f7fa; overflow-y: auto; }
:deep(.docx-wrapper) { background: #f5f7fa !important; padding: 20px 0 !important; }
:deep(.docx-wrapper > section.docx) { box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1); margin-bottom: 20px !important; background: #fff; }
.slide-up-enter-active, .slide-up-leave-active { transition: transform 0.28s ease, opacity 0.28s ease; }
.slide-up-enter-from, .slide-up-leave-to { transform: translateY(30px); opacity: 0; }

/* ===== 竞配专属样式 ===== */
.flex-between { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.flex-1 { flex: 1; }
.link-text { color: #3b82f6; font-size: 12px; cursor: pointer; white-space: nowrap; }
.link-text:hover { text-decoration: underline; }
.danger-text { color: #f56c6c; font-size: 12px; font-weight: bold; }
.upload-tip { font-size: 12px; color: #909399; margin-top: 4px; }
.mt-4 { margin-top: 16px; }

/* 表格区域 */
.score-table-wrap { width: 100%; padding-left: 156px; padding-right: 16px; }
.score-table { width: 100%; border-collapse: collapse; font-size: 12px; color: #333; table-layout: fixed; }
.score-table th, .score-table td { border: 1px solid #e2e8f0; padding: 6px 8px; vertical-align: top; word-break: break-all; }
.score-table th { background-color: #f8fafc; color: #475569; font-weight: 500; text-align: center; }
.score-table td.score-project-cell { text-align: center; vertical-align: middle; }
.desc-text { line-height: 1.6; color: #4b5563; }
.total-row td { background-color: #f9f9f9; font-weight: bold; }
.empty-tip { color: #909399; padding: 20px 0 !important; }

/* 报告下拉项：名称保持主样式，创建日期弱化显示 */
:deep(.report-option-content) { display: inline-flex; align-items: baseline; gap: 8px; min-width: 0; max-width: 100%; }
:deep(.report-option-name) { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
:deep(.report-option-date) { flex: 0 0 auto; color: #a0a6b0; font-size: 11px; font-weight: 400; white-space: nowrap; }
</style>