<template>
    <div class="template-list">
        <div class="fixed-group">
            <a-button type="primary" @click="createFn">
                <iconpark-icon name="xinzeng"></iconpark-icon>
                新建模板
            </a-button>
        </div>
        <table-list
            :loading="loading"
            :tableData="dataList"
            :tableColumn="tableColumn"
            :page="page"
            @changePage="changePage"
        >
            <template #updateTime="{ record }">
                {{
                    record.updateTime
                        ? dayjs(record.updateTime).format('YYYY-MM-DD HH:mm:ss')
                        : '--'
                }}
            </template>
            <template #projectType="{ record }">
                {{ record.projectType ? getProjectTypeName[record.projectType] : '--' }}
            </template>
            <template #operation="{ record }">
                <div class="operation-btn">
                    <span class="operation-btn-item" @click.stop="editFn(record)">编辑</span>
                    <span class="operation-btn-item" @click.stop="editTemplateFn(record)"
                        >创建项目</span
                    >
                    <!-- <span class="operation-btn-item" @click.stop="copyTemplateFn(record)"
                        >复制</span
                    > -->
                    <span class="operation-btn-item" @click.stop="deleteBtn(record)">删除</span>
                </div>
            </template>
        </table-list>
        <!-- 编辑名称--添加子类 -->
        <modify-public
            v-if="modifyPublicFlag"
            v-model:modifyPublicFlag="modifyPublicFlag"
            :formItems="formItemsPublic"
            :initialValues="publicData"
            :title="modifyTitle"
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
            :openTipsModal.sync="deleteClassModal"
            @handleChangeFileModal="handleChangeClose"
        >
            <template #contentBody>
                <span class="modalTip">确定删除该模版么？</span>
            </template>
        </tips-modal>
    </div>
</template>

<script setup>
    import { ref, reactive, toRefs, onBeforeMount, onMounted, computed } from 'vue';
    import { useRoute, useRouter } from 'vue-router';
    import {
        TEMPLATE_LIST_HEADER,
        EDIT_TEMPLATE_LIST_FORM,
        COPY_TEMPLATE_LIST_FORM,
    } from '../budget';
    import tableList from '@/components/tableList2/TableList.vue';
    import TipsModal from '@/components/tipsDialog/TipsModal.vue';
    import ModifyPublic from '../components/ModifyPublic.vue';
    import {
        getEstimateProjectList,
        createEstimateProject,
        deleteEstimateProject,
    } from '@/api/modules/sourceData/estimateProject.js';
    import {
        getQuotaCatalogList,
        getTakeFeeList,
    } from '@/api/modules/sourceData/budgetManagement.js';
    import dayjs from 'dayjs';
    import { message } from 'ant-design-vue';
    const route = useRoute();
    const router = useRouter();
    const loading = ref(false);
    const dataList = ref([]);
    const page = ref({
        pageNo: 1,
        pageSize: 10,
        total: 0,
    });
    const getProjectTypeName = reactive({
        1: '风电',
        2: '光伏',
    });
    const tableColumn = reactive([...TEMPLATE_LIST_HEADER]);
    // 编辑
    const modifyPublicFlag = ref(false);
    const publicData = ref({});
    const modifyType = ref('');
    const modifyTitle = ref('');
    let formItemsPublic = reactive([]);

    const quotaCatalogData = ref([]);
    const feeVersionManageData = ref([]);

    // 删除
    const deleteClassModal = ref(false);
    const changePage = (val) => {
        page.value.pageNo = val.page;
        page.value.pageSize = val.pageSize;
        getData();
    };
    // 定额查询列表
    const getData = async () => {
        loading.value = true;
        let { pageNo, pageSize } = page.value;
        let data = {
            pageNo,
            pageSize,
        };
        try {
            const res = await getEstimateProjectList(data);
            if (res.code == 200 && res.data?.list) {
                dataList.value = res.data.list;
                page.value.total = res.data.total;
            } else {
                dataList.value = [];
                page.value.total = 0;
            }
            loading.value = false;
        } catch (err) {
            console.log('报错', err);
        }
    };
    // 模版设置
    const editTemplateFn = (record) => {
        router.push({
            path: '/estimateProject/set',
            query: {
                id: record.id,
                quotaCatalogId: record.quotaCatalogId,
            },
        });
        console.log(record);
    };

    // 复制
    const copyTemplateFn = (record) => {
        const originData = {...record};
        modifyTitle.value = '复制模版';
        modifyType.value = 'copy';
        formItemsPublic = reactive([...COPY_TEMPLATE_LIST_FORM]);
        originData.projectName = `${record.projectName}_副本`;
        originData.tag = `${record.tag}_new`;
        modifyPublicFlag.value = true;
        publicData.value = { ...originData };
    };
    // 新增
    const createFn = () => {
        modifyTitle.value = '新建模版';
        modifyType.value = 'add';
        formItemsPublic = reactive([...EDIT_TEMPLATE_LIST_FORM]);
        formItemsPublic.forEach((m) => {
            if (m.dataIndex == 'quatonLib') {
                m.options = [
                    { label: '风电', value: 1 },
                    {
                        label: '光伏',
                        value: 2,
                    },
                ];
            }
            if (m.dataIndex == 'feeManagement') {
                m.options = [{ label: '分包', value: 1 }];
            }
        });
        modifyPublicFlag.value = true;
        publicData.value = {}
    }
    // 编辑
    const editFn = (val) => {
        modifyTitle.value = '编辑模版';
        modifyType.value = 'edit';
        formItemsPublic = reactive([...EDIT_TEMPLATE_LIST_FORM]);
        // Todo需要请求接口赋值
        formItemsPublic.forEach((m) => {
            if (m.dataIndex == 'quatonLib') {
                m.options = [
                    { label: '风电', value: 1 },
                    {
                        label: '光伏',
                        value: 2,
                    },
                ];
            }
            if (m.dataIndex == 'feeManagement') {
                m.options = [{ label: '分包', value: 1 }];
            }
        });
        modifyPublicFlag.value = true;
        publicData.value = { ...val };
        console.log('模版-编辑', val);
    };
    // 获取编辑修改内容
    const getModifyPublicData = async (val) => {
        const { id, projectName, feeManageId, projectType, quotaCatalogId, tag } = val;
        const params = { 
            id,
            projectName,
            projectType,
            quotaCatalogId,
            feeManageId,
            tag,
         };
        if (modifyType.value === 'edit') {
            params.operateType = 2;
            // Todo提交编辑的接口
        } else if (modifyType.value === 'add') {
            params.operateType = 1;
            // Todo提交新增的接口
        } else {
            params.operateType = 3;
            // Todo提交copy的接口
        }
        console.log('模版-提交参数', params);
        const res = await createEstimateProject(params);
        if (res.code == 200) {
            message.success('操作成功！');
            getData();
        }
    };
    // 提交编辑分类名称
    const submitModifyPublicData = async (val) => {
        let data = {
            id: publicData.value.id,
            categoryName: val.title,
        };
        try {
            // let res = await editQuotaCategory(data)
            // if (res.code == 200) {
            //     message.success('编辑分类名称成功')
            //     await getTreeData();
            // }
        } catch (err) {}
    };
    // 模版-删除
    const deleteBtn = (val) => {
        deleteClassModal.value = true;
        publicData.value = { ...val };
    };
    //确定删除--取消
    const handleChangeClose = (val) => {
        if (val) {
            submitDeleteData();
            deleteClassModal.value = !deleteClassModal.value;
        } else {
            deleteClassModal.value = !deleteClassModal.value;
        }
    };
    // 提交删除分类
    const submitDeleteData = async () => {
        console.log(publicData.value);
        try {
            let res = await deleteEstimateProject(publicData.value.id);
            if (res.code == 200) {
                message.success('操作成功！');
                getData();
            }
        } catch (err) {}
    };
    // 获取定额库\费用项数据
    const getQuotaLibData = async () => {
        try {
            let res = await getQuotaCatalogList({
                quotaProjectType: 1,
                pageNo: 1,
                pageSize: 1000,
            });
            let rew = await getTakeFeeList({
                quotaProjectType: 1,
                pageNo: 1,
                pageSize: 1000,
            });
            if (res.code == 200) {
                quotaCatalogData.value = res.data.list || [];
                const index = EDIT_TEMPLATE_LIST_FORM.findIndex(
                    (m) => m.dataIndex == 'quotaCatalogId',
                );
                if (index > -1) {
                    const quotaCatalogOptions = [];
                    res.data.list.forEach((m) => {
                        quotaCatalogOptions.push({
                            label: m.quotaCatalog,
                            value: m.id,
                        });
                    });
                    EDIT_TEMPLATE_LIST_FORM[index]['options'] = quotaCatalogOptions;
                }
            }
            if (rew.code == 200) {
                feeVersionManageData.value = rew.data.list || [];
                const index = EDIT_TEMPLATE_LIST_FORM.findIndex((m) => m.dataIndex == 'feeManageId');
                if (index > -1) {
                    const feeVersionOptions = [];
                    rew.data.list.forEach((m) => {
                        feeVersionOptions.push({
                            label: m.feeVersion,
                            value: m.id,
                        });
                    });
                    EDIT_TEMPLATE_LIST_FORM[index]['options'] = feeVersionOptions;
                }
            }
        } catch (err) {}
    };
    onBeforeMount(() => {
        getQuotaLibData();
        // EDIT_TEMPLATE_LIST_FORM
    });
    onMounted(() => {
        getData();
    });
</script>
<style scoped lang="scss">
@import '@/assets/css/fixedGroup.scss';
    .template-list {
        border-radius: 12px 0 0 0;
        margin: 8px 0 0 16px;
        background-color: #fff;
        padding: 24px 24px 16px 24px;
        // position: relative;
        min-height: calc(100vh - 120px);
    }
</style>
