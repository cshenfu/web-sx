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
import { addShaanxiStarMask, raiseShaanxiStarMask } from '@/utils/shaanxiStarMask'

// 电网服务地址需由后端提供；未配置时不影响山西省范围底图。
const POWER_INFRA_URL = ''
const SHANXI_BOUNDARY_URL = `${import.meta.env.BASE_URL}geojson/140000.json`
const MASK_LAYER_ID = 'shanxi-mask'

const mapRef = ref(null)
let whlnPlugin = null
let provincePromise = null

function ensureProvince() {
  if (!provincePromise) {
    provincePromise = fetch(SHANXI_BOUNDARY_URL)
      .then((response) => {
        if (!response.ok) throw new Error(`山西省界加载失败：HTTP ${response.status}`)
        return response.json()
      })
      .catch((error) => {
        provincePromise = null
        console.error('[power-grid] 山西省界加载失败:', error)
        return null
      })
  }
  return provincePromise
}

function getBounds(geojson) {
  const points = []
  const visit = (value) => {
    if (!Array.isArray(value)) return
    if (typeof value[0] === 'number' && typeof value[1] === 'number') {
      points.push(value)
      return
    }
    value.forEach(visit)
  }
  ;(geojson?.features || []).forEach((feature) => visit(feature.geometry?.coordinates))
  if (!points.length) return null
  const lngs = points.map((point) => point[0])
  const lats = points.map((point) => point[1])
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ]
}

async function ensureMask() {
  const map = mapRef.value?.getMap?.()
  if (!map) return null
  const boundary = await ensureProvince()
  if (!boundary) return null
  addShaanxiStarMask(map, boundary, { layerId: MASK_LAYER_ID })
  return boundary
}

function raiseMask() {
  const map = mapRef.value?.getMap?.()
  if (map) raiseShaanxiStarMask(map, MASK_LAYER_ID)
}

async function onMapReady() {
  const map = mapRef.value?.getMap?.()
  if (!map) return

  const boundary = await ensureMask()
  const bounds = getBounds(boundary)
  if (bounds) {
    map.fitBounds(bounds, {
      padding: { top: 48, right: 48, bottom: 48, left: 48 },
      duration: 0,
    })
    map.setMinZoom(0)
    map.setMaxBounds([
      [bounds[0][0] - 1, bounds[0][1] - 1],
      [bounds[1][0] + 1, bounds[1][1] + 1],
    ])
  }

  try {
    whlnPlugin = attachSxLayers(map, {
      initialVisibleIds: ['collection-line'],
      powerInfraUrl: POWER_INFRA_URL,
    })
  } catch (error) {
    console.warn('[power-grid] 图层挂载失败:', error)
  }

  map.on('styledata', raiseMask)
}

onMounted(() => {
  void ensureProvince()
})

onBeforeUnmount(() => {
  whlnPlugin?.destroy?.()
  whlnPlugin = null
  const map = mapRef.value?.getMap?.()
  if (map) map.off('styledata', raiseMask)
  provincePromise = null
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
