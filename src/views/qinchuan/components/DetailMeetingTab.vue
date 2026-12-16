<template>
  <div v-loading="loading" class="meeting-tab">
    <div v-if="!steps.length && !loading" class="meeting-empty">
      暂无上会流程
    </div>

    <div
      v-for="step in steps"
      :key="step.uniqueKey"
      class="step-card"
      :class="{ locked: !step.unlocked }"
    >
      <!-- 标题行 -->
      <div class="step-header">
        <span class="step-check" :class="{ done: step.done, locked: !step.unlocked }">
          <el-icon v-if="step.done"><CircleCheckFilled /></el-icon>
          <el-icon v-else><CircleClose /></el-icon>
        </span>

        <span
          class="step-title"
          :class="{ 'has-file': step.fileGroups.length > 0 }"
          @click="handleTitleClick(step)"
        >
          {{ step.subDesc }}
        </span>

        <div class="step-meta">
          <span v-if="step.owner">@{{ step.owner }}</span>
          <span v-if="step.time">{{ formatTime(step.time) }}</span>
        </div>

        <el-button
          v-if="hasSetOwner(step)"
          link
          type="primary"
          size="small"
          class="set-owner-btn"
          @click.stop="handleSetOwner(step)"
        >
          {{ step.owner ? '调整负责人' : '设置负责人' }}
        </el-button>
      </div>

      <!-- 已上传文件 -->
      <div v-if="step.fileGroups.length" class="step-files">
        <div
          v-for="(group, gi) in step.fileGroups"
          :key="gi"
          class="file-card"
        >
          <div class="file-card-top">
            <span class="file-type-tag">{{ group.label }}</span>
            <span
              class="file-real-name"
              :title="group.fileName"
              @click="openFilePreview(group)"
            >
              {{ group.fileName }}
            </span>
            <el-button
              link
              type="primary"
              size="small"
              :loading="downloadingFilePath === group.filePath"
              @click.stop="handleDownload(group)"
            >
              下载
            </el-button>
            <el-icon class="file-delete" title="删除" @click="handleRemoveFile(group, step)">
              <Delete />
            </el-icon>
          </div>
          <div class="file-card-meta">
            <span>@{{ group.uploaderName || '-' }}</span>
            <span>{{ formatTime(group.uploadTime) }}</span>
            <el-button
              link
              type="primary"
              size="small"
              class="replace-btn"
              :disabled="!step.unlocked"
              @click="handleReplace(group, step)"
            >
              替换
            </el-button>
          </div>
        </div>
      </div>

      <!-- 智能评审无附件时，沿用可研报告材料卡片的生成中样式 -->
      <div
        v-if="step.records.some(record => record.fileTypeTag === '智能评审' && !(record.fileUrlList || []).length)"
        class="empty-record-list"
      >
        <div
          v-for="record in step.records.filter(record => record.fileTypeTag === '智能评审' && !(record.fileUrlList || []).length)"
          :key="record.id"
          class="file-card feasibility-report-card"
        >
          <div class="feasibility-generating">
            <el-icon class="is-loading"><Loading /></el-icon>
            <span>智能评审正在生成中</span>
            <el-button
              link
              type="danger"
              size="small"
              :loading="deletingRecordId === record.id"
              @click.stop="handleDeleteGeneratingRecord(record, step)"
            >删除</el-button>
          </div>
        </div>
      </div>

      <!-- 无文件时：常显未完成操作 -->
      <div v-if="step.pendingActions.length > 0" class="step-actions">
        <el-button
          v-for="action in step.pendingActions"
          :key="action.key"
          link
          type="primary"
          size="small"
          :disabled="!step.unlocked"
          @click="handleAction(action, step)"
        >
          {{ action.label }}
        </el-button>
      </div>
    </div>
  </div>
  <StageFilePreview v-model:visible="previewVisible" :file="previewFile" />
</template>

<script setup>
import { ref, watch } from 'vue'
import StageFilePreview from './StageFilePreview.vue'
import { CircleCheckFilled, CircleClose, Delete, Loading } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as fileApi from '@/api/modules/projectFile'
import { useOssUpload } from '@/components/ossClient/index'

const props = defineProps({
  project: { type: Object, default: null },
  stageCode: { type: String, default: '' },
  fileCode: { type: String, default: '' },
})

const emit = defineEmits(['action', 'deleted'])

const loading = ref(false)
const steps = ref([])
const downloadingFilePath = ref('')
const previewVisible = ref(false)
const previewFile = ref(null)

function openFilePreview(file) {
  if (!file?.filePath) {
    ElMessage.warning('该文件缺少预览路径')
    return
  }
  previewFile.value = file
  previewVisible.value = true
}
const deletingRecordId = ref(null)
const ossUpload = useOssUpload()

// ========================================================
// 操作按钮配置 (已按效果图更新 IDM)
// ========================================================
const STEP_ACTIONS_MAP = {
  // --- 立项阶段 ---
  PIM_TO_NEW_ENERGY_COMPANY: [
    { key: 'gen-application', label: '生成立项申请报告' },
    { key: 'upload-minutes', label: '上传会议纪要' },
  ],
  PIM_TO_SHAANXI_COMPANY: [
    { key: 'gen-application', label: '生成立项申请报告' },
    { key: 'gen-letter', label: '生成立项请示函' },
  ],
  PIM_SHAANXI_COMPANY: [
    { key: 'upload-minutes', label: '上传会议纪要' },
    { key: 'upload-approval', label: '上传立项批复文件' },
  ],

  // --- 可研阶段 ---
  FER_TO_NEW_ENERGY_COMPANY: [
    { key: 'gen-report', label: '生成可研审查报告' },
    { key: 'upload-minutes', label: '上传会议纪要' },
  ],

  // --- 投决阶段（按截图更新）---
  IDM_TO_NEW_ENERGY_COMPANY: [
    { key: 'gen-invest-apply', label: '生成投资决策申请报告' },
    { key: 'gen-invest-letter', label: '生成投资决策请示函' },
  ],
  IDM_TO_SHAANXI_COMPANY: [
    { key: 'upload-party-minutes', label: '上传党委会纪要' },
    { key: 'gen-invest-apply', label: '生成投资决策申请报告' },
    { key: 'gen-invest-commitment', label: '生成投资项目责任承诺书' },
    { key: 'gen-invest-letter', label: '生成投资决策请示函' },
  ],
  IDM_SHAANXI_COMPANY: [
    { key: 'gen-audit-notice', label: '生成投审会通知文件' },
    { key: 'upload-audit-topic', label: '上传投审议题材料' },
  ],
  IDM_TO_GROUP: [
    { key: 'upload-party-minutes', label: '上传党委会纪要' },
    { key: 'gen-filing-report', label: '生成投资决策备案报告' },
  ],
  IDM_APPROVAL_TO_NEW_ENERGY_COMPANY: [
    { key: 'gen-approval-doc', label: '生成批复文件' },
  ],
}

// 1. 如果是后端完全没给，前端强行兜底的结构
const DEFAULT_ACTIONS_BY_FILE_CODE = {
  'FEASIBILITY_REVIEW': [
    { key: 'intelligent-review', label: '智能审查' },
    { key: 'upload-manual-review', label: '上传人工审查报告' },
  ]
}

// 2. 操作完成判断标签（需和文件标签双向匹配）
const ACTION_TO_FILE_TAG = {
  'gen-application': '立项申请',
  'gen-letter': '立项请示函',
  'gen-report': '可研审查报告',
  'upload-minutes': '会议纪要',
  // 立项批复在接口记录中的实际 fileTypeTag 为“立项批复文件”
  'upload-approval': '立项批复文件',
  'upload-manual-review': '人工审查报告',
  'intelligent-review': '智能评审',
  // 投决新增
  'gen-invest-apply': '投资决策申请报告',
  'gen-invest-letter': '投资决策请示函',
  'upload-party-minutes': '党委会纪要',
  'gen-invest-commitment': '投资项目责任承诺书',
  'gen-audit-notice': '投审会通知文件',
  'upload-audit-topic': '投审议题材料',
  'gen-filing-report': '投资决策备案报告',
  'gen-approval-doc': '批复文件',
}

// 3. 设置负责人的步骤（添加了投决的后面 4 步）
const NEED_SET_OWNER_STEPS = new Set([
  'PIM_TO_SHAANXI_COMPANY',
  'IDM_TO_SHAANXI_COMPANY',
  'IDM_SHAANXI_COMPANY',
  'IDM_TO_GROUP',
  'IDM_APPROVAL_TO_NEW_ENERGY_COMPANY',
])

function hasSetOwner(step) {
  return NEED_SET_OWNER_STEPS.has(step.subCode)
}

function normalizeBool(v) {
  return v === 1 || v === '1' || v === true || v === 'true'
}

function formatTime(t) {
  if (!t) return ''
  const d = new Date(t)
  if (Number.isNaN(d.getTime())) return t
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

function normalizeFileList(list) {
  return (list || []).map(item => {
    let urls = item.fileUrlList
    if (typeof urls === 'string') {
      try { urls = JSON.parse(urls) } catch { urls = [] }
    }
    return { ...item, fileUrlList: Array.isArray(urls) ? urls : [] }
  })
}

function buildFileGroups(record, actions) {
  if (!record?.fileUrlList?.length) return []
  return record.fileUrlList.map((f, i) => ({
    fileName: f.fileName,
    filePath: f.filePath,
    fileSuffix: f.fileSuffix,
    // ★ 优先用 record.fileTypeTag（业务语义标签），不再取枚举值 "2"
    label: record.fileTypeTag || f.fileBusinessType || '文件',
    uploaderName: record.uploaderName || record.assignedUploaderName || '-',
    uploadTime: record.updateTime || record.createTime,
    raw: f,
    record,
  }))
}

function isActionCompleted(action, records) {
  const tag = ACTION_TO_FILE_TAG[action.key]
  if (!tag) return false

  return records.some((record) => {
    if (String(record.fileTypeTag || '').trim() !== tag) return false

    const fileList = Array.isArray(record.fileUrlList) ? record.fileUrlList : []
    // 智能评审可能先创建空记录表示任务正在执行，保留“生成中”状态，不重复开放操作。
    if (action.key === 'intelligent-review') return true

    // 普通上传/生成材料只有确实存在附件才算完成；空记录应重新显示对应操作按钮。
    return fileList.length > 0
  })
}

function getPendingActions(actions, records) {
  return actions.filter(a => !isActionCompleted(a, records))
}

// ========================================================
// ★ 核心修改：全部操作都完成才判定为 done
// ========================================================
function isStepDone(step) {
  // 如果没有操作（或只有一个兜底上传），退回到有文件就算完成
  if (step.actions.length === 0) return step.files.length > 0
  // 只要还有 pendingActions，就不算完成
  return step.pendingActions.length === 0
}

// ========================================================
// 核心加载逻辑
// ========================================================
async function loadMeeting() {
  if (!props.project?.id || !props.fileCode) {
    steps.value = []
    return
  }
  loading.value = true
  try {
    const enumRes = await fileApi.getFileType()
    const stage = (enumRes?.data || []).find(s => s.stageCode === props.stageCode)
    const firstBiz = (stage?.firstBusinessTitle || []).find(f => f.fileCode === props.fileCode)
    
    // 兜底：如果可研审查没给，硬塞一个
    let subList = firstBiz?.secondaryBusinessTitle || []
    // 可研审查的人工审查报告/智能评审材料均使用空 secondaryBusinessTitle，
    // 因此统一归入同一个可研审查节点，避免枚举子节点导致记录无法关联展示。
    if (props.fileCode === 'FEASIBILITY_REVIEW') {
      subList = [{ subCode: '', subDesc: '可研审查' }]
    }

    // 上会材料不属于 projectStage 白名单场景，查询时不传 projectStage。
    const fileRes = await fileApi.getFileListByProjectid({
      aiProjectId: props.project.id,
      firstBusinessTitle: props.fileCode,
    })
    const fileList = normalizeFileList(fileRes?.data)

    const rawSteps = subList.map((sub, index) => {
      const actions = STEP_ACTIONS_MAP[sub.subCode] 
        || DEFAULT_ACTIONS_BY_FILE_CODE[props.fileCode] 
        || [{ key: 'upload', label: '上传文件' }]

      // 兼容空 subCode 匹配
      const records = fileList.filter(
        f => (f.secondaryBusinessTitle || '') === (sub.subCode || '')
      )
      
      const files = records.flatMap(r => r.fileUrlList || [])
      const fileGroups = records.flatMap(r => buildFileGroups(r, actions))
      const lastRecord = records.length ? records[records.length - 1] : null
      const pendingActions = getPendingActions(actions, records)

      return {
        subCode: sub.subCode || '',
        uniqueKey: `STEP_${sub.subCode || index}`,
        subDesc: sub.subDesc || `上会流程 ${index + 1}`,
        files,
        fileGroups,
        pendingActions,
        owner: lastRecord?.assignedUploaderName || lastRecord?.uploaderName || '',
        time: lastRecord?.updateTime || lastRecord?.createTime || '',
        actions,
        lastRecord,
        records,
      }
    })

    // 投决上会阶段先开放全部生成/上传入口，便于联调后续流程；
    // 其他阶段仍按前置步骤完成情况逐步解锁。
    const isInvestmentMeeting = props.fileCode === 'INVESTMENT_DECISION_MEETING_MATERIALS'
    let allPrevDone = true
    steps.value = rawSteps.map(step => {
      const done = isStepDone(step)
      const unlocked = isInvestmentMeeting || allPrevDone
      allPrevDone = allPrevDone && done
      return { ...step, done, unlocked }
    })

    console.log('[meeting] steps =', steps.value)
  } catch (err) {
    console.error('[meeting] 加载失败:', err)
    steps.value = []
  } finally {
    loading.value = false
  }
}

watch(
  () => [props.project?.id, props.fileCode],
  () => loadMeeting(),
  { immediate: true }
)

// ========================================================
// 交互
// ========================================================
function handleTitleClick(step) {
  if (!step.fileGroups.length) return
  openFilePreview(step.fileGroups[0])
}

async function handleDownload(group) {
  if (!group?.filePath) {
    ElMessage.warning('文件路径为空，无法下载')
    return
  }
  if (downloadingFilePath.value) return

  downloadingFilePath.value = group.filePath
  try {
    const url = await ossUpload.getFileUrl(group.filePath)
    if (!url) throw new Error('获取下载地址失败')

    const response = await fetch(url)
    if (!response.ok) throw new Error('文件下载失败')

    // 将响应内容包装为通用二进制流，避免 PDF 的 application/pdf
    // MIME 类型触发浏览器内置预览；下载文件名和原扩展名保持不变。
    const fileBlob = new Blob([await response.arrayBuffer()], {
      type: 'application/octet-stream',
    })
    const blobUrl = URL.createObjectURL(fileBlob)
    const link = document.createElement('a')
    link.href = blobUrl
    link.setAttribute('download', group.fileName || '文件')
    link.style.display = 'none'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000)
  } catch (err) {
    console.error('[meeting] 文件下载失败:', err)
    ElMessage.error(err?.message || '文件下载失败')
  } finally {
    downloadingFilePath.value = ''
  }
}

async function handleRemoveFile(group, step) {
  const record = group?.record
  if (!record?.id) {
    ElMessage.warning('缺少文件记录，无法删除')
    return
  }

  try {
    await ElMessageBox.confirm(`确认删除「${group.fileName}」吗？`, '提示', {
      type: 'warning',
      confirmButtonText: '确定',
      cancelButtonText: '取消',
    })
  } catch { return }

  try {
    await fileApi.updateFile({
      id: record.id,
      aiProjectId: record.aiProjectId ?? props.project?.id,
      firstBusinessTitle: record.firstBusinessTitle || props.fileCode,
      secondaryBusinessTitle: record.secondaryBusinessTitle || '',
      fileTypeTag: record.fileTypeTag,
      isRequiredUpload: normalizeBool(record.isRequiredUpload),
      notes: record.notes,
      recognitionContent: {},
      fileUrlList: [],
    })
    ElMessage.success('删除成功')
    await loadMeeting()
    emit('deleted', step)
  } catch (err) {
    console.error('[meeting] 删除失败:', err)
    ElMessage.error(err?.message || '删除失败')
  }
}

async function handleDeleteGeneratingRecord(record, step) {
  if (!record?.id || deletingRecordId.value) {
    if (!record?.id) ElMessage.warning('缺少智能评审材料记录，无法删除')
    return
  }

  try {
    await ElMessageBox.confirm(
      '确认删除这条正在生成的智能评审记录吗？删除后该记录将从当前阶段移除。',
      '删除智能评审',
      { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' }
    )
  } catch {
    return
  }

  deletingRecordId.value = record.id
  try {
    const result = await fileApi.delFileType(record.id)
    if (result?.code !== undefined && result.code !== 200) {
      throw new Error(result.msg || '删除智能评审记录失败')
    }
    ElMessage.success('智能评审记录删除成功')
    await loadMeeting()
    emit('deleted', step)
  } catch (err) {
    console.error('[meeting] 删除智能评审记录失败:', err)
    ElMessage.error(err?.message || '删除智能评审记录失败')
  } finally {
    deletingRecordId.value = null
  }
}

function handleReplace(group, step) {
  emit('action', {
    key: 'replace',
    label: '替换文件',
    step: step.subDesc,
    subCode: step.subCode,
    file: group.raw,
    record: group.record,
  })
}

function handleSetOwner(step) {
  emit('action', {
    key: 'set-owner',
    label: '设置负责人',
    step: step.subDesc,
    subCode: step.subCode,
    record: step.lastRecord,
  })
}

// DetailMeetingTab.vue
function handleAction(action, step) {
  emit('action', {
    key: action.key,
    label: action.label,
    step: step.subDesc,
    subCode: step.subCode,
    record: null,   // ★ 新增操作不传 record，避免复用旧 id 和 fileTypeTag
    fileTypeTag: ACTION_TO_FILE_TAG[action.key] || action.label?.replace(/^(生成|上传)/, '') || '',
  })
}

defineExpose({ loadMeeting })
</script>

<style scoped>
.meeting-tab { padding: 4px 0; }

.meeting-empty {
  padding: 40px 0;
  color: #909399;
  font-size: 12px;
  text-align: center;
}

.step-card {
  padding: 14px 16px;
  margin-bottom: 12px;
  background: #f7f8fa;
  border-radius: 4px;
  transition: background 0.2s, opacity 0.2s;
}

.step-card.locked {
  background: #fafafa;
  opacity: 0.65;
}

.step-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}
.step-check {
  display: inline-flex;
  color: #c0c4cc;
  font-size: 16px;
}
.step-check.done { color: #24b26b; }
.step-check.locked { color: #dcdfe6; }

.step-title {
  color: #303133;
  font-size: 13px;
  font-weight: 500;
}
.step-title.has-file { cursor: pointer; }
.step-title.has-file:hover { color: #1677ff; }

.step-meta {
  display: flex;
  gap: 12px;
  margin-left: auto;
  color: #909399;
  font-size: 12px;
}

.set-owner-btn {
  padding: 0;
  margin-left: 4px;
}

.step-files {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 10px;
  padding-left: 24px;
}

.file-card {
  padding: 8px 10px;
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 4px;
}

.file-card-top {
  display: flex;
  align-items: center;
  gap: 8px;
}

.file-type-tag {
  flex-shrink: 0;
  padding: 1px 6px;
  color: #606266;
  font-size: 11px;
  background: #f0f2f5;
  border-radius: 3px;
}

.file-real-name {
  flex: 1;
  overflow: hidden;
  color: #1677ff;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}
.file-real-name:hover { text-decoration: underline; }

.file-delete {
  color: #c0c4cc;
  cursor: pointer;
  font-size: 14px;
}
.file-delete:hover { color: #f56c6c; }

.file-card-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 6px;
  color: #909399;
  font-size: 12px;
}
.replace-btn {
  margin-left: auto;
  padding: 0;
}

.empty-record-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 8px 0 10px;
  padding-left: 24px;
}
/* 与 DetailMaterialTab.vue 中可研报告生成卡片保持一致 */
.feasibility-report-card {
  padding: 10px 12px;
  background: #f7f8fa;
  border: 0;
  border-radius: 4px;
}
.feasibility-generating {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 42px;
  color: #409eff;
  font-size: 13px;
}
.feasibility-generating .el-icon { font-size: 17px; }
.step-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding-left: 24px;
}
</style>