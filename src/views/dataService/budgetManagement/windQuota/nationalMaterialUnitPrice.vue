<template>
    <div class="price-root">
        <div class="admin-page-bg">
            <div class="bg-glow bg-glow-top-left"></div>
            <div class="bg-glow bg-glow-bottom-right"></div>
            <div class="bg-glow bg-glow-top-right"></div>
            <div class="admin-page-header">
                <span class="page-title">全国材料价格库</span>
            </div>
            <div class="admin-main-card">
                <div class="pric-list">
        <tree-list :dataSource="dataSource" ref="treeListRef" :customFieldNames="fieldNames"
            @getChooseSelectKey="getChooseSelectKey" class="price-tree">
        </tree-list>
        <div class="right-content">
            <budget-list-search-bar :showMoreSearch="true" :dynamicPriceLibrary="true" ref="budgetSearchRef" @handleSearch="handleSearch" @resetSearch="resetSearch">
            </budget-list-search-bar>
            <table-list class="user-table" :loading="loading" :tableData="tableData" :tableColumn="tableColumn"
                :isShowPage="false" @changePage="changePage" @getRowData="getRowData" :height="560">
                <template #operationBtn="{ record }">
                    <div class="operation-btn">
                        <span class="operation-btn-item" @click.stop="editBtn(record)">编辑</span>
                        <span class="operation-btn-item" @click.stop="deleteBtn(record)">删除</span>
                    </div>
                </template>
            </table-list>
        </div>
        <!-- 导入数据 -->
        <import-file-modal :componentType="'priceManage'" v-model:problemList="problemList"
            v-model:importFileFlg="importFileFlg" v-if="importFileFlg" @downPath="downTempalte"
            @updateFiles="updateFiles"></import-file-modal>
        <!--编辑单价  -->
        <modify-price-modal v-if="modifyPriceFlag" v-model:modifyPriceFlag="modifyPriceFlag" :formItems="formItems"
            :initialValues="editDataId" @getModifyPriceData="getModifyPriceData"></modify-price-modal>
        <!-- 删除 -->
        <tips-modal v-if="deleteClassModal" :width="'490px'" title="删除提示" :tipType="'danger'" class="tip-content-modal"
            :okText="'确定删除'" :openTipsModal.sync="deleteClassModal" @handleChangeFileModal="handleChangeClose">
            <template #contentBody>
                <template v-if="deleteType == 'classChildren'">
                    <p class="modalTip">确定删除该类别么，若有子类也会同步删除</p>
                    <span class="modalTip">同时删除该类相关联的所有定额数据</span>
                </template>
                <template v-if="deleteType == 'price'">
                    <span class="modalTip">确定删除该单价么？</span>
                </template>
            </template>
        </tips-modal>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import {
    ref,
    onBeforeMount,
    onMounted,
} from 'vue';
import { useRoute, useRouter } from 'vue-router';
import TreeList from '../components/TreeList.vue';
import TableList from '@/components/tableList2/TableList.vue';
import {
    NATION_MATERUAL_PRICE,
    TEMPLATE_LINK,
    EDIT_NATIONAL_MATERIAL_FORM,
} from '../budget';
import BudgetListSearchBar from '../components/BudgetListSearchBar.vue';
import ImportFileModal from '../components/ImportFileModal.vue';
import { message, Upload } from 'ant-design-vue';
import {
    getBasicUnitPriceTree,
    getBasePriceList,
    importBasePrice,
    updateUnitPrice,
    getUpdateDetail,
    deleteUnitPrice,
    getNationalMaterialPriceList
} from '@/api/modules/sourceData/budgetManagement';
import ModifyPriceModal from '../components/ModifyPriceModal.vue';
import TipsModal from '@/components/tipsDialog/TipsModal.vue';
const route = useRoute();
const router = useRouter();
const dataSource = ref([]);
const fieldNames = ref({
    children: 'children',
    title: 'unitPriceCategoryName',
    key: 'id',
});
const tableColumn = [...NATION_MATERUAL_PRICE]
//   展示文件
const isShowDetail = ref(false);
const treeListRef = ref(null);
const loading = ref(false);
const tableData = ref([]); // 右侧表格数据
const budgetSearchRef = ref(null);
const chooseData = ref({}); // 选中的数据
const leftSelect = ref({}); // 左侧选中的数
const refreshKey = ref(0); // 假刷新
const editDataId = ref(null) //编辑时传的id
const modifyPriceFlag = ref(false) //其他类型编辑
let formItems = [...EDIT_NATIONAL_MATERIAL_FORM] //动态表单项目
let publicData = ref({}) //编辑名称详情
const deleteClassModal = ref(false)//删除提示框
const deleteType = ref(null) // 删除类型

const currentData = ref()


const page = ref({
    pageNo: 1,
    pageSize: 10,
    total: 0,
});
const getChooseSelectKey = (val) => {
    tableData.value = []
    leftSelect.value = { ...val.e };
    console.log('获取选中的值', val);
    isShowDetail.value = false;
    if (val.isRefresh) {
        getTableData(budgetSearchRef.value.searchKey);
    }

};
// 获取左侧树的数据
const getTreeData = async () => {
    try {
        let quotaCatalogId = 9999; // 9999为了后端去查最新的单价数据
        const res = await getBasicUnitPriceTree(quotaCatalogId);
        if (res.code == 200 && res.data?.length > 0) {
            // 过滤材料单价数据
            dataSource.value = res.data.filter(item => item.itemTypeCode === 'P0002');
        } else {
            dataSource.value = [];
        }
    } catch (error) {
        console.log('获取左侧树报错了', error);
    }
};
const handleSearch = (val) => {
    page.value.pageNo = 1;
    getTableData(val);
};
// 重置
const resetSearch = (val) => {
    handleSearch(val);
};
// 获取页面分页
const changePage = (val) => {
    page.value.pageNo = val.page;
    page.value.pageSize = val.pageSize;
    getTableData(budgetSearchRef.value.searchKey);
};
// 获取表格数据
const getTableData = (val) => {
    const selectedNode = leftSelect.value?.node || leftSelect.value;
    // 年份季度选项加载完成时会先初始化筛选值，此时尚未选择左侧分类，不请求无效列表
    if (!selectedNode?.id) {
        tableData.value = [];
        return;
    }
    loading.value = true;
    getNationalMaterialPriceList({
        itemTypeCode: selectedNode.itemTypeCode,
        quotaCatalogId: 9999, // 9999为了后端去查最新的单价数据
        id: selectedNode.id,
        unitPriceCode: val.code,
        unitPriceName: val.name,
        platformType:3,
        provinceCode: val.provinceCode,
        quarter: val.quarter,
        year: val.year,
    })
        .then((res) => {
            if (res.code == 200) {
                tableData.value = res.data || [];
            } else {
                tableData.value = [];
            }
        })
        .finally(() => {
            loading.value = false;
        });
};

//查看详情
const getRowData = (row) => {
    isShowDetail.value = true;
    chooseData.value.parentData = row;
    refreshKey.value++;
};
const importFileFlg = ref(false);
const goPath = () => {
    importFileFlg.value = true;
};
// 上传文件报错
const problemList = ref([]);
// 上传文件
const updateFiles = async (val) => {
    let data = val;
    try {
        data.append('quotaCatalogId', route.query.id);
        let res = await importBasePrice(data);
        if (res.code == 200) {
            const failureNames = Object.keys(res.data.failureNames);
            let flag =
                failureNames.length === 0 && res.data.failureNames.constructor === Object;
            if (flag) {
                getTreeData();
                tableData.value = [];
                problemList.value = [];
                message.success('操作成功！');
                importFileFlg.value = false;
            } else {
                problemList.value = res.data.failureNames;
                console.log('提交失败', problemList.value);
            }
        }
    } catch (error) { }
};

// 下载文件
const downTempalte = () => {
    // Todo需要更改
    let url = TEMPLATE_LINK.wind['price'];
    url && window.open(url);
};
// 编辑
const editBtn = async (val) => {
    currentData.value = val;
    editDataId.value = { ...val};
    // await getDetailData(val.id)
    modifyPriceFlag.value = true
}
// 编辑时获取详情
const getDetailData = async (val) => {
    try {
        let res = await getUpdateDetail(val)
        if (res.code == 200) {
            editDataId.value = { ...res.data }
            editDataId.value.code = res.data.unitPriceCode
        }
    } catch (err) {

    }
}
// 获取编辑单价内容 
const getModifyPriceData = (val) => {
    console.log('获取详情', val);
    // return
    submitModifyPriceData(val)
}
// 提交编辑单价内容
const submitModifyPriceData = async (val) => {
    let { categoryId, id, model, unit, unitPrice, unitPriceCode, unitPriceName } = { ...val }
    let data = {
        buplist: [
            {
                categoryId, id, model, unit, unitPrice, unitPriceCode, unitPriceName
            }
        ],
        isMachinery: 2,
        platformType:3
    }
    try {
        let res = await updateUnitPrice(data)
        if (res.code == 200) {
            message.success('编辑数据成功')
            getTableData(budgetSearchRef.value.searchKey);
        }
    } catch (err) {

    }
}
// 删除
const deleteBtn = (val) => {
    deleteClassModal.value = true;
    deleteType.value = 'price'
    publicData.value = { ...val }
}
//确定删除--取消
const handleChangeClose = (val) => {
    if (val) {
        //  删除基础类
        submitDeleteUnitPrice()
        deleteClassModal.value = !deleteClassModal.value
    } else {
        deleteClassModal.value = !deleteClassModal.value
    }
};
// 提交删除基本单价
const submitDeleteUnitPrice = async () => {
    try {
        let res = await deleteUnitPrice(publicData.value.id)
        if (res.code == 200) {
            message.success('删除分类成功')
            getTableData(budgetSearchRef.value.searchKey);
        }
    } catch (err) {

    }
}
onBeforeMount(async () => { });
onMounted(async () => {
    await getTreeData();
});
</script>
<style scoped lang="scss">
@import '@/views/guizhi/components/css/admin-common.scss';

.price-root {
    width: 100%;
    /* 此页面位于 windQuota/index.vue 的普通内容容器中，父级没有固定高度，
       不能依赖 height: 100%，需要按可视区域明确提供页面高度 */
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
    padding: 0;
}
.pric-list {
    flex: 1 1 0;
    height: 100%;
    min-height: 0;
    width: 100%;
    display: flex;
    position: relative;
    padding: 14px;
    box-sizing: border-box;
    overflow: hidden;

    .price-tree {
        flex: 0 0 auto;
        min-width: 300px;
        height: 100%;
        overflow: auto;
        :deep(.tree-menu) {
            height: 100%;
        }
        :deep(.tree-list-self) {
            height: 100% !important;
        }
    }

    .right-content {
        min-width: 0;
        min-height: 0;
        flex: 1;
        display: flex;
        flex-direction: column;
        padding: 14px;
        overflow: hidden;
        margin-left: 14px;
        border: 1px solid #e1e7ef;
        border-radius: 6px;
        background: rgba(255, 255, 255, 0.96);
    }

    .user-table {
        flex: 1;
        min-height: 0;
        margin: 0;
        display: flex;
        flex-direction: column;
        :deep(.table-list .ant-table-wrapper),
        :deep(.ant-table-wrapper) {
            border: 1px solid #e1e7ef;
            border-radius: 6px;
            overflow: hidden;
            background: rgba(255, 255, 255, 0.96);
        }
        :deep(.ant-table) {
            color: #304153;
            font-size: 14px;
        }
        :deep(.ant-table-thead > tr > th) {
            height: 40px;
            padding: 0 14px;
            color: #637285;
            font-size: 14px;
            font-weight: 600;
            background: #f2f5f9;
            border-bottom: 1px solid #e0e7ef;
        }
        :deep(.ant-table-tbody > tr > td) {
            height: 40px;
            padding: 0 14px;
            color: #304153;
        }
    }

    .context-menu {
        border: 1px solid #e8e8e8;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
        border-radius: 4px;
    }
    .context-menu :deep(*) { user-select: none; }
}
</style>
