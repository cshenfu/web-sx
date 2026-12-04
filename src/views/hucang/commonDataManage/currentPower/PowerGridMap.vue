<template>
  <div class="power-grid-page">
    <header class="power-grid-toolbar">
      <div class="power-grid-heading">
        <h2>电网现状数据</h2>
        <p>陕西省电网数据展示与管理</p>
      </div>
      <MapModeSwitch v-model="viewMode" list-label="列表模式" />
    </header>

    <div class="power-grid-map-stage" v-show="viewMode === 'map'">
      <MapGL ref="mapRef" :style="satelliteStyle" @ready="onMapReady" />
    </div>

    <section class="power-grid-list-page" v-show="viewMode === 'list'">
      <div class="power-grid-list-content">
        <CurrentPowerListSearchBar />
        <AllPowerList />
      </div>
    </section>
  </div>
</template>

<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import MapGL from '@/components/MapGL.vue'
import { satelliteStyle, shaanxiBoundary } from '@/views/qinchuan/js/mapConfig'
import { attachSxLayers } from '@/components/site-map/attachSxLayers'
import { addShaanxiStarMask, raiseShaanxiStarMask } from '@/utils/shaanxiStarMask'
import MapModeSwitch from '@/views/qinchuan/components/area-panel/MapModeSwitch.vue'
import CurrentPowerListSearchBar from './components/CurrentPowerListSearchBar.vue'
import AllPowerList from './components/AllPowerList.vue'

// 电网专题图层服务地址由服务端配置；列表数据使用 currentPower 现有接口。
const POWER_INFRA_URL = ''
const MASK_LAYER_ID = 'power-grid-shaanxi-mask'

const mapRef = ref(null)
const viewMode = ref('map')
let whlnPlugin = null
let activeMap = null

function keepMaskOnTop() {
  if (activeMap) raiseShaanxiStarMask(activeMap, MASK_LAYER_ID)
}

function onMapReady() {
  const map = mapRef.value?.getMap?.()
  if (!map) return
  activeMap = map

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

  // 三个专题地图统一使用更完整的陕西省视野，避免北部边界贴近或超出视口。
  map.jumpTo({ center: [108.9, 35.6], zoom: 5.8, pitch: 0, bearing: 0 })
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

watch(viewMode, async (mode) => {
  if (mode !== 'map') return
  await nextTick()
  mapRef.value?.getMap?.()?.resize?.()
})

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

.power-grid-toolbar {
  position: absolute;
  z-index: 30;
  top: 16px;
  left: 18px;
  right: 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  pointer-events: none;
}

.power-grid-toolbar > * {
  pointer-events: auto;
}

.power-grid-heading {
  padding: 9px 14px;
  border: 1px solid rgba(210, 224, 240, 0.72);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.88);
  box-shadow: 0 4px 16px rgba(8, 28, 54, 0.12);
  backdrop-filter: blur(12px);
}

.power-grid-heading h2 {
  margin: 0;
  color: #172b43;
  font-size: 16px;
  font-weight: 600;
  line-height: 22px;
}

.power-grid-heading p {
  margin: 2px 0 0;
  color: #8291a3;
  font-size: 12px;
  line-height: 18px;
}

.power-grid-map-stage {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.power-grid-list-page {
  position: absolute;
  inset: 0;
  box-sizing: border-box;
  padding: 76px 18px 16px;
  overflow: hidden;
  background:
    radial-gradient(circle at 8% 8%, rgba(255, 205, 220, 0.28), transparent 30%),
    radial-gradient(circle at 92% 10%, rgba(184, 219, 255, 0.34), transparent 32%),
    linear-gradient(122deg, #eef3fa 0%, #f7f8fc 48%, #eaf2fb 100%);
}

.power-grid-list-content {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  border: 1px solid rgba(210, 224, 240, 0.9);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 8px 24px rgba(8, 28, 54, 0.08);
}

.power-grid-list-content :deep(.current-power-search-bar) {
  flex: 0 0 auto;
}

.power-grid-list-content :deep(.user-list) {
  flex: 1 1 auto;
  min-height: 0;
  padding: 0 16px 12px;
}

@media (max-width: 760px) {
  .power-grid-toolbar {
    top: 10px;
    left: 10px;
    right: 10px;
    align-items: flex-start;
  }

  .power-grid-heading {
    padding: 7px 10px;
  }

  .power-grid-list-page {
    padding: 68px 10px 10px;
  }
}
</style>
