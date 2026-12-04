<template>
  <div class="linkage-component">
    <div class="tab-address">
      <a-input
        :value="selectedPath"
        readonly
        placeholder="请选择省 / 市 / 区县"
        class="selected-area-input"
      />
      <div class="level-toolbar">
        <span>请选择{{ LEVEL_NAMES[activeLevel] }}</span>
        <a-button v-if="activeLevel > 0" type="link" size="small" @click="goBackLevel">
          返回上一级
        </a-button>
      </div>
    </div>

    <a-select
      class="select-address"
      v-model:value="selectValue"
      @change="getSelectValue"
    >
      <a-select-option :value="0">全部状态</a-select-option>
      <a-select-option :value="1">已配置</a-select-option>
      <a-select-option :value="2">未配置</a-select-option>
    </a-select>

    <ul class="provice-list address-list">
      <li
        v-for="item in filterStatusData(filterFormatData)"
        :key="item.areaCode"
        :class="{ active: String(item.areaCode) === String(currentData[activeLevel].areaCode) }"
        @click="getCurrent(item)"
      >
        <i :class="{ active: item.isHave }"></i>
        {{ item.areaName }}
      </li>
      <li v-if="!filterStatusData(filterFormatData).length" class="empty-area">
        暂无可选区域
      </li>
    </ul>
  </div>
</template>

<script setup>
import { computed, reactive, ref, onBeforeMount } from 'vue'
import { isHaveDataByAreaBizStatus } from '@/api/modules/climate.js'

const emits = defineEmits(['selectAddress'])
const props = defineProps({
  interfaceType: {
    type: Number,
    default: 1, // 1-地质 2-电网 3-雷暴 4-酸雨 5-温度 6-风压
  },
})

const LEVEL_NAMES = ['省', '市', '区县']
const activeLevel = ref(0)
const selectValue = ref(0)
const filterFormatData = ref([])
const currentData = reactive({
  0: { state: 0, areaCode: null, areaName: null },
  1: { state: 0, areaCode: null, areaName: null },
  2: { state: 0, areaCode: null, areaName: null },
})

const selectedPath = computed(() =>
  [0, 1, 2]
    .map((level) => currentData[level].areaName)
    .filter(Boolean)
    .join(' / '),
)

function resetLevel(level) {
  currentData[level].state = 0
  currentData[level].areaCode = null
  currentData[level].areaName = null
  currentData[level].id = null
}

function snapshotData() {
  return {
    0: { ...currentData[0] },
    1: { ...currentData[1] },
    2: { ...currentData[2] },
  }
}

async function loadLevelData(level = activeLevel.value) {
  const parentAreaCode = level === 0 ? 0 : currentData[level - 1].areaCode
  if (level > 0 && !parentAreaCode) {
    filterFormatData.value = []
    return
  }

  try {
    const response = await isHaveDataByAreaBizStatus({
      bizType: props.interfaceType,
      parentAreaCode,
    })
    filterFormatData.value = Array.isArray(response.data) ? response.data : []
  } catch (error) {
    filterFormatData.value = []
    console.error('[climate-linkage] 区域列表加载失败:', error)
  }
}

function filterStatusData(data) {
  if (!selectValue.value || !data.length) return data
  return data.filter((item) =>
    selectValue.value === 1 ? item.isHave : !item.isHave,
  )
}

async function getCurrent(item) {
  const level = activeLevel.value
  currentData[level].areaCode = item.areaCode
  currentData[level].areaName = item.areaName
  currentData[level].id = item.id ?? null

  for (let nextLevel = level + 1; nextLevel <= 2; nextLevel += 1) {
    resetLevel(nextLevel)
  }

  // 每次点击一个行政层级，都立即向父组件提交该层级的选择。
  emits('selectAddress', { type: level, data: snapshotData() })

  // 省 -> 请求该省的市；市 -> 请求该市的区县。
  if (level < 2) {
    activeLevel.value = level + 1
    selectValue.value = currentData[activeLevel.value].state
    await loadLevelData(activeLevel.value)
  }
}

async function getSelectValue() {
  currentData[activeLevel.value].state = selectValue.value
  await loadLevelData(activeLevel.value)
}

async function goBackLevel() {
  const targetLevel = Math.max(0, activeLevel.value - 1)
  for (let level = targetLevel; level <= 2; level += 1) {
    resetLevel(level)
  }
  activeLevel.value = targetLevel
  selectValue.value = currentData[targetLevel].state
  await loadLevelData(targetLevel)
}

async function echo(value = []) {
  for (let level = 0; level < 3; level += 1) resetLevel(level)
  activeLevel.value = 0
  await loadLevelData(0)

  for (let level = 0; level < Math.min(value.length, 3); level += 1) {
    const item = value[level]
    if (!item) break
    currentData[level].areaCode = item.areaCode
    currentData[level].areaName = item.areaName
    currentData[level].id = item.id ?? null
    emits('selectAddress', { type: level, data: snapshotData() })
    if (level < 2) {
      activeLevel.value = level + 1
      await loadLevelData(level + 1)
    }
  }
  if (value.length >= 3) activeLevel.value = 2
  selectValue.value = currentData[activeLevel.value].state
}

onBeforeMount(() => {
  loadLevelData(0)
})

defineExpose({ echo })
</script>

<style scoped lang="scss">
@import './linkage.scss';
</style>
