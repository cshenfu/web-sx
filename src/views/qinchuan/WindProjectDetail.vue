<template>
  <div class="wind-detail-page" v-loading="loading">
    <header class="page-header">
      <el-button text class="back-button" @click="handleBack"><el-icon><ArrowLeft /></el-icon></el-button>
      <strong>项目计算信息</strong>
    </header>

    <main class="detail-layout">
      <aside class="base-card">
        <div class="base-info-list">
          <div v-for="item in basicFields" :key="item.label" class="base-info-item">
            <span class="field-label">{{ item.label }}</span>
            <b>{{ display(item.value) }}</b>
          </div>
          <div class="base-info-item report-item">
            <span class="field-label">可研报告</span>
            <div class="report-links">
              <a v-if="reportFileUrl" href="javascript:;" @click="viewReport">Word报告</a>
              <span v-else>-</span>
            </div>
          </div>
        </div>
      </aside>

      <section class="tabs-card">
        <el-tabs v-model="activeTab" class="detail-tabs">
          <el-tab-pane label="基本信息" name="base">
            <div class="tab-info-list">
              <div v-for="item in baseDisplayFields" :key="item.label" class="tab-info-item">
                <span class="field-label">{{ item.label }}</span>
                <div class="field-content">
                  <template v-if="item.kind === 'location'">
                    <template v-if="item.mode === 'points'">
                      <div v-if="item.value.length" class="file-links">
                        <span v-for="(point, index) in item.value" :key="index">点位{{ index + 1 }}：{{ formatPoint(point) }}{{ isBestPoint(point) ? '（最优点）' : '' }}</span>
                      </div>
                      <span v-else>-</span>
                    </template>
                    <template v-else-if="item.mode === 'download-files'">
                      <div v-if="item.value.length" class="file-links">
                        <a v-for="(file, index) in item.value" :key="index" href="javascript:;" @click="downloadFile(file)">{{ file.filename || file.fileName || ('文件' + (index + 1)) }}</a>
                      </div>
                      <span v-else>-</span>
                    </template>
                    <template v-else>
                      <a v-if="item.value?.filename || item.value?.fileName" href="javascript:;" @click="previewFile(item.value)">{{ item.value.filename || item.value.fileName }}</a>
                      <span v-else>-</span>
                    </template>
                  </template>
                  <template v-else-if="item.kind === 'file'">
                    <a v-if="item.value?.filename || item.value?.fileName" href="javascript:;" @click="previewFile(item.value)">{{ item.value.filename || item.value.fileName }}</a>
                    <span v-else>-</span>
                  </template>
                  <template v-else-if="item.kind === 'download-files'">
                    <div v-if="item.value.length" class="file-links">
                      <a v-for="(file, index) in item.value" :key="index" href="javascript:;" @click="downloadFile(file)">{{ file.filename || file.fileName || ('文件' + (index + 1)) }}</a>
                    </div>
                    <span v-else>-</span>
                  </template>
                  <template v-else-if="item.kind === 'images'">
                    <div v-if="item.value.length" class="preview-list">
                      <el-image v-for="(file, index) in item.value" :key="index" :src="file.obsPath || file.url" :preview-src-list="imageUrls(item.value)" preview-teleported fit="cover" class="preview-image" />
                    </div>
                    <span v-else>-</span>
                  </template>
                  <template v-else>{{ display(item.value) }}</template>
                </div>
              </div>
            </div>
          </el-tab-pane>

          <el-tab-pane label="建设条件" name="condition">
            <div class="tab-info-list">
              <div v-for="item in conditionDisplayFields" :key="item.label" class="tab-info-item">
                <span class="field-label">{{ item.label }}</span>
                <div class="field-content">
                  <template v-if="item.kind === 'file'">
                    <a v-if="item.value?.filename" href="javascript:;" @click="previewFile(item.value)">{{ item.value.filename }}</a>
                    <span v-else>未上传数据</span>
                  </template>
                  <template v-else-if="item.kind === 'files'">
                    <div v-if="item.value.length" class="file-links">
                      <div v-for="(file, index) in item.value" :key="index" class="file-entry">
                        <a href="javascript:;" @click="previewFile(file)">{{ file.filename || file.fileName || ('文件' + (index + 1)) }}</a>
                        <div v-if="file.attachments?.length" class="preview-list">
                          <el-image v-for="(attachment, childIndex) in file.attachments" :key="childIndex" :src="attachment.obsPath || attachment.url" :preview-src-list="imageUrls(file.attachments)" preview-teleported fit="cover" class="preview-image" />
                        </div>
                      </div>
                    </div>
                    <span v-else>未上传数据</span>
                  </template>
                  <template v-else-if="item.kind === 'shapefile'">
                    <div v-if="item.value.length" class="file-links">
                      <a v-for="(file, index) in item.value" :key="index" href="javascript:;" @click="previewFile(file)">{{ file.filename || file.fileName || ('文件' + (index + 1)) }}</a>
                    </div>
                    <span v-else>未上传数据</span>
                  </template>
                  <template v-else>{{ display(item.value) }}</template>
                </div>
              </div>
            </div>
          </el-tab-pane>

          <el-tab-pane label="投资设置" name="investment">
            <el-table v-if="investmentRows.length" :data="investmentRows" border class="investment-table" :span-method="investmentSpanMethod">
              <el-table-column prop="type" label="类型" min-width="120" />
              <el-table-column prop="feeItem" label="费用项" min-width="220" />
              <el-table-column prop="unit" label="单位" min-width="120" />
              <el-table-column prop="adjustmentValue" label="调整值" min-width="160" />
            </el-table>
            <el-empty v-else description="暂无投资设置信息" :image-size="72" />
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
import { useOssUpload } from '@/components/ossClient'

const route = useRoute()
const router = useRouter()
const projectId = String(route.query.projectId || '')
const projectType = String(route.query.projectType || 'feasibility')
const reportFileUrl = String(route.query.reportFileUrl || '')
const loading = ref(false)
const activeTab = ref('base')
const detail = ref({})
const { getFileUrl } = useOssUpload()

const base = computed(() => detail.value.projectBaseInfo || detail.value || {})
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
  if (Array.isArray(value)) return value.join('、') || '-'
  if (typeof value === 'object') return '-'
  return value
}
const regionName = computed(() => [base.value.provinceName, base.value.cityName, base.value.districtName].filter(Boolean).join('/') || '-')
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
const parseJson = value => {
  if (typeof value !== 'string') return value
  try { return JSON.parse(value) } catch (e) { return value }
}
function hasFileData(file) {
  if (!file || typeof file !== 'object' || Array.isArray(file)) return false
  return Boolean(file.filename || file.fileName || file.objectKey || file.filePath || file.url)
}
function hasFileList(files) {
  return Array.isArray(files) && files.some(hasFileData)
}
function parsePointList(value) {
  const parsed = parseJson(value)
  if (Array.isArray(parsed)) return parsed.filter(point => point !== null && point !== undefined)
  if (parsed && typeof parsed === 'object') return [parsed]
  return []
}
const formatCapacity = value => value === null || value === undefined || value === '' ? '-' : value + 'MW'
const baseDisplayFields = computed(() => {
  const b = base.value
  const c = condition.value
  return [
    { label: '规划总容量', value: formatCapacity(b.totalProjectCapacity) },
    { label: '本期容量', value: formatCapacity(b.currentProjectCapacity) },
    { label: '储能系统', value: b.energyStorageSystem },
    {
      label: '场区坐标',
      value: hasFileData(c.coordinateFile) ? c.coordinateFile : parsePointList(b.coordinate),
      kind: 'location',
      mode: hasFileData(c.coordinateFile) ? 'preview-file' : 'points',
    },
    { label: '倾向使用风机', value: formatPreferDeviceCodes(b.preferDeviceCodes) },
    { label: '倾向轮毂高度', value: b.preferHubHeight === null || b.preferHubHeight === undefined || b.preferHubHeight === '' ? '-' : b.preferHubHeight + (b.hubTypeStr || b.hubType || 'm') },
    {
      label: '风机点位坐标',
      value: hasFileData(c.windTurbineFile) ? c.windTurbineFile : parsePointList(b.devicePoints),
      kind: 'location',
      mode: hasFileData(c.windTurbineFile) ? 'preview-file' : 'points',
    },
    {
      label: '升压站坐标',
      value: hasFileList(c.boosterStationPointFile) ? c.boosterStationPointFile : parsePointList(b.boosterStationLocations),
      kind: 'location',
      mode: hasFileList(c.boosterStationPointFile) ? 'download-files' : 'points',
    },
    { label: '地形照片', value: c.terrainFiles || [], kind: 'images' },
  ]
})
const conditionDisplayFields = computed(() => {
  const c = condition.value
  const b = base.value
  return [
    { label: '拟接入变电站额定电压', value: c.substationRatedVoltage ? c.substationRatedVoltage + 'kV' : '-' },
    { label: '测风塔数据', value: c.windTowerDataFiles || [], kind: 'files' },
    { label: '地形数据', value: c.terrainFiles || [], kind: 'files' },
    { label: '地质勘查报告', value: c.geologicalSurveyReportFile, kind: 'file' },
    { label: '地形图', value: c.topographicMapFile, kind: 'file' },
    { label: '避让区域', value: c.avoidAreasFiles || [], kind: 'shapefile' },
    { label: '可布机区域', value: c.canDeployableAreaFiles || [], kind: 'shapefile' },
    { label: '线路铺设方式', value: c.cableLayingMethodDesc },
    { label: '覆冰厚度', value: c.iceThicknessDesc },
    { label: '电网污秽等级', value: c.powerGridDirtLevelDesc },
    { label: '接入系统报告', value: c.systemReportFile, kind: 'file' },
    { label: '拟接入变电站名称', value: c.accessSubstationName },
    { label: '拟接入变电站位置', value: c.accessSubstationPoints },
    { label: '送出工程接入方式', value: c.sendOutType },
    { label: '送出工程单价/万元', value: b.sendOutUnitPrice ?? c.sendOutUnitPrice },
    { label: '气象站相关数据', value: c.weatherStationDataFile, kind: 'file' },
    { label: '征地类型', value: b.landAcquisitionTypeStr || b.landAcquisitionType },
    { label: '环评报告', value: c.eiaReportFile, kind: 'file' },
    { label: '水保报告', value: c.waterConservationReportFile, kind: 'file' },
    { label: '气象站数据文件', value: c.mesoscaleFile, kind: 'file' },
    { label: '中尺度数据', value: c.isMesoscaleFile ? '已上传' : '未上传' },
    { label: '中尺度点位', value: c.mesoscalePoint },
  ]
})
function isBestPoint(point) {
  return Number(point?.isBest) === 1
}
function formatPoint(point) {
  if (point === null || point === undefined) return '-'
  if (Array.isArray(point)) return point.join(', ')
  if (typeof point === 'object') {
    const lng = point.longitude ?? point.lng ?? point.lon ?? point.x
    const lat = point.latitude ?? point.lat ?? point.y
    return lng !== undefined && lat !== undefined ? lng + ', ' + lat : JSON.stringify(point)
  }
  return String(point)
}
function formatPreferDeviceCodes(value) {
  const parsed = parseJson(value)
  if (Array.isArray(parsed)) return parsed.map(item => typeof item === 'object' ? (item.deviceName || item.deviceCode || item.name || JSON.stringify(item)) : item).join('、')
  return parsed || '-'
}
const investmentRows = computed(() => {
  const source = investment.value
  const rows = []
  const addRows = (items, groupName) => {
    if (!Array.isArray(items)) return
    items.forEach(item => {
      if (!item || item.show === false) return
      rows.push({
        type: item.type ?? item.typeName ?? item.costType ?? item.categoryName ?? groupName ?? '-',
        feeItem: item.feeItem ?? item.feeName ?? item.name ?? item.costName ?? item.itemName ?? '-',
        unit: item.unit ?? item.unitName ?? '-',
        adjustmentValue: item.adjustmentValue ?? item.adjustValue ?? item.value ?? item.amount ?? '-',
      })
    })
  }
  if (Array.isArray(source)) addRows(source)
  else if (source && typeof source === 'object') {
    Object.entries(source).forEach(([key, value]) => {
      if (Array.isArray(value)) addRows(value, key)
      else if (value && typeof value === 'object') {
        if (Array.isArray(value.children)) addRows(value.children, value.typeName || value.name || key)
        else addRows([value], key)
      }
    })
  }
  return rows
})
const typeSpanMap = computed(() => {
  const map = []
  investmentRows.value.forEach((row, index) => {
    if (index === 0 || row.type !== investmentRows.value[index - 1].type) {
      let count = 1
      while (index + count < investmentRows.value.length && investmentRows.value[index + count].type === row.type) count++
      map[index] = count
    } else map[index] = 0
  })
  return map
})
function investmentSpanMethod({ column, rowIndex }) {
  if (column.property === 'type') {
    const rowspan = typeSpanMap.value[rowIndex] || 0
    return { rowspan, colspan: rowspan ? 1 : 0 }
  }
}
function imageUrls(files) {
  return (files || []).map(file => file.obsPath || file.url).filter(Boolean)
}
async function previewFile(file) {
  const key = file?.objectKey || file?.filePath || file?.url
  if (!key) return
  try {
    const url = /^https?:\/\//i.test(key) ? key : await getFileUrl(key)
    if (url) window.open(url, '_blank', 'noopener,noreferrer')
    else ElMessage.warning('文件地址获取失败')
  } catch (error) {
    ElMessage.error(error?.message || '文件预览失败')
  }
}
async function downloadFile(file) {
  const key = file?.objectKey || file?.filePath || file?.url
  if (!key) {
    ElMessage.warning('文件地址不存在')
    return
  }
  try {
    const url = /^https?:\/\//i.test(key) ? key : await getFileUrl(key)
    if (!url) throw new Error('文件地址获取失败')
    const response = await fetch(url)
    if (!response.ok) throw new Error('文件下载失败')
    const blob = await response.blob()
    const objectUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = file.filename || file.fileName || decodeURIComponent(key.split('/').pop().split('?')[0]) || '升压站坐标文件'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(objectUrl)
  } catch (error) {
    ElMessage.error(error?.message || '文件下载失败')
  }
}
function handleBack() {
  const returnPath = typeof route.query.returnPath === 'string' ? route.query.returnPath : ''
  if (returnPath) router.replace(returnPath)
  else router.replace(projectType === 'review' ? '/yanping/review/project' : '/overview')
}

async function viewReport() {
  if (!reportFileUrl) {
    ElMessage.warning('当前报告暂无可查看文件')
    return
  }
  try {
    const url = /^https?:\/\//i.test(reportFileUrl) ? reportFileUrl : await getFileUrl(reportFileUrl)
    if (!url) throw new Error('未能获取报告地址')
    window.open(url, '_blank', 'noopener,noreferrer')
  } catch (error) {
    ElMessage.error(error?.message || '报告打开失败')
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
  } catch (error) {
    ElMessage.error(error?.message || '获取项目详情失败')
  } finally {
    loading.value = false
  }
})
</script>

<style scoped lang="scss">
.wind-detail-page {
  width: 100%; height: 100%; min-height: 0; box-sizing: border-box;
  display: flex; flex-direction: column; padding: 0 14px 0;
  overflow: hidden; background: #fff; color: #222; font-size: 14px;
}
.page-header {
  flex: 0 0 38px; display: flex; align-items: center; gap: 8px;
  margin-bottom: 6px; background: #fff;
}
.page-header strong { font-size: 14px; font-weight: 600; color: #111; }
.back-button { width: 28px; height: 28px; padding: 0; border-radius: 50%; background: #f5f5f5; color: #222; }
.detail-layout {
  display: grid; grid-template-columns: minmax(260px, 28%) minmax(0, 1fr);
  align-items: stretch; gap: 32px; min-height: 0; height: 0; flex: 1;
  overflow: hidden;
}
.base-card {
  min-width: 0; height: 100%; min-height: 0; padding: 20px 18px; border-radius: 6px;
  background: #f8f8f8; box-sizing: border-box; overflow-y: auto;
  scrollbar-width: none; -ms-overflow-style: none;
}
.base-card::-webkit-scrollbar { display: none; }
.base-info-list { display: flex; flex-direction: column; gap: 16px; }
.base-info-item { display: grid; grid-template-columns: 72px minmax(0, 1fr); gap: 10px; align-items: start; min-width: 0; }
.field-label { color: #999; font-size: 12px; line-height: 1.8; white-space: nowrap; }
.base-info-item b { color: #111; font-size: 12px; font-weight: 400; line-height: 1.8; overflow-wrap: anywhere; }
.report-links { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; font-size: 12px; }
a { color: #1677ff; text-decoration: none; cursor: pointer; }
a:hover { text-decoration: underline; }
.tabs-card {
  min-width: 0; min-height: 0; height: 100%; overflow-y: auto; overflow-x: hidden;
  scrollbar-width: none; -ms-overflow-style: none;
}
.tabs-card::-webkit-scrollbar { display: none; }
.detail-tabs { width: 100%; min-height: 100%; }
.detail-tabs :deep(.el-tabs__header) { margin: 0 0 12px; }
.detail-tabs :deep(.el-tabs__nav-wrap::after) { height: 1px; background: #e8e8e8; }
.detail-tabs :deep(.el-tabs__item) { height: 42px; line-height: 42px; font-size: 12px; color: #222; padding: 0 24px; }
.detail-tabs :deep(.el-tabs__item.is-active) { color: #1677ff; }
.detail-tabs :deep(.el-tabs__active-bar) { height: 3px; border-radius: 2px; background: #1677ff; }
.tab-info-list { display: flex; flex-direction: column; gap: 14px; padding: 2px 0 20px; }
.tab-info-item { display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 12px; align-items: start; min-width: 0; }
.field-content { min-width: 0; color: #111; font-size: 12px; line-height: 1.8; overflow-wrap: anywhere; }
.file-links { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
.file-entry { display: flex; flex-direction: column; gap: 5px; }
.preview-list { display: flex; flex-wrap: wrap; gap: 8px; }
.preview-image { width: 52px; height: 52px; border: 1px solid #ddd; border-radius: 2px; }
.investment-table { width: 100%; margin-top: 4px; }
.investment-table :deep(th.el-table__cell) { background: #dedede; color: #111; font-size: 12px; font-weight: 600; padding: 4px 0; }
.investment-table :deep(td.el-table__cell) { color: #111; font-size: 12px; padding: 3px 0; }
.investment-table :deep(.cell) { line-height: 1.5; }
@media (max-width: 900px) {
  .detail-layout { grid-template-columns: 1fr; gap: 16px; }
  .detail-layout { height: auto; overflow: visible; flex: none; }
  .base-card { height: auto; min-height: 0; }
  .tabs-card { height: auto; overflow: visible; }
}
@media (max-width: 600px) {
  .wind-detail-page { padding: 0 10px 10px; }
  .tab-info-item { grid-template-columns: 84px minmax(0, 1fr); }
}
</style>
