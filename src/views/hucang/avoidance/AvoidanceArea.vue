<template>
  <div class="avoidance-page">
    <MapGL ref="mapRef" :style="satelliteStyle" @ready="onMapReady" @draw-create="handleDrawCreate" @draw-update="handleDrawUpdate" />

    <!-- 右侧避让区域列表 -->
    <AvoidanceListPanel
      v-model:collapsed="isListCollapsed"
      :list="rawAreaList"
      :active-guid="activeGuid"
      :loading="provinceAreaLoading"
      @select="handleSelectFromList"
      @fold-change="handlePanelFold"
      :drawing-active="drawingActive"
      :has-drawn-geometry="!!drawnGeometry"
      @cancel-drawing="cancelDrawing"
      @edit-drawing="editDrawnGeometry"
      @save-drawing="openAddDialog"
      @add="startAvoidanceDrawing"
      @import="openImportDialog"
    />

    <!-- 地图要素信息 -->
    <div
      v-if="activeFeature && detailCard.visible"
      class="detail-card"
      :style="{ left: detailCard.x + 'px', top: detailCard.y + 'px' }"
    >
      <div class="detail-title">{{ activeFeature.attributes?.name || '未命名避让区' }}</div>
      <div class="detail-row">
        <span class="detail-label">类型</span>
        <span class="detail-value">{{ activeFeature.attributes?.typeCode || '-' }}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">图层名</span>
        <span class="detail-value">{{ activeFeature.attributes?.layerName || '-' }}</span>
      </div>
    </div>

    <el-dialog v-model="addDialogVisible" title="保存避让区域" width="460px" :close-on-click-modal="false">
      <el-form label-width="90px">
        
        <el-form-item label="图层名"><el-input v-model="editAttributes.layerName" placeholder="请输入图层名" clearable /></el-form-item>
        <el-form-item label="名称"><el-input v-model="editAttributes.name" placeholder="请输入区域名称" clearable /></el-form-item>
      </el-form>
      <div class="draw-tip">确认属性后提交。若需调整区域，请关闭此窗口并在地图上拖动顶点。</div>
      <template #footer>
        <el-button @click="addDialogVisible = false">返回地图编辑</el-button>
        <el-button type="primary" :loading="saving" :disabled="!drawnGeometry" @click="saveDrawnFeature">确认保存</el-button>
      </template>
    </el-dialog>
    <el-dialog v-model="importDialogVisible" title="导入避让区域（KML / XLSX）" width="500px" :close-on-click-modal="false" @closed="handleImportDialogClosed">
      <div class="import-file-row">
        <input ref="kmlInputRef" type="file" accept=".kml,.xlsx,application/vnd.google-earth.kml+xml,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" @change="handleImportFileChange" />
        <el-button type="primary" plain :loading="saving" @click="triggerKmlSelect">选择 KML / XLSX 文件</el-button>
        <span class="import-file-name">{{ importFileName || '请选择 .kml 或 .xlsx 文件' }}</span>
      </div>
      <div class="import-tip">支持 KML 面数据，或 XLSX 坐标表（点序号、经度、纬度）。导入后可在地图上编辑，点击保存后填写区域属性。</div>
      <el-alert v-if="importError" :title="importError" type="error" :closable="false" show-icon />
      <template #footer>
        <el-button @click="importDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
</div>
</template>

<script setup>
import { ref, reactive, watch, nextTick, computed, onUnmounted } from 'vue'
import MapGL from '@/components/MapGL.vue'
import AvoidanceListPanel from './AvoidanceListPanel.vue'
import { satelliteStyle, shaanxiBoundary, AREA_SELECT_LAYER_KEY } from '@/views/qinchuan/js/mapConfig'
import { useProvinceAreaData } from '@/views/qinchuan/js/useProvinceAreaData'
import { attachSxLayers } from '@/components/site-map/attachSxLayers'
import { ElMessage } from 'element-plus'
import { addFeatureById, getLayerDataByLayerKey } from '@/api/modules/gisLayer'
import { parseKml, parseXlsx } from '@/utils/parseCoordinate'
import { area as turfArea, difference as turfDifference, feature as turfFeature, featureCollection as turfFeatureCollection, union as turfUnion } from '@turf/turf'
import { ensureOuterCCW, ensureHoleCW } from '@/views/qinchuan/js/mapGeometry'

const mapRef = ref(null)
const mapReady = ref(false)
const isListCollapsed = ref(false)

const {
  provinceAreaGeoJSON,
  provinceAreaLoading,
  areaSelectResult,
  fetchAllProvinceAreaData
} = useProvinceAreaData(shaanxiBoundary, AREA_SELECT_LAYER_KEY)

const rawAreaList = computed(() => areaSelectResult.value?.list || [])
const activeGuid = ref(null)
const activeFeature = ref(null)
const detailCard = reactive({ x: 0, y: 0, visible: false })
const addDialogVisible = ref(false)
const importDialogVisible = ref(false)
const saving = ref(false)
const drawnGeometry = ref(null)
const drawingActive = ref(false)
const activeDrawFeatureId = ref(null)
const kmlInputRef = ref(null)
const importFileName = ref('')
const importFeatures = ref([])
const importFeatureIds = ref([])
const importEditIndex = ref(0)
const importError = ref('')
const editAttributes = reactive({ typeCode: '', layerName: '', name: '' })
let shaanxiUnionFeature = null
const PREVIEW_SOURCE_ID = 'avoidance-import-preview'
const PREVIEW_FILL_ID = 'avoidance-import-preview-fill'
const PREVIEW_LINE_ID = 'avoidance-import-preview-line'

const SHAANXI_MASK_LAYER_ID = 'avoidance-shaanxi-star-mask'
const SHAANXI_MASK_PATTERN = 'avoidance-shaanxi-starfield'
const WORLD_OUTER_RING = ensureOuterCCW([
  [-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]
])

function buildShaanxiStarMask(boundary) {
  const holes = []
  for (const feature of boundary?.features || []) {
    const geometry = feature?.geometry
    if (!geometry) continue
    const polygons = geometry.type === 'Polygon'
      ? [geometry.coordinates]
      : geometry.type === 'MultiPolygon'
        ? geometry.coordinates
        : []
    for (const polygon of polygons) {
      const outerRing = polygon?.[0]
      if (outerRing?.length >= 4) holes.push(ensureHoleCW(outerRing))
    }
  }
  if (!holes.length) return null
  return {
    type: 'FeatureCollection',
    features: [{
      type: 'Feature',
      properties: {},
      geometry: { type: 'Polygon', coordinates: [WORLD_OUTER_RING, ...holes] }
    }]
  }
}

function addShaanxiStarMask() {
  if (!mapRef.value || !activeMap) return
  const geojson = buildShaanxiStarMask(shaanxiBoundary)
  if (!geojson) {
    console.warn('[avoidance] 陕西省星空遮罩数据为空')
    return
  }
  mapRef.value.addMaskLayer({
    id: SHAANXI_MASK_LAYER_ID,
    geojson,
    pattern: SHAANXI_MASK_PATTERN,
    color: '#030817',
    opacity: 1,
    fadeDuration: 300
  })
}

let activeMap = null
let layerControl = null

function onMapReady() {
  const map = mapRef.value?.getMap?.()
  if (!map) return

  activeMap = map
  mapReady.value = true

  // 复用 Overview 的世界遮罩星空纹理：陕西省内镂空保留卫星影像，省外显示星空。
  addShaanxiStarMask()

  // 陕西省边界和市级名称标注
  mapRef.value.addPolygon({
    id: 'shaanxi-border',
    geojson: shaanxiBoundary,
    color: '#2A9FFF',
    opacity: 0.05,
    outlineColor: '#4fc3ff',
    outlineWidth: 2
  })

  mapRef.value.addCentroidLabels({
    id: 'shaanxi-labels',
    geojson: shaanxiBoundary,
    labelField: 'name',
    textColor: '#FFFFFF',
    textSize: 13,
    haloColor: '#000000',
    haloWidth: 1.5
  })

  map.on('click', handleMapClick)
  map.on('move', updateDetailCardPosition)
  map.on('zoom', updateDetailCardPosition)

  // whln 图层控件与测距工具使用同一地图控件位置（左下角），保持同列排列
  try {
    layerControl = attachSxLayers(map, {
      hideUi: false,
      placement: 'control',
      position: 'bottom-left',
      showLayerDetail: false
    })
  } catch (error) {
    console.error('[avoidance] 图层控制初始化失败:', error)
  }

  // 初始化时获取陕西省范围内的全部避让区域
  fetchAllProvinceAreaData()
}

watch(provinceAreaGeoJSON, (geojson) => {
  if (!mapReady.value || !geojson) return
  renderAvoidanceLayer(geojson)
})

function renderAvoidanceLayer(geojson) {
  const map = activeMap
  if (!map || !geojson?.features) return

  const sourceId = 'avoidance-source'
  const layerIdFill = 'avoidance-fill'
  const layerIdLine = 'avoidance-line'

  const features = geojson.features.map((feature) => ({
    ...feature,
    properties: {
      ...feature.properties,
      guid: feature.id
    }
  }))
  const data = { type: 'FeatureCollection', features }

  if (map.getSource(sourceId)) {
    map.getSource(sourceId).setData(data)
  } else {
    map.addSource(sourceId, { type: 'geojson', data, promoteId: 'guid' })
    map.addLayer({
      id: layerIdFill,
      type: 'fill',
      source: sourceId,
      paint: {
        'fill-color': '#8b5cf6',
        'fill-opacity': 0.4
      }
    })
    map.addLayer({
      id: layerIdLine,
      type: 'line',
      source: sourceId,
      paint: {
        'line-color': '#a78bfa',
        'line-width': 1.5
      }
    })
    map.on('click', layerIdFill, handlePolygonClick)
  }

  if (!features.length) {
    console.warn('当前范围内无避让区域数据')
  }
}

function handlePolygonClick(event) {
  if (!event.features?.length) return
  const feature = event.features[0]
  const guid = feature.properties?.guid
  if (!guid) return

  const attrs = JSON.parse(JSON.stringify(feature.properties || {}))
  setHighlight(guid)
  activeGuid.value = guid
  activeFeature.value = { attributes: attrs, geometry: feature.geometry }
  updateDetailCardByFeature(feature)
}

function handleSelectFromList(item) {
  const guid = item?.guid
  if (!guid) return

  const attrs = item.attributes || {}
  setHighlight(guid)
  activeGuid.value = guid
  activeFeature.value = { attributes: attrs, geometry: item.geometry }

  const center = getPolygonCentroid(item.geometry)
  if (center && activeMap) {
    activeMap.flyTo({
      center,
      zoom: 11,
      pitch: 0,
      duration: 1200
    })
    updateDetailCardByCenter(center)
  }
}

function handleMapClick(event) {
  const map = activeMap
  if (!map || !map.getLayer('avoidance-fill')) return

  const features = map.queryRenderedFeatures(event.point, { layers: ['avoidance-fill'] })
  if (!features.length) {
    clearHighlight()
    activeGuid.value = null
    activeFeature.value = null
    detailCard.visible = false
  }
}

function setHighlight(guid) {
  const map = activeMap
  if (!map || !guid || !map.getSource('avoidance-source')) return

  map.removeFeatureState({ source: 'avoidance-source' })
  map.setFeatureState({ source: 'avoidance-source', id: guid }, { selected: true })

  map.setPaintProperty('avoidance-fill', 'fill-color', [
    'case',
    ['boolean', ['feature-state', 'selected'], false],
    '#3b82f6',
    '#8b5cf6'
  ])
  map.setPaintProperty('avoidance-fill', 'fill-opacity', [
    'case',
    ['boolean', ['feature-state', 'selected'], false],
    0.6,
    0.4
  ])
  map.setPaintProperty('avoidance-line', 'line-color', [
    'case',
    ['boolean', ['feature-state', 'selected'], false],
    '#60a5fa',
    '#a78bfa'
  ])
  map.setPaintProperty('avoidance-line', 'line-width', [
    'case',
    ['boolean', ['feature-state', 'selected'], false],
    3,
    1.5
  ])
}

function clearHighlight() {
  if (!activeMap?.getSource('avoidance-source')) return
  activeMap.removeFeatureState({ source: 'avoidance-source' })
}

function updateDetailCardByFeature(feature) {
  const center = getPolygonCentroid(feature.geometry)
  if (center) updateDetailCardByCenter(center)
}

function updateDetailCardByCenter(center) {
  if (!activeMap) return
  const point = activeMap.project(center)
  detailCard.x = point.x
  detailCard.y = point.y
  detailCard.visible = true
}

function updateDetailCardPosition() {
  if (!activeFeature.value || !detailCard.visible) return
  const center = getPolygonCentroid(activeFeature.value.geometry)
  if (center) updateDetailCardByCenter(center)
}

function getPolygonCentroid(geometry) {
  if (!geometry) return null
  const coords = geometry.type === 'Polygon'
    ? geometry.coordinates?.[0]
    : geometry.type === 'MultiPolygon'
      ? geometry.coordinates?.[0]?.[0]
      : null
  if (!coords?.length) return null

  let sumX = 0
  let sumY = 0
  coords.forEach(([x, y]) => {
    sumX += x
    sumY += y
  })
  return [sumX / coords.length, sumY / coords.length]
}

function handlePanelFold() {
  nextTick(() => activeMap?.resize?.())
}


function openAddDialog() {
  if (!drawnGeometry.value) return ElMessage.warning('请先在地图上绘制或导入避让区域')
  // 仅在用户点击工具栏“保存”时校验，绘制与拖动顶点过程中不打断操作。
  const error = validateShaanxiGeometry(drawnGeometry.value)
  if (error) return ElMessage.warning(error)
  drawingActive.value = false
  addDialogVisible.value = true
}
function openImportDialog() {
  if (drawingActive.value || drawnGeometry.value) return ElMessage.warning('请先完成或取消当前地图绘制')
  resetAttributes()
  clearImportPreview()
  importFeatures.value = []
  importFeatureIds.value = []
  importEditIndex.value = 0
  importFileName.value = ''
  importError.value = ''
  importDialogVisible.value = true
}
function resetAttributes() {
  editAttributes.typeCode = ''
  editAttributes.layerName = ''
  editAttributes.name = ''
}
function startAvoidanceDrawing() {
  if (!mapReady.value || !activeMap) return ElMessage.warning('地图尚未加载完成，请稍后重试')
  const draw = mapRef.value?.getDraw?.()
  if (!draw || typeof draw.changeMode !== 'function') {
    console.error('[avoidance] MapGL Draw 实例不可用', { mapReady: mapReady.value, draw })
    return ElMessage.error('地图绘图工具初始化失败，请刷新页面后重试')
  }
  if (activeDrawFeatureId.value != null) {
    try { draw.delete(activeDrawFeatureId.value) } catch (error) { console.warn(error) }
  }
  activeDrawFeatureId.value = null
  drawnGeometry.value = null
  resetAttributes()
  addDialogVisible.value = false
  drawingActive.value = true
  activeFeature.value = null
  detailCard.visible = false
  try {
    draw.changeMode('draw_polygon')
    ElMessage.info('请在地图上依次点击绘制区域顶点，双击结束')
  } catch (error) {
    drawingActive.value = false
    console.error('[avoidance] 启动 Polygon 绘制失败', error)
    ElMessage.error('启动绘制失败，请检查地图绘图工具')
  }
}
function handleDrawCreate(features) {
  if (!drawingActive.value) return
  const polygon = (features || []).find(item => item.geometry?.type === 'Polygon')
  if (!polygon) return
  activeDrawFeatureId.value = polygon.id
  drawnGeometry.value = polygon.geometry
  // draw.create 事件仍处于 Draw 内部事件派发过程中，不能在回调里立即 changeMode；
  // 延后一帧，并使用 MapGL 已注册的顶点专用编辑模式，避免模式切换重入导致卡顿。
  drawingActive.value = false
  requestAnimationFrame(() => {
    const draw = mapRef.value?.getDraw?.()
    if (!draw || activeDrawFeatureId.value == null) return
    const exists = draw.getAll?.()?.features?.some(item => String(item.id) === String(activeDrawFeatureId.value))
    if (!exists) {
      console.warn('[avoidance] 绘制完成后未找到临时 Polygon，跳过自动编辑模式切换')
      return
    }
    try {
      draw.changeMode('vertex_only_direct_select', { featureId: String(activeDrawFeatureId.value) })
    } catch (error) {
      console.error('[avoidance] 切换顶点编辑模式失败', error)
      try { draw.changeMode('simple_select') } catch (modeError) {
        console.error('[avoidance] 退出 Draw 模式失败', modeError)
      }
      ElMessage.warning('区域已绘制完成，可点击“编辑”重新进入顶点编辑')
    }
  })
}
function handleDrawUpdate(features) {
  if (activeDrawFeatureId.value == null) return
  const feature = (features || []).find(item => String(item.id) === String(activeDrawFeatureId.value))
  if (feature?.geometry?.type === 'Polygon') {
    drawnGeometry.value = feature.geometry
  }
}
function editDrawnGeometry() {
  const draw = mapRef.value?.getDraw?.()
  if (importFeatureIds.value.length) {
    importEditIndex.value = (importEditIndex.value + 1) % importFeatureIds.value.length
    const featureId = importFeatureIds.value[importEditIndex.value]
    try {
      draw?.changeMode('vertex_only_direct_select', { featureId: String(featureId) })
      activeDrawFeatureId.value = featureId
      drawingActive.value = true
      ElMessage.info(`正在编辑第 ${importEditIndex.value + 1} / ${importFeatureIds.value.length} 个导入区域`)
    } catch (error) {
      console.error('[avoidance] 切换导入区域编辑对象失败', error)
      ElMessage.error('无法进入区域编辑模式，请重试')
    }
    return
  }
  if (!drawnGeometry.value || activeDrawFeatureId.value == null) return
  try {
    draw?.changeMode('vertex_only_direct_select', { featureId: String(activeDrawFeatureId.value) })
    drawingActive.value = true
  } catch (error) {
    console.error('[avoidance] 进入顶点编辑模式失败', error)
    ElMessage.error('无法进入区域编辑模式，请重试')
  }
}
function removeActiveDrawFeature() {
  const draw = mapRef.value?.getDraw?.()
  if (importFeatureIds.value.length) {
    importFeatureIds.value.forEach(id => {
      try { draw?.delete?.(id) } catch (error) { console.warn(error) }
    })
    importFeatureIds.value = []
    importFeatures.value = []
    importEditIndex.value = 0
  }
  if (activeDrawFeatureId.value != null) {
    try { draw?.delete?.(activeDrawFeatureId.value) } catch (error) { console.warn(error) }
  }
  activeDrawFeatureId.value = null
}
function cancelDrawing() {
  removeActiveDrawFeature()
  drawnGeometry.value = null
  drawingActive.value = false
  addDialogVisible.value = false
  mapRef.value?.getDraw?.()?.changeMode('simple_select')
}
function validateShaanxiGeometry(geometry) {
  if (!geometry || !['Polygon', 'MultiPolygon'].includes(geometry.type)) return '请绘制或导入有效的面区域'
  try {
    if (!shaanxiUnionFeature) {
      // shanxi.json 是地市级 FeatureCollection。不能直接把各地市面拼成
      // MultiPolygon：相邻地市存在公共边界，跨市绘制时会被误判为越界。
      const cityFeatures = (shaanxiBoundary.features || [])
        .filter(item => ['Polygon', 'MultiPolygon'].includes(item?.geometry?.type))
        .map(item => turfFeature(item.geometry))
      if (!cityFeatures.length) throw new Error('陕西省边界数据为空')

      // Turf 7 的 union 接收 FeatureCollection，将地市边界真正融合为省级范围。
      shaanxiUnionFeature = cityFeatures.length === 1
        ? cityFeatures[0]
        : turfUnion(turfFeatureCollection(cityFeatures))
      if (!shaanxiUnionFeature) throw new Error('陕西省地市边界合并结果为空')
    }

    const targetFeature = turfFeature(geometry)
    // 用差集判断是否有面积落在陕西省边界之外，而不是要求整个面落在某一个地市面内。
    // 与 booleanWithin 相比，这种方式也允许绘制区域恰好贴着省界。
    const outsideFeature = turfDifference(turfFeatureCollection([
      targetFeature,
      shaanxiUnionFeature
    ]))
    if (outsideFeature && turfArea(outsideFeature) > 0.01) {
      return '区域超出陕西省范围，请调整后再保存'
    }
    return ''
  } catch (error) {
    console.error('[avoidance] 陕西省边界校验失败', error)
    return '陕西省边界校验失败，请检查区域几何数据'
  }
}
let avoidanceTypeCodePromise = null

// 从图层元数据的 typeCode 字典中读取第一个 enabled=true 的编码。
async function getAvoidanceTypeCode() {
  if (!avoidanceTypeCodePromise) {
    avoidanceTypeCodePromise = getLayerDataByLayerKey(AREA_SELECT_LAYER_KEY)
      .then((response) => {
        const layerData = response?.data?.data
          || response?.data
          || response?.result?.data
          || response?.result
          || response
        const typeField = (layerData?.fields || []).find(field => field?.fieldKey === 'typeCode')
        const dictItems = Array.isArray(typeField?.dictItems) ? typeField.dictItems : []
        const enabledItem = dictItems.find(item => item?.enabled === true && item?.code)
        if (!enabledItem) throw new Error('避让区域类型字典中没有可用的类型编码')
        return String(enabledItem.code).trim()
      })
      .catch((error) => {
        avoidanceTypeCodePromise = null
        throw error
      })
  }
  return avoidanceTypeCodePromise
}

function buildCreatePayload(geometry, nameOverride = '', typeCode) {
  const attributes = { typeCode }
  ;['layerName', 'name'].forEach(key => {
    const value = String(editAttributes[key] || '').trim() || (key === 'name' ? nameOverride : '')
    if (value) attributes[key] = value
  })
  return { geometry, attributes, createdBy: sessionStorage.getItem('userName') || '' }
}
async function createAvoidanceFeature(geometry, nameOverride = '') {
  const error = validateShaanxiGeometry(geometry)
  if (error) throw new Error(error)
  const typeCode = await getAvoidanceTypeCode()
  const response = await addFeatureById(AREA_SELECT_LAYER_KEY, buildCreatePayload(geometry, nameOverride, typeCode))
  if (response?.code !== 200) throw new Error(response?.msg || '新增避让区域失败')
  return response
}
async function saveDrawnFeature() {
  if (!drawnGeometry.value) return
  const draw = mapRef.value?.getDraw?.()
  const featuresToSave = importFeatureIds.value.length
    ? importFeatureIds.value.map(id => draw?.getAll?.()?.features?.find(feature => String(feature.id) === String(id))).filter(Boolean)
    : [{ geometry: drawnGeometry.value }]
  if (!featuresToSave.length || (importFeatureIds.value.length && featuresToSave.length !== importFeatureIds.value.length)) {
    return ElMessage.error('导入区域数据不完整，请取消后重新导入')
  }
  const invalidIndex = featuresToSave.findIndex(feature => validateShaanxiGeometry(feature.geometry))
  if (invalidIndex >= 0) return ElMessage.warning(`第 ${invalidIndex + 1} 个区域超出陕西省范围，请调整后再保存`)
  saving.value = true
  let successCount = 0
  try {
    // 手绘和文件导入共用同一属性表单及新增接口；XLSX/KML 文件不提供业务名称。
    for (const feature of featuresToSave) {
      await createAvoidanceFeature(feature.geometry)
      successCount += 1
    }
    ElMessage.success(importFeatureIds.value.length
      ? `成功导入并保存 ${successCount} 个避让区域`
      : '避让区域添加成功')
    addDialogVisible.value = false
    removeActiveDrawFeature()
    drawnGeometry.value = null
    drawingActive.value = false
    mapRef.value?.getDraw?.()?.changeMode('simple_select')
    await fetchAllProvinceAreaData()
  } catch (error) {
    ElMessage.error(importFeatureIds.value.length
      ? `导入保存中断，已成功提交 ${successCount} 个区域：${error?.message || '新增失败'}`
      : (error?.message || '新增避让区域失败'))
  } finally {
    saving.value = false
  }
}
function triggerKmlSelect() {
  kmlInputRef.value?.click()
}
async function handleImportFileChange(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  importError.value = ''
  importFeatures.value = []
  importFeatureIds.value = []
  importFileName.value = file.name
  saving.value = true
  try {
    const extension = file.name.split('.').pop().toLowerCase()
    let features = []
    if (extension === 'kml') {
      const parsed = await parseKml(file)
      const seen = new Set()
      ;(parsed?.polygons || []).forEach(polygon => {
        const ring = normalizeKmlRing(polygon.coordinates)
        if (ring.length < 4) return
        const geometry = { type: 'Polygon', coordinates: [ring] }
        const key = JSON.stringify(geometry.coordinates)
        if (seen.has(key)) return
        seen.add(key)
        features.push({ type: 'Feature', properties: { name: polygon.name || '' }, geometry })
      })
      if (!features.length) throw new Error('KML 文件中未找到有效的 Polygon 面区域')
    } else if (extension === 'xlsx') {
      const parsed = await parseXlsx(file)
      features = buildXlsxPolygonFeatures(parsed)
    } else {
      throw new Error('仅支持 KML 或 XLSX 格式文件')
    }

    const invalidIndex = features.findIndex(feature => validateShaanxiGeometry(feature.geometry))
    if (invalidIndex >= 0) {
      throw new Error(`第 ${invalidIndex + 1} 个区域包含陕西省范围外的坐标，请修改文件后重新导入`)
    }

    // 所有区域通过边界校验后再一次性加入 Draw，避免部分加载。
    const draw = mapRef.value?.getDraw?.()
    if (!draw) throw new Error('地图绘图工具尚未初始化，请稍后重试')
    const drawFeatures = features.map((feature, index) => ({
      ...feature,
      id: `avoidance-import-${Date.now()}-${index}`,
      properties: { ...feature.properties, importIndex: index }
    }))
    const ids = draw.add({ type: 'FeatureCollection', features: drawFeatures })
    importFeatures.value = features.map(feature => ({ type: 'Feature', properties: {}, geometry: feature.geometry }))
    importFeatureIds.value = Array.isArray(ids) ? ids : drawFeatures.map(feature => feature.id)
    importEditIndex.value = 0
    activeDrawFeatureId.value = importFeatureIds.value[0]
    const current = draw.getAll()?.features?.find(feature => String(feature.id) === String(activeDrawFeatureId.value))
    drawnGeometry.value = current?.geometry || features[0].geometry
    resetAttributes()
    drawingActive.value = true
    draw.changeMode('vertex_only_direct_select', { featureId: String(activeDrawFeatureId.value) })
    importDialogVisible.value = false
    fitToFeatures(features)
    ElMessage.success(`已加载 ${features.length} 个区域，可拖动顶点或点击边线中点增加顶点；“编辑”可切换下一个区域`)
  } catch (error) {
    importError.value = error?.message || '文件解析失败'
    ElMessage.error(importError.value)
  } finally {
    saving.value = false
  }
}

function buildXlsxPolygonFeatures(parsed) {
  const rows = Array.isArray(parsed?.rows) ? parsed.rows : []
  if (!rows.length) throw new Error('XLSX 文件中没有坐标数据')
  const normalizeKey = value => String(value || '').trim().replace(/[\\s_*（）()【】\\[\\]]/g, '').toLowerCase()
  const aliases = {
    order: ['点序号', '序号', '点号', '顺序', 'order', 'index'],
    lng: ['经度', 'longitude', 'lng', 'lon', 'x'],
    lat: ['纬度', 'latitude', 'lat', 'y']
  }
  const keys = Object.keys(rows[0] || {})
  const findKey = candidates => keys.find(key => candidates.includes(normalizeKey(key)))
  const orderKey = findKey(aliases.order)
  const lngKey = findKey(aliases.lng)
  const latKey = findKey(aliases.lat)
  if (!lngKey || !latKey) throw new Error('XLSX 表头缺少“经度”和“纬度”列')
  const points = rows.map((row, index) => {
    const rawLng = row[lngKey]
    const rawLat = row[latKey]
    const lng = Number(rawLng)
    const lat = Number(rawLat)
    if (String(rawLng).trim() === '' || String(rawLat).trim() === '' || !Number.isFinite(lng) || !Number.isFinite(lat)) {
      throw new Error(`第 ${index + 2} 行经纬度无效`)
    }
    const order = orderKey ? Number(row[orderKey]) : index + 1
    if (!Number.isFinite(order)) throw new Error(`第 ${index + 2} 行点序号无效`)
    return { order, coordinate: [lng, lat] }
  }).sort((a, b) => a.order - b.order)
  const ring = points.map(item => item.coordinate)
  if (ring.length < 3) throw new Error('XLSX 坐标至少需要 3 个点')
  const first = ring[0], last = ring[ring.length - 1]
  if (first[0] !== last[0] || first[1] !== last[1]) ring.push([...first])
  const uniquePoints = new Set(ring.slice(0, -1).map(point => point.join(',')))
  if (uniquePoints.size < 3) throw new Error('XLSX 坐标至少需要 3 个不同点')
  // XLSX 只提供几何坐标，不读取名称等业务属性。
  return [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } }]
}

function normalizeKmlRing(points) {
  const ring = (points || []).map(point => [Number(point.lng), Number(point.lat)])
    .filter(([lng, lat]) => Number.isFinite(lng) && Number.isFinite(lat))
  if (ring.length < 3) return []
  const first = ring[0], last = ring[ring.length - 1]
  if (first[0] !== last[0] || first[1] !== last[1]) ring.push([...first])
  return ring
}
function renderImportPreview() {
  if (!activeMap || !importFeatures.value.length) return
  const data = { type: 'FeatureCollection', features: importFeatures.value }
  if (activeMap.getSource(PREVIEW_SOURCE_ID)) {
    activeMap.getSource(PREVIEW_SOURCE_ID).setData(data)
    return
  }
  activeMap.addSource(PREVIEW_SOURCE_ID, { type: 'geojson', data })
  activeMap.addLayer({ id: PREVIEW_FILL_ID, type: 'fill', source: PREVIEW_SOURCE_ID, paint: { 'fill-color': '#f59e0b', 'fill-opacity': 0.32 } })
  activeMap.addLayer({ id: PREVIEW_LINE_ID, type: 'line', source: PREVIEW_SOURCE_ID, paint: { 'line-color': '#fbbf24', 'line-width': 2.5, 'line-dasharray': [2, 1] } })
}
function clearImportPreview() {
  if (!activeMap) return
  if (activeMap.getLayer(PREVIEW_LINE_ID)) activeMap.removeLayer(PREVIEW_LINE_ID)
  if (activeMap.getLayer(PREVIEW_FILL_ID)) activeMap.removeLayer(PREVIEW_FILL_ID)
  if (activeMap.getSource(PREVIEW_SOURCE_ID)) activeMap.removeSource(PREVIEW_SOURCE_ID)
}
function fitToFeatures(features) {
  if (!activeMap || !features?.length) return
  const coords = []
  const walk = value => {
    if (Array.isArray(value) && value.length >= 2 && typeof value[0] === 'number' && typeof value[1] === 'number') {
      coords.push(value)
    } else if (Array.isArray(value)) value.forEach(walk)
  }
  features.forEach(feature => walk(feature.geometry.coordinates))
  if (!coords.length) return
  const bounds = coords.reduce((result, point) => ({
    minLng: Math.min(result.minLng, point[0]), minLat: Math.min(result.minLat, point[1]),
    maxLng: Math.max(result.maxLng, point[0]), maxLat: Math.max(result.maxLat, point[1])
  }), { minLng: Infinity, minLat: Infinity, maxLng: -Infinity, maxLat: -Infinity })
  activeMap.fitBounds([[bounds.minLng, bounds.minLat], [bounds.maxLng, bounds.maxLat]], { padding: 80, maxZoom: 12, duration: 900 })
}

function handleImportDialogClosed() {
  importFileName.value = ''
  importError.value = ''
}


onUnmounted(() => {
  if (activeMap) {
    activeMap.off('click', handleMapClick)
    activeMap.off('click', 'avoidance-fill', handlePolygonClick)
    activeMap.off('move', updateDetailCardPosition)
    activeMap.off('zoom', updateDetailCardPosition)
  }
  clearImportPreview()
  removeActiveDrawFeature()
  layerControl?.destroy?.()
  layerControl = null
  activeMap = null
})
</script>

<style scoped>
.avoidance-page {
  position: relative;
  width: 100%;
  height: calc(100vh - 56px);
  overflow: hidden;
  background: #03162e;
}

.detail-card {
  position: absolute;
  z-index: 30;
  width: 240px;
  padding: 12px 14px;
  color: #303133;
  background: rgba(255, 255, 255, 0.98);
  border-radius: 6px;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.18);
  transform: translate(calc(-100% - 16px), 12px);
  pointer-events: none;
}

.detail-title {
  padding-bottom: 8px;
  margin-bottom: 8px;
  color: #1f2d3d;
  font-size: 13px;
  font-weight: 600;
  border-bottom: 1px solid #eee;
}

.detail-row {
  display: flex;
  align-items: center;
  min-height: 22px;
  font-size: 12px;
}

.detail-label {
  width: 60px;
  color: #909399;
}

.detail-value {
  flex: 1;
  color: #303133;
}
.draw-tip, .import-tip { margin-top: 10px; color: #64748b; font-size: 12px; line-height: 1.6; }
.import-file-row { display: flex; align-items: center; gap: 12px; }
.import-file-row input { display: none; }
.import-file-name { min-width: 0; overflow: hidden; color: #606266; text-overflow: ellipsis; white-space: nowrap; }

/*
 * 仅调整避让区域页面的 whln 图层面板展开方向：
 * 控件按钮仍由 MapLibre 固定在左下角，面板作为按钮的同级元素向右展开。
 */
.avoidance-page :deep(.whln-lc.maplibregl-ctrl) {
  position: relative;
}

.avoidance-page :deep(.whln-lc-panel) {
  top: auto !important;
  right: auto !important;
  /* MapLibre 左下角控件组会因其他工具而整体上移，面板底部补偿该偏移，
     使面板靠近地图视口底边；图层按钮本身不参与位移。 */
  bottom: -16vh !important;
  left: calc(100% + 10px) !important;
  width: min(340px, calc(100vw - 90px));
  max-width: calc(100vw - 90px);
  max-height: calc(100vh - 80px) !important;
  box-sizing: border-box;
}

.avoidance-page :deep(.whln-lc-body) {
  min-height: 0;
  max-height: calc(100vh - 150px);
  overflow-y: auto;
  overscroll-behavior: contain;
}

</style>
