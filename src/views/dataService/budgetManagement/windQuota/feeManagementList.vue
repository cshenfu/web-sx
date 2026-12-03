<template>
    <div class="price-management-root">
      <div class="admin-page-bg">
        <div class="bg-glow bg-glow-top-left"></div>
        <div class="bg-glow bg-glow-bottom-right"></div>
        <div class="bg-glow bg-glow-top-right"></div>
        <div class="admin-page-header">
          <span class="page-title">取费详情</span>
        </div>
        <div class="admin-main-card">
    <div class="fee-management-list">
        <table-list
            :loading="loading"
            :tableData="dataList"
            :tableColumn="tableColumn"
            :page="page"
            @changePage="changePage"
            @getRowData="getRowData"
        >
        </table-list>
        <a-drawer
            v-model:open="open"
            :width="900"
            class="custom-class"
            root-class-name="root-class-name"
             title="取费详情"
            placement="right"
        >
            <!-- <table-list :tableData="dataDetailList" :tableColumn="tableColumnDetail" :isShowPage="false">
      </table-list> -->
            <a-table
                :defaultExpandAllRows="true"
                :columns="tableColumnDetail"
                :dataSource="dataDetailList"
                :pagination="false"
                :scroll="{
                  y: scrollHeight,
                }"
            ></a-table>
        </a-drawer>
    </div>
      </div>
    </div>
      </div>
</template>

<script setup>
    import { ref, reactive, toRefs, onBeforeMount, onMounted, watchEffect, computed } from 'vue';
    import { useRoute, useRouter } from 'vue-router';
    import tableList from '@/components/tableList2/TableList.vue';
    import { FEE_MANAGEMENT_DETAIL, FEE_MANAGEMENT_LIST } from '../budget';
    import {
        getTakeFeeItemAllList,
        getTakeFeeDetailTree,
    } from '@/api/modules/sourceData/budgetManagement';
    const route = useRoute();

    const router = useRouter();
    const page = ref({
        pageNo: 1,
        pageSize: 10,
        total: 0,
    });
    const loading = ref(false);
    const dataList = ref([]);
    const tableColumn = [...FEE_MANAGEMENT_LIST];
    const open = ref(false);
    const currentData = ref();
    const dataDetailList = ref([]);
    const tableColumnDetail = [...FEE_MANAGEMENT_DETAIL];
    const changePage = (val) => {
        page.value.pageNo = val.page;
        page.value.pageSize = val.pageSize;
    };
    const getRowData = async (val) => {
        console.log(val);
        currentData.value = val;
        dataDetailList.value = [];
        const res = await getTakeFeeDetailTree(val.id);
        if (res.code == 200) {
            open.value = true;
            dataDetailList.value = res.data || [];
        }
    };
    const getData = async () => {
        if (route.query.id) {
            const res = await getTakeFeeItemAllList(route.query.id);
            console.log(res);
            if (res.code == 200) {
                dataList.value = res.data || [];
            }
        }
    };
    const scrollHeight = ref(500);
    onBeforeMount(() => {
      scrollHeight.value = document.body.clientHeight - 200;
    });
    onMounted(() => {
        getData();
    });
</script>
<style scoped lang="scss">
@import '@/views/guizhi/components/css/admin-common.scss';

.price-management-root {
  width: 100%;
  height: calc(100vh - 120px);
  min-height: 520px;
  overflow: hidden;
}

.admin-page-bg {
  width: 100%;
  height: 100%;
  min-height: 0;
}

.admin-main-card {
  flex: 1 1 0;
  min-height: 0;
  padding: 14px;
}

.fee-management-list {
  width: 100%;
  height: 100%;
  min-height: 0;
  display: flex;
  position: relative;
  flex: 1 1 0;
  padding: 14px;
  box-sizing: border-box;
  overflow: auto;
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid #e1e7ef;
  border-radius: 6px;

  :deep(.ant-table-wrapper) {
    width: 100%;
  }
}

:deep(.ant-table-row-expand-icon) {
  display: none !important;
}

:deep(.ant-table-row-indent) {
  display: none !important;
}

.custom-class {
  :deep(.ant-drawer-header) {
    border-bottom: 1px solid #e8edf3;
  }
}
</style>