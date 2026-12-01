<template>
  <div class="wind-detail-page" v-loading="loading">
    <header class="page-header">
      <el-button text class="back-button" @click="handleBack">
        <el-icon><ArrowLeft /></el-icon>
        返回
      </el-button>
      <strong>项目计算信息</strong>
    </header>

    <main class="detail-content">
      <section class="detail-card">
        <h3>项目基本信息</h3>
        <div class="info-grid">
          <div v-for="item in basicFields" :key="item.label" class="info-item">
            <span>{{ item.label }}</span>
            <b>{{ display(item.value) }}</b>
          </div>
        </div>
      </section>

      <section class="detail-card report-card">
        <div class="section-heading">
          <h3>可研报告</h3>
          <span class="report-count">共 {{ reports.length }} 份</span>
        </div>
        <div v-if="reports.length" class="report-list">
          <div v-for="(report, index) in reports" :key="report.id || report.fileUrl || index" class="report-item">
            <div class="report-file">
              <el-icon><Document /></el-icon>
              <span :title="report.fileName">{{ report.fileName || '未命名报告' }}</span>
            </div>
            <el-button link type="primary" :disabled="!report.fileUrl" :loading="downloadingId === report.id" @click="downloadReport(report)">
              下载
            </el-button>
          </div>
        </div>
        <el-empty v-else description="暂无可研报告" :image-size="64" />
      </section>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft, Document } from '@element-plus/icons-vue'
import { getWindProjectDetail } from '@/api/modules/windProject'
import { pageReport } from '@/api/modules/aiProject'
import { useOssUpload } from '@/components/ossClient'

const route = useRoute()
const router = useRouter()
const projectId = String(route.query.projectId || '')
const projectType = String(route.query.projectType || 'feasibility')
const loading = ref(false)
const downloadingId = ref(null)
const detail = ref({})
const reports = ref([])
const { getFileUrl } = useOssUpload()

const base = computed(() => detail.value.projectBaseInfo || {})
const display = value => value === null || value === undefined || value === '' ? '暂无' : value
const regionName = computed(() => [base.value.provinceName, base.value.cityName, base.value.districtName].filter(Boolean).join('') || '暂无')
const basicFields = computed(() => [
  { label: '项目名称', value: base.value.projectName },
  { label: '项目类型', value: base.value.itemTypeStr || (projectType === 'review' ? '可研评审' : '') },
  { label: '计算状态', value: base.value.calculationStatusDesc || detail.value.calculationStatusDesc || base.value.projectStatusStr },
  { label: '项目区域', value: regionName.value },
  { label: '项目地形', value: base.value.terrainType },
  { label: '项目备注', value: base.value.projectRemark || base.value.remark || detail.value.projectRemark },
  { label: '创建人', value: base.value.creatorName || base.value.createUserName || detail.value.creatorName },
  { label: '创建时间', value: base.value.createTime || detail.value.createTime },
  { label: '完成时间', value: base.value.finishTime || base.value.completeTime || detail.value.finishTime },
])

function handleBack() {
  const returnPath = typeof route.query.returnPath === 'string' ? route.query.returnPath : ''
  if (returnPath) router.replace(returnPath)
  else router.replace(projectType === 'review' ? '/yanping/review/project' : '/overview')
}

async function loadReports() {
  if (!projectId) return
  try {
    const firstRes = await pageReport({
      aiProjectId: projectId,
      reportType: 'FEASIBILITY_STUDY',
      pageNo: 1,
      pageSize: 100,
    })
    if (firstRes?.code !== 0 && firstRes?.code !== 200) return
    const firstData = firstRes.data || {}
    const allReports = [...(firstData.list || [])]
    const total = Number(firstData.total) || allReports.length
    const pageSize = Math.max(1, Number(firstData.pageSize) || 100)
    const pageCount = Math.ceil(total / pageSize)
    for (let pageNo = 2; pageNo <= pageCount; pageNo += 1) {
      const res = await pageReport({
        aiProjectId: projectId,
        reportType: 'FEASIBILITY_STUDY',
        pageNo,
        pageSize,
      })
      if (res?.code !== 0 && res?.code !== 200) break
      const pageList = res.data?.list || []
      allReports.push(...pageList)
      if (!pageList.length) break
    }
    reports.value = allReports
  } catch (error) {
    console.error('获取可研报告列表失败', error)
  }
}

async function downloadReport(report) {
  if (!report?.fileUrl) return
  downloadingId.value = report.id
  try {
    const url = await getFileUrl(report.fileUrl)
    if (!url) throw new Error('未能获取文件下载地址')
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.target = '_blank'
    anchor.rel = 'noopener noreferrer'
    anchor.download = report.fileName || ''
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
  } catch (error) {
    ElMessage.error(error?.message || '报告下载失败')
  } finally {
    downloadingId.value = null
  }
}

onMounted(async () => {
  if (!projectId) {
    ElMessage.error('缺少项目 ID')
    return
  }
  loading.value = true
  try {
    const res = await getWindProjectDetail(projectId)
    if (res?.code !== undefined && ![0, 200].includes(res.code)) throw new Error(res.msg || '获取详情失败')
    detail.value = res?.data || {}
    await loadReports()
  } catch (error) {
    ElMessage.error(error?.message || '获取项目详情失败')
  } finally {
    loading.value = false
  }
})
</script>

<style scoped lang="scss">
.wind-detail-page {
  width: 100%;
  height: 100%;
  min-height: 0;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  padding: 16px 20px;
  overflow: auto;
  background: #f5f7fa;
  color: #263445;
  font-size: 14px;
}
.page-header {
  flex: 0 0 auto;
  min-height: 52px;
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 0 16px;
  margin-bottom: 14px;
  border-radius: 8px;
  background: #fff;
}
.page-header strong { font-size: 16px; font-weight: 600; }
.back-button { padding-left: 0; }
.detail-content { display: flex; flex-direction: column; gap: 14px; min-height: 0; }
.detail-card { padding: 20px; border-radius: 8px; background: #fff; }
.detail-card h3 { margin: 0; font-size: 15px; font-weight: 600; color: #263445; }
.info-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px 36px; margin-top: 22px; }
.info-item { min-width: 0; display: flex; flex-direction: column; gap: 8px; }
.info-item span { color: #8492a6; font-size: 12px; }
.info-item b { color: #303b49; font-size: 14px; font-weight: 500; overflow-wrap: anywhere; }
.section-heading { display: flex; align-items: center; justify-content: space-between; }
.report-count { color: #8a96a6; font-size: 12px; }
.report-list { margin-top: 12px; }
.report-item { min-height: 48px; display: flex; align-items: center; justify-content: space-between; gap: 16px; border-top: 1px solid #edf0f4; }
.report-file { display: flex; align-items: center; gap: 10px; min-width: 0; color: #465568; }
.report-file .el-icon { flex: 0 0 auto; color: #4388d6; font-size: 18px; }
.report-file span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@media (max-width: 760px) { .info-grid { grid-template-columns: 1fr; } }
</style>
