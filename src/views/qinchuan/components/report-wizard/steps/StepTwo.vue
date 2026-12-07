<!-- components/report-wizard/steps/StepTwo.vue -->
<template>
  <div class="step-two">
    <div class="form-item">
      <label class="form-label required">拟接入电压等级</label>
      <RadioOptionGroup v-model="form.substationRatedVoltage" :options="voltageOptions" name="voltage" />
      <p v-if="errors.substationRatedVoltage" class="field-error">
        {{ errors.substationRatedVoltage }}
      </p>
    </div>

    <ReferenceBlock v-model="form.isAnemometerTowerData" :block="stepTwoReferenceBlocks.windTower" />
    <ReferenceBlock v-model="form.isGeologicalSurveyReport" :block="stepTwoReferenceBlocks.geological" />
    <ReferenceBlock v-model="form.isTopographicMap" :block="stepTwoReferenceBlocks.topographic" />
    <ReferenceBlock v-model="form.isSystemReport" :block="stepTwoReferenceBlocks.system" />

    <div class="divider" />

    <div v-show="showAdvanced" class="advanced-block">
      <ReferenceBlock v-model="form.isWeatherStationData" :block="stepTwoAdvancedBlocks.weather" />
      <ReferenceBlock v-model="form.isAvoidAreasData" :block="stepTwoAdvancedBlocks.avoid" />
      <ReferenceBlock v-model="form.isCanDeployableAreaData" :block="stepTwoAdvancedBlocks.deployable" />

      <div class="form-item">
        <label class="form-label">集电线路铺设方式</label>
        <select v-model="form.cableLayingMethod" class="select-input wide">
          <option v-for="opt in cableLayingMethodOptions" :key="opt.value" :value="opt.value">
            {{ opt.label }}
          </option>
        </select>
      </div>

      <div class="form-item">
        <label class="form-label">覆冰厚度</label>
        <select v-model="form.iceThickness" class="select-input wide">
          <option v-for="opt in iceThicknessOptions" :key="opt.value" :value="opt.value">
            {{ opt.label }}
          </option>
        </select>
      </div>

      <div class="form-item">
        <label class="form-label">电网污秽等级</label>
        <select v-model="form.dirtyLevel" class="select-input wide">
          <option v-for="opt in powerGridOptions" :key="opt.value" :value="opt.value">
            {{ opt.label }}
          </option>
        </select>
      </div>

      <div class="form-item">
        <label class="form-label">进站道路占地</label>
        <RadioOptionGroup
          v-model="form.landAcquisitionType"
          :options="[
            { label: '永久征地', value: 0 },
            { label: '长期征地', value: 1 },
          ]"
          name="landAcquisitionType"
        />
      </div>

      <ReferenceBlock v-model="form.isEiaReport" :block="stepTwoAdvancedBlocks.eia" />
      <ReferenceBlock v-model="form.isWaterConservationReport" :block="stepTwoAdvancedBlocks.water" />
      <ReferenceBlock v-model="form.isMesoscaleFile" :block="stepTwoAdvancedBlocks.mesoscale" />
    </div>

    <div class="show-more-row">
      <button type="button" class="show-more-btn" @click="showAdvanced = !showAdvanced">
        {{ showAdvanced ? '收起' : '高级参数设置' }}
        <svg viewBox="0 0 16 16" class="chevron" :class="{ up: showAdvanced }">
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
    </div>

    <p v-if="submitError" class="submit-error">{{ submitError }}</p>

    <div class="footer-actions">
      <button type="button" class="btn" :disabled="submitting" @click="submitStep(true)">
        {{ submitting && submitMode === 'draft' ? '保存中…' : '保存草稿' }}
      </button>
      <button type="button" class="btn primary" :disabled="submitting" @click="submitStep(false)">
        {{ submitting && submitMode === 'next' ? '提交中…' : '下一步' }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, h, reactive, ref } from 'vue'
import RadioOptionGroup from '../../shared/RadioOptionGroup.vue'
import ReferenceBox from '../../shared/ReferenceBox.vue'
import {
  PACKAGE_TYPE,
  voltageLevelOptionsByMode,
  referenceToggleOptions,
  stepTwoReferenceBlocks,
  stepTwoAdvancedBlocks,
  cableLayingMethodOptions,
  iceThicknessOptions,
  powerGridOptions,
} from '../../../js/Reportwizardmockdata'
import * as newApi from '@/api/modules/project'

const props = defineProps({
  createProjectMode: { type: Number, default: PACKAGE_TYPE.default },
  project: { type: Object, default: () => null },
})

const emit = defineEmits(['save-draft', 'next'])

const showAdvanced = ref(false)
const submitting = ref(false)
const submitMode = ref('')
const submitError = ref('')
const errors = reactive({ substationRatedVoltage: '' })

const voltageOptions = computed(
  () =>
    voltageLevelOptionsByMode[props.createProjectMode] ||
    voltageLevelOptionsByMode[PACKAGE_TYPE.default]
)

// ---------------- form：接口文档第二步所有字段 ----------------
const form = reactive({
  // 有 UI 控件的
  substationRatedVoltage:
    props.project?.substationRatedVoltage ??
    voltageOptions.value[0]?.value ??
    110,
  isAnemometerTowerData: toNumber(props.project?.isAnemometerTowerData, 0),
  isGeologicalSurveyReport: toNumber(props.project?.isGeologicalSurveyReport, 0),
  isTopographicMap: toNumber(props.project?.isTopographicMap, 0),
  isSystemReport: toNumber(props.project?.isSystemReport, 0),
  isWeatherStationData: toNumber(props.project?.isWeatherStationData, 0),
  isAvoidAreasData: toNumber(props.project?.isAvoidAreasData, 0),
  isCanDeployableAreaData: toNumber(props.project?.isCanDeployableAreaData, 0),
  cableLayingMethod: toNumber(props.project?.cableLayingMethod, 0),
  iceThickness: toNumber(props.project?.iceThickness, 10),
  dirtyLevel: toNumber(props.project?.dirtyLevel, 0),
  landAcquisitionType: toNumber(props.project?.landAcquisitionType, 0),
  isEiaReport: toNumber(props.project?.isEiaReport, 0),
  isWaterConservationReport: toNumber(props.project?.isWaterConservationReport, 0),
  isMesoscaleFile: toNumber(props.project?.isMesoscaleFile, 0),

  // 无 UI 但接口需要：给默认值
  anemometerTowerFile: props.project?.anemometerTowerFile ?? '[]',
  anemometerTowerNum: props.project?.anemometerTowerNum ?? 0,
  isAnemometerImage: props.project?.isAnemometerImage ?? 0,
  cftPointList: props.project?.cftPointList ?? '[]',
  geologicalReportType: props.project?.geologicalReportType ?? 1,
  geologicalReportFile: props.project?.geologicalReportFile ?? '[]',
  topographicMapFile: props.project?.topographicMapFile ?? '[]',
  systemReportFile: props.project?.systemReportFile ?? '[]',
  accessSubstationName: props.project?.accessSubstationName ?? '',
  accessSubstationPoints: props.project?.accessSubstationPoints ?? '',
  sendOutType: props.project?.sendOutType ?? 1,
  sendOutUnitPrice: props.project?.sendOutUnitPrice ?? '',
  weatherStationFile: props.project?.weatherStationFile ?? '[]',
  weatherStationImageFile: props.project?.weatherStationImageFile ?? '[]',
  avoidAreasDataJson: props.project?.avoidAreasDataJson ?? '[]',
  canDeployableAreaDataJson: props.project?.canDeployableAreaDataJson ?? '[]',
  eiaReportFile: props.project?.eiaReportFile ?? '[]',
  waterConservationReportFile: props.project?.waterConservationReportFile ?? '[]',
  mesoscaleFilePath: props.project?.mesoscaleFilePath ?? '',
  mesoscalePoint: props.project?.mesoscalePoint ?? '',
  eachHeightSpeed: props.project?.eachHeightSpeed ?? null,
  obsPath: props.project?.obsPath ?? '',
})

// 内联 ReferenceBlock 保持不变
const ReferenceBlock = {
  props: { modelValue: [Number, String], block: Object },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    return () =>
      h('div', { class: 'form-item' }, [
        h('label', { class: 'form-label required' }, props.block.title),
        h(RadioOptionGroup, {
          modelValue: props.modelValue,
          options: referenceToggleOptions,
          name: props.block.key,
          'onUpdate:modelValue': (val) => emit('update:modelValue', val),
        }),
        props.modelValue === 1
          ? h('div', { class: 'form-item sub-item' }, [
              h(ReferenceBox, { rows: props.block.rows }),
            ])
          : null,
      ])
  },
}

// ---------------- 工具 ----------------
function toNumber(value, fallback = 0) {
  if (value === '' || value === null || value === undefined) return fallback
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function toEditProjectId(value) {
  if (value === '' || value === null || value === undefined) return undefined
  return String(value)
}

function toProjectId(value) {
  if (value === '' || value === null || value === undefined) return 0
  return String(value)
}

function removeUndefined(object) {
  return Object.fromEntries(
    Object.entries(object).filter(([, value]) => value !== undefined)
  )
}

function extractSavedProjectId(response) {
  const candidates = [
    response?.data?.id,
    response?.data?.projectId,
    response?.data?.editProjectWindReqDTO?.id,
    response?.result?.id,
    response?.id,
    response?.data,
  ]
  const id = candidates.find((value) => {
    if (value === '' || value === null || value === undefined) return false
    return /^\d+$/.test(String(value))
  })
  return id === undefined ? null : String(id)
}

// 数组 / 对象 / 字符串统一序列化成字符串
function serialize(value) {
  if (value === undefined || value === null) return '[]'
  if (typeof value === 'string') return value
  if (Array.isArray(value) || typeof value === 'object') {
    return JSON.stringify(value)
  }
  return '[]'
}

// 按电压等级 + 接入方式推算送出工程单价默认值
function resolveSendOutUnitPrice() {
  const voltage = Number(form.substationRatedVoltage)
  const sendOutType = Number(form.sendOutType) || 1
  const map = {
    220: { 1: 220, 2: 220 },
    110: { 1: 110, 2: 110 },
    35: { 1: 80, 2: 45 },
    10: { 1: 15, 2: 35 },
  }
  return map[voltage]?.[sendOutType] ?? 0
}

// ---------------- 校验 ----------------
function parseFileList(value) {
  if (Array.isArray(value)) return value
  if (typeof value !== 'string' || !value.trim()) return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function parseStructuredValue(value) {
  if (value == null || value === '') return []
  if (Array.isArray(value) || (typeof value === 'object' && value)) return value
  if (typeof value === 'string') {
    try { return JSON.parse(value) } catch { return [] }
  }
  return []
}

function hasUploadedFiles(value) {
  const files = parseFileList(value)
  const isReady = (file) => {
    if (typeof file === 'string') return Boolean(file.trim())
    if (!file || file.errorMessage || file.msg || file.isPassed === 'false') return false
    if (Array.isArray(file.files)) return file.files.length > 0 && file.files.every(isReady)
    return Boolean(file.filePath || file.obsPath || file.url || file.path)
  }
  return files.length > 0 && files.every(isReady)
}

function validateFileChoice(flag, fileValue, label) {
  if (![0, 1].includes(Number(flag))) return `请选择${label}是否有相关数据`
  if (Number(flag) === 1 && !hasUploadedFiles(fileValue)) return `已选择有${label}，请确认文件已完整上传`
  return ''
}

async function validateForm() {
  submitError.value = ''
  errors.substationRatedVoltage = ''
  if (!form.substationRatedVoltage) {
    errors.substationRatedVoltage = '请选择拟接入变电站额定电压'
    submitError.value = errors.substationRatedVoltage
    return false
  }

  const fileChecks = [
    ['isAnemometerTowerData', 'anemometerTowerFile', '测风塔数据'],
    ['isGeologicalSurveyReport', 'geologicalReportFile', '地质勘查报告'],
    ['isTopographicMap', 'topographicMapFile', '地形图'],
    ['isSystemReport', 'systemReportFile', '接入系统报告'],
    ['isWeatherStationData', 'weatherStationFile', '气象站数据'],
    ['isAvoidAreasData', 'avoidAreasDataJson', '避让区域数据'],
    ['isCanDeployableAreaData', 'canDeployableAreaDataJson', '可布机区域数据'],
    ['isEiaReport', 'eiaReportFile', '环评报告'],
    ['isWaterConservationReport', 'waterConservationReportFile', '水保报告'],
    ['isMesoscaleFile', 'mesoscalePointFile', '中尺度数据'],
  ]
  for (const [flagKey, fileKey, label] of fileChecks) {
    const error = validateFileChoice(form[flagKey], form[fileKey], label)
    if (error) {
      submitError.value = error
      return false
    }
  }

  if (Number(form.isGeologicalSurveyReport) === 1 && ![0, 1].includes(Number(form.geologicalReportType))) {
    submitError.value = '请选择地质勘查报告是否属于本场区'
    return false
  }

  // TJ：接入变电站经纬度允许同时为空；只填写其中一个或坐标超出有效范围时拦截。
  const lng = form.accessSubstationLng ?? form.accessSubstationLongitude
  const lat = form.accessSubstationLat ?? form.accessSubstationLatitude
  if ((lng !== '' && lng != null) !== (lat !== '' && lat != null)) {
    submitError.value = '请同时录入拟接入变电站经度和纬度'
    return false
  }
  if (lng !== '' && lng != null && lat !== '' && lat != null) {
    const longitude = Number(lng)
    const latitude = Number(lat)
    const validLng = Number.isFinite(longitude) &&
      ((longitude >= 73.33 && longitude <= 135.05) || (longitude >= 20727653.648 && longitude <= 45503314.048))
    const validLat = Number.isFinite(latitude) &&
      ((latitude >= 3.51 && latitude <= 53.33) || (latitude >= 453351.689 && latitude <= 5935831.83))
    if (!validLng || !validLat) {
      submitError.value = '拟接入变电站经纬度格式错误，请检查坐标'
      return false
    }
  }

  const price = Number(form.sendOutUnitPrice !== '' ? form.sendOutUnitPrice : resolveSendOutUnitPrice())
  const voltage = Number(form.substationRatedVoltage)
  const sendOutType = Number(form.sendOutType) || 1
  const priceRanges = {
    110: { 1: [80, 130] },
    220: { 1: [170, 250] },
    35: { 1: [60, 110], 2: [40, 55] },
    10: { 1: [13, 18], 2: [30, 45] },
  }
  const range = priceRanges[voltage]?.[sendOutType]
  if (range && (!Number.isFinite(price) || price < range[0] || price > range[1])) {
    submitError.value = `送出工程单价应在${range[0]}~${range[1]}之间`
    return false
  }

  if (Number(form.isMesoscaleFile) === 1) {
    const speeds = parseStructuredValue(form.eachHeightSpeed)
    const mesoscalePoint = parseStructuredValue(form.mesoscalePoint)
    const hasSpeedData = Array.isArray(speeds) ? speeds.length > 0 : Boolean(speeds && typeof speeds === 'object')
    if (!hasSpeedData || !(Array.isArray(mesoscalePoint) ? mesoscalePoint.length : Object.keys(mesoscalePoint || {}).length)) {
      submitError.value = '中尺度数据不完整，请补充中尺度点位及各高度风速数据'
      return false
    }
    const regionPoints = parseStructuredValue(props.project?.coordinate || props.project?.regionPoints || props.project?.fieldPoints)
    const towerPoints = parseStructuredValue(form.cftPointList || props.project?.cftPointList)
    const normalizedMesoscalePoint = Array.isArray(mesoscalePoint) ? mesoscalePoint[0] : mesoscalePoint
    if (!regionPoints.length) {
      submitError.value = '缺少场区坐标数据，无法完成中尺度与场区关系校验'
      return false
    }
    try {
      const check = await newApi.checkMesoscaleAndWindTowerAndRegion({
        towerPoints,
        mesoscalePoint: normalizedMesoscalePoint,
        regionPoints,
      })
      if (check?.code !== 200) {
        submitError.value = check?.msg || '中尺度、测风塔与场区位置关系校验未通过'
        return false
      }
    } catch (error) {
      submitError.value = error?.message || '中尺度数据校验失败，请稍后重试'
      return false
    }
  }

  if (Number(form.isAnemometerTowerData) === 1) {
    const regionPoints = parseStructuredValue(props.project?.coordinate || props.project?.regionPoints || props.project?.fieldPoints)
    const towerPoints = parseStructuredValue(form.cftPointList || props.project?.cftPointList)
    if (!props.project?.id || !regionPoints.length || !towerPoints.length) {
      submitError.value = '测风塔数据或场区坐标不完整，无法完成测风塔位置校验'
      return false
    }
    try {
      const check = await newApi.checkRadius({
        capacityMode: 1,
        currentProjectCapacity: props.project?.currentProjectCapacity || form.currentProjectCapacity,
        coordinateList: regionPoints,
        cftPointList: towerPoints,
        projectId: String(props.project.id),
      })
      if (check?.code !== 200) {
        submitError.value = check?.msg || '测风塔位置校验失败'
        return false
      }
      if (Array.isArray(check.data) && check.data.length) {
        submitError.value = '存在测风塔位置偏离场区过远，请检查测风塔点位'
        return false
      }
    } catch (error) {
      submitError.value = error?.message || '测风塔位置校验失败，请稍后重试'
      return false
    }
  }

  if (Number(form.isWeatherStationData) === 1) {
    const weatherFiles = parseFileList(form.weatherStationFile)
    for (const file of weatherFiles) {
      const objectKey = file?.filePath || file?.obsPath || file?.path
      if (!objectKey) {
        submitError.value = '气象站文件尚未上传完成'
        return false
      }
      try {
        const check = await newApi.checkClimateFile({ objectKey })
        if (check?.code !== 200) {
          submitError.value = check?.msg || '气象站文件校验未通过'
          return false
        }
      } catch (error) {
        submitError.value = error?.message || '气象站文件校验失败，请稍后重试'
        return false
      }
    }
  }

  return true
}

// ---------------- 构建请求体 ----------------
function buildPayload(isDraft) {
  const project = props.project || {}

  // 用户没有手动改过单价 → 按电压等级推默认
  const sendOutUnitPrice =
    form.sendOutUnitPrice !== '' && Number.isFinite(Number(form.sendOutUnitPrice))
      ? Number(form.sendOutUnitPrice)
      : resolveSendOutUnitPrice()

  const editProjectWindReqDTO = {
    // 项目 id：第一步返回的 data 值（字符串）
    id: toEditProjectId(project.id),

    step: 2,
    isDraft,
    projectAdjustFlag: Boolean(project.id),
    projectAdjustOneStepFlag: false,
    uniqueIdentification:
      project.uniqueIdentification || `report-step-two-${project.id || 'new'}`,

    // ---------- 有 UI 的字段 ----------
    substationRatedVoltage: Number(form.substationRatedVoltage) || undefined,
    isAnemometerTowerData: Number(form.isAnemometerTowerData) || 0,
    isGeologicalSurveyReport: Number(form.isGeologicalSurveyReport) || 0,
    isTopographicMap: Number(form.isTopographicMap) || 0,
    isSystemReport: Number(form.isSystemReport) || 0,
    isWeatherStationData: Number(form.isWeatherStationData) || 0,
    isAvoidAreasData: Number(form.isAvoidAreasData) || 0,
    isCanDeployableAreaData: Number(form.isCanDeployableAreaData) || 0,
    cableLayingMethod: Number(form.cableLayingMethod) || 0,
    iceThickness: Number(form.iceThickness) || 10,
    dirtyLevel: Number(form.dirtyLevel) || 0,
    landAcquisitionType: Number(form.landAcquisitionType) || 0,
    isEiaReport: Number(form.isEiaReport) || 0,
    isWaterConservationReport: Number(form.isWaterConservationReport) || 0,
    isMesoscaleFile: Number(form.isMesoscaleFile) || 0,

    // ---------- 文件类：暂无也传 '[]' ----------
    anemometerTowerFile: serialize(form.anemometerTowerFile),
    geologicalReportFile: serialize(form.geologicalReportFile),
    topographicMapFile: serialize(form.topographicMapFile),
    systemReportFile: serialize(form.systemReportFile),
    weatherStationFile: serialize(form.weatherStationFile),
    weatherStationImageFile: serialize(form.weatherStationImageFile),
    avoidAreasDataJson: serialize(form.avoidAreasDataJson),
    canDeployableAreaDataJson: serialize(form.canDeployableAreaDataJson),
    eiaReportFile: serialize(form.eiaReportFile),
    waterConservationReportFile: serialize(form.waterConservationReportFile),

    // ---------- 非文件类默认值 ----------
    anemometerTowerNum: Number(form.anemometerTowerNum) || 0,
    isAnemometerImage: Number(form.isAnemometerImage) || 0,
    cftPointList: serialize(form.cftPointList),
    geologicalReportType: Number(form.geologicalReportType) || 1,
    accessSubstationName: form.accessSubstationName || '',
    accessSubstationPoints: form.accessSubstationPoints || '',
    sendOutType: Number(form.sendOutType) || 1,
    sendOutUnitPrice,
    mesoscaleFilePath: form.mesoscaleFilePath || '',
    mesoscalePoint: form.mesoscalePoint || '',
    eachHeightSpeed:
      form.isMesoscaleFile && form.eachHeightSpeed
        ? serialize(form.eachHeightSpeed)
        : null,
    obsPath: form.obsPath || '',
  }

  return {
    editProjectWindReqDTO: removeUndefined(editProjectWindReqDTO),
    // sxProjectId 与第一步一致（由 ReportWizard 锁定）
    sxProjectId: toProjectId(project.sxProjectId ?? project.id),
  }
}

// ---------------- 提交 ----------------
async function submitStep(isDraft) {
  if (!isDraft && !(await validateForm())) return
  if (isDraft) {
    errors.substationRatedVoltage = ''
    submitError.value = ''
  }

  submitting.value = true
  submitMode.value = isDraft ? 'draft' : 'next'
  submitError.value = ''

  const payload = buildPayload(isDraft)

  try {
    const response = await newApi.saveUpdateProject(payload)
    if (response?.code !== undefined && response.code !== 200) {
      throw new Error(response.msg || '项目保存失败')
    }

    const savedProjectId =
      extractSavedProjectId(response) ?? props.project?.id ?? null

    const result = {
      form: { ...form },
      request: payload,
      response,
      savedProjectId,
      project: {
        ...(props.project || {}),
        ...form,
        ...(savedProjectId ? { id: savedProjectId } : {}),
      },
    }

    if (isDraft) emit('save-draft', result)
    else emit('next', result)
  } catch (error) {
    console.error('保存第二步项目数据失败:', error)
    submitError.value = error?.message || '保存失败，请稍后重试'
  } finally {
    submitting.value = false
    submitMode.value = ''
  }
}
</script>

<style scoped>
.step-two {
  --wizard-primary: #2878d0;
  --wizard-border: #e5eaf1;
  padding: 4px 2px 24px;
  color: #263445;
  font-size: 14px;
}
.form-item { margin-bottom: 22px; }
.form-item.sub-item {
  margin-top: 10px; margin-bottom: 0; padding: 14px 16px;
  border: 1px solid #e8edf3; border-radius: 7px; background: #fafcff;
}
.form-label {
  display: block; margin-bottom: 9px; color: #344256;
  font-size: 13px; font-weight: 600; line-height: 20px;
}
.form-label.required::before { content: '*'; margin-right: 4px; color: #e45d5d; }
.select-input {
  box-sizing: border-box; height: 36px; padding: 0 10px;
  border: 1px solid #d8e0e9; border-radius: 6px;
  outline: none; color: #344256; background: #fff; font-size: 13px;
  transition: border-color .18s, box-shadow .18s;
}
.select-input:focus {
  border-color: #78aee8; box-shadow: 0 0 0 3px rgba(40,120,208,.09);
}
.select-input.wide { width: 260px; max-width: 100%; }
.divider { height: 1px; margin: 24px 0; background: #edf0f4; }
.advanced-block { animation: show-advanced .18s ease-out; }
.show-more-row { display: flex; justify-content: center; margin: 12px 0 22px; }
.show-more-btn {
  display: inline-flex; align-items: center; gap: 7px; padding: 7px 16px;
  border: 1px solid #d8e7f7; border-radius: 18px; cursor: pointer;
  color: #397fbe; background: #f7fbff; font-size: 12px; transition: all .18s;
}
.show-more-btn:hover { border-color: #9fc5ed; background: #edf5ff; }
.chevron { width: 12px; height: 12px; transition: transform .2s; }
.chevron.up { transform: rotate(180deg); }
.field-error, .submit-error { margin: 6px 0 0; color: #df5555; font-size: 12px; line-height: 1.6; }
.submit-error { padding: 9px 12px; margin: 8px 0 12px; border-radius: 6px; background: #fff5f5; text-align: center; }
.footer-actions {
  display: flex; justify-content: center; flex-wrap: wrap; gap: 12px;
  padding-top: 18px; margin-top: 22px; border-top: 1px solid #edf0f4;
}
.btn {
  min-width: 108px; height: 36px; padding: 0 20px;
  border: 1px solid #d8e0e9; border-radius: 6px; cursor: pointer;
  color: #566477; background: #fff; font-size: 13px; transition: all .18s;
}
.btn:hover { border-color: #a9bfd8; color: #2878d0; }
.btn.primary { min-width: 132px; border-color: #2878d0; color: #fff; background: #2878d0; box-shadow: 0 2px 6px rgba(40,120,208,.16); }
.btn.primary:hover { border-color: #1e69bb; background: #1e69bb; }
.btn:disabled { cursor: not-allowed; opacity: .55; box-shadow: none; }
@keyframes show-advanced { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
</style>
