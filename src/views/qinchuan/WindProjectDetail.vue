<template>
  <div class="wind-detail-page" v-loading="loading">
    <header class="page-header">
      <el-button text class="back-button" @click="handleBack">
        <el-icon><ArrowLeft /></el-icon>
        返回
      </el-button>
      <strong>项目计算信息</strong>
    </header>

    <main class="detail-layout">
      <aside class="detail-card base-card">
        <h3 class="card-title">基础信息</h3>
        <div class="base-info-list">
          <div v-for="item in basicFields" :key="item.label" class="base-info-item">
            <span class="field-label">{{ item.label }}</span>
            <b>{{ display(item.value) }}</b>
          </div>
        </div>
        <div class="report-entry">
          <span class="field-label">可研报告</span>
          <div class="report-entry-content">
            <span class="report-name" :title="report?.fileName">{{ report?.fileName || '暂无' }}</span>
            <el-button
              v-if="report"
              link
              type="primary"
              :loading="reportLoading"
              @click="viewReport"
            >点击查看详情</el-button>
          </div>
        </div>
      </aside>

      <section class="detail-card tabs-card">
        <el-tabs v-model="activeTab" class="detail-tabs">
          <el-tab-pane label="基本信息" name="base">
            <div class="tab-section">
              <h3>基本信息</h3>
              <div class="tab-info-grid">
                <div v-for="item in extraBaseFields" :key="item.label" class="tab-info-item">
                  <span class="field-label">{{ item.label }}</span>
                  <b>{{ display(item.value) }}</b>
                </div>
              </div>
            </div>
          </el-tab-pane>

          <el-tab-pane label="建设条件" name="condition">
            <div class="tab-section">
              <h3>建设条件</h3>
              <div v-if="conditionEntries.length" class="tab-info-grid">
                <div v-for="item in conditionEntries" :key="item.label" class="tab-info-item">
                  <span class="field-label">{{ item.label }}</span>
                  <b>{{ display(item.value) }}</b>
                </div>
              </div>
              <el-empty v-else description="暂无建设条件信息" :image-size="72" />
            </div>
          </el-tab-pane>

          <el-tab-pane label="投资设置" name="investment">
            <div class="tab-section">
              <h3>投资设置</h3>
              <el-table
                v-if="investmentRows.length"
                :data="investmentRows"
                border
                class="investment-table"
                :span-method="investmentSpanMethod"
              >
                <el-table-column prop="type" label="类型" min-width="140" align="center" />
                <el-table-column prop="feeItem" label="费用项" min-width="180" align="center" />
                <el-table-column prop="unit" label="单位" min-width="100" align="center" />
                <el-table-column prop="adjustmentValue" label="调整值" min-width="140" align="center" />
              </el-table>
              <el-empty v-else description="暂无投资设置信息" :image-size="72" />
            </div>
          </el-tab-pane>
        </el-tabs>
      </section>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft } from '@element-plus/icons-vue'
import { getWindProjectDetail } from '@/api/modules/windProject'
import { pageReport } from '@/api/modules/aiProject'
import { useOssUpload } from '@/components/ossClient'

const route = useRoute()
const router = useRouter()
const projectId = String(route.query.projectId || '')
const projectType = String(route.query.projectType || 'feasibility')
const loading = ref(false)
const reportLoading = ref(false)
const activeTab = ref('base')
const detail = ref({})
const report = ref(null)
const { getFileUrl } = useOssUpload()

const base = computed(() => detail.value.projectBaseInfo || {})
const condition = computed(() => detail.value.projectBuildCondition || {})
const investment = computed(() => detail.value.projectInvestmentSetup || [])
const display = value => value === null || value === undefined || value === '' ? '-' : value
const regionName = computed(() => [base.value.provinceName, base.value.cityName, base.value.districtName].filter(Boolean).join('') || '')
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
const extraBaseFields = computed(() => Object.entries(base.value)
  .filter(([key, value]) => ![
    'projectName', 'itemTypeStr', 'calculationStatusDesc', 'projectStatusStr',
    'provinceName', 'cityName', 'districtName', 'terrainType', 'projectRemark',
    'remark', 'creatorName', 'createUserName', 'createTime', 'finishTime', 'completeTime',
  ].includes(key) && !Array.isArray(value) && (typeof value !== 'object' || value === null))
  .map(([key, value]) => ({ label: fieldLabel(key), value })))
const conditionEntries = computed(() => Object.entries(condition.value)
  .filter(([, value]) => !Array.isArray(value) && (typeof value !== 'object' || value === null))
  .map(([key, value]) => ({ label: fieldLabel(key), value })))
const investmentRows = computed(() => {
  const source = Array.isArray(investment.value)
    ? investment.value
    : Object.values(investment.value || {}).flatMap(value => Array.isArray(value) ? value : [])
  return source.filter(item => item && item.show !== false).map(item => ({
    type: item.type ?? item.typeName ?? item.costType ?? '-',
    feeItem: item.feeItem ?? item.feeName ?? item.name ?? item.costName ?? '-',
    unit: item.unit ?? '-',
    adjustmentValue: item.adjustmentValue ?? item.adjustValue ?? item.value ?? '-',
  }))
})
const typeSpanMap = computed(() => {
  const map = []
  investmentRows.value.forEach((row, index) => {
    if (index === 0 || row.type !== investmentRows.value[index - 1].type) {
      const count = investmentRows.value.slice(index).filter(item => item.type === row.type).length
      map[index] = count
    } else {
      map[index] = 0
    }
  })
  return map
})

function fieldLabel(key) {
  const labels = {
    projectName: '项目名称', projectType: '项目类型', terrainType: '项目地形',
    projectRemark: '项目备注', windSpeed: '风速', elevation: '海拔',
    averageWindSpeed: '平均风速', annualAverageWindSpeed: '年平均风速',
  }
  if (labels[key]) return labels[key]
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, value => value.toUpperCase())
}

function investmentSpanMethod({ column, rowIndex }) {
  if (column.property === 'type') {
    const rowspan = typeSpanMap.value[rowIndex] || 0
    return { rowspan, colspan: rowspan ? 1 : 0 }
  }
}

function handleBack() {
  const returnPath = typeof route.query.returnPath === 'string' ? route.query.returnPath : ''
  if (returnPath) router.replace(returnPath)
  else router.replace(projectType === 'review' ? '/yanping/review/project' : '/overview')
}

async function loadReport() {
  try {
    const res = await pageReport({
      aiProjectId: projectId,
      reportType: 'FEASIBILITY_STUDY',
      pageNo: 1,
      pageSize: 1,
    })
    if (res?.code !== undefined && ![0, 200].includes(res.code)) return
    const list = res?.data?.list || []
    report.value = list[0] || null
  } catch (error) {
    console.error('获取可研报告失败', error)
  }
}

async function viewReport() {
  if (!report.value?.fileUrl) {
    ElMessage.warning('当前报告暂无可查看文件')
    return
  }
  reportLoading.value = true
  try {
    const url = await getFileUrl(report.value.fileUrl)
    if (!url) throw new Error('未能获取报告地址')
    window.open(url, '_blank', 'noopener,noreferrer')
  } catch (error) {
    ElMessage.error(error?.message || '报告打开失败')
  } finally {
    reportLoading.value = false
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
    await loadReport()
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
.detail-layout {
  display: grid;
  grid-template-columns: minmax(280px, 32%) minmax(0, 1fr);
  align-items: stretch;
  gap: 14px;
  min-height: 0;
  flex: 1;
}
.detail-card {
  min-width: 0;
  padding: 20px;
  border-radius: 8px;
  background: #fff;
  box-sizing: border-box;
}
.base-card { align-self: start; }
.card-title, .tab-section h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: #263445;
}
.base-info-list { display: flex; flex-direction: column; gap: 18px; margin-top: 22px; }
.base-info-item { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.field-label { color: #8492a6; font-size: 12px; line-height: 1.5; }
.base-info-item b, .tab-info-item b {
  color: #303b49;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
.report-entry { margin-top: 22px; padding-top: 16px; border-top: 1px solid #edf0f4; }
.report-entry-content { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 7px; }
.report-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #303b49; }
.tabs-card { min-height: 520px; }
.detail-tabs { height: 100%; }
.tab-section { padding: 8px 2px 20px; }
.tab-info-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 22px 32px; margin-top: 24px; }
.tab-info-item { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.investment-table { width: 100%; margin-top: 20px; }
.investment-table :deep(th.el-table__cell) { background: #f6f8fb; color: #526174; font-weight: 600; }
.investment-table :deep(.el-table__cell) { font-size: 14px; }
@media (max-width: 900px) {
  .detail-layout { grid-template-columns: 1fr; }
  .base-card { align-self: stretch; }
  .tabs-card { min-height: 420px; }
}
@media (max-width: 600px) {
  .wind-detail-page { padding: 12px; }
  .tab-info-grid { grid-template-columns: 1fr; }
}
</style>
