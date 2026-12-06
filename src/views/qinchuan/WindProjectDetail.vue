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
const VALUE_LABELS = {
  COMPLETED: '已完成', CALCULATION_COMPLETED: '计算完成', CALCULATION_IN_PROGRESS: '计算中',
  GENERATING: '生成中', PENDING: '待处理', FAILED: '失败', SUCCESS: '成功',
  DRAFT: '草稿', QUEUED: '排队中', PAUSED: '已暂停', TERMINATED: '已终止',
  WIND: '风电', WIND_POWER: '风电', PHOTOVOLTAIC: '光伏', CENTRALIZED: '集中式',
  DECENTRALIZED: '分散式', MOUNTAIN: '山地', PLAIN: '平原', HILLY: '丘陵',
  YES: '是', NO: '否', TRUE: '是', FALSE: '否',
}
const display = value => {
  if (value === null || value === undefined || value === '') return '-'
  if (typeof value === 'string') return VALUE_LABELS[value] || value
  return value
}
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
    projectName: '项目名称', projectType: '项目类型', itemType: '项目类型',
    terrainType: '项目地形', projectRemark: '项目备注', remark: '项目备注',
    windSpeed: '风速', averageWindSpeed: '平均风速', annualAverageWindSpeed: '年平均风速',
    elevation: '海拔高度', altitude: '海拔高度', provinceName: '省份', cityName: '城市',
    districtName: '区县', creatorName: '创建人', createUserName: '创建人',
    createTime: '创建时间', finishTime: '完成时间', completeTime: '完成时间',
    calculationStatus: '计算状态', calculationStatusDesc: '计算状态',
    projectStatus: '项目状态', projectStatusStr: '项目状态',
    installedCapacity: '装机容量', capacity: '装机容量', capacityMw: '装机容量（兆瓦）',
    longitude: '经度', latitude: '纬度', projectAddress: '项目地址',
    projectScale: '项目规模', hubHeight: '轮毂高度', rotorDiameter: '风轮直径',
    windTurbineModel: '风机型号', turbineModel: '风机型号', turbineCount: '风机数量',
    annualHours: '年利用小时数', fullLoadHours: '年等效满负荷小时数',
    airDensity: '空气密度', roughness: '地表粗糙度', slope: '坡度',
    name: '名称', code: '编码', type: '类型', unit: '单位', value: '数值',
    feeItem: '费用项目', adjustmentValue: '调整值', adjustmentRate: '调整比例',
    investment: '投资', totalInvestment: '总投资', staticInvestment: '静态投资',
    dynamicInvestment: '动态投资', constructionPeriod: '建设期', operationPeriod: '运营期',
    gridConnection: '接入电网', accessVoltage: '接入电压等级',
  }
  if (labels[key]) return labels[key]
  const words = String(key).replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().split(/[_\s-]+/)
  const wordLabels = {
    project: '项目', base: '基础', info: '信息', build: '建设', condition: '条件',
    investment: '投资', setup: '设置', name: '名称', type: '类型', status: '状态',
    calculation: '计算', create: '创建', finish: '完成', complete: '完成',
    time: '时间', date: '日期', province: '省份', city: '城市', district: '区县',
    terrain: '地形', wind: '风', speed: '速度', average: '平均', annual: '年',
    elevation: '海拔', altitude: '海拔', capacity: '容量', installed: '装机',
    longitude: '经度', latitude: '纬度', height: '高度', hub: '轮毂',
    rotor: '风轮', diameter: '直径', turbine: '风机', model: '型号',
    count: '数量', hours: '小时数', full: '满', load: '负荷',
    air: '空气', density: '密度', roughness: '粗糙度', slope: '坡度',
    remark: '备注', creator: '创建人', user: '用户', address: '地址',
    scale: '规模', grid: '电网', connection: '接入', access: '接入',
    voltage: '电压', fee: '费用', item: '项目', unit: '单位',
    value: '数值', adjustment: '调整', rate: '比例', total: '总',
    static: '静态', dynamic: '动态', construction: '建设', operation: '运营',
  }
  const translated = words.map(word => wordLabels[word]).filter(Boolean)
  return translated.length ? [...new Set(translated)].join('') : '其他参数'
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
