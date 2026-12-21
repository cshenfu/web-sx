<template>
  <div class="avoidance-page">
    <MapGL ref="mapRef" :style="satelliteStyle" @ready="onMapReady" />
  </div>
</template>

<script setup>
import { ref, onUnmounted } from 'vue'
import MapGL from '@/components/MapGL.vue'
import { satelliteStyle, shaanxiBoundary } from '@/views/qinchuan/js/mapConfig'
import { attachSxLayers } from '@/components/site-map/attachSxLayers'

const mapRef = ref(null)
let layerControl = null

function onMapReady() {
  const map = mapRef.value?.getMap?.()
  if (!map) return

  // 保留陕西省边界和市级名称标注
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

  // 使用 whln 原生控件，放在左下角，与测距和地图视图控件共用控件列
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
}

onUnmounted(() => {
  layerControl?.destroy?.()
  layerControl = null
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
</style>
