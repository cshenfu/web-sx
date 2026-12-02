<template>
    <div class="log-root">
      <div class="admin-page-bg">
        <div class="bg-glow bg-glow-top-left"></div>
        <div class="bg-glow bg-glow-bottom-right"></div>
        <div class="bg-glow bg-glow-top-right"></div>
        <div class="admin-page-header">
          <span class="page-title">我的项目</span>
        </div>
        <div class="admin-main-card">
          <div class="admin-filter-bar">
            <div class="finance-filter-content">
              <FinanceSearchBar @search="onSearch" @reset="onReset">
                <template #actions>
                  <a-button type="primary" ghost @click="openAdjustModal">可研财评调整</a-button>
                  <a-button type="primary" @click="goCreate">创建项目</a-button>
                </template>
              </FinanceSearchBar>
            </div>
          </div>
          <div class="admin-table-area">
        <table-list
            :loading="loading"
            :tableData="tableData"
            :tableColumn="columns"
            :page="page"
            :height="480"
            @changePage="changePage"
        >
            <!-- 项目区域 -->
            <template #region="{ record }">
                {{ [record.provinceName, record.cityName, record.districtName].filter(Boolean).join('/') || '-' }}
            </template>

            <!-- 状态 -->
            <template #status="{ record }">
                <div v-if="record.status === 0" class="status-tag default-icon">草稿</div>
                <div v-else-if="record.status === 1" class="status-tag compute-icon">计算中</div>
                <div v-else-if="record.status === 2" class="status-tag finish-icon">完成</div>
                <div v-else class="status-tag default-icon">-</div>
            </template>

            <!-- 来源 -->
            <template #source="{ record }">
                {{ SOURCE_MAP[record.platformType] ?? '-' }}
            </template>

            <!-- 创建时间 -->
            <template #createTime="{ record }">
                {{ formatTime(record.createTime) }}
            </template>

            <!-- 操作 -->
            <template #action="{ record }">
                <div class="operation-btn">
                    <a-button type="link" class="operation-link" @click="goEdit(record)">编辑</a-button>
                    <a-button type="link" danger class="operation-link" @click="showDeleteModal(record)">删除</a-button>
                </div>
                <div class="operation-btn">
                    <a-button type="link" class="operation-link" @click="goPreview(record)">预览</a-button>
                </div>
            </template>
        </table-list>
          </div>
        </div>

        <!-- 删除确认弹窗 -->
        <a-modal
            v-model:open="deleteVisible"
            title="确认删除"
            :ok-button-props="{ danger: true, type: 'primary' }"
            ok-text="删除"
            cancel-text="取消"
            @ok="handleDelete"
        >
            <p>确认删除项目「{{ pendingRecord?.projectName }}」？此操作不可恢复。</p>
        </a-modal>

        <!-- 可研概算调整弹窗 -->
        <AdjustBudgetModal
            v-model:visible="adjustModalVisible"
            adjust-type="finance"
            portal-type="customer"
            @confirm="handleAdjustConfirm"
            @create="handleAdjustCreate"
            />
      </div>
    </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { message } from 'ant-design-vue';
import FinanceSearchBar from './FinanceSearchBar.vue';
import AdjustBudgetModal from '@/components/AdjustBudgetModal/index.vue';
import tableList from '@/components/tableList2/TableList.vue';
import { getProjectList, deletProjectById } from '@/api/modules/pric.js';

const router = useRouter();
const route = useRoute();

const SOURCE_MAP = { 1: '系统', 2: '用户' };

function formatTime(ts) {
    if (!ts) return '-';
    const d = new Date(ts);
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// 注意：table-list 组件用 scopedSlots 字段来对应具名插槽，不是 key
const columns = [
    { title: '项目编号', dataIndex: 'id', width: 130 },
    { title: '项目名称', dataIndex: 'projectName' },
    { title: '项目区域', dataIndex: 'region',     scopedSlots: 'region' },
    { title: '状态',     dataIndex: 'status',     scopedSlots: 'status' },
    { title: '来源',     dataIndex: 'source',     scopedSlots: 'source' },
    { title: '创建时间', dataIndex: 'createTime', scopedSlots: 'createTime' },
    { title: '操作',     dataIndex: 'action',     scopedSlots: 'action', width: 200, fixed: 'right' },
];

const loading = ref(false);
const tableData = ref([]);
// table-list 组件要求的分页字段格式：pageNo / pageSize / total
const page = ref({ pageNo: 1, pageSize: 10, total: 0 });
const currentSearchKey = ref({});

const adjustModalVisible = ref(false);

const fetchList = async () => {
    loading.value = true;
    try {
        const sk = currentSearchKey.value;
        const params = {
            pageNo: page.value.pageNo,
            pageSize: page.value.pageSize,
            platformType: 3,
            projectName: sk.projectName || undefined,
            projectType: sk.projectType ?? undefined,
            status: sk.status !== null && sk.status !== undefined ? sk.status : undefined,
            createTimeStart: sk.dataTime?.[0] || undefined,
            createTimeEnd: sk.dataTime?.[1] || undefined,
            provinceCode: sk.areaCode?.[0] || '610000',
            cityCode: sk.areaCode?.[1] || undefined,
            districtCode: sk.areaCode?.[2] || undefined,
        };
        const res = await getProjectList(params);
        if (res && res.code === 200) {
            tableData.value  = res.data?.list ?? [];
            page.value.total = res.data?.total ?? 0;
        } else {
            message.error(res?.msg || '获取项目列表失败');
        }
    } catch {
        message.error('获取项目列表失败，请稍后重试');
    } finally {
        loading.value = false;
    }
};

const onSearch = ({ searchKey }) => {
    currentSearchKey.value = searchKey;
    page.value.pageNo = 1;
    fetchList();
};

const onReset = ({ searchKey }) => {
    currentSearchKey.value = searchKey;
    page.value.pageNo = 1;
    fetchList();
};

// table-list 分页回调，参数为 { page, pageSize }
const changePage = (val) => {
    page.value.pageNo   = val.page;
    page.value.pageSize = val.pageSize;
    fetchList();
};

const deleteVisible = ref(false);
const pendingRecord = ref(null);

function showDeleteModal(record) {
    pendingRecord.value = record;
    deleteVisible.value = true;
}

const handleDelete = async () => {
    try {
        const res = await deletProjectById(pendingRecord.value.id);
        if (res && res.code === 200) {
            message.success('删除成功');
            deleteVisible.value = false;
            const lastPage = Math.ceil((page.value.total - 1) / page.value.pageSize) || 1;
            page.value.pageNo = Math.min(page.value.pageNo, lastPage);
            fetchList();
        } else {
            message.error(res?.msg || '删除失败');
        }
    } catch {
        message.error('删除失败，请稍后重试');
    }
};

const goCreate = () => {
    router.push({ path: '/yanping/finance/create', query: route.query });
};

const goEdit = (record) => {
    router.push({ path: '/yanping/finance/create', query: { ...route.query, id: record.projectId, projectId: record.id, fromType: "financeEval" } });
};

const goPreview = (record) => {
    router.push({
        path: '/yanping/finance/preview',
        query: { ...route.query, id: record.projectId, projectId: record.id, fromType: "financeEval" },
    });
};

// 调整弹窗
const openAdjustModal = () => {
    adjustModalVisible.value = true;
};

// 弹窗确认回调 - 使用接口返回的 newProjectId 跳转
const handleAdjustConfirm = ({ project, newProjectId }) => {
    router.push({
        path: '/yanping/finance/create',
        query: {
            ...route.query,
            id: newProjectId.businessId,
            projectId: newProjectId.id, // 使用接口返回的 data 作为 projectId
            fromType: "financeEval"
        },
    });
};

const handleAdjustCreate = () => {
    goCreate();
};

onMounted(() => fetchList());
</script>

<style scoped lang="scss">
@import '@/views/guizhi/components/css/admin-common.scss';

.log-root {
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

.admin-page-bg { min-height: 0; }

.finance-filter-content {
  width: 100%;
  padding: 10px 14px 0;
  box-sizing: border-box;
}

.finance-filter-content :deep(.finance-search-row) {
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
}

.finance-filter-content :deep(.my-project-list-search) {
  flex-wrap: wrap;
  align-items: center;
  gap: 0;
}

.finance-filter-content :deep(.search-item) {
  margin-bottom: 8px;
}

.finance-filter-content :deep(.search-actions),
.finance-filter-content :deep(.page-actions) {
  margin-bottom: 8px;
}

.admin-table-area { padding: 10px 14px 14px; }

:deep(.table-list) {
  flex: 1;
  min-height: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
}

:deep(.table-list .ant-table-wrapper) {
  flex: 1;
  min-height: 0;
  border: 1px solid #e1e7ef;
  border-radius: 6px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.96);
}

:deep(.table-list .ant-table) {
  color: #304153;
  font-size: 14px;
}

:deep(.table-list .ant-table-thead > tr > th) {
  height: 40px;
  padding: 0 14px;
  color: #637285;
  font-size: 14px;
  font-weight: 600;
  background: #f2f5f9;
  border-bottom: 1px solid #e0e7ef;
}

:deep(.table-list .ant-table-tbody > tr > td) {
  height: 40px;
  padding: 0 14px;
  color: #304153;
  font-size: 14px;
  border-bottom: 1px solid #e8edf3;
}

:deep(.table-list .ant-table-tbody > tr:hover > td) {
  background: #f8fbff;
}

:deep(.table-pagination) {
  flex-shrink: 0;
  margin-top: 8px;
}

.status-tag {
  display: inline-block;
  padding: 0 8px;
  height: 22px;
  border-radius: 4px;
  text-align: center;
  font-size: 12px;
  line-height: 22px;
  min-width: 64px;
}
.default-icon { background: #f1f1f1; color: #909399; }
.compute-icon { background: #e5f0ef; color: #036b64; }
.finish-icon { background: #e8f7e3; color: #50b72a; }

:deep(.operation-btn) {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  line-height: 1.6;
  gap: 4px 8px;
}

:deep(.operation-link.ant-btn-link) {
  height: auto;
  padding: 0 4px;
  color: #1677ff;
  font-size: 14px;
  transition: color 0.2s ease, background-color 0.2s ease;
}

:deep(.operation-link.ant-btn-link:hover) {
  color: #4096ff;
  background: rgba(22, 119, 255, 0.08);
}

:deep(.operation-link.ant-btn-dangerous) { color: #ff4d4f; }
:deep(.operation-link.ant-btn-dangerous:hover) {
  color: #ff7875;
  background: rgba(255, 77, 79, 0.08);
}
</style>
