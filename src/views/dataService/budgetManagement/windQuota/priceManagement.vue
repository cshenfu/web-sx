<template>
    <div class="price-management-root">
      <div class="admin-page-bg">
        <div class="bg-glow bg-glow-top-left"></div>
        <div class="bg-glow bg-glow-bottom-right"></div>
        <div class="bg-glow bg-glow-top-right"></div>
        <div class="admin-page-header">
          <span class="page-title">价格库管理</span>
        </div>
        <div class="admin-main-card">
    <div class="pric-list">
      <!-- 顶部按钮栏 单独一行 -->
      <div class="user-tabs">
        <a-button type="primary" ghost @click="goMaterialLib">全国材料库</a-button>
        <a-button type="primary" ghost @click="goQuotaLib">定额库</a-button>
        <a-button type="primary" ghost @click="goFeeStandard">取费标准</a-button>
        <a-button type="primary" @click="goPath">
          <template #icon>
            <iconpark-icon name="xinzeng" size="12"></iconpark-icon>
          </template>
          更新价格
        </a-button>
      </div>
  
      <!-- 下方左侧树 + 右侧内容 横向并排 -->
      <div class="tree-right-wrap">
        <tree-list
          :dataSource="dataSource"
          ref="treeListRef"
          :customFieldNames="fieldNames"
          @getChooseSelectKey="getChooseSelectKey"
        >
          <!-- 自定义右键菜单 -->
          <template #contextMenu="{ dataRef }">
            <a-menu
              class="context-menu"
              :style="contextMenuStyle"
              :selectedKeys="[]"
            >
              <a-menu-item
                key="edit"
                v-if="dataRef.level !== 1"
                @click="handleMenuClick('edit', dataRef)"
              >
                编辑名称
              </a-menu-item>
              <a-menu-item
                key="addChild"
                @click="handleMenuClick('addChild', dataRef)"
              >
                添加子类
              </a-menu-item>
              <a-menu-item
                v-if="!dataRef.children || dataRef.children.length === 0"
                key="addPrice"
                @click="handleMenuClick('addPrice', dataRef)"
              >
                添加单价
              </a-menu-item>
              <a-menu-item
                v-if="dataRef.level !== 1"
                key="delete"
                @click="handleMenuClick('delete', dataRef)"
              >
                删除
              </a-menu-item>
            </a-menu>
          </template>
        </tree-list>
  
        <div class="right-content">
          <budget-list-search-bar
            ref="budgetSearchRef"
            @handleSearch="handleSearch"
            @resetSearch="resetSearch"
          ></budget-list-search-bar>
          <table-list
            class="user-table"
            :loading="loading"
            :tableData="tableData"
            :tableColumn="computedCloumn"
            :isShowPage="false"
            @changePage="changePage"
            @getRowData="getRowData"
            :height="630"
          >
            <template #operationBtn="{ record }">
              <div class="operation-btn">
                <span
                  class="operation-btn-item"
                  @click.stop="editBtn(record)"
                  >编辑</span
                >
                <span
                  class="operation-btn-item"
                  @click.stop="deleteBtn(record)"
                  >删除</span
                >
              </div>
            </template>
          </table-list>
          <check-base-info
            baseType="price"
            :key="refreshKey"
            :initialTab="chooseData.parentData.isExistFlag ? 'list' : 'basic'"
            :tableData="basicPriceData"
            @tab-change="handleDetailTabChange"
            :showListTab="chooseData.parentData.isExistFlag == 0 ? false : true"
            :quotaData="chooseData.detail"
            :tableColumn="INV_LISTHEADER"
            v-if="isShowDetail"
            :descriptionItems="PRICE_BASE_INFO"
          >
          </check-base-info>
        </div>
      </div>
  
      <!-- 导入数据 -->
      <import-file-modal
        :componentType="'priceManage'"
        v-model:problemList="problemList"
        v-model:importFileFlg="importFileFlg"
        v-if="importFileFlg"
        @downPath="downTempalte"
        @updateFiles="updateFiles"
      ></import-file-modal>
      <!-- 新增单价 -->
      <add-price-modal
        v-if="addPriceFlg"
        v-model:addPriceFlg="addPriceFlg"
        :selectPricetName="selectPricetName"
        :columns="addTableColumn"
        :noRequiredArr="['unitPriceCode']"
        @getAddPriceData="getAddPriceData"
      ></add-price-modal>
      <!--编辑单价  -->
      <modify-price-modal
        v-if="modifyPriceFlag"
        v-model:modifyPriceFlag="modifyPriceFlag"
        :formItems="formItems"
        :initialValues="editDataId"
        @getModifyPriceData="getModifyPriceData"
      ></modify-price-modal>
      <!-- 新增机械单价--编辑机械单价 -->
      <add-mechanical-unit-price
        v-if="addMechanicalUnitPriceFlg"
        :selectPricetName="selectPricetName"
        v-model:addMechanicalUnitPriceFlg="addMechanicalUnitPriceFlg"
        :editDataId="editDataId"
        @getAddMechanicalData="getAddMechanicalData"
      ></add-mechanical-unit-price>
      <!-- 编辑名称--添加子类 -->
      <modify-public
        v-if="modifyPublicFlag"
        v-model:modifyPublicFlag="modifyPublicFlag"
        :formItems="formItemsPublic"
        :initialValues="publicData"
        :title="publicTitle"
        @getModifyPublicData="getModifyPublicData"
      ></modify-public>
      <!-- 删除 -->
      <tips-modal
        v-if="deleteClassModal"
        :width="'490px'"
        title="删除提示"
        :tipType="'danger'"
        class="tip-content-modal"
        :okText="'确定删除'"
        v-model:openTipsModal="deleteClassModal"
        @handleChangeFileModal="handleChangeClose"
      >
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
  import { ref, onBeforeMount, onMounted, computed } from 'vue';
  import { useRoute, useRouter } from 'vue-router';
  import TreeList from '../components/TreeList.vue';
  import TableList from '@/components/tableList2/TableList.vue';
  import {
    PERSON_PRICE_TABLE_HEADER,
    GENERAL_TABLE_HEADER,
    OTHER_SOURCE_HEADER,
    MECHANICAL_PRICE_HEADER,
    COMMON_PRICE_HEADER,
    PRICE_BASE_INFO,
    TEMPLATE_LINK,
    INV_LISTHEADER,
    buildNodeMap,
    getParentHierarchyOptimized,
    LABOR_UNIT_PRICE,
    MATERIALS_UNIT_PRICE,
    OPERATION_HEADER,
    EDIT_LABOR_UNIT_PRICE,
    EDIT_MATERIAL_UNIT_PRICE,
    EDIT_NAME_FORM,
    ADD_CHILDREN_FORM,
  } from '../budget';
  import BudgetListSearchBar from '../components/BudgetListSearchBar.vue';
  import ImportFileModal from '../components/ImportFileModal.vue';
  import CheckBaseInfo from '../components/CheckBaseInfo.vue';
  import { message, Upload } from 'ant-design-vue';
  import {
    getBasicUnitPriceTree,
    getBasePriceList,
    getBasicUnitPriceDetail,
    importBasePrice,
    getBasicPriceInfoByCode,
    editBasicPriceCategory,
    createPriceCategory,
    deletePriceCategory,
    createUnitPrice,
    updateUnitPrice,
    getUpdateDetail,
    deleteUnitPrice,
  } from '@/api/modules/sourceData/budgetManagement';
  import AddPriceModal from '../components/AddPriceModal.vue';
  import AddMechanicalUnitPrice from '../components/AddMechanicalUnitPrice.vue';
  import ModifyPriceModal from '../components/ModifyPriceModal.vue';
  import ModifyPublic from '../components/ModifyPublic.vue';
  import TipsModal from '@/components/tipsDialog/TipsModal.vue';
  const route = useRoute();
  const router = useRouter();
  const dataSource = ref([]);
  const fieldNames = ref({
    children: 'children',
    title: 'unitPriceCategoryName',
    key: 'id',
  });
  //   展示文件
  const isShowDetail = ref(false);
  const treeListRef = ref(null);
  const loading = ref(false);
  const tableData = ref([]); // 右侧表格数据
  const budgetSearchRef = ref(null);
  const chooseData = ref({}); // 选中的数据
  const basicPriceData = ref([]); //订单信息数据
  const leftSelect = ref({}); // 左侧选中的数
  const cloumnFlag = ref(''); // 右侧表格计算标志
  const refreshKey = ref(0); // 假刷新
  const addPriceFlg = ref(false); // 新增单价
  let selectPricetName = ref(null); // 选中分类名称
  let addTableColumn = []; // 新增单价表格列
  const addMechanicalUnitPriceFlg = ref(false); // 新增机械单价弹窗--编辑使用同一个
  const editDataId = ref(null); //编辑时传的id
  const modifyPriceFlag = ref(false); //其他类型编辑
  let formItems = []; //动态表单项目
  const modifyPublicFlag = ref(false); //编辑名称-新增子类
  let formItemsPublic = []; //编辑名称-新增子类-动态表单项目
  let publicData = ref({}); //编辑名称详情
  let modifyPublicType = ref(''); //编辑名称详情
  const publicTitle = ref('新增数据');
  const deleteClassModal = ref(false); //删除提示框
  const deleteType = ref(null); // 删除类型
  
  const columnTableColumn = {
    P0001: {
      table: LABOR_UNIT_PRICE,
      form: [...EDIT_LABOR_UNIT_PRICE],
    },
    P0002: {
      table: MATERIALS_UNIT_PRICE,
      form: [...EDIT_MATERIAL_UNIT_PRICE],
    },
    P0004: {
      table: MATERIALS_UNIT_PRICE,
      form: [...EDIT_MATERIAL_UNIT_PRICE],
    },
    P0003: {
      table: MATERIALS_UNIT_PRICE,
      form: [...EDIT_MATERIAL_UNIT_PRICE],
    },
  };
  // 右键菜单相关
  const contextMenuStyle = ref({
    left: '0px',
    top: '0px',
  });
  // 导航菜单
  const openChange = (e) => {
    console.log('我就是你看看', e);
  };
  
  // ============ 新增三个按钮点击事件，自行补充跳转逻辑 ============
  const goMaterialLib = () => {
    router.push({
        path: '/yanping/costEstimate/materialLibrary',
        query: { id: 1 }
    })
  };
  const goQuotaLib = () => {
    router.push({
        path: '/yanping/costEstimate/quotaLibrary',
        query: { id: 1 }
    })
  };
  const goFeeStandard = () => {
    router.push({
        path: '/yanping/costEstimate/feeStandard',
        query: { id: 1 }
    })
  };
  
  // 处理菜单点击
  const handleMenuClick = (key, dataRef) => {
    const data = [...dataSource.value];
    publicData.value = { ...dataRef };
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
        publicTitle.value = '编辑名称';
        modifyPublicType.value = 'modifyName';
        modifyPublicFlag.value = true;
        formItemsPublic = [...EDIT_NAME_FORM];
        break;
      case 'addChild':
        publicTitle.value = '添加子类';
        modifyPublicType.value = 'addChildren';
        modifyPublicFlag.value = true;
        formItemsPublic = [...ADD_CHILDREN_FORM];
        break;
      case 'addPrice':
        if (result && result.length > 0 && result[0].itemTypeCode !== 'P0005') {
          addTableColumn = result && result.length > 0 && columnTableColumn[result[0].itemTypeCode]['table'];
          addPriceFlg.value = true;
        } else {
          editDataId.value = null;
          addMechanicalUnitPriceFlg.value = true;
        }
        break;
      case 'delete':
        deleteType.value = 'classChildren';
        deleteClassModal.value = true;
  
        break;
    }
  };
  // 表头模块配置
  const HEADER_MODULES = {
    base: GENERAL_TABLE_HEADER,
    person: PERSON_PRICE_TABLE_HEADER,
    mechanical: MECHANICAL_PRICE_HEADER,
    model: COMMON_PRICE_HEADER,
    other: OTHER_SOURCE_HEADER,
    operation: OPERATION_HEADER,
  };
  // 表头组合策略配置
  const HEADER_STRATEGIES = {
    P0001: {
      modules: ['base', 'person', 'operation'],
    },
    P0005: {
      modules: ['base', 'other', 'operation'],
      insertions: [
        { module: 'model', position: 2 },
        { module: 'mechanical', position: 3 },
      ],
    },
    default: {
      modules: ['base', 'other', 'operation'],
      insertions: [{ module: 'model', position: 2 }],
    },
  };
  // 计算表头
  const computedCloumn = computed(() => {
    const selectedKey = cloumnFlag.value;
    const strategy = HEADER_STRATEGIES[selectedKey] || HEADER_STRATEGIES.default;
  
    // 组合基础模块
    let headers = strategy.modules.flatMap((moduleKey) => HEADER_MODULES[moduleKey] || []);
  
    // 处理插入项
    if (strategy.insertions) {
      strategy.insertions.forEach(({ module, position }) => {
        const insertHeaders = HEADER_MODULES[module];
        if (insertHeaders) {
          headers.splice(Math.min(position, headers.length), 0, ...insertHeaders);
        }
      });
    }
    return headers;
  });
  
  const page = ref({
    pageNo: 1,
    pageSize: 10,
    total: 0,
  });
  const getChooseSelectKey = (val) => {
    tableData.value = [];
    leftSelect.value = { ...val.e };
    if (val.e.node.itemTypeCode) {
      cloumnFlag.value = val.e.node.itemTypeCode;
    }
    isShowDetail.value = false;
    if (val.isRefresh) {
      getTableData(budgetSearchRef.value.searchKey);
    }
  };
  // 获取左侧树的数据
  const getTreeData = async () => {
    try {
      let quotaCatalogId = route.query.id;
      console.log(quotaCatalogId,"dddddddddddddddddd")
      const res = await getBasicUnitPriceTree(quotaCatalogId);
      if (res.code == 200 && res.data?.length > 0) {
        dataSource.value = res.data;
        cloumnFlag.value = res.data[0]['itemTypeCode'];
      } else {
        dataSource.value = [];
        cloumnFlag.value = '';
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
    getBasePriceList({
      itemTypeCode: leftSelect.value?.node ? leftSelect.value.node.itemTypeCode : leftSelect.value.itemTypeCode,
      quotaCatalogId: Number(route.query.id) || 1,
      // id: leftSelect.value?.node ? leftSelect.value.node.itemTypeCode : leftSelect.value.id,
      unitPriceCode: val.code,
      unitPriceName: val.name,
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
  const getRowData = (row) => {
    isShowDetail.value = true;
    chooseData.value.parentData = row;
    let flag = row.isExistFlag == 1 ? 'list' : 'basic';
    refreshKey.value++;
    handleDetailTabChange(flag);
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
        let flag = failureNames.length === 0 && res.data.failureNames.constructor === Object;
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
    } catch (error) {}
  };
  // 清单、基本信息tab切换
  const handleDetailTabChange = async (val) => {
    let quotaCatalogId = route.query.id;
    let unitPriceCode = chooseData.value.parentData.unitPriceCode;
  
    if (val == 'list') {
      await getBasicPriceInfoByCodeData(quotaCatalogId, unitPriceCode);
    } else {
      await getBasicUnitPriceDetailData(quotaCatalogId, unitPriceCode);
    }
  };
  // 获取基本信息
  const getBasicUnitPriceDetailData = async (quotaCatalogId = 1, unitPriceCode) => {
    if (!chooseData.value?.detail) {
      chooseData.value.detail = {};
    }
    try {
      let res = await getBasicUnitPriceDetail(quotaCatalogId, unitPriceCode);
      if (res.code == 200 && res.data) {
        chooseData.value.detail = { ...res.data };
        chooseData.value.detail.parentCodeSelf = chooseData.value.parentData.unitPriceCode;
        chooseData.value.detail.parentNameSelf = chooseData.value.parentData.unitPriceName;
      } else {
      }
    } catch (error) {}
  };
  // 获取清单信息
  const getBasicPriceInfoByCodeData = async (quotaCatalogId, unitPriceCode) => {
    try {
      let res = await getBasicPriceInfoByCode(quotaCatalogId, unitPriceCode);
      if (res.code == 200 && res.data) {
        basicPriceData.value = res.data;
        chooseData.value.detail.parentCodeSelf = chooseData.value.parentData.unitPriceCode;
        chooseData.value.detail.parentNameSelf = chooseData.value.parentData.unitPriceName;
      } else {
        basicPriceData.value = [];
      }
    } catch (error) {}
  };
  // 下载文件
  const downTempalte = () => {
    let url = TEMPLATE_LINK.wind['price'];
    url && window.open(url);
  };
  // 获取新增单价--人工等
  const getAddPriceData = (val) => {
    submitAddPriceData(val);
  };
  // 提交新增单价--人工等
  const submitAddPriceData = async (val) => {
    let buplist = val.dataInfo && val.dataInfo.map((m) => {
      return {
        ...m,
        categoryId: publicData.value.id,
      };
    });
    let data = {
      buplist: buplist,
      geneCodeType: val.geneCodeType,
      isMachinery: 2,
      platformType:3,
    };
    try {
      let res = await createUnitPrice(data);
      if (res.code == 200) {
        message.success('新增单价成功');
        getTableData(budgetSearchRef.value.searchKey);
      }
    } catch (err) {}
  };
  // 编辑
  const editBtn = async (val) => {
    await getDetailData(val.id);
    const data = [...dataSource.value];
    let nodeMap = buildNodeMap(data); // 构建映射
    let result = getParentHierarchyOptimized(nodeMap, leftSelect.value.node.id);
    console.log('result', result);
    selectPricetName.value = result.reduce((acc, current, index) => {
      const name = current.unitPriceCategoryName || '';
      if (index === 0) {
        return name;
      }
      return `${acc}/${name}`;
    }, '');
    editDataId.value.selectName = selectPricetName.value;
    if (result && result.length > 0) {
      let code = result[0]['itemTypeCode'];
      if (code === 'P0005' || code === 'P0003') {
        addMechanicalUnitPriceFlg.value = true;
      } else {
        formItems = columnTableColumn[result[0]['itemTypeCode']]['form'];
        modifyPriceFlag.value = true;
      }
    }
  };
  // 编辑时获取详情
  const getDetailData = async (val) => {
    try {
      let res = await getUpdateDetail(val);
      if (res.code == 200) {
        editDataId.value = { ...res.data };
        editDataId.value.code = res.data.unitPriceCode;
      }
    } catch (err) {}
  };
  // 获取编辑单价内容
  const getModifyPriceData = (val) => {
    submitModifyPriceData(val);
  };
  // 提交编辑单价内容
  const submitModifyPriceData = async (val) => {
    let { categoryId, id, model, unit, unitPrice, unitPriceCode, unitPriceName } = { ...val };
    let data = {
      buplist: [
        {
          categoryId,
          id,
          model,
          unit,
          unitPrice,
          unitPriceCode,
          unitPriceName,
        },
      ],
      isMachinery: 2,
      platformType:3
    };
    try {
      let res = await updateUnitPrice(data);
      if (res.code == 200) {
        message.success('编辑数据成功');
        getTableData(budgetSearchRef.value.searchKey);
      }
    } catch (err) {}
  };
  // 获取新增-编辑机械单价内容
  const getAddMechanicalData = (val) => {
    submitAddMechanicalData(val);
  };
  //提交机械单价
  const submitAddMechanicalData = async (val) => {
    let { model, unit, unitPrice, unitPriceCode, unitPriceName, isRelatePrice } = { ...val };
    let buplist = [];
    let relatePricelist = [];
    let msg = '';
    if (editDataId.value) {
      msg = '编辑数据成功';
      let { categoryId, id } = { ...val };
      buplist = [
        {
          categoryId,
          id,
          model,
          unit,
          unitPrice,
          unitPriceCode,
          unitPriceName,
        },
      ];
      relatePricelist = isRelatePrice == 1 ? val.relatePricelist.map((m) => {
        return {
          id: m.id,
          priceCode: m.priceCode,
          priceQuantity: m.priceQuantity,
          priceType: m.priceType,
          primaryPriceCode: unitPriceCode,
          quotaCatalogId: Number(route.query.id),
        };
      }) : [];
    } else {
      msg = '新增数据成功';
      buplist = [
        {
          model,
          unit,
          unitPrice,
          unitPriceCode,
          unitPriceName,
          categoryId: publicData.value.id,
        },
      ];
      relatePricelist = isRelatePrice == 1 ? val.relatePricelist.map((m) => {
        return {
          priceCode: m.priceCode,
          priceQuantity: m.priceQuantity,
          priceType: m.priceType,
          primaryPriceCode: unitPriceCode,
          quotaCatalogId: Number(route.query.id),
        };
      }) : [];
    }
    let data = {
      buplist,
      geneCodeType: val.geneCodeType,
      relatePricelist,
      isRelatePrice: val.isRelatePrice,
      isMachinery: val.isMachinery || 1,
      platformType:3
    };
    try {
      let res = !editDataId.value ? await createUnitPrice(data) : await updateUnitPrice(data);
      if (res.code == 200) {
        message.success(msg);
        getTableData(budgetSearchRef.value.searchKey);
      }
    } catch (err) {
      console.log('报错了', err);
    }
  };
  // 获取公共修改内容
  const getModifyPublicData = (val) => {
    if (modifyPublicType.value == 'modifyName') {
      submitModifyPublicData(val);
    } else {
      submitCreateCategory(val);
    }
  };
  // 提交编辑分类名称
  const submitModifyPublicData = async (val) => {
    let data = {
      id: publicData.value.id,
      itemTypeCode: publicData.value.itemTypeCode,
      level: publicData.value.level,
      parentId: publicData.value.parentId,
      quotaCatalogId: Number(route.query.id),
      unitPriceCategoryName: val.title,
      unitPriceCategoryCode: val.unitPriceCategoryCode,
    };
    try {
      let res = await editBasicPriceCategory(data);
      if (res.code == 200) {
        message.success('编辑分类名称成功');
        await getTreeData();
      }
    } catch (err) {}
  };
  // 提交新增子类
  const submitCreateCategory = async (val) => {
    let data = {
      id: publicData.value.id,
      itemTypeCode: publicData.value.itemTypeCode,
      level: publicData.value.level,
      parentId: publicData.value.id,
      platformType:3,
      quotaCatalogId: Number(route.query.id),
      unitPriceCategoryName: val.className,
      unitPriceParentCode: val.unitPriceParentCode,
    };
    console.log(publicData.value, '新增', data);
    try {
      let res = await createPriceCategory(data);
      if (res.code == 200) {
        message.success('新增分类成功');
        await getTreeData();
      }
    } catch (err) {}
  };
  // 删除
  const deleteBtn = (val) => {
    deleteClassModal.value = true;
    deleteType.value = 'price';
    publicData.value = { ...val };
  };
  //确定删除--取消
  const handleChangeClose = (val) => {
    if (val) {
      if (deleteType.value == 'classChildren') {
        submitDeleteData();
      } else {
        // 删除基础类
        submitDeleteUnitPrice();
      }
      deleteClassModal.value = !deleteClassModal.value;
    } else {
      deleteClassModal.value = !deleteClassModal.value;
    }
  };
  // 提交删除分类
  const submitDeleteData = async () => {
    try {
      let res = await deletePriceCategory(publicData.value.id);
      if (res.code == 200) {
        message.success('删除分类成功');
        await getTreeData();
        getTableData(budgetSearchRef.value.searchKey);
      }
    } catch (err) {}
  };
  // 提交删除基本单价
  const submitDeleteUnitPrice = async () => {
    try {
      let res = await deleteUnitPrice(publicData.value.id);
      if (res.code == 200) {
        message.success('删除分类成功');
        getTableData(budgetSearchRef.value.searchKey);
      }
    } catch (err) {}
  };
  onBeforeMount(async () => {});
  onMounted(async () => {
    await getTreeData();
    // 初始化右侧表格
    // getTableData(budgetSearchRef.value.searchKey);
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

      :deep(.ant-btn) {
        height: 32px;
        border-radius: 6px;
        font-size: 14px;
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
