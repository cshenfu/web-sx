<template>
    <div class="price-management-root">
      <div class="admin-page-bg">
        <div class="bg-glow bg-glow-top-left"></div>
        <div class="bg-glow bg-glow-bottom-right"></div>
        <div class="bg-glow bg-glow-top-right"></div>
        <div class="admin-page-header">
          <span class="page-title">定额库</span>
        </div>
        <div class="admin-main-card">
    <div class="pric-list">
        <div class="user-tabs">
            <div class="add-btn" @click="goPath"><iconpark-icon name="xinzeng" size="12"
                    class="add-icon"></iconpark-icon>导入数据</div>
        </div>
        <div class="tree-right-wrap">
        <tree-list :dataSource="dataSource" ref="treeListRef" @getChooseSelectKey="getChooseSelectKey"
            :customFieldNames="fieldNames">
            <template #contextMenu="{ dataRef }">
                <a-menu class="context-menu" :style="contextMenuStyle" :selectedKeys="[]">
                    <template v-if="dataRef.level === 1">
                        <a-menu-item key="addChild" @click="handleMenuClick('addChild', dataRef)">
                            添加子类
                        </a-menu-item>
                    </template>
                    <template v-else>
                        <a-menu-item v-if="dataRef.level !== 1" key="edit" @click="handleMenuClick('edit', dataRef)">
                            编辑名称
                        </a-menu-item>
                        <a-menu-item key="addChild" @click="handleMenuClick('addChild', dataRef)">
                            添加子类
                        </a-menu-item>
                        <a-menu-item v-if="!dataRef.children || dataRef.children.length === 0" key="addQuota"
                            @click="handleMenuClick('addQuota', dataRef)">
                            添加定额
                        </a-menu-item>
                        <a-menu-item v-if="dataRef.level !== 1" key="delete"
                            @click="handleMenuClick('delete', dataRef)">
                            删除
                        </a-menu-item>
                    </template>
                </a-menu>
            </template>
        </tree-list>
        <div class="right-content">
            <budget-list-search-bar ref="budgetSearchRef" @handleSearch="handleSearch" @resetSearch="resetSearch">
            </budget-list-search-bar>
            <table-list class="user-table" :loading="loading" :tableData="tableData" :tableColumn="QUOTA_DETAIL_CLOUMN"
                :page="page" @changePage="changePage" :height="630">
                <template #operation="{ record }">
                    <div class="operation-btn">
                        <span class="operation-btn-item" @click.stop="check(record)">查看</span>
                        <span class="operation-btn-item" @click.stop="editBtn(record)">编辑</span>
                        <span class="operation-btn-item" @click.stop="deleteBtn(record)">删除</span>
                    </div>
                </template>
            </table-list>
            <check-base-info :key="refreshKey" baseType="quota"
                :initialTab="chooseData.parentData.isExistFlag ? 'list' : 'basic'" :tableData="basicPriceData"
                @tab-change="handleDetailTabChange" :showListTab="chooseData.parentData.isExistFlag == 0 ? false : true"
                :quotaData="chooseData.detail" :tableColumn="QUOTA_LIST_HEADER" v-if="isShowDetail"
                :settingTableColumn="SETTINGS_TABLE_COLUMN" :settingTableData="settingTableData"
                :descriptionItems="QUOTA_BASE_INFO">
            </check-base-info>
        </div>
        </div>
        <!-- 导入数据 -->
        <import-file-modal :componentType="'detailList'" v-model:problemList="problemList"
            v-model:importFileFlg="importFileFlg" v-if="importFileFlg" @downPath="downTempalte"
            @updateFiles="updateFiles">
        </import-file-modal>
        <!-- 新增-编辑定额 -->
        <add-quota-modal :editDataId="editDataId" v-if="addQuotaFlag" v-model:addQuotaFlag="addQuotaFlag"
            @getAddQuotaData="getAddQuotaData"></add-quota-modal>
        <!-- 编辑名称--添加子类 -->
        <modify-public v-if="modifyPublicFlag" v-model:modifyPublicFlag="modifyPublicFlag" :formItems="formItemsPublic"
            :initialValues="publicData" :title="publicTitle" @getModifyPublicData="getModifyPublicData"></modify-public>
        <!-- 删除 -->
        <tips-modal v-if="deleteClassModal" :width="'490px'" title="删除提示" :tipType="'danger'" class="tip-content-modal"
            :okText="'确定删除'" :openTipsModal.sync="deleteClassModal" @handleChangeFileModal="handleChangeClose">
            <template #contentBody>
                <template v-if="deleteType == 'classChildren'">
                    <p class="modalTip">确定删除该类别么，若有子类也会同步删除</p>
                    <span class="modalTip">同时删除该类相关联的所有定额数据</span>
                </template>
                <template v-if="deleteType == 'price'">
                    <span class="modalTip">确定删除该定额么？</span>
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
    reactive,
    toRefs,
    onBeforeMount,
    onMounted,

} from 'vue';
import { useRoute, useRouter } from 'vue-router';
import TreeList from '../components/TreeList.vue';
import TableList from '@/components/tableList2/TableList.vue';
import {
    QUOTA_DETAIL_CLOUMN,
    QUOTA_BASE_INFO,
    QUOTA_LIST_HEADER,
    TEMPLATE_LINK,
    buildNodeMap,
    getParentHierarchyOptimized,
    EDIT_NAME_FORM,
    ADD_CHILDREN_FORM,
    SETTINGS_TABLE_COLUMN
} from '../budget';
import BudgetListSearchBar from '../components/BudgetListSearchBar.vue';
import ImportFileModal from '../components/ImportFileModal.vue';
import CheckBaseInfo from '../components/CheckBaseInfo.vue';
import {
    getQuotaCategoryTree,
    getQuotaList,
    getQuotaDetail,
    getQuotaPriceByCode,
    importQuota,
    createQuotaCategory,
    editQuotaCategory,
    deleteQuotaCategory,
    deleteQuota,
    createQuota,
    getQuotaInfo,
    updateQuota,
    getQuotaCoefficient,
} from '@/api/modules/sourceData/budgetManagement';
import ModifyPublic from '../components/ModifyPublic.vue';
import TipsModal from '@/components/tipsDialog/TipsModal.vue';
import AddQuotaModal from '../components/AddQuotaModal.vue';
import { message, Upload } from 'ant-design-vue';
const route = useRoute();
const router = useRouter();
const fieldNames = {
    children: 'children',
    title: 'categoryName',
    key: 'id',
};
const dataSource = ref([]);
//   展示文件
const isShowDetail = ref(false);
const treeListRef = ref(null);
const loading = ref(false);
const tableData = ref([]);
const budgetSearchRef = ref(null);
const chooseData = ref({}); // 选中的数据
const basicPriceData = ref([]); //订单信息数据
const settingTableData = ref([]); //系数设置
const leftSelect = ref({}); // 左侧选中的数
const refreshKey = ref(0); // 假刷新
const addQuotaFlag = ref(false) //新增-编辑定额弹窗
let selectPricetName = ref(null); // 选中分类名称
const modifyPublicFlag = ref(false) //编辑名称-新增子类
let editDataId = ref(null) // 编辑名称-新增子类-选中数据
let formItemsPublic = [] //编辑名称-新增子类-动态表单项目
let modifyPublicType = ref('') //编辑名称详情
let publicData = ref({}) //左侧选中节点
const publicTitle = ref('新增数据')
const deleteClassModal = ref(false)//删除提示框
const deleteSelectData = ref({}) // 选择需要删除的数据
const deleteType = ref(null) // 删除类型
const page = ref({
    pageNo: 1,
    pageSize: 10,
    total: 0,
});
// 右键菜单相关
const contextMenuStyle = ref({
    left: '0px',
    top: '0px',
});
// 处理菜单点击
const handleMenuClick = (key, dataRef) => {
    const data = [...dataSource.value];
    publicData.value = { ...dataRef }
    let nodeMap = buildNodeMap(data); // 构建映射
    let result = getParentHierarchyOptimized(nodeMap, dataRef.id);
    if (key === 'addChild' || key === 'addPrice') {
        selectPricetName.value = result.reduce((acc, current, index) => {
            const name = current.unitPriceCategoryName || '';
            if (index === 0) {
                return name;
            }
            return `${acc}/${name}`;
        }, '');
    }
    switch (key) {
        case 'edit':
            publicTitle.value = '编辑名称'
            modifyPublicType.value = 'modifyName'
            modifyPublicFlag.value = true
            formItemsPublic = [...EDIT_NAME_FORM]
            break;
        case 'addChild':
            publicTitle.value = '添加子类'
            modifyPublicType.value = 'addChildren'
            modifyPublicFlag.value = true
            formItemsPublic = [...ADD_CHILDREN_FORM]
            break;
        case 'addQuota':
            editDataId.value = null
            addQuotaFlag.value = true
            break;
        case 'delete':
            deleteType.value = 'classChildren'
            deleteClassModal.value = true;
            deleteSelectData.value = { ...dataRef }
            break;
    }
};
const getChooseSelectKey = (val) => {
    leftSelect.value = { ...val.e };
    isShowDetail.value = false;
    if (val.isRefresh) {
        getTableData(budgetSearchRef.value.searchKey);
    }
};
// 获取左侧树的数据
const getTreeData = async () => {
    try {
        let quotaCatalogId = route.query.id;
        const res = await getQuotaCategoryTree(quotaCatalogId);
        if (res.code == 200 && res.data?.length > 0) {
            dataSource.value = res.data;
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
    loading.value = true;
    getQuotaList({
        quotaCatalogId: Number(route.query.id),
        itemTypeCode: leftSelect.value?.node ? leftSelect.value.node.itemTypeCode : leftSelect.value.itemTypeCode,
        quotaCode: val.code,
        quotaName: val.name,
        platformType:3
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
const check = (row) => {
    console.log(row)
    isShowDetail.value = true;
    refreshKey.value++;
    chooseData.value.parentData = row;
    let flag = row.isExistFlag == 1 ? 'list' : 'basic';
    handleDetailTabChange(flag);
};
// 清单、基本信息tab切换
const handleDetailTabChange = async (val) => {
    let quotaCatalogId = route.query.id;
    let quotaCode = chooseData.value.parentData.quotaCode;
    switch (val) {
        case 'list':
            await getBasicQuotafoByCodeData(quotaCatalogId, quotaCode);
            break;
        case 'basic':
            await getBasicUnitQuotaDetailData(quotaCatalogId, quotaCode);
            break;
        case 'setting':
            console.log('基本设置',);
            await getBasicQuotaCoefficient(quotaCatalogId, quotaCode)
            break;
    }
};
// 获取基本信息
const getBasicUnitQuotaDetailData = async (quotaCatalogId, quotaCode) => {
    try {
        let res = await getQuotaDetail(quotaCatalogId, quotaCode);
        if (res.code == 200 && res.data) {
            chooseData.value.detail = { ...res.data };
            chooseData.value.detail.parentCodeSelf = chooseData.value.parentData.quotaCode
            chooseData.value.detail.parentNameSelf = chooseData.value.parentData.quotaName
        } else {
        }
    } catch (error) { }
};
// 获取清单信息
const getBasicQuotafoByCodeData = async (quotaCatalogId, quotaCode) => {
    if (!chooseData.value?.detail) {
        chooseData.value.detail = {}
    }
    try {
        let res = await getQuotaPriceByCode(quotaCatalogId, quotaCode);
        if (res.code == 200 && res.data) {
            basicPriceData.value = res.data;
            chooseData.value.detail.parentCodeSelf = chooseData.value.parentData.quotaCode
            chooseData.value.detail.parentNameSelf = chooseData.value.parentData.quotaName
        } else {
            basicPriceData.value = [];
        }
    } catch (error) { }
};
// 获取定额系数
const getBasicQuotaCoefficient = async (quotaCatalogId, quotaCode=1) => {
    try {
        let res = await getQuotaCoefficient(quotaCatalogId, quotaCode);
        if (res.code == 200 && res.data) {
            settingTableData.value = res.data
        } else {
            basicPriceData.value = [];
        }
    } catch (error) { }
}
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
        let res = await importQuota(data);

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
            }
        }
    } catch (error) { }
};
const downTempalte = () => {
    let url = TEMPLATE_LINK.wind['quota'];
    url && window.open(url);
};
// 编辑
const editBtn = async (val) => {
    await getDetailData(val.id)
    addQuotaFlag.value = true
}
// 编辑时获取详情
const getDetailData = async (val) => {
    try {
        let res = await getQuotaInfo(val)
        if (res.code == 200) {
            editDataId.value = { ...res.data }
        }
    } catch (err) {

    }
}
// 获取所有新增-编辑参数
const getAddQuotaData = (val) => {
    if (editDataId.value) {
        submitEditQuotaData(val)
    } else {
        submitAddQuotaData(val)
    }


}
// 提交新增参数
const submitAddQuotaData = async (val) => {
    let { quotaName, quotaCode, quantity, unit, scopeMethod, workContent, remarks } = { ...val.basic }
    let isSetFactor = val.coefficient.isSetFactor
    let checkQuotaFactorReqList = [...val.coefficient.quotaFactorReqList]
    let quotaPriceReqList = []
    let mergeData = [...val.list.labor, ...val.list.equipment, ...val.list.mechanical]
    let quotaFactorReqList = checkQuotaFactorReqList.map((m) => {
        return {
            ...m,
            quotaCatalogId: publicData.value.quotaCatalogId,
            quotaCode: quotaCode,
        }
    })
    quotaPriceReqList = mergeData.map(item => {
        return {
            quantity: item.quantity,
            quotaCode: quotaCode,
            unitPriceCode: item.unitPriceCode,
            unitPriceFirstCategory: item.unitPriceFirstCategory
        }
    })

    let data = {
        categoryId: publicData.value.id,
        quotaCatalogId: publicData.value.quotaCatalogId,
        quotaName, quotaCode, quantity, unit, scopeMethod, workContent, remarks,
        quotaFactorReqList: isSetFactor ? quotaFactorReqList : [],
        quotaPriceReqList,
        isSetFactor,
    }

    try {
        let res = await createQuota(data)
        if (res.code == 200) {
            message.success('新增定额成功')
            addQuotaFlag.value = false;
            getTableData(budgetSearchRef.value.searchKey);
        }

    } catch (err) {

    }
}
// 提交编辑参数
const submitEditQuotaData = async (val) => {
    let { quotaName, quotaCode, quantity, unit, scopeMethod, workContent, remarks, id,categoryId,quotaCatalogId } = { ...val.basic }
    let isSetFactor = val.coefficient.isSetFactor
    let checkQuotaFactorReqList = [...val.coefficient.quotaFactorReqList]
    let quotaPriceReqList = []
    let mergeData = [...val.list.labor, ...val.list.equipment, ...val.list.mechanical]
    let quotaFactorReqList = checkQuotaFactorReqList.map((m) => {
        return {
            ...m,
            quotaCatalogId: quotaCatalogId,
            quotaCode: quotaCode,
        }
    })
    quotaPriceReqList = mergeData.map(item => {
        return {
            id: item.id,
            quantity: item.quantity,
            quotaCode: quotaCode,
            unitPriceCode: item.unitPriceCode,
            unitPriceFirstCategory: item.unitPriceFirstCategory
        }
    })

    let data = {
        id,
        categoryId: categoryId,
        quotaCatalogId: quotaCatalogId,
        quotaName, quotaCode, quantity, unit, scopeMethod, workContent, remarks,
        quotaFactorReqList: isSetFactor ? quotaFactorReqList : [],
        quotaPriceReqList,
        isSetFactor,
        platformType:3
    }
    try {
        let res = await updateQuota(data)
        if (res.code == 200) {
            message.success('编辑定额成功')
            addQuotaFlag.value = false;
            getTableData(budgetSearchRef.value.searchKey);
        }

    } catch (err) {

    }
}
// 删除
const deleteBtn = (val) => {
    deleteClassModal.value = true;
    deleteType.value = 'price'
    deleteSelectData.value = { ...val }
}
//确定删除--取消
const handleChangeClose = (val) => {
    if (val) {
        if (deleteType.value == 'classChildren') {
            submitDeleteData()
        } else {
            submitDeleteUnitPrice()
        }
        deleteClassModal.value = !deleteClassModal.value
    } else {
        deleteClassModal.value = !deleteClassModal.value
    }
};
// 提交删除分类
const submitDeleteData = async () => {
    try {
        let res = await deleteQuotaCategory(publicData.value.id)
        if (res.code == 200) {
            message.success('删除分类成功')
            await getTreeData();
            getTableData(budgetSearchRef.value.searchKey);
        }
    } catch (err) {

    }
}
// 提交删除基本单价
const submitDeleteUnitPrice = async () => {
    try {
        let res = await deleteQuota(deleteSelectData.value.id)
        if (res.code == 200) {
            message.success('删除定额成功')
            getTableData(budgetSearchRef.value.searchKey);
        }
    } catch (err) {

    }
}
// 获取公共修改内容
const getModifyPublicData = (val) => {
    if (modifyPublicType.value == 'modifyName') {
        submitModifyPublicData(val)
    } else {
        submitCreateCategory(val)
    }
}
// 提交编辑分类名称
const submitModifyPublicData = async (val) => {
    let data = {
        id: publicData.value.id,
        categoryName: val.title,
    }
    try {
        let res = await editQuotaCategory(data)
        if (res.code == 200) {
            message.success('编辑分类名称成功')
            await getTreeData();
        }
    } catch (err) {

    }
}
// 提交新增子类
const submitCreateCategory = async (val) => {
    let data = {
        categoryName: val.className,
        id: publicData.value.id,
        itemTypeCode: publicData.value.itemTypeCode,
        level: publicData.value.level,
        parentId: publicData.value.id,
        quotaCatalogId: Number(route.query.id),
    }
    try {
        let res = await createQuotaCategory(data)
        if (res.code == 200) {
            message.success('新增分类成功')
            await getTreeData();
        }
    } catch (err) {

    }
}
onBeforeMount(async () => {
    await getTreeData();
});
onMounted(() => { });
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
  padding: 0;
}

.pric-list {
  flex: 1 1 0;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 0;
  position: relative;
  padding: 14px;
  box-sizing: border-box;
  overflow: hidden;

  .user-tabs {
    display: flex;
    flex: 0 0 auto;
    gap: 10px;
    align-items: center;
    justify-content: flex-end;
    padding: 0 0 12px;
    border-bottom: 1px solid #e8edf3;

    .add-btn {
      height: 32px;
      padding: 0 14px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: 1px solid #036b64;
      border-radius: 6px;
      color: #036b64;
      font-size: 14px;
      cursor: pointer;
    }
  }

  .tree-right-wrap {
    display: flex;
    flex: 1 1 0;
    min-height: 0;
    width: 100%;
    padding-top: 12px;
    overflow: hidden;
  }

  .right-content {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    background: rgba(255, 255, 255, 0.96);
    border: 1px solid #e1e7ef;
    border-radius: 6px;
    padding: 14px;
    overflow: hidden;
    margin-left: 14px;

    .user-table {
      flex: 1 1 0;
      min-height: 0;
    }
  }

  .context-menu {
    border: 1px solid #e8e8e8;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
    border-radius: 4px;
  }

  .context-menu :deep(*) {
    user-select: none;
  }
}

:deep(.search-content) {
  flex: none !important;
}
</style>