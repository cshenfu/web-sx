<template>
  <div class="compute-queue-page admin-page-bg">
    <div class="bg-glow bg-glow-top-left"></div>
    <div class="bg-glow bg-glow-top-right"></div>
    <div class="bg-glow bg-glow-bottom-right"></div>

    <div class="queue-content">
      <div class="queue-tabs">
        <button
          v-for="tab in queueTabs"
          :key="tab.value"
          type="button"
          class="queue-tab"
          :class="{ 'is-active': activeKey === tab.value }"
          @click="changeTab(tab.value)"
        >
          {{ tab.label }}
        </button>
      </div>

      <div class="queue-toolbar">
        <div class="queue-filters">
          <el-select
            v-model="searchForm.status"
            clearable
            placeholder="当前状态"
            class="filter-select"
            @change="handleSearch"
          >
            <el-option
              v-for="item in statusOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>

          <el-input
            v-model="searchForm.projectCode"
            clearable
            placeholder="项目编号"
            class="filter-input"
            @keyup.enter="handleSearch"
          >
            <template #prefix><el-icon><Search /></el-icon></template>
          </el-input>

          <el-input
            v-model="searchForm.projectId"
            clearable
            placeholder="项目ID"
            class="filter-input"
            @keyup.enter="handleSearch"
          >
            <template #prefix><el-icon><Search /></el-icon></template>
          </el-input>

          <div class="filter-actions">
            <el-button class="btn-reset" @click="handleReset">重置</el-button>
            <el-button type="primary" class="btn-search" @click="handleSearch">搜索</el-button>
          </div>
        </div>

        <el-button class="btn-refresh" :loading="loading" @click="loadQueueList">
          <el-icon><Refresh /></el-icon>
          刷新
        </el-button>
      </div>

      <div class="queue-table-area">
        <CommonTable
          :data="pagedTableData"
          :columns="columns"
          :loading="loading"
          :total="filteredTableData.length"
          :current-page="currentPage"
          :page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          show-page-sizes
          @update:current-page="currentPage = $event"
          @update:page-size="pageSize = $event"
        >
          <template #status="{ row }">
            <span class="queue-status" :class="statusClass(row.status)">
              {{ statusLabel(row.status) }}
            </span>
          </template>

          <template #actions="{ row }">
            <el-button
              v-if="Number(row.status) === 1"
              link
              type="danger"
              class="operation-btn-item is-danger"
              @click="confirmAction(row, 'cancel')"
            >取消</el-button>
            <template v-else-if="Number(row.status) === 2">
              <el-button link type="primary" class="operation-btn-item" @click="runAction(row, 'top')">置顶</el-button>
              <el-button link type="danger" class="operation-btn-item is-danger" @click="confirmAction(row, 'cancelProjectQueue')">取消</el-button>
            </template>
            <el-button
              v-else-if="Number(row.status) === 3"
              link
              type="primary"
              class="operation-btn-item"
              @click="runAction(row, 'repeat')"
            >重发</el-button>
            <span v-else class="empty-operation">--</span>
          </template>
        </CommonTable>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh } from '@element-plus/icons-vue'
import CommonTable from '@/views/guizhi/components/CommonTable.vue'
import {
  getQueueList,
  resendTask,
  topUpQueue,
  deleteTask,
  cancelProjectQueue
} from '@/api/modules/queueManage'

const queueTabs = [
  { label: '中尺度', value: 0 },
  { label: '流场发电量 A1.0', value: 1 },
  { label: '流场发电量 H1.0', value: 5 },
  { label: '土建基础', value: 2 },
  { label: '技经概算', value: 3 },
  { label: '财务评价', value: 4 }
]

const statusOptions = [
  { label: '已发送', value: 1 },
  { label: '排队中', value: 2 },
  { label: '已取消', value: 3 }
]

const columns = [
  { prop: 'envSelf', label: '环境', width: 100 },
  { prop: 'projectCode', label: '项目编号', minWidth: 160, showOverflowTooltip: true },
  { prop: 'projectId', label: '项目ID', minWidth: 190, showOverflowTooltip: true },
  { prop: 'status', label: '当前状态', width: 120, slot: 'status' },
  { prop: 'createTimeSelf', label: '任务创建时间', minWidth: 180 }
]

const activeKey = ref(1)
const loading = ref(false)
const tableData = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const searchForm = reactive({
  status: null,
  projectCode: '',
  projectId: ''
})

const filteredTableData = computed(() => {
  const code = String(searchForm.projectCode || '').trim().toLowerCase()
  const id = String(searchForm.projectId || '').trim().toLowerCase()
  return tableData.value.filter((item) => {
    if (searchForm.status !== null && searchForm.status !== '') {
      if (Number(item.status) !== Number(searchForm.status)) return false
    }
    if (code && !String(item.projectCode || '').toLowerCase().includes(code)) return false
    if (id && !String(item.projectId || '').toLowerCase().includes(id)) return false
    return true
  })
})

const pagedTableData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredTableData.value.slice(start, start + pageSize.value)
})

watch([filteredTableData, pageSize], () => {
  const maxPage = Math.max(1, Math.ceil(filteredTableData.value.length / pageSize.value))
  if (currentPage.value > maxPage) currentPage.value = maxPage
})

function formatTime(value) {
  if (!value) return '--'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '--'
  const pad = (number) => String(number).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function statusLabel(status) {
  return statusOptions.find((item) => item.value === Number(status))?.label || '未知状态'
}

function statusClass(status) {
  return {
    'status-sent': Number(status) === 1,
    'status-queued': Number(status) === 2,
    'status-cancelled': Number(status) === 3
  }
}

function sortQueue(list) {
  return [...list].sort((a, b) => {
    if (Number(a.status) !== Number(b.status)) {
      return Number(a.status) - Number(b.status)
    }
    const timeA = a.creatime == null ? -Infinity : Number(a.creatime)
    const timeB = b.creatime == null ? -Infinity : Number(b.creatime)
    return timeB - timeA
  })
}

async function loadQueueList() {
  loading.value = true
  try {
    const res = await getQueueList({
      reverseAppCode: activeKey.value,
      status: searchForm.status,
      projectCode: searchForm.projectCode || undefined,
      projectId: searchForm.projectId || undefined,
      pageNo: currentPage.value,
      pageSize: pageSize.value
    })
    if (res?.code === 200) {
      const result = Array.isArray(res.data) ? res.data : []
      tableData.value = sortQueue(result.map((item) => ({
        ...item,
        envSelf: Number(item.env) === 2 ? '测试' : '正式',
        createTimeSelf: formatTime(item.createTime)
      })))
    } else {
      tableData.value = []
    }
  } catch (error) {
    console.error('[计算队列] 获取队列失败:', error)
    tableData.value = []
  } finally {
    loading.value = false
  }
}

function changeTab(value) {
  if (activeKey.value === value) return
  activeKey.value = value
  currentPage.value = 1
  loadQueueList()
}

function handleSearch() {
  currentPage.value = 1
  loadQueueList()
}

function handleReset() {
  searchForm.status = null
  searchForm.projectCode = ''
  searchForm.projectId = ''
  currentPage.value = 1
  loadQueueList()
}

function getActionApi(type, data) {
  if (type === 'cancel') return deleteTask(data)
  if (type === 'top') return topUpQueue(data)
  if (type === 'repeat') return resendTask(data)
  if (type === 'cancelProjectQueue') return cancelProjectQueue(data)
  return Promise.resolve(null)
}

async function runAction(record, type) {
  if (!record?.projectId) {
    ElMessage.error('该项目ID不存在，请核查数据')
    return
  }
  const data = {
    projectId: record.projectId,
    reverseAppCode: activeKey.value
  }
  try {
    const res = await getActionApi(type, data)
    if (res?.code === 200 && res.data) {
      ElMessage.success(type === 'top' ? '置顶成功' : type === 'repeat' ? '重发成功' : '取消成功')
      await loadQueueList()
    }
  } catch (error) {
    console.error('[计算队列] 操作失败:', error)
  }
}

async function confirmAction(record, type) {
  const content = type === 'cancel'
    ? '取消该任务前，请先确认该软件当前任务的计算已终止/关闭，再将需要提前计算的项目做置顶！'
    : '确定取消该排队任务？'
  try {
    await ElMessageBox.confirm(content, '提示', {
      type: 'warning',
      confirmButtonText: type === 'cancel' ? '确定取消' : '确定',
      cancelButtonText: '返回',
      distinguishCancelAndClose: true
    })
    await runAction(record, type)
  } catch (error) {
    // 用户取消弹窗不做处理
  }
}

onMounted(loadQueueList)
</script>

<style scoped lang="scss">\n@import '@/views/guizhi/components/css/admin-common.scss';
.compute-queue-page {
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

.queue-content {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  padding: 14px 18px 16px;
  overflow: hidden;
}

.queue-tabs {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
  padding: 5px;
  border: 1px solid rgba(218, 229, 240, 0.9);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.56);
}

.queue-tab {
  height: 32px;
  padding: 0 16px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: #65778b;
  font-size: 14px;
  cursor: pointer;
  transition: all .18s ease;
}

.queue-tab:hover {
  color: #147fe1;
  background: rgba(255, 255, 255, 0.75);
}

.queue-tab.is-active {
  color: #087fe5;
  border-color: #d7e7f7;
  background: #fff;
  box-shadow: 0 2px 7px rgba(28, 107, 175, 0.08);
  font-weight: 600;
}

.queue-toolbar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.queue-filters {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  min-width: 0;
}

.filter-select { width: 160px; }
.filter-input { width: 210px; }

.queue-toolbar :deep(.el-input__wrapper),
.queue-toolbar :deep(.el-select__wrapper) {
  min-height: 30px;
  border-radius: 6px;
  box-shadow: 0 0 0 1px #dfe6ee inset;
  background: rgba(255, 255, 255, 0.9);
}

.filter-actions {
  display: flex;
  gap: 8px;
}

.btn-reset,
.btn-search,
.btn-refresh {
  height: 30px;
  padding: 0 14px;
  border-radius: 6px;
  font-size: 13px;
}

.btn-reset {
  color: #647589;
  border-color: #dce5ee;
  background: rgba(255, 255, 255, 0.8);
}

.btn-search {
  border: none;
  background: #087fe5;
}

.btn-refresh {
  flex: 0 0 auto;
  color: #087fe5;
  border-color: #cfe3f5;
  background: rgba(255, 255, 255, 0.8);
}

.queue-table-area {
  flex: 1;
  min-height: 0;
  display: flex;
  overflow: hidden;
}

.queue-status {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 58px;
  height: 22px;
  padding: 0 9px;
  border: 1px solid transparent;
  border-radius: 11px;
  font-size: 12px;
  line-height: 20px;
}

.status-sent {
  color: #1d9b5a;
  background: #dcf8e8;
  border-color: #b9eaca;
}

.status-queued {
  color: #c17a16;
  background: #fef1df;
  border-color: #f4dfbd;
}

.status-cancelled {
  color: #7c8294;
  background: #eeeff2;
  border-color: #e0e3e8;
}

.empty-operation {
  color: #9aa6b2;
  font-size: 12px;
}

.operation-btn-item {
  font-size: 13px;
  padding: 0 3px;
}

.operation-btn-item.is-danger {
  color: #e05b5b;
}
</style>
