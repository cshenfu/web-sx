<template>
    <div class="user-list">
        <!-- <div class="fixed-group">
            <a-button type="primary" @click="addTemplate">
                <iconpark-icon name="xinzeng"></iconpark-icon>
                新增模板
            </a-button>
        </div> -->
        <div class="user-tabs" v-if="activeKey ==1">
            <ul class="user-tabs-ul">
                <li class="user-tabs-li" @click="chooseTabs(1)" :class="itemType == 1 ? 'active' : ''">风电一键可研</li>
                <li class="user-tabs-li" @click="chooseTabs(3)" :class="itemType == 3 ? 'active' : ''">风电项目建议书</li>
                <li class="user-tabs-li" @click="chooseTabs(101)" :class="itemType == 101 ? 'active' : ''">测风塔分析</li>
                <li class="user-tabs-li" @click="chooseTabs(10)" :class="itemType == 10 ? 'active' : ''">光伏一键可研</li>
                <li class="user-tabs-li" @click="chooseTabs(11)" :class="itemType == 11 ? 'active' : ''">光伏项目建议书</li>
                <li class="user-tabs-li" @click="chooseTabs(127)" :class="itemType == 127 ? 'active' : ''">用地策划</li>
            </ul>
        </div>
        <searchBar
            ref="templateListRef"
            @handleSearch="handleSearch"
            @resetSearch="resetSearch"
        ></searchBar>
        <table-list
            class="user-table"
            :loading="loading"
            :tableData="templateTableData"
            :tableColumn="TEMPLATE_TABLE_LIST_CLOUMN"
            :page="page"
            @getRowData="getRowData"
            @changePage="changePage"
        >
            <template #name="{record}">
                <a-popover overlay-class-name="name-popover-self">
                    <template #content>
                        {{ record.name}}
                    </template>
                    <div class="ellipsis-text-name">{{ record.name}}</div>
                </a-popover>
            </template>
            <template #operation="{record, index}">
                <div class="operation-btn">
                    <template  v-if=" props.activeKey ==1">
                        <span
                            class="operation-btn-item"
                            @click.stop="updateHandleRecord(record)"
                        >
                            更新
                        </span>
                        <span
                            class="operation-btn-item"
                            @click.stop="goHistoryTemplate(record)"
                        >
                            历史
                        </span>
                    </template>
                    <span
                        class="operation-btn-item"
                        @click.stop="downTemplate(record)"
                    >
                        下载
                    </span>
                </div>
                <!-- <div class="operation-btn">
                    <a-popover
                        placement="bottomLeft"
                        v-model:visible="record.visibleCopy"
                        title="复制到"
                        trigger="click"
                    >
                        <template #content>
                            <a-select style="width: 188px">
                                <a-select-option value="jack">草稿</a-select-option>
                                <a-select-option value="lucy">Lucy</a-select-option>
                                <a-select-option value="disabled" disabled
                                    >Disabled</a-select-option
                                >
                                <a-select-option value="Yiminghe">yiminghe</a-select-option>
                            </a-select>
                            <p class="handle-group-button">
                                <a-button @click.stop="record.visibleCopy = false"
                                    >取消</a-button
                                >
                                <a-button type="primary" @click.stop="onHandleChangeCopy(index)">确定</a-button>
                            </p>
                        </template>
                        <span
                            class="operation-btn-item"
                            @click.stop="record.visibleCopy = !record.visibleCopy"
                            >复制</span
                        >
                    </a-popover>
                    <a-popover
                        placement="bottomLeft"
                        v-model:visible="record.visible"
                        title="保存到"
                        trigger="click"
                    >
                        <template #content>
                            <a-select style="width: 188px">
                                <a-select-option value="jack">草稿</a-select-option>
                                <a-select-option value="lucy">Lucy</a-select-option>
                                <a-select-option value="disabled" disabled
                                    >Disabled</a-select-option
                                >
                                <a-select-option value="Yiminghe">yiminghe</a-select-option>
                            </a-select>
                            <p class="handle-group-button">
                                <a-button>取消</a-button>
                                <a-button type="primary">确定</a-button>
                            </p>
                        </template>
                        <span class="operation-btn-item" @click.stop="editFile(record)">保存</span>
                    </a-popover>
                    <span
                        class="operation-btn-item"
                        @click.stop="handleRecord(1, record)"
                        v-if="props.activeKey == 4"
                    >
                        上架
                    </span>
                    <span
                        class="operation-btn-item"
                        @click.stop="handleRecord(2, record)"
                        v-if="props.activeKey == 5"
                    >
                        下架
                    </span>
                    <span
                        class="operation-btn-item"
                        @click.stop="setPackage(record)"
                        v-if="props.activeKey !== 4 && props.activeKey !== 5"
                    >
                        编辑
                    </span>
                    <span
                        class="operation-btn-item"
                        @click.stop="templateInfo(record)"
                        v-if="props.activeKey == 2 || props.activeKey == 3"
                    >
                        模板信息
                    </span>
                    <span
                        class="operation-btn-item"
                        @click.stop="handleRecord(3, record)"
                        v-if="props.activeKey !== 5"
                    >
                        删除
                    </span>
                    <span
                        class="operation-btn-item"
                        @click.stop="handleRecord(4, record)"
                        v-if="props.activeKey == 3"
                    >
                        发布
                    </span>
                </div> -->
            </template>
        </table-list>
        <!-- 更新模版 -->
        <tips-modal
            :width="'490px'"
            :tipType="'success'"
            :disabled="disabledSave"
             class="template-content-modal"
            :okText="'确定'"
            :openTipsModal.sync="addTemplateModal"
            @handleChangeFileModal="handleAddTemplateModal"
        >
            <template #customTitle>更新模板</template>
            <template #contentBody>
                <a-form
                    :colon="false"
                    class="tuning-form"
                    ref="addTemplateFormRef"
                    :model="formState"
                >
                <a-form-item
                        class="tip-form-item"
                        label="上传模版"
                        name="templateFile"
                        :rules="[
                            {
                                required: true,
                                trigger: 'blur',
                                validator: validateTemplateFile,
                            },
                        ]"
                        >
                        <Upload
                            :isImmediatelyUpload="false"
                            :defaultFiles="formState.templateFile"
                            :fileTypes="fileTypes" 
                            :fileSize="500"
                            :maxCount="1"
                            fileTypeMessage="（支持.docx、.doc 格式）"
                            fileSizeMessage="文件最大500M"
                            @upFileList="getUploadFile"
                            >
                            <template #tip>
                                <div class="tip">doc、docx格式<br/>
                                    上限1个，单个文件最大500M
                                </div>
                            </template>
                        </Upload>
                    </a-form-item>
                    <a-form-item
                        class="tip-form-item"
                        label="$符号数量"
                        name="numberSymbols"
                        :rules="[{ required: true, trigger: 'blur', message:'符号数量'}]"
                    >
                        <a-input v-model:value="formState.numberSymbols" style="width: 320px" placeholder="请输入符号数量"/>
                    </a-form-item>
                    <a-form-item
                        class="tip-form-item"
                        label="解析数量"
                        name="paramTotal"
                        :rules="[{ required: true, trigger: 'blur', message:'解析数量'}]"
                    >
                        <a-input v-model:value="formState.paramTotal" disabled style="width: 320px" placeholder="$符号数量"/>
                    </a-form-item>
                </a-form>
            </template>
        </tips-modal>
        <!-- 模板信息弹窗 -->
        <tips-modal
            :width="'490px'"
            :tipType="'success'"
            class="tip-content-modal"
            :okText="'保存'"
            :openTipsModal.sync="openTipsTemplateInfoModal"
            @handleChangeFileModal="handleTemplateInfoModal"
        >
            <template #customTitle>模板信息管理</template>
            <template #contentBody>
                <a-form
                    :colon="false"
                    class="sort-form"
                    ref="changeTemplateFormRef"
                    :model="templateFormData"
                    :labelCol="labelCol"
                    labelAlign="right"
                >
                    <a-form-item
                        label="适用项目"
                        name="name"
                        :rules="[{ required: true, message: '请选择模板所适用的项目' }]"
                    >
                        <a-input v-model:value="templateFormData.name" :disabled="true"></a-input>
                    </a-form-item>
                    <a-form-item
                        label="模板所属"
                        name="value1"
                        :rules="[{ required: true, message: '请选择模板所适用的项目' }]"
                    >
                        <a-input v-model:value="templateFormData.value1" :disabled="true"></a-input>
                    </a-form-item>
                    <a-form-item
                        label="模板名称"
                        name="value2"
                        :rules="[{ required: true, message: '请选择模板所适用的项目' }]"
                    >
                        <a-input
                            :maxlength="100"
                            placeholder="请输入，最多100个字"
                            v-model:value="templateFormData.value2"
                        ></a-input>
                    </a-form-item>
                    <!-- <a-form-item
                        label="模板分类"
                        name="value3"
                        :rules="[{ required: true, message: '请选择模板分类' }]"
                    >
                        <a-select placeholder="请选择" ref="select" v-model:value="templateFormData.value3">
                            <a-select-option value="jack">Jack</a-select-option>
                        </a-select>
                    </a-form-item> -->
                    <a-form-item
                        label="模板版本"
                        name="value4"
                        :rules="[{ required: true, message: '请输入模板版本' }]"
                    >
                        <a-input
                            :maxlength="20"
                            placeholder="请输入，最多20个字"
                            v-model:value="templateFormData.value4"
                        ></a-input>
                    </a-form-item>
                    <a-form-item
                        label="模板说明"
                        name="value5"
                        :rules="[{ required: false, message: '请输入模板版本' }]"
                    >
                        <a-textarea
                            :maxlength="100"
                            :auto-size="{ minRows: 4, maxRows: 5 }"
                            v-model:value="templateFormData.value5"
                            placeholder="请输入模板描述，最多100个字"
                        />
                    </a-form-item>
                </a-form>
            </template>
        </tips-modal>
        <!-- 模板上架下架删除信息弹窗 -->
        <tips-modal
            :width="'490px'"
            :tipType="tipHandleState"
            class="tip-content-modal"
            :openTipsModal.sync="openTipsHandleModal"
            @handleChangeFileModal="handleModal"
        >
            <template #customTitle>{{ tipHandleTitle }}</template>
            <template #contentBody>
                {{ tipHandleContent }}
            </template>
        </tips-modal>
    </div>
</template>

<script setup>
    import { ref, reactive, onBeforeMount, onMounted, watch, computed } from 'vue';
    import searchBar from './searchBar.vue';
    import TableList from '../../../../components/tableList2/TableList.vue';
    import { TEMPLATE_TABLE_LIST_CLOUMN,TEMPLATE_TUPES } from './allList';
    import TipsModal from '../../../../components/tipsDialog/TipsModal.vue';
    import Upload from '@/components/upload/Upload'
    import { message } from 'ant-design-vue';
    import {templateUpload,templateList,templateUpdate,templateCancel,templateHistory} from '@/api/modules/template'
    import {getTempDownloadUrl} from '@/api/modules/public'
    import {useRouter, useRoute} from 'vue-router';
    import dayjs from 'dayjs';
    const router = useRouter()
    const route = useRoute()
    const props = defineProps({
        activeKey: {
            type: Number,
            default: 1,    // 1.一键可研列表，2.历史版本列表
        },
    });
    const disabledSave =ref(false)
    const chooseTemplateInfo = ref({})
    const templateListRef = ref();
    const validateTemplateFile=  (rule, value, callback) => {
        if (!value.length) {
            return Promise.reject('请上传文件');
        } else {
            return Promise.resolve();
        }
    }
    const fileTypes = "doc,docx"
    const addTemplateFormRef = ref(null)
    const formState = ref({
        numberSymbols:'',
        paramTotal:'',
        paramNum:'',
        templateFile: [],
        objectKey:'',
    })
    const templateTableData = ref([]);
    const page = ref({
        pageNo: 1,
        pageSize: 10,
        total: 0,
    });
    // watch(
    //     () => props.activeKey,
    //     (val, oldVal) => {
    //         if (val) {
    //             getTableData(templateListRef.value.searchKey);
    //         }
    //     },
    // );
    const loading = ref(false);
    const itemType = ref(1)
    // tab切换
    const chooseTabs = (index) => {
        itemType.value = index;
        page.value.pageNo = 1;
        getTableData(templateListRef.value.searchKey);
    }
    // 搜索
    const handleSearch = (val) => {
        page.value.pageNo = 1;
        getTableData(val);
    };
    // 重置
    const resetSearch = (val) => {
        handleSearch(val);
    };
    // 获取表格数据
    const getTableData = async(val) => {
        let data = {
            ...val,
            type: 3,
            pageNo: page.value.pageNo,
            pageSize: page.value.pageSize,
        }
        if(props.activeKey ==1) {
            data.itemType= itemType.value   // 1.一键可研 2.AI找风资源 3.项目建议书
        }
        if(props.activeKey ==2) {
            data.templateId= route.query.id
        }
        try {
            let res = props.activeKey ==1 ? await templateList(data) : await templateHistory(data)
            if(res.code == 200 && res.data.list.length) {
                templateTableData.value = res.data.list.map((m)=> {
                    return {
                        ...m,
                        'updateTimeCheck': dayjs(m.updateTime).format('YYYY-MM-DD HH:mm:ss'),
                    }
                });
                page.value.total = res.data.total;
            }else {
                page.value.total =0
                templateTableData.value = []
            }
        }catch(err) {

        }
    };
    // 表格
    const getRowData = (row) => {
        console.log('点击行', row);
    };
    // 获取页面分页
    const changePage = (val) => {
        page.value.pageNo = val.page;
        page.value.pageSize = val.pageSize;
        getTableData(templateListRef.value.searchKey);
    };
    // 新增模版弹窗
    const addTemplateModal = ref(false);
    // 新增模板
    const addTemplate = () => {
        addTemplateModal.value =  !addTemplateModal.value;
    }
    const getUploadFile = (val)=> {
        formState.value.templateFile = [val]
        if(formState.value.templateFile.length > 0) {
            uploadTemplateFn()
        }
    }
    // 上传文件,回显值
    const uploadTemplateFn = async() =>{
        disabledSave.value = true
        try {
            const formData = new FormData();
            formData.append('file', formState.value.templateFile[0]);
            let res = await templateUpload(formData)
            if(res.code ==200 && res.data) {
                formState.value.objectKey = res.data.objectKey
                formState.value.paramNum = res.data.paramNum
                formState.value.paramTotal = res.data.paramTotal
                disabledSave.value = false
            }else{
                disabledSave.value = false
            }
            
        }catch(err) {

            console.log('上传出错',err);
        }
    }
    // 更新模版
    const updateHandleRecord = (val)=> {
        addTemplateModal.value =  !addTemplateModal.value;
        chooseTemplateInfo.value = val
    }
    // 下载模版
    const downTemplate = async(record) => {
        let data = `objectKey=${record.filePath? record.filePath : record.objectKey}`
        try {
            let res = await getTempDownloadUrl(data)
            if(res.code ===200 && res.data) {
                window.open(res.data,'_blank')
            }
        }catch(err) {

        }
    }
    // 关闭新增模版弹窗
    const handleAddTemplateModal = (value) => {
        if(value){
            if(disabledSave.value) {
                message.error('文件解析中,请稍等再提交')
                return
            }
            addTemplateFormRef.value.validate().then(async() => {
                if(formState.value.paramTotal !== Number(formState.value.numberSymbols)) {
                    message.error('参数数量不一致，请核对')
                    return
                }
                let data = {
                    objectKey: formState.value.objectKey,
                    id:chooseTemplateInfo.value.id,
                    paramNum: formState.value.paramNum,
                    paramTotal: formState.value.numberSymbols,
                }
                let res = await templateUpdate(data)
                if(res.data) {
                    message.success('更新成功')
                    addTemplateModal.value =  !addTemplateModal.value;
                    addTemplateFormRef.value.resetFields()
                }

            }).catch((err) => {
                addTemplateFormRef.value.scrollToField(err.errorFields[0].name);
            })
        }else {
            if(!formState.value.objectKey){
                addTemplateModal.value =  !addTemplateModal.value;
                addTemplateFormRef.value.resetFields()
                return
            }
            cancelSaveData()
            addTemplateFormRef.value.resetFields()
        }
    }
    // 取消上传
    const cancelSaveData= async()=> {
        try {
            let data = {
                objectKey:formState.value.objectKey,
            }
            let res = await templateCancel(data)
            if(res.code ===200 && res.data) {
                addTemplateModal.value =  !addTemplateModal.value;
            }
        }catch(err){

        }
    }
    // 模板历史记录
    const goHistoryTemplate = (val)=> {
        router.push({
            path: '/template/list/history',
            query: {
                id: val.id
            }
        })
    }
    // 根据id筛选出数组对象中的label
    const filterLabel = (arr, id) => {
        let result = [];
        result = arr.filter((item) => item.value === id);
        return result[0] && result[0].label;
    } 
    // 历史记录

    // 单条数据操作
    const openTipsHandleModal = ref(false);
    const tipHandleTitle = ref('');
    const tipHandleContent = ref('');
    const tipHandleState = ref('warning');
    const handleRecord = (type, record) => {
        openTipsHandleModal.value = true;
        tipHandleTitle.value = '提示信息';
        switch (type) {
            case 1:
                // 上架
                tipHandleState.value = 'success';
                tipHandleContent.value = '是否要上架该模板？';
                break;
            case 2:
                // 下架
                tipHandleState.value = 'drange';
                tipHandleContent.value = '是否要下架该模板？';
                break;
            case 3:
                // 删除
                tipHandleState.value = 'danger';
                tipHandleContent.value = '是否要删除该模板？';
                break;
            case 4:
                // 发布
                tipHandleState.value = 'success';
                tipHandleContent.value = '是否要发布该模板？';
                break;
            default:
                break;
        }
    };
    const handleModal = (value) => {
        if (value) {
            // 相关操作
        } else {
            openTipsHandleModal.value = false;
        }
    };

    // 弹窗模板信息变量
    const changeTemplateFormRef = ref(null);
    const openTipsTemplateInfoModal = ref(false);
    const templateFormData = ref({});
    const templateInfo = () => {
        openTipsTemplateInfoModal.value = true;
    };
    const handleTemplateInfoModal = (value) => {
        if (value) {
            changeTemplateFormRef.value.validateFields().then(() => {
                openTipsTemplateInfoModal.value = false;
            });
        } else {
            changeTemplateFormRef.value.resetFields();
            openTipsTemplateInfoModal.value = false;
        }
    };

    // 编辑文件
    const editFile = (file) => {
        openManageSetModal.value = !openManageSetModal.value;
        console.log('编辑', file);
    };
    // 服务设置
    const setPackage = (file) => {
        console.log('服务设置', file);
    };
    const labelCol = {
        style: {
            // width: '70px',
            marginRight: '6px',
        },
    };
    // 弹窗复制操作
    const onHandleChangeCopy = (index) => {
        data.value[index].visibleCopy = false
    }

    onBeforeMount(() => {
        //console.log('2.组件挂载页面之前执行----onBeforeMount')
    });
    onMounted(() => {
        handleSearch(templateListRef.value.searchKey);
        //console.log('3.-组件挂载到页面之后执行-------onMounted')
    });
</script>
<style scoped lang="scss">
    @import '../../../../assets/css/fixedGroup.scss';
    @import '@/assets/css/tabs.scss';
    .user-list {
        .status-tag {
            width: 52px;
            height: 22px;
            background: #fef1df;
            border-radius: 2px;
            text-align: center;
            line-height: 22px;
            font-size: 12px;
        }
        .pending-icon {
            background: #e8f7e3;
            color: #50b72a;
        }
        .long-time {
            font-size: 12px;
            line-height: 12px;
            color: #7c8294;
            margin-top: 5px;
        }
        .finish-icon {
            background: #fee9e9;
            color: #ff3e3e;
        }
        .stop-icon {
            background: #eeeff2;
            color: #7c8294;
        }
        .bind-icon {
            background: #fef1df;
            color: #ff8411;
        }
        .has-bind-icon {
            background: #dfecff;
            color: #4b74fe;
        }

        .tuning-tip {
            display: flex;
            align-items: flex-start;
            // width: 442px;
            // height: 42px;
            padding: 8px 0 5px 0;
            background: #fef1df;
            border-radius: 4px;
            padding-right: 26px;
            .success {
                color: #fe830f;
                margin: 0 9px 0 12px;
            }
            .tuning-tip-title {
                font-size: 14px;
                color: #21263f;
                line-height: 20px;
            }
        }
        .history-num {
            display: flex;
            align-items: center;
            cursor: pointer;
            color: #036b64;
            .num-icon {
                margin-left: 5px;
            }
        }
        .name-detail {
            width: 358px;
            background: #ffffff;
            border-radius: 4px;
            padding: 5px 12px;
            border: 1px solid #d2d5e1;
            p {
                font-size: 12px;
                color: #363b4d;
                line-height: 20px;
            }
        }
        .name-tip {
            font-size: 12px;
            color: #7c8294;
            line-height: 12px;
            margin-top: 8px;
        }
        .has-bind-clor {
            color: #036b64;
        }
        .operation-type {
            font-size: 12px;
            color: #363b4d;
            line-height: 12px;
        }
        .manage-detail {
            border: none;
        }
    }
    .handle-group-button {
        margin: 18px 0 8px 0;
        text-align: right;
        button {
            &:first-child {
                margin-right: 16px;
            }
        }
    }
    .template-content-modal {
        .tip-form-item {
            :deep(.ant-form-item-label){
                min-width: 90px !important;
                margin-right:   10px
            }
        }
    }
</style>
