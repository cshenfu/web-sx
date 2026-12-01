<template>
    <div class="tag-component">
        <div class="fixed-group">
            <a-button type="primary" @click="edit()">
                <iconpark-icon name="xinzeng"></iconpark-icon>
                新增标签
            </a-button>
        </div>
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
        <tips-modal
            :width="'490px'"
            :tipType="'success'"
            class="tip-content-modal"
            :okText="'保存'"
            :openTipsModal.sync="openTipsTagModal"
            @handleChangeFileModal="handleChangeSortModal"
        >
            <template #customTitle>{{ tipTitle }}</template>
            <template #contentBody>
                <p v-if="isEdit" class="instructions">
                    <iconpark-icon style="color: #ff8411" name="jinggao"></iconpark-icon>
                    <i>提示：编辑名称会同步所有已引用项的标签名称</i>
                </p>
                <a-form
                    :colon="false"
                    class="sort-form"
                    ref="tagFormRef"
                    :model="tagForm"
                    labelAlign="left"
                >
                    <a-form-item
                        label="标签名称"
                        name="name"
                        :rules="[{ required: true, message: '请输入名称', trigger: 'blur' }]"
                    >
                        <a-input
                            style="width: 358px"
                            :maxlength="20"
                            v-model:value="tagForm.name"
                            placeholder="请输入,最多20个字"
                        />
                    </a-form-item>
                </a-form>
            </template>
        </tips-modal>
    </div>
</template>
<script setup>
    import { reactive, ref } from 'vue';
    import TableList from '@/components/tableList2/TableList.vue';
    import TipsModal from '../../../components/tipsDialog/TipsModal.vue';
    import { trigger } from '@vue/reactivity';
    import { val } from 'dom7';
    // 新增or编辑
    let isEdit = ref(false);
    // 表格表头
    const tableColumnLog = [
        {
            title: '标签名称',
            dataIndex: 'name',
        },
        {
            title: '更新时间',
            dataIndex: 'time',
        },
        {
            title: '操作',
            scopedSlots: 'attachments',
        },
    ];
    // 切换页码
    const tableChangePage = (page) => {
        console.log(page);
    };
    const tableDataLog = reactive([
        {
            name: '风电储能',
            time: '2023-09-09 12:00:00',
        },
    ]);
    // 操作日志表格页码信息
    const tablePageLog = reactive({
        current: 1,
        size: 10,
        totalNum: 3,
    });
    const tagForm = reactive({
        name: '',
    });
    const tagFormRef = ref();
    //
    const tipTitle = ref('');
    // 标签编辑
    const openTipsTagModal = ref(false);
    // 标签操作
    const handleChangeSortModal = (value) => {
        if (value) {
            tagFormRef.value.validateFields().then(() => {
                // 新增或编辑
                openTipsTagModal.value = false;
            });
        } else {
            tagFormRef.value.resetFields();
            openTipsTagModal.value = false;
        }
    };
    // 编辑操作
    const edit = (row) => {
        isEdit.value = !!row;
        tipTitle.value = row ? '标签编辑' : '新增标签';
        openTipsTagModal.value = true;
    };
    // 删除操作
    const del = (row) => {};
</script>
<style scoped lang="scss">
    @import '@/assets/css/fixedGroup.scss';
    .tag-component {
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
            border-radius: 4px;
            iconpark-icon {
                margin-right: 8px;
            }
        }
    }
</style>
