<!-- components/report-wizard/ReportWizard.vue -->
<template>
  <div class="report-wizard-container">
    <!-- 左侧面板 -->
    <div class="left-panel" :class="{ 'is-collapsed': isCollapsed }">
      <div class="panel-header">
        <div class="title-area" v-show="!isCollapsed">
          <el-icon class="back-btn" @click="$emit('close')"><Back /></el-icon>
          <span class="title">{{ titleText }}</span>
        </div>
      </div>

      <div v-if="reportType !== 'AUTO_WIND_RESOURCE'" class="step-component" v-show="!isCollapsed">
        <div
          v-for="(step, index) in visibleSteps"
          :key="step.key"
          class="step-item"
          :class="[
            index === 0 ? (currentStep === 0 ? 'step-one-active' : '') : '',
            index === 1 ? (currentStep === 1 ? 'step-two-active' : 'step-two') : '',
            index === 2 ? (currentStep === 2 ? 'step-three-active' : 'step-three') : ''
          ]"
          @click="currentStep = index"
        >
          <span>{{ index + 1 }}.</span>{{ step.label }}
        </div>
      </div>

      <div class="panel-body" v-show="!isCollapsed">
        <el-scrollbar>
          <div class="form-wrapper">
            <AutoStep
              v-if="activeStep?.key === 'basic' && reportType === 'AUTO_WIND_RESOURCE'"
              :project="workingProject"
              @save-draft="handleAutoSaveDraft"
              @submit="handleAutoSubmit"
              @map-data-updated="renderMapLayers"
            />
            <StepOne
              v-else-if="activeStep?.key === 'basic'"
              :create-project-mode="createProjectMode"
              :initial-project-name="resolvedProjectName"
              :project="workingProject"
              :report-type="reportType"
              @map-data-updated="renderMapLayers"
              @project-selected="handleProjectSelected"
              @report-data-loaded="handleReportDataLoaded"
              @save-draft="(payload) => handleSaveDraft(0, payload)"
              @next="(payload) => handleNext(0, payload)"
            />
            <StepTwo
              v-else-if="activeStep?.key === 'condition'"
              :create-project-mode="createProjectMode"
              :project="workingProject"
              @prev="currentStep = 0"
              @save-draft="(data) => handleSaveDraft(1, data)"
              @next="(data) => handleNext(1, data)"
            />
            <StepThree
              v-else-if="activeStep?.key === 'invest'"
              :create-project-mode="createProjectMode"
              :project="workingProject"
              :report-type="reportType"
              @prev="currentStep = 1"
              @save-draft="(data) => handleSaveDraft(2, data)"
              @submit="handleSubmit"
            />
          </div>
        </el-scrollbar>
      </div>

      <div class="collapse-trigger" @click="toggleCollapse">
        <el-icon>
          <ArrowLeft v-if="!isCollapsed" />
          <ArrowRight v-else />
        </el-icon>
      </div>
    </div>

    <!-- 右侧地图 -->
    <div class="right-map-area">
      <MapGL 
        ref="mapRef" 
        :is-dashboard="false" 
        :fly-to-on-load="false" 
        :view-controls="true"
        view-controls-position="bottom-left"
        :style="emptyMapStyle" 
        @ready="onMapReady"
      />
      
      <LayerChipPanel
        :visible-ids="layerVisibleIds"
        :inputs="layerInputs"
        @toggle="onLayerToggle"
        @input-change="onLayerInputChange"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch, reactive, onUnmounted, nextTick, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Back, ArrowLeft, ArrowRight } from '@element-plus/icons-vue'
import StepOne from './steps/StepOne.vue'
import StepTwo from './steps/StepTwo.vue'
import StepThree from './steps/StepThree.vue'
import AutoStep from '@/components/steps/wind/autoStep/AutoStep.vue'
import { PACKAGE_TYPE } from '../../js/Reportwizardmockdata'

import MapGL from '@/components/MapGL.vue'
import LayerChipPanel from '@/components/site-map/LayerChipPanel.vue'
import { WHLN_LAYER_IDS, DEFAULT_VISIBLE } from '@/components/site-map/layerPanelConfig'
import { attachSxLayers } from '@/components/site-map/attachSxLayers'

import { ICON_SIZE_WIND, ICON_SIZE_BOOSTER } from '@/components/site-map/iconSize.js'
import fengjiIcon from '@/assets/img/mapIcon/fengji.png'
import fengjiBxIcon from '@/assets/img/mapIcon/fengji-bx.png'
import shengyazhanIcon from '@/assets/img/mapIcon/syz.png'

const props = defineProps({
  createProjectMode: { type: Number, default: PACKAGE_TYPE.default },
  projectName: { type: String, default: '' },
  project: { type: Object, default: () => null },
  title: { type: String, default: '' },
  maxStep: { type: Number, default: 2 },
  reportType: { type: String, default: '' },
})

const emit = defineEmits(['close', 'save-draft', 'submit'])
const router = useRouter()

// 风资源评估改为完整测风塔分析流程，离开原有 AI 找风资源表单
onMounted(() => {
  if (props.reportType === 'AUTO_WIND_RESOURCE') {
    router.push('/anemometer/home')
    emit('close')
  }
})

const steps = [
  { key: 'basic', label: '项目基本信息' },
  { key: 'condition', label: '项目建设条件' },
  { key: 'invest', label: '项目投资设置' },
]

// 不同业务流程：可研 = 基本信息 + 建设条件 + 投资设置；项目建议书 = 基本信息 + 投资设置；找风资源为独立一步式流程。
const visibleSteps = computed(() => {
  if (props.reportType === 'PROJECT_PROPOSAL') return [steps[0], steps[2]]
  if (props.reportType === 'AUTO_WIND_RESOURCE') return [steps[0]]
  if (props.reportType === 'FEASIBILITY_STUDY') return steps
  return steps.slice(0, Math.min(props.maxStep, steps.length - 1) + 1)
})
const currentStep = ref(0)
const activeStep = computed(() => visibleSteps.value[currentStep.value] || null)
const collectedData = ref({})

function resolveSxProjectId(project) {
  if (!project) return 0
  const raw = project.sxProjectId ?? project.id
  console.log(raw,"rawrawrawrawrawraw")
  if (raw === '' || raw === null || raw === undefined) return 0
  return String(raw)
}

const ENTRY_SX_PROJECT_ID = resolveSxProjectId(props.project)

const workingProject = ref({
  ...(props.project || {}),
  id: props.project?.id ? String(props.project.id) : undefined,
  aiProjectId: props.project?.aiProjectId ?? props.project?.id ?? undefined,
  sxProjectId: ENTRY_SX_PROJECT_ID,
})

watch(
  () => props.project,
  (value) => {
    if (!value) return
    const { id: _id, sxProjectId: _sx, ...rest } = value
    workingProject.value = {
      ...workingProject.value,
      ...rest,
    }
  },
  { deep: true }
)

const resolvedProjectName = computed(
  () => props.projectName || props.project?.name || props.project?.projectName || ''
)

const modeLabel = computed(() => {
  if (props.createProjectMode === PACKAGE_TYPE.distributedDefault) return '分散式'
  if (props.createProjectMode === PACKAGE_TYPE.baseDefault) return '基地项目'
  return '集中式'
})

const titleText = computed(() => {
  if (props.title) return props.title
  if (props.reportType === 'AUTO_WIND_RESOURCE') return 'AI 找风资源'
  return `一键生成风电场可行性研究报告（${modeLabel.value}）`
})

// ================== 💡 地图渲染逻辑 ==================
const isCollapsed = ref(false)
const mapRef = ref(null)
let whlnPlugin = null

const emptyMapStyle = {
  version: 8,
  sources: {},
  layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#0c1b33' } }]
}

const layerVisibleIds = ref([...DEFAULT_VISIBLE])
const layerInputs = reactive({})

const LAYER_WIND_NORMAL = 'proj-wind-all'
const LAYER_WIND_RESERVE = 'proj-wind-bx-all'
const LAYER_BOOSTER = 'proj-booster-all'

const toggleCollapse = () => {
  isCollapsed.value = !isCollapsed.value
  setTimeout(() => {
    if (mapRef.value?.getMap()) mapRef.value.getMap().resize()
  }, 320)
}

const onMapReady = () => {
  const map = mapRef.value?.getMap?.()
  window.__map = map
  if (!map) return

  setTimeout(() => map.resize(), 100)
  setTimeout(() => map.resize(), 500) 

  try {
    whlnPlugin = attachSxLayers(map, { 
      initialVisibleIds: layerVisibleIds.value.filter((id) => WHLN_LAYER_IDS.includes(id)) 
    })
    whlnPlugin.subscribe?.((ids) => { 
      layerVisibleIds.value = [
        ...layerVisibleIds.value.filter((id) => !WHLN_LAYER_IDS.includes(id)), 
        ...ids
      ] 
    })
  } catch (err) {
    console.warn('[whln] 图层控制挂载失败:', err)
  }

  // 💡 初始化画图：当 MapGL 准备好后，主动根据当前引用的项目数据渲染一次
  if (props.project) {
    const fieldPoints = props.project.coordinate || props.project.rawProject?.coordinate || []
    const fanPoints = props.project.windTurbinePoints || props.project.rawProject?.windTurbinePoints || []
    const boosterPoints = props.project.boosterStationLocations || props.project.rawProject?.boosterStationLocations || []
    console.log('[onMapReady 补渲染] fan =', fanPoints.length, 'at', Date.now())
    if (fieldPoints.length || fanPoints.length || boosterPoints.length) {
      renderMapLayers({
        coordinate: Array.isArray(fieldPoints) ? fieldPoints : [],
        windTurbinePoints: Array.isArray(fanPoints) ? fanPoints : [],
        boosterStationLocations: Array.isArray(boosterPoints) ? boosterPoints : []
      })
    }
  }
}

const onLayerToggle = (item) => {
  const isOn = layerVisibleIds.value.includes(item.id)
  const nextOn = !isOn

  if (isOn) {
    layerVisibleIds.value = layerVisibleIds.value.filter((id) => id !== item.id)
  } else {
    layerVisibleIds.value = [...layerVisibleIds.value, item.id]
  }

  const map = mapRef.value?.getMap()
  if (!map) return

  if (item.type === 'whln') {
    whlnPlugin?.setVisibleIds?.(layerVisibleIds.value.filter((id) => WHLN_LAYER_IDS.includes(id)))
    return
  }

  const layerMap = {
    'area': ['proj-boundary'],
    'wind': [LAYER_WIND_NORMAL, LAYER_WIND_RESERVE],
    'booster': [LAYER_BOOSTER]
  }

  const layerIds = layerMap[item.id] || []
  layerIds.forEach(layerId => {
    if (map.getLayer(layerId)) {
      map.setLayoutProperty(layerId, 'visibility', nextOn ? 'visible' : 'none')
    }
  })
}

const onLayerInputChange = ({ id, value }) => {
  layerInputs[id] = value
}

// 💡 接收 StepOne 传来的数据并绘图
const renderMapLayers = async (data) => {
   console.log('[renderMapLayers] fan =', data?.windTurbinePoints?.length, 'at', Date.now())
  if (!mapRef.value) return
  const map = mapRef.value

  // 清除旧图层
  map.removeLayer('proj-boundary')
  map.removeLayer(LAYER_WIND_NORMAL)
  map.removeLayer(LAYER_WIND_RESERVE)
  map.removeLayer(LAYER_BOOSTER)

  const { coordinate = [], windTurbinePoints = [], boosterStationLocations = [] } = data || {}

  try {
    await Promise.all([
      map.ensureImage('icon-fengji', fengjiIcon),
      map.ensureImage('icon-fengji-bx', fengjiBxIcon),
      map.ensureImage('icon-shengyazhan', shengyazhanIcon),
    ])
  } catch (err) {
    console.warn('地图图标加载失败:', err)
  }

  // 1. 场区 (面)
  if (coordinate.length > 0) {
    const coords = coordinate.map(item => [Number(item.longitude), Number(item.latitude)])
      .filter(c => Number.isFinite(c[0]) && Number.isFinite(c[1]))
      
    if (coords.length >= 3) {
      if (coords[0][0] !== coords[coords.length - 1][0] || coords[0][1] !== coords[coords.length - 1][1]) {
        coords.push(coords[0])
      }
      map.addPolygon({
        id: 'proj-boundary',
        geojson: { type: 'Feature', geometry: { type: 'Polygon', coordinates: [coords] }, properties: {} },
        color: '#2A9FFF', opacity: 0.2, outlineColor: '#2A9FFF', outlineWidth: 2
      })
      // 飞行到中心点
      let lng = 0, lat = 0
      coords.forEach(c => { lng += c[0]; lat += c[1] })
      if (map.getMap()) map.getMap().flyTo({ center: [lng / coords.length, lat / coords.length], zoom: 11, pitch: 0, duration: 1500 })
    }
  }

  // 2. 风机
  if (windTurbinePoints.length > 0) {
    const normalFeatures = []
    const reserveFeatures = []

    windTurbinePoints.forEach((pt, index) => {
      const lng = Number(pt.longitude ?? pt.lng ?? pt.x)
      const lat = Number(pt.latitude ?? pt.lat ?? pt.y)
      if (!Number.isFinite(lng) || !Number.isFinite(lat)) return
      
      const isReserve = Number(pt.isReserve) === 1
      const feature = {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [lng, lat] },
        properties: { index, isReserve: isReserve ? 1 : 0 }
      }
      
      if (isReserve) reserveFeatures.push(feature)
      else normalFeatures.push(feature)
    })

    if (normalFeatures.length > 0) {
      await map.addImagePoints({ id: LAYER_WIND_NORMAL, geojson: { type: 'FeatureCollection', features: normalFeatures }, iconId: 'icon-fengji', iconUrl: fengjiIcon, iconSize: ICON_SIZE_WIND, iconAnchor: 'bottom' })
    }
    if (reserveFeatures.length > 0) {
      await map.addImagePoints({ id: LAYER_WIND_RESERVE, geojson: { type: 'FeatureCollection', features: reserveFeatures }, iconId: 'icon-fengji-bx', iconUrl: fengjiBxIcon, iconSize: ICON_SIZE_WIND, iconAnchor: 'bottom' })
    }
  }

  // 3. 升压站
  if (boosterStationLocations.length > 0) {
    const bestFeatures = boosterStationLocations
      .filter(pt => pt.isBest === true || Number(pt.isBest) === 1)
      .map((pt, index) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [Number(pt.lng ?? pt.longitude ?? pt.x), Number(pt.lat ?? pt.latitude ?? pt.y)] },
        properties: { index, isBest: 1 }
      }))
      .filter((feature) => feature.geometry.coordinates.every(Number.isFinite))

    if (bestFeatures.length > 0) {
      await map.addImagePoints({ id: LAYER_BOOSTER, geojson: { type: 'FeatureCollection', features: bestFeatures }, iconId: 'icon-shengyazhan', iconUrl: shengyazhanIcon, iconSize: ICON_SIZE_BOOSTER, iconAnchor: 'bottom' })
    }
  }

  // 恢复显隐
  const layerMap = {
    'area': ['proj-boundary'],
    'wind-gh': [LAYER_WIND_NORMAL, LAYER_WIND_RESERVE],
    'booster': [LAYER_BOOSTER]
  }
  
  Object.keys(layerMap).forEach(key => {
    const layerIds = layerMap[key]
    const visible = layerVisibleIds.value.includes(key)
    if (map.getMap()) {
      layerIds.forEach(layerId => {
        if (map.getMap().getLayer(layerId)) {
          map.getMap().setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none')
        }
      })
    }
  })
}

onUnmounted(() => {
  whlnPlugin?.destroy?.()
  whlnPlugin = null
})

// ================== 原有向导逻辑 ==================
function handleProjectSelected(project) {
  if (!project) return
  const aiProjectId = project.aiProjectId ?? project.id
  const sxProjectId = project.sxProjectId ?? project.id
  workingProject.value = {
    ...workingProject.value,
    ...project,
    id: project.id == null ? workingProject.value.id : String(project.id),
    aiProjectId: aiProjectId == null ? workingProject.value.aiProjectId : String(aiProjectId),
    sxProjectId: sxProjectId == null ? workingProject.value.sxProjectId : String(sxProjectId),
  }
}

function handleReportDataLoaded(data) {
  if (!data || typeof data !== 'object') return
  workingProject.value = {
    ...workingProject.value,
    aiProjectData: data,
  }
}

function handleSaveDraft(stepIndex, data) {
  collectedData.value[stepIndex] = data
  updateWorkingProject(data)
  emit('save-draft', { step: stepIndex, data: { ...collectedData.value }, project: workingProject.value })
}

function handleNext(stepIndex, data) {
  collectedData.value[stepIndex] = data
  updateWorkingProject(data)

  const lastStepIndex = visibleSteps.value.length - 1
  if (stepIndex >= lastStepIndex) {
    emit('submit', { data: { ...collectedData.value }, project: workingProject.value })
    return
  }
  currentStep.value = Math.min(stepIndex + 1, visibleSteps.value.length - 1)
}

function handleSubmit(data) {
  collectedData.value[currentStep.value] = data
  updateWorkingProject(data)
  emit('submit', { data: { ...collectedData.value }, project: workingProject.value })
}

function handleAutoSaveDraft(data) {
  emit('save-draft', { step: 0, data: { autoWindResource: data }, project: workingProject.value })
}

function handleAutoSubmit(data) {
  workingProject.value = { ...workingProject.value, autoProjectId: data?.savedProjectId || '' }
  emit('submit', { data: [data], project: workingProject.value })
}

function updateWorkingProject(data) {
  if (!data) return
  const { savedProjectId, form, project } = data
  const preservedSxProjectId = workingProject.value.sxProjectId
  const preservedAiProjectId = workingProject.value.aiProjectId ?? workingProject.value.id

  workingProject.value = {
    ...workingProject.value,
    ...(project && typeof project === 'object' ? project : {}),
    ...(form && typeof form === 'object' ? form : {}),
    ...(savedProjectId ? { id: savedProjectId } : {}),
    aiProjectId: preservedAiProjectId,
    sxProjectId: preservedSxProjectId,
  }
}
</script>

<style scoped>
.report-wizard-container {
  position: fixed; inset: 65px 0 0; z-index: 2000;
  display: flex; overflow: hidden; background: #f3f6fa;
}
.left-panel {
  position: relative; z-index: 10; display: flex; flex-direction: column;
  width: 42%; min-width: 520px; height: 100%; background: #fff;
  border-right: 1px solid #e7edf4;
  box-shadow: 4px 0 18px rgba(29, 54, 84, .07);
  transition: width .28s ease, min-width .28s ease;
}
.left-panel.is-collapsed { width: 0; min-width: 0; border-right: 0; box-shadow: none; }
.left-panel.is-collapsed .panel-header,
.left-panel.is-collapsed .step-component,
.left-panel.is-collapsed .panel-body { display: none !important; }
.panel-header {
  box-sizing: border-box; display: flex; align-items: center;
  height: 62px; min-height: 62px; padding: 0 22px;
  border-bottom: 1px solid #edf1f5; background: #fff; white-space: nowrap;
}
.title-area { display: flex; align-items: center; gap: 12px; overflow: hidden; }
.back-btn { flex-shrink: 0; color: #2878d0; font-size: 19px; cursor: pointer; }
.back-btn:hover { color: #165fae; }
.title { overflow: hidden; color: #27384b; font-size: 16px; font-weight: 600; text-overflow: ellipsis; }
.panel-body { flex: 1; min-height: 0; overflow: hidden; background: #fff; }
.form-wrapper { box-sizing: border-box; min-height: 100%; padding: 22px 24px 28px; }
.collapse-trigger {
  position: absolute; top: 50%; right: -25px; z-index: 11;
  display: flex; align-items: center; justify-content: center;
  width: 25px; height: 50px; transform: translateY(-50%);
  border: 1px solid #e1e8f0; border-left: 0; border-radius: 0 7px 7px 0;
  color: #7d8b9b; background: #fff; box-shadow: 3px 0 10px rgba(29,54,84,.06);
  cursor: pointer; transition: color .18s, background .18s;
}
.collapse-trigger:hover { color: #2878d0; background: #f5faff; }
.step-component {
  display: flex; align-items: center; justify-content: center;
  padding: 14px 16px 18px; margin: 0;
  border-bottom: 1px solid #f0f3f7; background: #fff;
  zoom: 1;
}
.step-component .step-item {
  box-sizing: border-box; display: flex; align-items: center; justify-content: center;
  min-width: 0; max-width: 285px; width: 33.333%; height: 38px;
  margin-left: -14px; color: #637184; font-size: 13px; font-weight: 600;
  white-space: nowrap; cursor: pointer;
}
.step-component .step-item:first-child { margin-left: 0; }
.step-component .step-item span { margin: 0 7px; font-size: 12px; }
.step-component .step-one-active {
  color: #fff; background: url(@/assets/img/step/step-one-active.png) no-repeat;
  background-size: 100% 100%;
}
.step-component .step-two {
  margin-left: -10px; background: url(@/assets/img/step/step-two.png) no-repeat;
  background-size: 100% 100%;
}
.step-component .step-two-active {
  margin-left: -10px; color: #fff;
  background: url(@/assets/img/step/step-two-active.png) no-repeat;
  background-size: 100% 100%;
}
.step-component .step-three {
  margin-left: -10px; background: url(@/assets/img/step/step-three.png) no-repeat;
  background-size: 100% 100%;
}
.step-component .step-three-active {
  margin-left: -10px; color: #fff;
  background: url(@/assets/img/step/step-three-active.png) no-repeat;
  background-size: 100% 100%;
}
.right-map-area { position: relative; flex: 1; min-width: 0; height: 100%; background: #0c1b33; }
:deep(.maplibregl-ctrl-bottom-left) {
  display: block !important; left: 16px !important; bottom: 80px !important; z-index: 20 !important;
}
@media (max-width: 900px) {
  .left-panel { width: 58%; min-width: 420px; }
  .form-wrapper { padding: 18px 16px 24px; }
}
@media (max-width: 640px) {
  .left-panel { width: 100%; min-width: 0; }
  .right-map-area { display: none; }
  .step-component { padding: 12px 8px 14px; }
  .step-component .step-item { font-size: 11px; }
  .step-component .step-item span { margin: 0 4px; }
  .form-wrapper { padding: 16px 12px 22px; }
}
</style>
