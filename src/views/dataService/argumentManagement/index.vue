<template>
    <div class="argument-component">
        <div class="fixed-group">
            <a-button type="primary"  @click="edit()">
                <iconpark-icon name="xinzeng"></iconpark-icon>
                新增参数
            </a-button>
        </div>
        <searchBar :searchKey="searchKey" @handleSearch="handleSearch" @resetSearch="resetSearch">
            <a-flex :vertical="false" wrap="wrap">
                <select-search  placeholder="适用项目" v-model:selectValue="searchState.project" :options="provideData"></select-search>
                <a-input
                    v-model:value="searchState.params"
                    placeholder="参数名称/参数英文名称"
                    class="site-input-right"
                    style="width: 220px;margin-left: 12px; text-align: center"
                >
                    <template #suffix>
                        <iconpark-icon name="sousuo" size="12"></iconpark-icon>
                    </template>
                </a-input>
            </a-flex>

        </searchBar>
        <TableList
            @changePage="tableChangePage"
            class="table-common table-account"
            :page="tablePageLog"
            :tableData="tableDataLog"
            :tableColumn="tableColumnLog"
        >
            <template #handleType="record">
                <span>{{ handleTypeData[record['handleType']] }}</span>
            </template>
            <template #attachments="record">
                <span class="handle-span" @click="edit(record)">编辑</span>
                <span class="handle-span" @click="del(record)">删除</span>
            </template>
        </TableList>
        <!-- 新增、编辑参数弹窗 -->
        <tips-modal
            :width="'490px'"
            :tipType="'success'"
            class="tip-content-modal"
            :okText="'保存'"
            :openTipsModal.sync="openTipsArgumentModal"
            @handleChangeFileModal="handleArgumentModal"
        >
            <template #customTitle>{{ tipTitle }}</template>
            <template #contentBody>
                <a-form
                    :colon="false"
                    class="sort-form"
                    ref="argumentFormRef"
                    :label-col="{ style: { width: '80px' } }"
                    :model="argumentForm"
                    labelAlign="right"
                >
                    <a-form-item
                        label="参数名称"
                        name="name"
                        :rules="[{ required: true, message: '请输入名称', trigger: 'blur' }]"
                    >
                        <a-input
                            style="width: 358px"
                            :maxlength="20"
                            v-model:value="argumentForm.name"
                            placeholder="请输入,最多20个字"
                        />
                    </a-form-item>
                    <a-form-item
                        label="参数说明"
                        name="des"
                        :rules="[{ required: false, message: '请输入名称', trigger: 'blur' }]"
                    >
                        <a-textarea
                            style="width: 358px"
                            v-model:value="argumentForm.des"
                            placeholder="请输入参数的介绍信息"
                            :rows="4"
                        />
                    </a-form-item>
                    <a-form-item
                        label="适用项目"
                        name="project"
                        :rules="[{ required: true, message: '请选择适用项目', trigger: 'change' }]"
                    >
                        <a-select
                            ref="select"
                            :mode="'tags'"
                            v-model:value="argumentForm.project"
                            style="width: 358px"
                        >
                            <a-select-option value="jack">Jack</a-select-option>
                            <a-select-option value="lucy">Lucy</a-select-option>
                            <a-select-option value="disabled" disabled>Disabled</a-select-option>
                            <a-select-option value="Yiminghe">yiminghe</a-select-option>
                        </a-select>
                    </a-form-item>
                    <a-form-item
                        label="参数"
                        name="tag"
                        :rules="[
                            { required: false, message: '请选择或输入参数', trigger: 'change' },
                        ]"
                    >
                        <a-select
                            ref="select"
                            :mode="'tags'"
                            v-model:value="argumentForm.tag"
                            style="width: 358px"
                        >
                            <a-select-option value="jack">Jack</a-select-option>
                            <a-select-option value="lucy">Lucy</a-select-option>
                            <a-select-option value="disabled" disabled>Disabled</a-select-option>
                            <a-select-option value="Yiminghe">yiminghe</a-select-option>
                        </a-select>
                    </a-form-item>
                </a-form>
            </template>
        </tips-modal>
        <!-- 删除拦截弹窗 -->
        <tips-modal
            :width="'418px'"
            :showCancel="false"
            :title="'删除参数提醒'"
            :tipType="'success'"
            class="tip-content-modal"
            :okText="'知道了'"
            :openTipsModal.sync="openTipsDelArgumentModal"
            @handleChangeFileModal="handleDelArgumentModal"
        >
            <template #contentBody>
                <p class="message-title"
                    >系统监测到已有模板使用该参数<br />
                    请调整模板后进行删除</p
                >
                <ul class="message-list">
                    <span>已有模板引用该参数如下：</span>
                    <li>
                        编号：DF2995323984
                    </li>
                    <li>
                        编号：DF2995323984
                    </li>
                    <li>
                        编号：DF2995323984
                    </li>
                </ul>
            </template>
        </tips-modal>
        <!-- 编辑保存提示弹窗 -->
        <tips-modal
            :width="'418px'"
            :title="'编辑保存提示'"
            :tipType="'success'"
            class="tip-content-modal"
            :cancelText="'再考虑一下'"
            :okText="'保存'"
            :openTipsModal.sync="openTipsEditArgumentModal"
            @handleChangeFileModal="handleEditArgumentModal"
        >
            <template #contentBody>
                <p class="message-title"
                    >确定保存该参数么，系统监测到您修改了参数英文名称，请确认和同步后端已修改</p
                >
            </template>
        </tips-modal>
        <!-- 删除提示弹窗 -->
        <tips-modal
            :width="'418px'"
            :title="'删除提示'"
            :tipType="'danger'"
            class="tip-content-modal"
            :okText="'确认删除'"
            :openTipsModal.sync="openTipsDelArgumentModal"
            @handleChangeFileModal="handleDelArgumentModal"
        >
            <template #contentBody>
                <p class="message-title"
                    >确定删除该参数么？删除后将无法引用</p
                >
            </template>
        </tips-modal>
    </div>
</template>
<script setup>
    import { reactive, ref } from 'vue';
    import TableList from '@/components/tableList2/TableList.vue';
    import searchBar from '@/components/searchBar/SearchBar.vue';
    import TipsModal from '../../../components/tipsDialog/TipsModal.vue';
    import SelectSearch from '../../../components/selectSearch/SelectSearch.vue';
    import { trigger } from '@vue/reactivity';
    import { val } from 'dom7';
    const provideData = [
    {
        label: '客户名称',
        value: 'CHN',
    },
    {
        label: '客户名称2',
        value: 'CHN2',
    },
    {
        label: '客户名称3',
        value: 'CHN3',
    }
]
    const searchState = reactive({});
    // 新增or编辑
    let isEdit = ref(false);
    // 表格表头
    const tableColumnLog = [
        {
            title: '参数名称',
            dataIndex: 'value1',
        },
        {
            title: '参数',
            dataIndex: 'value2',
        },
        {
            title: '参数说明',
            dataIndex: 'value3',
        },
        {
            title: '更新时间',
            dataIndex: 'value4',
        },
        {
            title: '操作',
            scopedSlots: 'attachments',
        },
    ];
    const tableDataLog = reactive([
        {
            value1: '风电储能',
            value2: '2023-09-09',
            value3: '2023-09-09',
            value4: '2023-09-09',
            value5: '2023-09-09',
        },{
            value1: '风电储能',
            value2: '2023-09-09',
            value3: '2023-09-09',
            value4: '2023-09-09',
            value5: '2023-09-09',
        },{
            value1: '风电储能',
            value2: '2023-09-09',
            value3: '2023-09-09',
            value4: '2023-09-09',
            value5: '2023-09-09',
        },{
            value1: '风电储能',
            value2: '2023-09-09',
            value3: '2023-09-09',
            value4: '2023-09-09',
            value5: '2023-09-09',
        },{
            value1: '风电储能',
            value2: '2023-09-09',
            value3: '2023-09-09',
            value4: '2023-09-09',
            value5: '2023-09-09',
        },{
            value1: '风电储能',
            value2: '2023-09-09',
            value3: '2023-09-09',
            value4: '2023-09-09',
            value5: '2023-09-09',
        },
    ]);
    // 操作日志表格页码信息
    const tablePageLog = reactive({
        current: 1,
        size: 10,
        totalNum: 3,
    });
    // 切换页码
    const tableChangePage = (page) => {
        console.log(page);
    }
    const argumentForm = reactive({
        name: '',
    });
    const argumentFormRef = ref();
    //
    const tipTitle = ref('');
    // 参数编辑
    const openTipsArgumentModal = ref(false);
    // 参数操作
    const handleArgumentModal = (value) => {
        if (value) {
            argumentFormRef.value.validateFields().then(() => {
                // 新增或编辑
                openTipsArgumentModal.value = false;
            });
        } else {
            argumentFormRef.value.resetFields();
            openTipsArgumentModal.value = false;
        }
    };
    // 编辑操作
    const edit = (row) => {
        isEdit.value = !!row;
        tipTitle.value = row ? '参数编辑' : '新增参数';
        openTipsArgumentModal.value = true;
    };

    let openTipsDelArgumentModal = ref(false);
    const openTipsEditArgumentModal = ref(false);
    const handleDelArgumentModal = (value) => {
        openTipsDelArgumentModal.value = false;
    }
    const handleEditArgumentModal = (value) => {
        openTipsEditArgumentModal.value = false;
    }
    // 删除操作
    const del = (row) => {
        openTipsDelArgumentModal.value = true;
    };
</script>
<style scoped lang="scss">
@import '@/assets/css/fixedGroup.scss';
    .argument-component {
        padding: 24px;
        background: #ffffff;
        min-height: calc(100vh - 120px);
        .handle-span {
            color: #036b64;
            cursor: pointer;
            margin-right: 12px;
        }
        .instructions {
            background: #fef1df;
            padding: 12px;
            display: flex;
            align-items: center;
            color: #21263f;
            margin-bottom: 24px;
            iconpark-icon {
                margin-right: 8px;
            }
        }
        .message-title{
            margin: 12px 30px;
        }
        .message-list{
            margin: 12px 30px;
            font-size: 12px;
            span{
                color: #363B4D;
                display: inline-block;
                padding-bottom: 4px;
            }
            li{
                color: #036b64; 
                line-height: 20px;
            }
        }
    }
</style>
