<template>
  <div class="power-grid-page">
    <MapGL ref="mapRef" :style="satelliteStyle" @ready="onMapReady" />

    <section class="power-grid-list-card">
      <header class="power-grid-list-header">
        <div>
          <h3>电网现状数据</h3>
          <p>陕西省电网数据列表与管理</p>
        </div>
      </header>
      <div class="power-grid-list-content">
        <CurrentPowerListSearchBar />
        <AllPowerList />
      </div>
    </section>
  </div>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue'
import MapGL from '@/components/MapGL.vue'
import { satelliteStyle, shaanxiBoundary } from '@/views/qinchuan/js/mapConfig'
import { attachSxLayers } from '@/components/site-map/attachSxLayers'
import { addShaanxiStarMask, raiseShaanxiStarMask } from '@/utils/shaanxiStarMask'
import CurrentPowerListSearchBar from './components/CurrentPowerListSearchBar.vue'
import AllPowerList from './components/AllPowerList.vue'

// 电网专题图层服务地址由服务端配置；列表数据使用 currentPower 现有接口。
const POWER_INFRA_URL = ''
const MASK_LAYER_ID = 'power-grid-shaanxi-mask'

const mapRef = ref(null)
let whlnPlugin = null
let activeMap = null

function keepMaskOnTop() {
  if (activeMap) raiseShaanxiStarMask(activeMap, MASK_LAYER_ID)
}

function onMapReady() {
  const map = mapRef.value?.getMap?.()
  if (!map) return
  activeMap = map

  // 与避让区域保持同一陕西省边界数据和初始视角。
  mapRef.value.addPolygon({
    id: 'power-grid-shaanxi-border',
    geojson: shaanxiBoundary,
    color: '#2A9FFF',
    opacity: 0.05,
    outlineColor: '#4fc3ff',
    outlineWidth: 2,
  })
  mapRef.value.addCentroidLabels({
    id: 'power-grid-shaanxi-labels',
    geojson: shaanxiBoundary,
    labelField: 'name',
    textColor: '#FFFFFF',
    textSize: 13,
    haloColor: '#000000',
    haloWidth: 1.5,
  })

  map.jumpTo({ center: [108.9, 35], zoom: 6, pitch: 0, bearing: 0 })
  map.setMinZoom(0)
  map.setMaxZoom(18)

  addShaanxiStarMask(map, shaanxiBoundary, { layerId: MASK_LAYER_ID })

  try {
    whlnPlugin = attachSxLayers(map, {
      initialVisibleIds: ['collection-line'],
      powerInfraUrl: POWER_INFRA_URL,
    })
  } catch (error) {
    console.warn('[power-grid] 图层挂载失败:', error)
  }

  map.on('styledata', keepMaskOnTop)
}

onBeforeUnmount(() => {
  activeMap?.off('styledata', keepMaskOnTop)
  whlnPlugin?.destroy?.()
  whlnPlugin = null
  activeMap = null
})
</script>

<style scoped>
.power-grid-page {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: #f5f7fa;
}

.power-grid-list-card {
  position: absolute;
  z-index: 20;
  top: 18px;
  right: 18px;
  bottom: 18px;
  display: flex;
  flex-direction: column;
  width: min(720px, 48%);
  min-width: 560px;
  overflow: hidden;
  border: 1px solid rgba(210, 224, 240, 0.9);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 12px 36px rgba(8, 28, 54, 0.2);
  backdrop-filter: blur(14px);
}

.power-grid-list-header {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: space-between;
  min-height: 64px;
  padding: 12px 20px;
  border-bottom: 1px solid #e7edf4;
}

.power-grid-list-header h3 {
  margin: 0;
  color: #172b43;
  font-size: 16px;
  font-weight: 600;
}

.power-grid-list-header p {
  margin: 4px 0 0;
  color: #8291a3;
  font-size: 12px;
}

.power-grid-list-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.power-grid-list-content :deep(.current-power-search-bar) {
  flex: 0 0 auto;
}

.power-grid-list-content :deep(.user-list) {
  flex: 1 1 auto;
  min-height: 0;
  padding: 0 16px 12px;
}

@media (max-width: 1100px) {
  .power-grid-list-card {
    width: min(620px, 56%);
    min-width: 460px;
  }
}

@media (max-width: 760px) {
  .power-grid-list-card {
    top: auto;
    left: 12px;
    right: 12px;
    bottom: 12px;
    width: auto;
    min-width: 0;
    height: 58%;
  }
}
</style>
