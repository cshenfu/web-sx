<!-- components/report-wizard/steps/StepThree.vue -->
<template>
  <div class="step-three">
    <div class="illustrate">
      <span class="illustrate-icon">!</span>
      说明：系统提供以下费用项的默认值，您可根据公司项目进行相关费用的单价调整，也可不进行调整
    </div>

    <EditTable
      v-if="columns.length"
      ref="editTableRef"
      :columns="columns"
      :dataSource="visibleSource"
      :showMoreTemplate="!isProposal"
    />

    <p v-if="submitError" class="submit-error">{{ submitError }}</p>

    <div class="footer-actions">
      <button type="button" class="btn" :disabled="submitting" @click="submitStep(true)">
        {{ submitting && submitMode === 'draft' ? '保存中…' : '保存草稿' }}
      </button>
      <button type="button" class="btn primary" :disabled="submitting" @click="submitStep(false)">
        {{ submitting && submitMode === 'submit' ? '提交中…' : (reportType === 'PROJECT_PROPOSAL' ? '一键生成' : '提交计算') }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import EditTable from '@/components/editTable/EditTable.vue'
import {
  saveUpdateProject,
  saveShanxiStep3,
  getThreeStepDynamicParam,
  getProposalStep3DefaultParam,
  getProposalStep3UserParam,
} from '@/api/modules/project'
import { PACKAGE_TYPE } from '../../../js/Reportwizardmockdata'

const props = defineProps({
  project: { type: Object, default: () => null },
  createProjectMode: { type: Number, default: PACKAGE_TYPE.default },
  reportType: { type: String, default: '' },
})
const emit = defineEmits(['save-draft', 'submit'])

const editTableRef = ref(null)
const submitting = ref(false)
const submitMode = ref('')
const submitError = ref('')
const columns = ref([])
// 第三步默认参数接口返回的单位静态投资（不含储能），不在可研费用表中展示，但保存时必须提交
const unitStaticInvestment = ref(null)

const projectMode = props.createProjectMode
const isProposal = props.reportType === 'PROJECT_PROPOSAL'
const isDistributed = projectMode === PACKAGE_TYPE.distributedDefault

// 优先取向导里的项目数据，取不到回退 sessionStorage（原组件来源）
const hubHeight =
  Number(props.project?.preferHubHeight ?? sessionStorage.getItem('preferHubHeight')) || 0
const selfBuildStorage =
  (props.project?.energyStorage ?? sessionStorage.getItem('energyStorage')) == 1

const AUTO_DESC = '说明：系统会根据实际项目容量自动计算。若调整价格，则以您调整的价格为准'
const AREA_DESC = '说明：系统会根据实际占用的相关土地面积自动计算。若调整则以您调整的面积为准'

// 构造一行：type, name, dataIndex, unit, default, min, max, extra
const r = (type, name, dataIndex, unit, def, min, max, extra = {}) => ({
  type, name, dataIndex, unit, default: def, price: null, min, max, ...extra,
})

// 同一 type 的行必须连续（合并单元格依赖）
const dataSource = ref([
  // 设备相关
  r('设备相关', '风机单价', 'windTurbineUnitPrice', '元/kW', isDistributed ? 1500 : 1300, 1000, 2000,
    { codeNum: isDistributed ? '000007' : '000005' }),
  r('设备相关', '塔筒单价', 'towerBarrelUnitPrice', '元/t', isDistributed ? 11000 : 8500, 5000, 15000,
    { codeNum: isDistributed ? '000008' : '000006', show: !hubHeight || hubHeight <= 140 }),
  r('设备相关', '混塔塔筒单价', 'mixTowerBarrelUnitPrice', '元/kW', 800, 500, 1200,
    { codeNum: '000022', show: hubHeight > 140 }),
  r('设备相关', '主变单价', 'mainTransformerUnitPrice', '元/MVA', 50000, 47000, 55000, { codeNum: '000009' }),
  r('设备相关', '箱变单价', 'boxTransformerUnitPrice', '元/kVA', 95, 90, 110, { codeNum: '000010' }),
  r('设备相关', '无功率补偿装置SVG单价', 'svgUnitPrice', '元/Mvar', 70000, 66000, 77000, { codeNum: '000011' }),
  r('设备相关', '送出工程总费用', 'sendOutTotalPrice', '万元', 0, 0, 15000,
    { desc: '说明：系统确认升压站位置后自动计算。若调整价格，则以您调整的价格为准' }),
  r('设备相关', '储能设备费', 'energyStorageDeviceFee', '万元/MWh', 70, 60, 80,
    { codeNum: '000012', show: selfBuildStorage }),
  // 资金及费率
  r('资金及费率', '项目资金比例', 'fundingRatio', '%', 20, 20, 100, { codeNum: '000001' }),
  r('资金及费率', '长期贷款利率', 'longLoanRate', '%', 3.95, 0, 20, { codeNum: '000002' }),
  r('资金及费率', '短期贷款利率', 'shortLoanRate', '%', 3.55, 0, 20, { codeNum: '000003' }),
  // 预备费
  r('预备费', '基本预备费费率', 'basicContingencyRate', '%', 3, 1, 3, { isParseFloat: 2, codeNum: '000004' }),
  // 发电上网
  r('发电上网', '上网电价（含税）', 'feedInTariff', '元/kWh', '系统自动取费', 0.001, 2, { isParseFloat: 4 }),
  r('发电上网', '限电比例', 'powerRationingRatio', '%', 0, 0, 50, { isParseFloat: 1 }),
  // 其他
  r('其他', '工程前期费', 'preConstructionFee', '万元', 80, 0, 10000),
  r('其他', '勘查费', 'surveyFee', '万元', '系统自动计算', 0, 10000, { desc: AUTO_DESC }),
  r('其他', '设计费', 'designFee', '万元', '系统自动计算', 0, 10000, { desc: AUTO_DESC }),
  r('其他', '环境保护工程', 'environmentalProtectionFee', '万元', '系统自动计算', 0, 10000, { desc: AUTO_DESC }),
  r('其他', '劳动安全与职业卫生工程', 'laborSafetyOccupationalHygieneFee', '万元', '系统自动计算', 0, 10000, { desc: AUTO_DESC }),
  r('其他', '水土保持工程（不含水土保持补偿费）', 'waterSoilConservationFee', '万元', '系统自动计算', 0, 10000, { desc: AUTO_DESC }),
  r('其他', '水土保持补偿费', 'waterSoilConservationCompensationFee', '万元', '系统自动计算', 0, 10000, { desc: AUTO_DESC }),
  // 运维
  r('运维', '定员人数', 'fixNumPerson', '人', 12, 1, 100),
  r('运维', '人工工资（不含福利）', 'wages', '元/人/年', 80000, 50000, 1000000),
  r('运维', '风机质保期', 'deviceWarranty', '年', 5, 1, 50, { isParseInt: true }),
  r('运维', '材料费（质保期内）', 'warrantyInMaterial', '元/kW', 20, 0, 100),
  r('运维', '材料费（质保期外）', 'warrantyOutMaterial', '元/kW', 30, 0, 100),
  r('运维', '其他费', 'otherFee', '元/kW', 50, 0, 100),
  r('运维', '保险费率', 'safeRate', '%', 0.25, 0, 1),
  r('运维', '修理费（质保期内）', 'warrantyInFix', '元/kW', 25, 0, 100),
  r('运维', '修理费（质保期外）', 'warrantyOutFix', '元/kW', 30, 0, 100),
  r('运维', '折旧年限', 'depreciationPeriod', '年', 20, 5, 20, { isParseInt: true }),
  r('运维', '折旧残值', 'depreciationResidual', '%', 5, 0, 5),
  // 用地
  r('用地', '永久征地费', 'landAcquisitionFee', '元/亩', 246790, 25000, 800000, { codeNum: '000013' }),
  r('用地', '长期征地费', 'longLandAcquisitionFee', '元/亩', 113390, 10500, 200000, { codeNum: '000014' }),
  r('用地', '永久征地补偿费', 'landCompensation', '元/亩', 213440, 105000, 300000, { codeNum: '000015' }),
  r('用地', '临时用地租用费', 'tempLandRentalFee', '元/亩', 6670, 500, 8000, { codeNum: '000016' }),
  r('用地', '土地使用税', 'landUseTax', '元/亩', 10000, 3000, 15000, { codeNum: '000017' }),
  r('用地', '土地复垦费', 'landReclamationFee', '元/亩', 150000, 40000, 180000, { codeNum: '000018' }),
  r('用地', '青苗补偿费', 'youngCropCompensationFee', '元/亩', 30000, 12000, 35000, { codeNum: '000019' }),
  r('用地', '青苗补偿占用面积', 'youngCropCompensationOccupiedArea', '亩', '系统自动计算', 0, 10000000, { desc: AREA_DESC }),
  r('用地', '林地林木补偿费', 'forestLandCompensationFee', '元/亩', 13340, 8000, 20000, { codeNum: '000020' }),
  r('用地', '林地林木占用面积', 'forestLandOccupiedArea', '亩', '系统自动计算', 0, 10000000, { desc: AREA_DESC }),
  r('用地', '耕地占用税', 'farmlandOccupiedTax', '元/亩', 10000, 2500, 66700, { codeNum: '000021' }),
  r('用地', '耕地占用面积', 'farmlandOccupiedArea', '亩', '系统自动计算', 0, 10000000, { desc: AREA_DESC }),
])

// TJ 项目建议书专属投资参数。可研报告继续使用上方通用参数表。
const proposalDataSource = ref([
  r('投资设置', '项目资金比例', 'fundingRatio', '%', 20, 20, 100, { codeNum: '0000001' }),
  r('投资设置', '长期贷款利率', 'longLoanRate', '%', 4.9, 0, 20, { codeNum: '000002' }),
  r('投资设置', '短期贷款利率', 'shortLoanRate', '%', 3.2, 0, 20, { codeNum: '000003' }),
  r('投资设置', '单位千瓦静态投资(不含储能)', 'unitStaticInvestment', '元/kW', null, 4000, 10000, { isParseInt: true, isShow: true }),
  r('投资设置', '储能单位静态投资', 'investmentEnergyStorageUnits', '元/kW', null, 700, 1200, { isParseInt: true, show: selfBuildStorage }),
  r('运维', '定员人数', 'fixNumPerson', '人', 12, 1, 100, { isParseInt: true }),
  r('运维', '人工工资（不含福利）', 'wages', '人/年', 80000, 50000, 1000000),
  r('运维', '风机质保期', 'deviceWarranty', '年', 5, 1, 50),
  r('运维', '材料费（质保期内）', 'warrantyInMaterial', '元/kM', 5, 0, 1000),
  r('运维', '材料费（质保期外）', 'warrantyOutMaterial', '元/kM', 11, 0, 1000),
  r('运维', '其他费', 'otherFee', '元/kM', 30, 0, 1000),
  r('运维', '保险费率', 'safeRate', '%', 0.25, 0, 1),
  r('运维', '修理费（质保期内）', 'warrantyInFix', '元/kM', 16, 0, 1000),
  r('运维', '修理费（质保期外）', 'warrantyOutFix', '元/kM', 40, 0, 1000),
  r('运维', '折旧年限', 'depreciationPeriod', '年', 20, 5, 20),
  r('运维', '折旧残值', 'depreciationResidual', '%', 5, 0, 5),
])

// 隐藏的行不显示，也不提交；项目建议书使用 TJ 专属参数表。
const visibleSource = computed(() => {
  const source = props.reportType === 'PROJECT_PROPOSAL' ? proposalDataSource.value : dataSource.value
  return source.filter((ele) => ele.show == null || ele.show)
})

function computedRowSpan(data, key) {
  const spans = Array(data.length).fill(1)
  let i = 0
  while (i < data.length) {
    let count = 1
    while (i + count < data.length && data[i][key] === data[i + count][key]) {
      spans[i + count] = 0
      count++
    }
    spans[i] = count
    i += count
  }
  return spans
}

function buildColumns() {
  const rowSpanData = computedRowSpan(visibleSource.value, 'type')
  columns.value = [
    {
      title: '类型', dataIndex: 'type', width: '17%', align: 'center',
      customCell: (_, index) => ({ rowSpan: rowSpanData[index] }),
    },
    { title: '费用项', dataIndex: 'name', width: '28%', align: 'center' },
    { title: '单位', dataIndex: 'unit', width: '15%', align: 'center' },
    { title: '默认值', dataIndex: 'default', width: '20%', isDesc: true, align: 'center' },
    { title: '调整值', dataIndex: 'price', width: '20%', align: 'center', isEdit: true, type: 1 },
  ]
}

// 项目 id：雪花 ID 用字符串，避免精度丢失
function getProposalProjectId() {
  const id = props.project?.proposalProjectId ?? sessionStorage.getItem('proposalProjectID')
  return id === '' || id === null || id === undefined ? undefined : String(id)
}

function getProjectId() {
  const id = props.project?.id ?? sessionStorage.getItem('projectID')
  return id === '' || id === null || id === undefined ? undefined : String(id)
}

// 用后端接口覆盖默认值、范围（与原组件 onInitParam 一致）
async function initParam() {
  if (props.reportType === 'PROJECT_PROPOSAL' && !getProposalProjectId()) {
    submitError.value = '请先保存项目建议书第一步，再加载第二步参数'
    buildColumns()
    return
  }
  try {
    const res = props.reportType === 'PROJECT_PROPOSAL'
      ? await getProposalStep3DefaultParam(getProposalProjectId())
      : await getThreeStepDynamicParam(projectMode, getProjectId())
    if (res && res.code == 200) {
      const detail = props.reportType === 'PROJECT_PROPOSAL'
        ? (res.data?.projectDetailRespDTO || res.data?.projectDetail || res.data || {})
        : (res.data?.projectDetailRespDTO || {})
      const dynamicList = res.data?.projectCostRespDTOList || res.data?.projectCostList || []

      // 一键可研保存接口要求该字段；它由默认参数接口提供，不作为可编辑费用项展示。
      unitStaticInvestment.value = detail.unitStaticInvestment == null || detail.unitStaticInvestment === ''
        ? null
        : Number(detail.unitStaticInvestment)

      const targetSource = isProposal ? proposalDataSource : dataSource
      targetSource.value.forEach((ele) => {
        const dyn = ele.codeNum && dynamicList.find((item) => item.code == ele.codeNum)
        if (dyn) {
          ele.default = dyn.defaultValue
          ele.min = dyn.minValue
          ele.max = dyn.maxValue
          ele.name = dyn.name
        } else {
          ele.default = detail[ele.dataIndex] == null ? '系统自动计算' : detail[ele.dataIndex]
        }
      })

      // 与 TJ 一致：项目建议书回显用户已保存的调整值，避免再次进入时丢失。
      if (isProposal) {
        try {
          const userRes = await getProposalStep3UserParam(getProposalProjectId())
          let saved = userRes?.data
          if (typeof saved === 'string') {
            try { saved = JSON.parse(saved) } catch { saved = null }
          }
          if (saved && typeof saved === 'object') {
            if (saved.data && typeof saved.data === 'object') saved = saved.data
            proposalDataSource.value.forEach((ele) => {
              if (Object.prototype.hasOwnProperty.call(saved, ele.dataIndex)) {
                ele.price = saved[ele.dataIndex]
                if (ele.price == ele.default) ele.price = null
                if ((ele.dataIndex === 'unitStaticInvestment' || ele.dataIndex === 'investmentEnergyStorageUnits') && !saved[ele.dataIndex]) {
                  ele.price = ele.default
                }
              }
            })
          }
        } catch (echoError) {
          console.warn('回显项目建议书投资调整值失败:', echoError)
        }
      }
    }
  } catch (error) {
    console.error('获取第三步默认值失败:', error)
  } finally {
    buildColumns() // 无论成功与否都要渲染表格
  }
}

onMounted(initParam)

function extractSavedProjectId(response) {
  const candidates = [
    response?.data?.id,
    response?.data?.projectId,
    response?.data?.projectProposalReqDTO?.id,
    response?.result?.id,
    response?.id,
    response?.data,
  ]
  const id = candidates.find((v) => {
    if (v === '' || v === null || v === undefined) return false
    return /^\d+$/.test(String(v))
  })
  return id === undefined ? null : String(id)
}

// 取值规则与原组件一致：调整值 > 数字默认值 > null（文字默认值交给后端计算）
function buildParams(isDraft) {
  const isProposal = props.reportType === 'PROJECT_PROPOSAL'
  const projectId = isProposal ? getProposalProjectId() : getProjectId()
  if (isProposal && !projectId) throw new Error('未获取到项目建议书第一步保存后的项目ID')

  const list = editTableRef.value?.dataList || visibleSource.value
  const detailParams = {}
  list.forEach((ele) => {
    const hasPrice =
      (ele.price && !isNaN(parseFloat(ele.price))) || ele.price == 0
    const value = hasPrice
      ? ele.price * 1
      : typeof ele.default == 'string'
        ? null
        : ele.default * 1
    detailParams[ele.dataIndex] = value
  })

  if (isProposal) {
    // 项目建议书继续使用原有 sx_save 平铺参数结构，不改变其接口契约。
    const params = { projectId, id: projectId, ...detailParams }
    params.obsPath =
      sessionStorage.getItem('proposalObsPath') || sessionStorage.getItem('obsFilePath')
    return params
  }

  // 严格按 SxEditProjectWindReqDTO 白名单组装请求，禁止把页面 project 整体展开传给后端。
  const source = props.project || {}

  // DTO 顶层字段（projectDetail 内部字段单独组装）。
  const topLevelFields = [
    'accessSubstationName',
    'accessSubstationPoints',
    'anemometerTowerFile',
    'anemometerTowerNum',
    'avoidAreasDataJson',
    'boosterStationFilePath',
    'boosterStationLocations',
    'cableLayingMethod',
    'capacityProportion',
    'canDeployableAreaDataJson',
    'cftPointList',
    'collocationMethod',
    'companyId',
    'coordinate',
    'currentProjectCapacity',
    'devicePoints',
    'devicePointsPlane',
    'deviceWindFilePath',
    'dirtyLevel',
    'eachHeightSpeed',
    'eiaReportFile',
    'energyStorage',
    'finalBoosterStationAreaPoint',
    'geologicalReportFile',
    'geologicalReportType',
    'hubType',
    'iceThickness',
    'id',
    'isAnemometerImage',
    'isAnemometerTowerData',
    'isAvoidAreasData',
    'isCanDeployableAreaData',
    'isEiaReport',
    'isGeologicalSurveyReport',
    'isHaveDevicePoints',
    'isMesoscaleFile',
    'isSystemReport',
    'isTerrainImage',
    'isTopographicMap',
    'isWaterConservationReport',
    'isWeatherStationData',
    'itemType',
    'landAcquisitionType',
    'mesoscaleFilePath',
    'mesoscalePoint',
    'otherTerranName',
    'preferDeviceCodes',
    'preferHubHeight',
    'projectAdjustFlag',
    'projectAdjustOneStepFlag',
    'projectCode',
    'step',
    'systemReportFile',
    'terrainImageFile',
    'terrainType',
    'topographicMapFile',
    'userBoosterStationAreaPoint',
    'waterConservationReportFile',
    'weatherStationFile',
    'weatherStationImageFile',
  ]

  // 文档中 projectDetail 对应“风电项目第三步详情”对象。
  // projectDetail 严格使用接口文档列出的风电项目第三步详情字段。
  const projectDetailFields = [
    'basicContingencyRate',
    'boxTransformerUnitPrice',
    'depreciationPeriod',
    'depreciationResidual',
    'designFee',
    'deviceWarranty',
    'energyStorageDeviceFee',
    'environmentalProtectionFee',
    'farmlandOccupiedArea',
    'farmlandOccupiedTax',
    'feedInTariff',
    'fixNumPerson',
    'forestLandCompensationFee',
    'forestLandOccupiedArea',
    'fundingRatio',
    'houseDistance',
    'id',
    'investmentEnergyStorageUnits',
    'laborSafetyOccupationalHygieneFee',
    'landAcquisitionFee',
    'landCompensation',
    'landReclamationFee',
    'landUseTax',
    'longLandAcquisitionFee',
    'longLoanRate',
    'mainTransformerUnitPrice',
    'mixTowerBarrelUnitPrice',
    'otherFee',
    'powerRationingRatio',
    'preConstructionFee',
    'projectId',
    'safeRate',
    'sendOutTotalPrice',
    'shortLoanRate',
    'surveyFee',
    'svgUnitPrice',
    'tempLandRentalFee',
    'towerBarrelUnitPrice',
    'towerJson',
    'unitStaticInvestment',
    'wages',
    'warrantyInFix',
    'warrantyInMaterial',
    'warrantyOutFix',
    'warrantyOutMaterial',
    'waterSoilConservationCompensationFee',
    'waterSoilConservationFee',
    'windGroupJson',
    'windTurbineUnitPrice',
    'youngCropCompensationFee',
    'youngCropCompensationOccupiedArea',
  ]

  const pickFields = (data, fields) => fields.reduce((result, field) => {
    if (data[field] !== undefined) result[field] = data[field]
    return result
  }, {})

  const editProjectWindReqDTO = pickFields(source, topLevelFields)
  const detailSource = source.projectDetail && typeof source.projectDetail === 'object'
    ? source.projectDetail
    : {}

  // projectDetail 只读取详情对象和第三步费用表，不展开顶层项目对象，避免项目 id 串入详情 id。
  const projectDetail = pickFields(
    { ...detailSource, ...detailParams },
    projectDetailFields,
  )

  // ID 使用字符串保留 int64 精度；详情记录 id 只取详情对象自身，不用项目 id 代替。
  if (detailSource.id !== undefined && detailSource.id !== null && detailSource.id !== '') {
    projectDetail.id = String(detailSource.id)
  } else {
    delete projectDetail.id
  }
  if (projectId !== undefined && projectId !== null && projectId !== '') {
    projectDetail.projectId = String(projectId)
  } else {
    delete projectDetail.projectId
  }

  // 按接口 DTO 类型补默认值：数值字段补 0，JSON 字符串字段补空字符串。
  const projectDetailStringFields = ['towerJson', 'windGroupJson']
  projectDetailFields.forEach((field) => {
    if (field === 'id' || field === 'projectId') return
    const value = projectDetail[field]
    if (value === undefined || value === null || value === '') {
      projectDetail[field] = projectDetailStringFields.includes(field) ? '' : 0
    }
  })

  // 当前步骤及项目类型由本页面确定；项目 ID 保持字符串，避免 int64 精度丢失。
  if (projectId !== undefined && projectId !== null && projectId !== '') {
    editProjectWindReqDTO.id = String(projectId)
  }
  editProjectWindReqDTO.itemType = 1
  editProjectWindReqDTO.step = 3

  // 按 DTO 声明的 string 类型处理 JSON 字段；普通字符串保持原样。
  const jsonStringFields = [
    'accessSubstationPoints',
    'anemometerTowerFile',
    'avoidAreasDataJson',
    'boosterStationFilePath',
    'boosterStationLocations',
    'canDeployableAreaDataJson',
    'cftPointList',
    'coordinate',
    'devicePoints',
    'devicePointsPlane',
    'deviceWindFilePath',
    'eachHeightSpeed',
    'eiaReportFile',
    'finalBoosterStationAreaPoint',
    'geologicalReportFile',
    'mesoscaleFilePath',
    'mesoscalePoint',
    'regionFilePath',
    'systemReportFile',
    'terrainImageFile',
    'topographicMapFile',
    'userBoosterStationAreaPoint',
    'waterConservationReportFile',
    'weatherStationFile',
    'weatherStationImageFile',
  ]
  ;[editProjectWindReqDTO, projectDetail].forEach((target) => {
    jsonStringFields.forEach((field) => {
      const value = target[field]
      if (value !== undefined && value !== null && typeof value !== 'string') {
        target[field] = JSON.stringify(value)
      }
    })
  })

  // 接口文档中的 sxProjectId 为顶层字段；不从未声明的 aiProjectId 等字段兜底。
  const rawSxProjectId = source.sxProjectId
  const sxProjectId = rawSxProjectId === '' || rawSxProjectId === null || rawSxProjectId === undefined
    ? undefined
    : Number(rawSxProjectId)

  return {
    editProjectWindReqDTO: {
      ...editProjectWindReqDTO,
      projectDetail,
    },
    ...(Number.isFinite(sxProjectId) ? { sxProjectId } : {}),
  }
}

async function submitStep(isDraft) {
  submitting.value = true
  submitMode.value = isDraft ? 'draft' : 'submit'
  submitError.value = ''

  try {
    const params = buildParams(isDraft)
    // 项目建议书第三步走 sx_save；可研报告第三步只走 save_update_project。
    let response
    if (props.reportType === 'PROJECT_PROPOSAL') {
      response = await saveShanxiStep3(isDraft ? 0 : 1, params)
    } else if (props.reportType === 'FEASIBILITY_STUDY') {
      response = await saveUpdateProject(params)
    } else {
      throw new Error(`第三步暂不支持当前报告类型：${props.reportType || '未传入'}`)
    }
    if (response?.code !== undefined && response.code !== 200) {
      throw new Error(response.msg || '项目保存失败')
    }

    const savedProjectId = extractSavedProjectId(response) ?? (props.reportType === 'PROJECT_PROPOSAL' ? getProposalProjectId() : props.project?.id) ?? null
    const costRows = (editTableRef.value?.dataList || []).map((row) => ({ ...row }))

    const result = {
      form: { costRows },
      request: params,
      response,
      savedProjectId,
      project: {
        ...(props.project || {}),
        costRows,
        ...(savedProjectId ? { id: savedProjectId } : {}),
        ...(props.reportType === 'PROJECT_PROPOSAL' && savedProjectId ? { proposalProjectId: savedProjectId } : {}),
      },
    }

    if (isDraft) emit('save-draft', result)
    else emit('submit', result)
  } catch (error) {
    console.error('提交第三步项目数据失败:', error)
    submitError.value = error?.message || '保存失败，请稍后重试'
  } finally {
    submitting.value = false
    submitMode.value = ''
  }
}
</script>

<style scoped>
.step-three { padding-bottom: 20px; }
.illustrate {
  display: flex; align-items: center; gap: 8px; padding: 10px 12px;
  margin-bottom: 16px; border-radius: 4px; background: #fff7e6;
  color: #92600a; font-size: 12.5px;
}
.illustrate-icon {
  display: inline-flex; align-items: center; justify-content: center;
  width: 16px; height: 16px; border-radius: 50%; background: #f5a623;
  color: #fff; font-size: 11px; font-weight: 700; flex-shrink: 0;
}
.submit-error { margin: 8px 0 12px; color: #f04444; font-size: 12px; text-align: center; }
.footer-actions { display: flex; justify-content: center; gap: 12px; margin-top: 24px; }
.btn {
  min-width: 100px; padding: 9px 20px; border: 1px solid #d1d5db;
  border-radius: 20px; cursor: pointer; color: #374151; background: #fff; font-size: 13px;
}
.btn.primary { border-color: #2f8dff; color: #fff; background: #2f8dff; }
.btn:disabled { cursor: not-allowed; opacity: 0.6; }
</style>