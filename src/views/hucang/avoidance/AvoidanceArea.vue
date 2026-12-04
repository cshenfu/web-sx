<template>
  <div class="avoidance-page">
    <MapGL ref="mapRef" :style="satelliteStyle" @ready="onMapReady" />
    <div ref="layerControlHost" class="avoidance-layer-dock" />
  </div>
</template>

<script setup>
import { ref, onUnmounted } from 'vue'
import MapGL from '@/components/MapGL.vue'
import { satelliteStyle, shaanxiBoundary } from '@/views/qinchuan/js/mapConfig'
import { attachSxLayers } from '@/components/site-map/attachSxLayers'
import { addShaanxiStarMask, raiseShaanxiStarMask } from '@/utils/shaanxiStarMask'

const mapRef = ref(null)
const layerControlHost = ref(null)
let layerControl = null
let activeMap = null

function keepMaskOnTop() {
  if (activeMap) raiseShaanxiStarMask(activeMap)
}

function onMapReady() {
  const map = mapRef.value?.getMap?.()
  if (!map) return
  activeMap = map

  // 陕西边界与市级标注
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

  // 与气象、电网地图统一视野，让陕西省北部完整落在可视区域内。
  map.jumpTo({ center: [108.9, 35.6], zoom: 5.8, pitch: 0, bearing: 0 })

  try {
    // 原生 dock 面板固定挂载在右侧容器，不再通过按钮展开/收起
    layerControl = attachSxLayers(map, {
      hideUi: false,
      placement: 'dock',
      container: layerControlHost.value,
      showLayerDetail: false
    })
  } catch (error) {
    console.error('[avoidance] 图层控制初始化失败:', error)
  }

  // 陕西省外使用与 Overview / SiteMapPage 一致的黑色星空遮罩
  addShaanxiStarMask(map, shaanxiBoundary)
  map.on('styledata', keepMaskOnTop)
}

onUnmounted(() => {
  activeMap?.off('styledata', keepMaskOnTop)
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
  background: #030817;
}

.avoidance-layer-dock {
  position: absolute;
  z-index: 30;
  top: 16px;
  right: 16px;
  bottom: 16px;
  width: 320px;
  overflow: auto;
  pointer-events: auto;
}
</style>
