import { computed, ref, unref, watch } from 'vue'
import { getAiProjectData } from '@/api/modules/project'
import { buildMainInfoFromAi } from './aiProjectAdapter'

const EMPTY_MAIN_INFO = buildMainInfoFromAi({})

function hasMainInfoShape(value) {
  return Boolean(
    value &&
    typeof value === 'object' &&
    (Array.isArray(value.timeline) ||
      Array.isArray(value.metrics) ||
      Array.isArray(value.planCards) ||
      Array.isArray(value.subTabs))
  )
}

/**
 * 统一两个项目详情面板的主要信息来源：
 * 1. 优先使用父级已组装好的 mainInfo；
 * 2. 列表数据尚未包含 mainInfo 时，按 AI 项目 ID 拉取详情并复用统一适配器。
 */
export function useProjectMainInfo(projectSource) {
  const loadedMainInfo = ref(null)
  const loading = ref(false)
  const preferLoadedMainInfo = ref(false)
  let requestVersion = 0

  const project = computed(() => unref(projectSource) || {})
  const projectId = computed(() => project.value.aiProjectId || project.value.id)

  const mainInfo = computed(() => {
    const provided = project.value.mainInfo
    if (preferLoadedMainInfo.value && loadedMainInfo.value) return loadedMainInfo.value
    if (hasMainInfoShape(provided)) {
      return {
        ...EMPTY_MAIN_INFO,
        ...provided,
        timeline: provided.timeline?.length ? provided.timeline : EMPTY_MAIN_INFO.timeline,
        metrics: provided.metrics?.length ? provided.metrics : EMPTY_MAIN_INFO.metrics,
        planCards: provided.planCards?.length ? provided.planCards : EMPTY_MAIN_INFO.planCards,
        subTabs: provided.subTabs?.length ? provided.subTabs : EMPTY_MAIN_INFO.subTabs,
      }
    }
    return loadedMainInfo.value || EMPTY_MAIN_INFO
  })

  async function refreshMainInfo() {
    const id = projectId.value
    const version = ++requestVersion
    if (!id) return
    loading.value = true
    try {
      const res = await getAiProjectData(id)
      if (version !== requestVersion) return
      if (res?.code === 200) {
        loadedMainInfo.value = buildMainInfoFromAi(res.data ?? {})
        preferLoadedMainInfo.value = true
      } else {
        console.warn('[ProjectDetail] 刷新主要信息失败:', res?.msg || res)
      }
    } catch (error) {
      if (version === requestVersion) console.error('[ProjectDetail] 加载主要信息失败:', error)
    } finally {
      if (version === requestVersion) loading.value = false
    }
  }

  watch(
    projectId,
    (id) => {
      requestVersion += 1
      loadedMainInfo.value = null
      preferLoadedMainInfo.value = false
      if (id && !hasMainInfoShape(project.value.mainInfo)) refreshMainInfo()
    },
    { immediate: true }
  )

  watch(
    () => project.value.mainInfo,
    (value) => {
      if (!preferLoadedMainInfo.value && hasMainInfoShape(value)) loadedMainInfo.value = value
    }
  )

  return { mainInfo, loading, refreshMainInfo }
}
