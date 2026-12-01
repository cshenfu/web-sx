<template>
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
            :root-style="{ color: 'blue' }"
            style="color: red"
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
    .fee-management-list {
        width: 100%;
        display: flex;
        position: relative;
        height: calc(100vh - 120px);
        background-color: #fff;
        flex: 1;
        padding: 20px;
        overflow-x: hidden;
    }
    :deep(.ant-table-row-expand-icon) {
        display: none !important;
    }
    :deep(.ant-table-row-indent) {
        display: none !important;
    }
</style>
