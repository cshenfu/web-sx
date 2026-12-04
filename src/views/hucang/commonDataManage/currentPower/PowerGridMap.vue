<template>
  <div class="power-grid-page">
    <MapGL ref="mapRef" :style="satelliteStyle" @ready="onMapReady" />
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import MapGL from '@/components/MapGL.vue'
import { satelliteStyle } from '@/views/qinchuan/js/mapConfig'
import { attachSxLayers } from '@/components/site-map/attachSxLayers'
import { loadShaanxiProvince, loadShaanxiCities } from '@/utils/shaanxiBoundary'
import { addShaanxiStarMask, raiseShaanxiStarMask } from '@/utils/shaanxiStarMask'

// ⚠️ 电网（power-infra）服务地址，必须填。
// 留空时 attachSxLayers 会在控制台 warn，且电网图层加载不出来。
const POWER_INFRA_URL = ''

const mapRef = ref(null)
let whlnPlugin = null

// ============================================================
// 边界数据（WFS 加载，带本地兜底）
// ============================================================
// 在 onMounted 就开始加载，MapGL 初始化期间并行拉数据；
// onMapReady 里如果还没就绪会 await 同一个 Promise。
let provincePromise = null
let citiesPromise = null

function ensureProvince() {
  if (!provincePromise) {
    provincePromise = loadShaanxiProvince().catch((err) => {
      console.error('[power-grid] 陕西省界加载失败:', err)
      return null
    })
  }
  return provincePromise
}

function ensureCities() {
  if (!citiesPromise) {
    citiesPromise = loadShaanxiCities().catch((err) => {
      console.error('[power-grid] 陕西省市界加载失败:', err)
      return null
    })
  }
  return citiesPromise
}

// ============================================================
// 陕西省外黑色星空遮罩
// ============================================================
const MASK_LAYER_ID = 'shaanxi-mask'

async function ensureMask() {
  const map = mapRef.value?.getMap?.()
  if (!map) return
  const boundary = await ensureProvince()
  if (!boundary) return
  addShaanxiStarMask(map, boundary, { layerId: MASK_LAYER_ID })
}

// ============================================================
// 陕西省市界
// ============================================================
const CITY_BOUNDARY_LAYER_ID = 'city-boundary'
const CITY_BOUNDARY_SOURCE_ID = 'city-boundary-src'

async function ensureCityBoundary() {
  const map = mapRef.value?.getMap?.()
  if (!map) return

  const cities = await ensureCities()
  if (!cities) return

  if (!map.getSource(CITY_BOUNDARY_SOURCE_ID)) {
    map.addSource(CITY_BOUNDARY_SOURCE_ID, {
      type: 'geojson',
      data: cities,
    })
  }
  if (!map.getLayer(CITY_BOUNDARY_LAYER_ID)) {
    map.addLayer({
      id: CITY_BOUNDARY_LAYER_ID,
      type: 'line',
      source: CITY_BOUNDARY_SOURCE_ID,
      layout: { visibility: 'visible' },
      paint: {
        'line-color': '#60a5fa',
        'line-width': 1.5,
        'line-opacity': 0.9,
      },
    })
  }
}

// ============================================================
// 主流程
// ============================================================
function raiseMask() {
  const map = mapRef.value?.getMap?.()
  if (map) raiseShaanxiStarMask(map, MASK_LAYER_ID)
}

async function onMapReady() {
  const map = mapRef.value?.getMap?.()
  if (!map) return

  // 1. 遮罩 + 市界（内部各自 await 边界数据）
  await Promise.all([ensureMask(), ensureCityBoundary()])

  // 2. 挂载电网图层
  try {
    whlnPlugin = attachSxLayers(map, {
      initialVisibleIds: ['collection-line'],
      powerInfraUrl: POWER_INFRA_URL,
    })
  } catch (err) {
    console.warn('[power-grid] 图层挂载失败:', err)
  }

  // 3. 保持遮罩在最上层
  map.on('styledata', raiseMask)
}

onMounted(() => {
  // 提前拉取，和 MapGL 初始化并行
  void ensureProvince()
  void ensureCities()
})

onBeforeUnmount(() => {
  whlnPlugin?.destroy?.()
  whlnPlugin = null

  const map = mapRef.value?.getMap?.()
  if (map) map.off('styledata', raiseMask)

  provincePromise = null
  citiesPromise = null
})
</script>

<style scoped>
.power-grid-page {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #f5f7fa;
}
</style>