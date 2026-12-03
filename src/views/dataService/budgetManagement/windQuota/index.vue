<template>
    <div class="price-management-root">
      <div class="admin-page-bg">
        <div class="bg-glow bg-glow-top-left"></div>
        <div class="bg-glow bg-glow-bottom-right"></div>
        <div class="bg-glow bg-glow-top-right"></div>
        <div class="admin-page-header">
          <span class="page-title">取费标准</span>
        </div>
        <div class="admin-main-card">
    <div class="wind-qouta-list">
        <!-- <div class="user-tabs wind-qouta-list-tab">
            <ul class="user-tabs-ul">
                <li class="user-tabs-li" @click="chooseTabs(1)" :class="activeKey == 1 ? 'active' : ''">定额库</li>
                <li class="user-tabs-li" @click="chooseTabs(2)" :class="activeKey == 2 ? 'active' : ''">取费管理</li>
                <li class="user-tabs-li" @click="chooseTabs(3)" :class="activeKey == 3 ? 'active' : ''">全国材料单价</li>
            </ul>
        </div> -->
        <table-list :loading="loading" :tableData="dataList" :tableColumn="tableColumn" :page="page"
            @changePage="changePage" v-if="activeKey === 1 || activeKey === 2" class="wind-qouta-list-tab user-table">
            <template #operation="{ record }">
                <div class="operation-btn">
                    <template v-if="activeKey === 1">
                        <span class="operation-btn-item" @click.stop="edit(record)">单价库管理</span>
                        <span class="operation-btn-item" @click.stop="check(record)">定额管理</span>
                    </template>
                    <template v-if="activeKey === 2">
                        <span class="operation-btn-item" @click.stop="editFn(record)">编辑</span>
                        <span class="operation-btn-item" @click.stop="deleteFn(record)">删除</span>
                    </template>
                </div>
            </template>
        </table-list>
        <div v-if="activeKey === 3">
            <national-material-unit-price></national-material-unit-price>
        </div>
        <!-- <test-value></test-value> -->
        <!-- <test></test> -->
    </div>
      </div>
    </div>
      </div>
</template>

<script setup>
import { ref, reactive, toRefs, onBeforeMount, onMounted, watchEffect, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import tableList from '@/components/tableList2/TableList.vue';
import dayjs from 'dayjs';
import { WIND_BUDGET_HEADER, FEE_MANAGEMENT_HEADER } from '../budget'
import { getQuotaCatalogList, getTakeFeeList, getTakeFeeItemAllList, getTakeFeeDetailTree } from '@/api/modules/sourceData/budgetManagement'
import nationalMaterialUnitPrice from './nationalMaterialUnitPrice.vue';
import test from '../components/test.vue';
const router = useRouter();
const page = ref({
    pageNo: 1,
    pageSize: 10,
    total: 0,
});
let activeKey = ref(2);
const loading = ref(false);
const dataList = ref([]);
const tableColumn = reactive([...WIND_BUDGET_HEADER])

// 切换tab
const chooseTabs = async (value) => {
    dataList.value = [];
    activeKey.value = value;
    page.value.pageNo = 1;
    switch (value) {
        case 1:
            Object.assign(tableColumn, [...WIND_BUDGET_HEADER])
            await getData()
            break;
        case 2:
            Object.assign(tableColumn, [...FEE_MANAGEMENT_HEADER])
            await getData()
            break;
    }

};
// 定额查询列表
const getData = async () => {
    loading.value = true;
    let { pageNo, pageSize } = page.value;
    let data = {
        pageNo,
        pageSize,
        // quotaProjectType: 1
    }
    try {
        const res = activeKey.value === 1 ? await getQuotaCatalogList(data) : await getTakeFeeList(data)
        // const res = await getQuotaCatalogList(data)
        if (res.code == 200 && res.data?.list) {
            dataList.value = res.data.list;
            page.value.total = res.data.total
        } else {
            dataList.value = [];
            page.value.total = 0;
        }
        loading.value = false;
    }
    catch (err) {
        console.log('报错', err);

    }
}
const changePage = (val) => {
    page.value.pageNo = val.page;
    page.value.pageSize = val.pageSize;
    getData();
};
// 单价库管理
const edit = (record) => {
    router.push({
        path: '/yanping/costEstimate/costPrice',
        query: {
            id: record.id
        }

    })
    console.log(record)
}
// 查看
const check = (record) => {
    console.log(record)
    router.push({
        path: '/yanping/costEstimate/quotaLibrary',
        query: {
            id: record.id
        }
    })
}
// 取费管理-编辑
const editFn = (val) => {
    console.log('取费管理-编辑', val);
    router.push({
        path: '/yanping/costEstimate/fee/list',
        query: {
            id: val.id
        }
    })

}
// 取费管理-删除
const deleteFn = (val) => {
    console.log('取费管理-删除', val)
}

onBeforeMount(() => {
})
onMounted(() => {
    chooseTabs(2)
})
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

.wind-qouta-list {
  width: 100%;
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;

  .wind-qouta-list-tab {
    flex: 1 1 0;
    min-height: 0;
    background: rgba(255, 255, 255, 0.96);
    border: 1px solid #e1e7ef;
    border-radius: 6px;
    padding: 14px;
    margin: 0;
  }

  .user-table {
    min-height: 0;
    flex: 1 1 0;
  }
}
</style>