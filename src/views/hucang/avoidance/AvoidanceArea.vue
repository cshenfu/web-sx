<template>
  <div class="avoidance-page">
    <MapGL ref="mapRef" :style="satelliteStyle" @ready="onMapReady" />

    <!-- whln 图层控件放在右侧，避开右侧避让区域列表 -->
    <div ref="layerControlHost" class="avoidance-layer-dock" />

    <!-- 右侧避让区域列表 -->
    <AvoidanceListPanel
      v-model:collapsed="isListCollapsed"
      :list="rawAreaList"
      :active-guid="activeGuid"
      :loading="provinceAreaLoading"
      @select="handleSelectFromList"
      @fold-change="handlePanelFold"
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
        <span class="detail-value">{{ activeFeature.attributes?.type || '-' }}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">负责人</span>
        <span class="detail-value">{{ activeFeature.attributes?.manager || '-' }}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">创建时间</span>
        <span class="detail-value">{{ activeFeature.attributes?.createTime || '-' }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, watch, nextTick, computed, onUnmounted } from 'vue'
import MapGL from '@/components/MapGL.vue'
import AvoidanceListPanel from './AvoidanceListPanel.vue'
import { satelliteStyle, shaanxiBoundary, AREA_SELECT_LAYER_KEY } from '@/views/qinchuan/js/mapConfig'
import { useProvinceAreaData } from '@/views/qinchuan/js/useProvinceAreaData'
import { attachSxLayers } from '@/components/site-map/attachSxLayers'

const mapRef = ref(null)
const layerControlHost = ref(null)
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

let activeMap = null
let layerControl = null

function onMapReady() {
  const map = mapRef.value?.getMap?.()
  if (!map) return

  activeMap = map
  mapReady.value = true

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

  // whln 原生图层控件挂载到右侧独立区域，避免弹出内容超出左侧屏幕
  try {
    layerControl = attachSxLayers(map, {
      hideUi: false,
      placement: 'dock',
      container: layerControlHost.value,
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

onUnmounted(() => {
  if (activeMap) {
    activeMap.off('click', handleMapClick)
    activeMap.off('click', 'avoidance-fill', handlePolygonClick)
    activeMap.off('move', updateDetailCardPosition)
    activeMap.off('zoom', updateDetailCardPosition)
  }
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

.avoidance-layer-dock {
  position: absolute;
  z-index: 35;
  top: 16px;
  right: 516px;
  width: 320px;
  max-height: calc(100% - 32px);
  overflow: auto;
  pointer-events: auto;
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

@media (max-width: 1100px) {
  .avoidance-layer-dock {
    right: 16px;
    top: 16px;
    width: min(320px, calc(100% - 32px));
  }
}
</style>
