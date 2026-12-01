<template>
    <div class="template-set">
        <div class="template-set-left">
            <ul class="template-set-left-ul">
                <li
                    :class="leftActive === item.value ? 'active' : ''"
                    v-for="item in LEFT_MENU"
                    :key="item.value"
                    @click="changeMenu(item)"
                    >{{ item.label }}</li
                >
            </ul>
        </div>
        <div class="template-set-right">
            <div class="loading-box" v-if="isLoading">
                <a-spin></a-spin>
            </div>
            <a-button type="primary" class="fixed-btn" @click="saveTemplate">保存模板</a-button>
            <div class="template-set-table">
                <a-table
                    v-if="tableData.length > 0"
                    :dataSource="tableData"
                    :columns="computedColumns['columns']"
                    bordered
                    size="small"
                    style="width: 100%; height: 100%"
                    :pagination="false"
                    :defaultExpandedRowKeys="defaultExpandedRowKeys"
                    :scroll="{ x: 800, y: scrollHeight }"
                    :rowKey="'id'"
                    @expandedRowsChange="expandedRowsChangeEvent"
                    :row-class-name="(_record, index) => (index % 2 === 1 ? 'table-striped' : null)"
                >
                    <template #title>
                        <span style="color: #036b64; font-weight: 500; line-height: 2">{{
                            computedColumns['title']
                        }}</span>
                    </template>
                    <template #headerCell="{ column }">
                        <p class="self_table_title">{{ column.title }}</p>
                    </template>
                    <template #bodyCell="{ column, record, index }">
                        <div class="cell-wrapper">
                            <template v-if="column.dataIndex == 'itemNumber'">
                                <a-dropdown :trigger="['contextmenu']">
                                    <div class="serial-number serial-number-line">
                                        <a-tooltip title="右键进行相关操作">
                                            {{ record[column.dataIndex] }}
                                        </a-tooltip>
                                        <template v-for="item in record['tier']">
                                            <i
                                                v-if="item !== record['tier']"
                                                class="serial-number-dot"
                                                :style="{ left: (item + 1) * 18 + 'px' }"
                                            ></i>
                                        </template>
                                    </div>
                                    <template #overlay>
                                        <a-menu>
                                            <!-- <a-menu-item
                                                key="addChild"
                                                @click="handleMenuClick('addChild', record, index)"
                                            >
                                                <span>添加子项</span>
                                            </a-menu-item>
                                            <a-menu-item
                                                key="addSibling"
                                                @click="
                                                    handleMenuClick('addSibling', record, index)
                                                "
                                            >
                                                <span>添加平级项</span>
                                            </a-menu-item>
                                            <a-menu-item
                                                key="upItem"
                                                @click="handleMenuClick('moveUp', record, index)"
                                            >
                                                <span>上移</span>
                                            </a-menu-item>
                                            <a-menu-item
                                                key="downItem"
                                                @click="handleMenuClick('moveDown', record, index)"
                                            >
                                                <span>下移</span>
                                            </a-menu-item> -->
                                            <a-menu-item
                                                key="delItem"
                                                style="color: red"
                                                @click="handleMenuClick('delete', record, index)"
                                            >
                                                <span class="warning-item">删除</span>
                                            </a-menu-item>
                                            <template v-if="leftActive !== 4 && !record.children">
                                                <a-menu-divider />
                                                <a-menu-item
                                                    key="addPrice"
                                                    @click="handleAddPrice(record, index)"
                                                >
                                                    <span>添加定额</span>
                                                </a-menu-item>
                                                <a-menu-item
                                                    key="delPrice"
                                                    style="color: red"
                                                    @click="handleDelPrice(record)"
                                                >
                                                    <span class="warning-item">删除定额</span>
                                                </a-menu-item>
                                            </template>
                                        </a-menu>
                                    </template>
                                </a-dropdown>
                            </template>
                            <template
                                v-else-if="
                                    (column.dataIndex == 'unitPrice' ||
                                        column.dataIndex == 'installUnitFee') &&
                                    leftActive !== 4 &&
                                    !record.children
                                "
                            >
                                <template
                                    v-if="
                                        record['itemQuotaReqList'] &&
                                        record['itemQuotaReqList'].length
                                    "
                                >
                                    <div
                                        class="serial-number"
                                        @dblclick="dblClickEvent(record, index)"
                                    >
                                        <a-tooltip
                                            :title="`${
                                                record['itemQuotaReqList'] &&
                                                record['itemQuotaReqList'].length
                                                    ? '关联定额自动计算，'
                                                    : ''
                                            }双击可手动调整价格`"
                                        >
                                            自动计算
                                        </a-tooltip>
                                    </div>
                                </template>
                                <template v-else>
                                    <template v-if="leftActive == 2">
                                        <a-input
                                            v-model:value.trim="record.installUnitFee"
                                            style="width: 100%"
                                            @blur="record.isEdit = false"
                                        ></a-input>
                                    </template>
                                    <!-- 针对单价 -->
                                    <a-input
                                        v-else
                                        v-model:value.trim="record.unitPrice"
                                        style="width: 100%"
                                        @blur="record.isEdit = false"
                                    ></a-input>
                                </template>
                            </template>
                            <template v-else-if="column.dataIndex == 'itemQuotaReqList'">
                                <a-dropdown :trigger="['contextmenu']">
                                    <!-- <a-tooltip title="点击查看关联定额详细信息" placement="top"> -->
                                    <div
                                        v-if="!record.children"
                                        @dblclick.prevent="handleAddPrice(record, index)"
                                        style="
                                            position: absolute;
                                            top: 0;
                                            width: 100%;
                                            height: 100%;
                                            display: flex;
                                            align-items: center;
                                            flex-wrap: wrap;
                                        "
                                    >
                                        <div
                                            v-if="
                                                record.itemQuotaReqList &&
                                                Array.isArray(record.itemQuotaReqList)
                                            "
                                            style="cursor: pointer"
                                            @click.stop="openPriceModal(record)"
                                        >
                                            <i v-for="(item, itemIndex) in record.itemQuotaReqList">
                                                {{ item['quotaCode']
                                                }}{{
                                                    itemIndex < record.itemQuotaReqList.length - 1
                                                        ? '，'
                                                        : ''
                                                }}
                                            </i>
                                        </div>
                                    </div>
                                    <template #overlay>
                                        <a-menu>
                                            <a-menu-item
                                                key="copy"
                                                @click.stop="handleCopyEvent(record, index)"
                                                >复制</a-menu-item
                                            >
                                            <a-menu-item
                                                key="paste"
                                                @click.stop="handlePasteEvent(record, index)"
                                                >粘贴</a-menu-item
                                            >
                                        </a-menu>
                                    </template>

                                    <!-- </a-tooltip> -->
                                </a-dropdown>
                            </template>
                            <template v-else>
                                <!-- input模块 -->
                                <template v-if="column.type === 'input'">
                                    <template
                                        v-if="!record.children || column.dataIndex == 'itemName'"
                                    >
                                        <!-- 为了单独处理自动逻辑需要给特殊字段进行特殊处理 -->
                                        <template
                                            v-if="
                                                leftActive === 4 &&
                                                (column.dataIndex === 'unitPrice' ||
                                                    column.dataIndex == 'quantity')
                                            "
                                        >
                                            <span
                                                v-if="
                                                    record.autoCalculate ||
                                                    (record.calculateWay == '基数X费率' &&
                                                        column.dataIndex == 'unitPrice')
                                                "
                                                >自动计算</span
                                            >
                                            <a-input
                                                v-else
                                                @blur="calculateTotalPriceEvent(record)"
                                                :placeholder="column.placeholder"
                                                v-model:value="record[column.dataIndex]"
                                            />
                                        </template>
                                        <template v-else>
                                            <a-input
                                                @blur="calculateTotalPriceEvent(record)"
                                                :placeholder="column.placeholder"
                                                v-model:value="record[column.dataIndex]"
                                            />
                                        </template>
                                    </template>
                                </template>
                                <!-- select模块 -->
                                <template v-else-if="column.type === 'select' && !record.children">
                                    <template v-if="leftActive == 4">
                                        <!-- 单独处理计算方式相关逻辑 -->
                                        <a-select
                                            :disabled="record.autoCalculate"
                                            @change="handleChangeCalculateWayEvent(record)"
                                            allowClear
                                            style="width: 100%"
                                            v-model:value="record[column.dataIndex]"
                                            :options="column.options"
                                        ></a-select>
                                    </template>
                                    <a-select
                                        v-else
                                        allowClear
                                        style="width: 100%"
                                        v-model:value="record[column.dataIndex]"
                                        :options="column.options"
                                    ></a-select>
                                </template>
                                <a-checkbox
                                    v-else-if="column.type === 'checkbox' && !record.children"
                                    @change="handleChangeSelectEvent(record)"
                                    v-model:checked="record[column.dataIndex]"
                                ></a-checkbox>
                                <span v-else-if="column.type === 'text'">{{
                                    record[column.dataIndex]
                                }}</span>
                                <span v-else-if="!record.children">{{
                                    record[column.dataIndex]
                                }}</span>
                                <!-- </template> -->
                            </template>
                        </div>
                    </template>
                </a-table>
                <div class="no-result" v-else>
                    <img src="@/assets/img/no-result-bg.png" alt="" />
                    <p>暂无数据</p>
                </div>
            </div>

            <!-- 关联定额模块 -->
            <a-drawer
                :placement="'bottom'"
                :visible="visible"
                :get-container="false"
                :style="{ position: 'absolute' }"
                @close="
                    visible = false;
                    selectedData = null;
                "
            >
                <template #title>
                    关联定额
                    <a-tooltip title="点击定额项可查看定额费用项" placement="bottom"
                        ><question-circle-outlined
                    /></a-tooltip>
                </template>
                <template #extra>
                    <a-button type="primary" @click="handleAddPrice(selectedData)"
                        >添加关联定额</a-button
                    >
                </template>
                <div class="a-drawer-content">
                    <a-table
                        :customRow="customRow"
                        :scroll="{ y: 550 }"
                        :columns="PRICECOLUMNS"
                        :dataSource="
                            selectedData && selectedData.itemQuotaReqList
                                ? JSON.parse(JSON.stringify(selectedData.itemQuotaReqList))
                                : []
                        "
                        :pagination="false"
                        :row-class-name="
                            (_record, index) => (_record['selected'] ? 'table-selected' : null)
                        "
                    >
                        <template #bodyCell="{ column, record, index }">
                            <template
                                v-if="
                                    column.dataIndex == 'manualFactor' ||
                                    column.dataIndex == 'materialFactor' ||
                                    column.dataIndex == 'machineryFactor'
                                "
                            >
                                <a-input-number
                                    :controls="false"
                                    :step="0.001"
                                    style="color: #036b64; width: 100%"
                                    @click="
                                        (e) => {
                                            e.stopPropagation();
                                        }
                                    "
                                    @blur.stop="changeValue(record, index, column.dataIndex)"
                                    v-model:value="record[column.dataIndex]"
                                ></a-input-number>
                            </template>
                            <template v-else-if="column.dataIndex == 'quantity'">
                                <a-input-number
                                    :controls="false"
                                    :step="0.001"
                                    style="color: #036b64; width: 100%"
                                    @blur.stop="changeValue(record, index, column.dataIndex)"
                                    @click="
                                        (e) => {
                                            e.stopPropagation();
                                        }
                                    "
                                    v-model:value="record[column.dataIndex]"
                                ></a-input-number>
                            </template>
                            <template v-else>
                                <div
                                    class="warning-item"
                                    @click.stop="handleDelPriceItem(record, index)"
                                    v-if="column.dataIndex == 'operation'"
                                >
                                    <span class="warning-item-span-del">移除</span>
                                </div>
                                <span v-else>{{ record[column.dataIndex] }}</span>
                            </template>
                        </template>
                        <template #footer v-if="quotaPriceTableData.length">
                            <h4 style="margin-bottom: 12px; font-weight: bolder">定额费用项</h4>
                            <a-table
                                :dataSource="quotaPriceTableData.filter(ele => ele.quantity)"
                                :pagination="false"
                                :columns="[
                                    {
                                        title: '费用编码',
                                        dataIndex: 'unitPriceCode',
                                    },
                                    {
                                        title: '费用名称',
                                        dataIndex: 'unitPriceName',
                                    },
                                    {
                                        title: '类型',
                                        dataIndex: 'unitPriceFirstCategory',
                                    },
                                    {
                                        title: '型号',
                                        dataIndex: 'model',
                                    },
                                    {
                                        title: '单位',
                                        dataIndex: 'unit',
                                    },
                                    {
                                        title: '单价/元',
                                        dataIndex: 'unitPrice',
                                    },
                                    {
                                        title: '数量',
                                        dataIndex: 'quantity',
                                    },
                                ]"
                            >
                                <template #bodyCell="{ column, record, index }">
                                    <div
                                        v-if="column.dataIndex == 'unitPriceFirstCategory'"
                                        style="padding: 8px 0"
                                    >
                                        {{
                                            getFirstCategoryName[record['unitPriceFirstCategory']]
                                        }}</div
                                    >
                                    <span v-else>{{ record[column.dataIndex] }}</span>
                                </template>
                            </a-table>
                        </template>
                    </a-table>
                </div>
            </a-drawer>
        </div>
        <!-- 定额模块 -->
        <a-modal
            :maskClosable="false"
            v-model:open="addPriceVisible"
            :width="1000"
            :wrap-style="{ overflow: 'hidden' }"
        >
            <template #title>
                <div ref="modalTitleRef" style="width: 100%; cursor: move">添加定额</div>
            </template>
            <template #footer>
                <a-button key="back" @click="addPriceVisible = false">取消</a-button>
                <a-button key="submit" type="primary" @click="replacehandleOk">确定</a-button>
            </template>
            <template #modalRender="{ originVNode }">
                <div :style="transformStyle">
                    <component :is="originVNode"></component>
                </div>
            </template>
            <addPriceVue ref="addPriceRef"></addPriceVue>
        </a-modal>
        <!-- 替换项模块 -->
        <a-modal
            :maskClosable="false"
            v-model:open="replacePriceVisible"
            title="选择替换项"
            :width="1000"
            @ok="handleReplaceOk"
        >
            <replacePrice ref="replacePriceRef" :resourceData="replacePriceData"></replacePrice>
        </a-modal>
    </div>
</template>

<script setup>
    import {
        ref,
        onBeforeMount,
        onMounted,
        computed,
        createVNode,
        watch,
        nextTick,
        watchEffect,
        toRef,
    } from 'vue';
    import { useRoute, useRouter } from 'vue-router';
    import { message, Modal } from 'ant-design-vue';
    import { treeDataOperator } from '@/utils/handleTreeNodeData';
    import addPriceVue from './addPrice.vue';
    import replacePrice from './replacePrice.vue';
    import {
        getConstructionServiceTree,
        saveConstructionServiceTree,
        getDeviceInstallTree,
        saveDeviceInstallTree,
        getConstructionTree,
        saveConstructionTree,
        getOtherCostTree,
        saveOtherCostTree,
        getReplaceItem,
        getQuotaPriceByCode,
        getQuotaPriceByQuotaCode,
    } from '@/api/modules/sourceData/estimateProject.js';
    import { flattenTree, arrayToTree } from '@/utils/treeFormateArray.js';
    import { QuestionCircleOutlined } from '@ant-design/icons-vue';
    import { useDraggable } from '@vueuse/core';

    const scrollHeight = ref(500);
    const route = useRoute();
    const addPriceVisible = ref(false);
    const replacePriceVisible = ref(false);
    const visible = ref(false);
    const addPriceRef = ref(null);
    const replacePriceRef = ref(null);
    const replacePriceData = ref(null); // 替换项数据常量
    const modalTitleRef = ref(null); // 拖拽元素常量
    const { x, y, isDragging } = useDraggable(modalTitleRef);
    const startX = ref(0);
    const startY = ref(0);
    const startedDrag = ref(false);
    const transformX = ref(0);
    const transformY = ref(0);
    const preTransformX = ref(0);
    const preTransformY = ref(0);
    const dragRect = ref({
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
    });

    const getFirstCategoryName = {
        P0001: '人工',
        P0002: '材料',
        P0005: '机械',
    };
    // 左侧菜单
    const LEFT_MENU = [
        {
            label: '施工辅助工程',
            value: 1,
            title: '一、施工辅助工程',
            columns: [
                {
                    title: '编号',
                    dataIndex: 'itemNumber',
                    width: 180,
                    fixed: 'left',
                    resizable: true,
                },
                {
                    title: '名称',
                    dataIndex: 'itemName',
                    type: 'input',
                    width: 320,
                    fixed: 'left',
                    resizable: true,
                },
                {
                    title: '单位',
                    dataIndex: 'unit',
                    type: 'input',
                    width: 160,
                    resizable: true,
                },
                {
                    title: '数量',
                    dataIndex: 'quantity',
                    type: 'input',
                    width: '160px',
                },
                {
                    title: '单价/元',
                    dataIndex: 'unitPrice',
                    width: '160px',
                },
                {
                    title: '合计/万元',
                    dataIndex: 'totalPrice',
                    width: '160px',
                },
                // {
                //     title: '单价编号',
                //     dataIndex: 'priceCode',
                //     width: '160px',
                // },
                {
                    title: '定额编号',
                    dataIndex: 'itemQuotaReqList',
                    width: '160px',
                },
                {
                    title: '备注',
                    dataIndex: 'remarks',
                    type: 'input',
                    width: '160px',
                },
                {
                    title: '标记',
                    dataIndex: 'tag',
                    type: 'input',
                    width: '120px',
                },
            ],
        },
        {
            label: '设备及安装工程',
            value: 2,
            title: '二、设备及安装工程',
            columns: [
                {
                    title: '编号',
                    dataIndex: 'itemNumber',
                    width: 180,
                    fixed: 'left',
                },
                {
                    title: '名称',
                    dataIndex: 'itemName',
                    type: 'input',
                    width: 320,
                    fixed: 'left',
                },
                {
                    title: '单位',
                    dataIndex: 'unit',
                    type: 'input',
                    width: 160,
                },
                {
                    title: '数量',
                    dataIndex: 'quantity',
                    type: 'input',
                    width: 160,
                },
                {
                    title: '单价/元',
                    dataIndex: 'unitPrice',
                    children: [
                        {
                            title: '设备费',
                            dataIndex: 'equipmentUnitFee',
                            width: 160,
                            type: 'input',
                        },
                        {
                            title: '安装费',
                            dataIndex: 'installUnitFee',
                            width: 160,
                            type: 'input',
                        },
                        {
                            title: '装置性材料费',
                            dataIndex: 'materialsUnitFee',
                            width: 160,
                            type: 'input',
                        },
                        {
                            title: '甲供装置性材料费',
                            dataIndex: 'supplyMaterialsUnitFee',
                            width: 160,
                            type: 'input',
                        },
                        // {
                        //     title: '单价编号',
                        //     dataIndex: 'priceCode',
                        //     width: 160,
                        // },
                        {
                            title: '定额编号',
                            dataIndex: 'itemQuotaReqList',
                            width: 160,
                        },
                    ],
                },
                {
                    title: '合计/万元',
                    dataIndex: 'age',
                    children: [
                        {
                            title: '设备费',
                            dataIndex: 'equipmentTotalFee',
                            width: 160,
                        },
                        {
                            title: '安装费',
                            dataIndex: 'installTotalFee',
                            width: 160,
                        },
                        {
                            title: '装置性材料费',
                            dataIndex: 'materialsTotalFee',
                            width: 160,
                        },
                        {
                            title: '甲供装置性材料费',
                            dataIndex: 'supplyMaterialsTotalFee',
                            width: 160,
                        },
                    ],
                },
                {
                    title: '合计/万元',
                    dataIndex: 'totalPrice',
                    width: 160,
                },
                {
                    title: '备注',
                    dataIndex: 'remarks',
                    width: 160,
                    type: 'input',
                },
                {
                    title: '标记',
                    dataIndex: 'tag',
                    width: 160,
                    type: 'input',
                },
            ],
        },
        {
            label: '建筑工程',
            value: 3,
            title: '三、建筑工程',
            columns: [
                {
                    title: '编号',
                    dataIndex: 'itemNumber',
                    width: 180,
                    fixed: 'left',
                },
                {
                    title: '名称',
                    dataIndex: 'itemName',
                    width: 320,
                    type: 'input',
                    fixed: 'left',
                },
                {
                    title: '单位',
                    dataIndex: 'unit',
                    width: 120,
                    type: 'input',
                },
                {
                    title: '数量',
                    dataIndex: 'quantity',
                    width: 120,
                    type: 'input',
                },
                {
                    title: '单价/元',
                    dataIndex: 'unitPrice',
                    width: 120,
                },
                {
                    title: '合计/万元',
                    dataIndex: 'totalPrice',
                    width: 120,
                },
                // {
                //     title: '单价编号',
                //     dataIndex: 'priceCode',
                //     width: 120,
                // },
                {
                    title: '定额编号',
                    dataIndex: 'itemQuotaReqList',
                    width: 160,
                },
                {
                    title: '备注',
                    dataIndex: 'remarks',
                    width: 160,
                    type: 'input',
                },
                {
                    title: '标记',
                    dataIndex: 'tag',
                    width: 160,
                    type: 'input',
                },
            ],
        },
        {
            label: '其他费用',
            value: 4,
            title: '四、其他费用',
            columns: [
                {
                    title: '编号',
                    dataIndex: 'itemNumber',
                    width: 180,
                },
                {
                    title: '工程或费用名称',
                    dataIndex: 'itemName',
                    type: 'input',
                    width: 320,
                },
                {
                    title: '单位',
                    dataIndex: 'unit',
                    type: 'input',
                    width: 120,
                },
                {
                    title: '计算方式',
                    dataIndex: 'calculateWay',
                    type: 'select',
                    width: 140,
                    options: [
                        {
                            label: '数量×单价',
                            value: '数量X单价',
                        },
                        {
                            label: '基数×费率',
                            value: '基数X费率',
                        },
                    ],
                },
                {
                    title: '费率（%）/数量',
                    dataIndex: 'quantity',
                    type: 'input',
                    width: 120,
                },
                {
                    title: '计算基础（万元）/单价（元）',
                    dataIndex: 'unitPrice',
                    type: 'input',
                    width: 140,
                },
                {
                    title: '合计/万元',
                    dataIndex: 'totalPrice',
                    width: 140,
                },
                {
                    title: '自动计算',
                    dataIndex: 'autoCalculate',
                    type: 'checkbox',
                    width: 100,
                },
                {
                    title: '增值税率（%）',
                    dataIndex: 'vatRate',
                    type: 'input',
                    width: 120,
                },
                {
                    title: '备注',
                    dataIndex: 'remarks',
                    type: 'input',
                    width: 120,
                },
                {
                    title: '标记',
                    dataIndex: 'tag',
                    type: 'input',
                    width: 120,
                },
            ],
        },
    ];
    // 关联定额表头
    const PRICECOLUMNS = [
        {
            title: '定额编码',
            dataIndex: 'quotaCode',
            width: 100,
            fixed: 'left',
        },
        {
            title: '定额名称',
            dataIndex: 'quotaName',
            width: 200,
            fixed: 'left',
        },
        {
            title: '单位',
            dataIndex: 'unit',
            width: 120,
        },
        {
            title: '数量',
            dataIndex: 'quantity',
            width: 120,
        },
        {
            title: '人工系数',
            dataIndex: 'manualFactor',
            width: 120,
        },
        {
            title: '材料系数',
            dataIndex: 'materialFactor',
            width: 120,
        },
        {
            title: '机械系数',
            dataIndex: 'machineryFactor',
            width: 120,
        },
        {
            title: '操作',
            dataIndex: 'operation',
            width: 110,
        },
    ];
    // 默认展开行
    const defaultExpandedRowKeys = ref([]);
    // 左侧菜单选中
    const leftActive = ref(1);
    // 左侧菜单选择
    const changeMenu = (val) => {
        console.log(val);
        leftActive.value = val.value;
        visible.value = false;
    };
    const tableHeadData = ref([]);
    // 右侧表格数据
    const tableData = ref([]);
    // 右侧操作数据
    const selectedData = ref(null);
    // 复制操作数据
    const copyData = ref(null);
    const computedColumns = computed(() => {
        let result = LEFT_MENU.filter((m) => m.value === leftActive.value);
        return result[0];
    });
    const isLoading = ref(false);
    // 定额下费用项数据
    const quotaPriceTableData = ref([]);
    // 定额双击
    const dblClickEvent = (record, index) => {
        selectedData.value = record;
        console.log('定额双击', record, index);
        // if (record.price) {
        if (selectedData.value.itemQuotaReqList && selectedData.value.itemQuotaReqList.length) {
            Modal.confirm({
                title: '提示',
                content: createVNode(
                    'div',
                    {
                        style: '',
                    },
                    `手动调整${leftActive.value == 2 ? '安装费' : '单价'}将清除该费用项所有的定额，确定改为手动调整么`,
                ),
                onOk() {
                    console.log('OK');
                    selectedData.value.isEdit = true;
                    selectedData.value.itemQuotaReqList = [];
                    selectedData.value.quotaSwapPriceReqList = [];
                },
                onCancel() {
                    console.log('Cancel');
                },
                class: 'test',
            });
        } else {
            selectedData.value.isEdit = true;
            selectedData.value.itemQuotaReqList = [];
        }

        // }
    };
    // 定额复制
    const handleCopyEvent = (record) => {
        if (record.children && record.children.length) {
            message.warning('请选择最后一级数据进行相关操作！');
            return false;
        }
        if (record.itemQuotaReqList && record.itemQuotaReqList.length > 0) {
            copyData.value = JSON.parse(JSON.stringify(record));
            message.success('复制成功！');
        } else {
            message.warning('暂无可复制的定额数据');
        }
    };
    // 定额粘贴
    const handlePasteEvent = (record) => {
        if (record.children && record.children.length) {
            message.warning('请选择最后一级数据进行相关操作！');
            return false;
        }
        if (copyData.value) {
            selectedData.value = record;
            selectedData.value.itemQuotaReqList = JSON.parse(
                JSON.stringify(copyData.value.itemQuotaReqList),
            );
            selectedData.value.quotaSwapPriceReqList = JSON.parse(
                JSON.stringify(copyData.value.quotaSwapPriceReqList),
            );
            selectedData.value.unitPrice = null;
            selectedData.value.isPaste = copyData.value;
            console.log(copyData.value, '复制源');
            console.log(selectedData.value, '粘贴目标');
            message.success('粘贴成功！');
        } else {
            message.warning('暂无可粘贴的定额数据');
        }
    };
    // 把选中的数据里面特定字段置空
    const handleEmptyFieldsValue = (notProcessedFields) => {
        const notProcessedFieldsList = notProcessedFields || [];
        const handleData = { ...selectedData.value };
        for (const key in handleData) {
            if (Object.hasOwnProperty.call(handleData, key)) {
                if (!notProcessedFieldsList.includes(key)) {
                    handleData[key] = null;
                }
            }
        }
        handleData['itemQuotaReqList'] = [];
        handleData['quotaSwapPriceReqList'] = [];

        const arrList = flattenTree(tableData.value);
        const findIndex = arrList.findIndex((item) => item.itemNumber == handleData['itemNumber']);
        if (findIndex > -1) {
            arrList[findIndex] = handleData;
            tableData.value = arrayToTree(arrList);
        }
        console.log(tableData.value);
    };

    const changeValue = (record, index, key) => {
        console.log(record, index, key);
        selectedData.value.itemQuotaReqList[index][key] = record[key];
    };
    // 处理菜单点击
    const handleMenuClick = (key, data, index) => {
        selectedData.value = data;
        console.log(key, data, index);
        let newNode = null;
        if (key === 'addChild' || key === 'addSibling') {
            newNode = {
                itemName: '新的费用项',
                estimateTemplateId: data.estimateTemplateId,
                parentId: key === 'addChild' ? data.id : data.parentId,
                parentItemNumber: key === 'addChild' ? data.itemNumber : data.parentItemNumber,
            };
        }
        if (key === 'delete') {
            Modal.confirm({
                title: '提示',
                content: '确定删除该分类及其所属的费用项么',
                okText: '确定',
                cancelText: '取消',
                onOk: () => {
                    tableData.value = treeDataOperator(tableData.value, data['itemNumber'], key);
                    addSerialNumbers(tableData.value);
                },
            });
            return;
        }
        if (key === 'addChild') {
            // 添加了子项，就要把当前项的部分数据清空
            console.log(selectedData.value);
            handleEmptyFieldsValue([
                'id',
                'level',
                'parentId',
                'parentItemNumber',
                'itemName',
                'itemNumber',
                'itemQuotaReqList',
                'quotaSwapPriceReqList',
                'tier',
                'estimateTemplateId',
            ]);
        }
        // 重新处理数据添加序号
        tableData.value = treeDataOperator(tableData.value, data['itemNumber'], key, newNode);
        console.log('tableData.value', tableData.value);
        addSerialNumbers(tableData.value);
    };
    // 给数据添加序号
    const addSerialNumbers = (nodes, parentSerial = '', parentNodes) => {
        // defaultExpandAllRows.value = false;
        if (!nodes || !nodes.length) return;

        for (let i = 0; i < nodes.length; i++) {
            if (i == 0 && defaultExpandedRowKeys.value.length == 0) {
                defaultExpandedRowKeys.value = [nodes[i].id];
            }
            const itemNumber = parentSerial ? `${parentSerial}.${i + 1}` : `${i + 1}`;
            nodes[i].itemNumber = itemNumber;
            nodes[i].tier = itemNumber.split('.').length;
            parentNodes && (nodes[i].parentItemNumber = parentNodes['itemNumber']);
            if (nodes[i].children && nodes[i].children.length) {
                addSerialNumbers(nodes[i].children, itemNumber, nodes[i]);
            } else {
                nodes[i].children && delete nodes[i].children;
            }
            if (i == 0) {
                defaultExpandedRowKeys.value.push(nodes[i].id);
            }
        }
    };
    // 添加定额
    const handleAddPrice = (record) => {
        selectedData.value = record;
        addPriceVisible.value = true;
        addPriceRef.value && addPriceRef.value.resetEvent();
    };
    // 删除所有定额
    const handleDelPrice = (record, index) => {
        selectedData.value = record;
        if (index || index == 0) {
            selectedData.value.itemQuotaReqList.splice(index, 1);
        } else {
            Modal.confirm({
                title: '提示',
                content: '确定清除该费用项所有的定额么',
                okText: '确定',
                cancelText: '取消',
                onOk() {
                    selectedData.value.itemQuotaReqList = [];
                    selectedData.value.quotaSwapPriceReqList = [];
                },
            });
        }
    };
    // 移除定额
    const handleDelPriceItem = (record, index) => {
        // 移除定额的时候需要校验quotaSwapPriceReqList字段里面是否有当前定额的替换费用项
        const currentQuotaCode = selectedData.value.itemQuotaReqList[index].quotaCode;
        if (
            selectedData.value.quotaSwapPriceReqList &&
            selectedData.value.quotaSwapPriceReqList.length
        ) {
            for (
                let quotaCodeIndex = 0;
                quotaCodeIndex < selectedData.value.quotaSwapPriceReqList.length;
                quotaCodeIndex++
            ) {
                if (
                    selectedData.value.quotaSwapPriceReqList[quotaCodeIndex].quotaCode ===
                    currentQuotaCode
                ) {
                    selectedData.value.quotaSwapPriceReqList.splice(quotaCodeIndex, 1);
                }
            }
        }
        quotaPriceTableData.value = [];
        if (selectedData.value.itemQuotaReqList && selectedData.value.itemQuotaReqList.length) {
            selectedData.value.itemQuotaReqList = selectedData.value.itemQuotaReqList.filter(
                (item) => item.quotaCode !== currentQuotaCode,
            );
        }

        console.log('selectedData.value', selectedData.value);
    };
    // 打开定额抽屉
    const openPriceModal = (record) => {
        quotaPriceTableData.value = [];
        selectedData.value = record;
        console.log(selectedData.value);
        visible.value = true;
    };
    // 获取定额项
    const replacehandleOk = async (value, datas) => {
        console.log(datas, 'datas', value);
        const quotaData = datas ? datas : addPriceRef.value.getSelectionData();
        console.log(quotaData, '新的定额');
        if (quotaData.length) {
            const res = await getReplaceItem(
                quotaData[0]['quotaCatalogId'],
                quotaData[0]['quotaCode'],
            );
            if (res.code == 200 && res.data) {
                if (
                    (res.data.quotaPriceList && res.data.quotaPriceList.length) ||
                    (res.data.priceMap && Object.keys(res.data.priceMap).length)
                ) {
                    // 存在替换项的情况下，展示替换弹窗
                    replacePriceData.value = res.data;
                    replacePriceVisible.value = true;
                } else {
                    console.log('不存在替换项');
                    replacePriceData.value = null;
                    // 不存在替换项直接添加定额
                    quotaData.forEach((item) => {
                        item['manualFactor'] = 1.0;
                        item['materialFactor'] = 1.0;
                        item['machineryFactor'] = 1.0;
                        item['quantity'] = 1.0;
                    });
                    if (!selectedData.value.itemQuotaReqList) {
                        selectedData.value.itemQuotaReqList = [];
                    }
                    console.log('我要添加的定额：', quotaData);

                    const findQuotaCodeIndex = selectedData.value.itemQuotaReqList.findIndex(
                        (item) => {
                            return item.quotaCode === quotaData[0].quotaCode;
                        },
                    );
                    // 如果定额已存在，则不添加
                    if (findQuotaCodeIndex == -1) {
                        selectedData.value.itemQuotaReqList = [
                            ...new Set([...selectedData.value.itemQuotaReqList, ...quotaData]),
                        ];
                    } else {
                        message.warning('请勿重复添加定额');
                    }
                    console.log(selectedData.value);
                    addPriceVisible.value = false;
                    if (leftActive.value == 2) {
                        // 安装费置空
                        selectedData.value['installUnitFee'] = null;
                    } else {
                        // 单价置空
                        selectedData.value['unitPrice'] = null;
                    }
                }
            }
        }
    };
    // 获取要替换的定额项
    const handleReplaceOk = async () => {
        console.log(replacePriceData.value, '----1212---');
        console.log(selectedData.value);
        const getReplacePriceData = replacePriceRef.value.getSelectionData();
        if (getReplacePriceData && getReplacePriceData.length) {
            console.log('getReplacePriceData', getReplacePriceData);
            const quotaData = addPriceRef.value.getSelectionData();
            getReplacePriceData.forEach(async (item) => {
                if (item['isNeedAddQuota']) {
                    console.log('需要添加定额:', item);
                    console.log(selectedData.value.itemQuotaReqList);
                    if (!selectedData.value.itemQuotaReqList) {
                        quotaData.push(item['selectedRowData'][0]);
                    } else {
                        const findQuotaCodeIndex = selectedData.value.itemQuotaReqList.findIndex(
                            (ele) => ele.quotaCode === item['selectedRowData'][0]['quotaCode'],
                        );
                        if (findQuotaCodeIndex == -1) {
                            console.log(item['selectedRowData'][0]);
                            const res = await getReplaceItem(
                                item['selectedRowData'][0]['quotaCatalogId'],
                                item['selectedRowData'][0]['quotaCode'],
                            );
                            if (res.code == 200 && res.data) {
                                console.log(selectedData.value, '---1236---');
                                if (
                                    (res.data.quotaPriceList && res.data.quotaPriceList.length) ||
                                    (res.data.priceMap && Object.keys(res.data.priceMap).length)
                                ) {
                                    // 存在替换项的情况下，展示替换弹窗
                                    // quotaData.push(item['selectedRowData'][0]);
                                    console.log(getReplacePriceData, '什么几把玩意');
                                    replacePriceVisible.value = true;
                                    replacePriceData.value = res.data;
                                    // replacehandleOk(null,item['selectedRowData']);
                                } else {
                                }
                            }
                        }
                        quotaData.push(item['selectedRowData'][0]);
                    }
                }
            });
            quotaData.forEach((item) => {
                item['manualFactor'] = 1.0;
                item['materialFactor'] = 1.0;
                item['machineryFactor'] = 1.0;
                item['quantity'] = 1.0;
            });
            console.log('最后要添加定额的数据', quotaData);
            console.log(selectedData.value.itemQuotaReqList);
            quotaData[quotaData.length - 1]['replaceQuotaList'] = getReplacePriceData;
            // 添加定额
            if (!selectedData.value.itemQuotaReqList) {
                selectedData.value.itemQuotaReqList = [];
            }
            selectedData.value.itemQuotaReqList = [
                ...new Set([...selectedData.value.itemQuotaReqList, ...quotaData]),
            ];
            // 添加替换费用项数据
            if (!selectedData.value.quotaSwapPriceReqList) {
                selectedData.value.quotaSwapPriceReqList = [];
            }
            selectedData.value.quotaSwapPriceReqList = [
                ...new Set([...selectedData.value.quotaSwapPriceReqList, ...getReplacePriceData]),
            ];
            addPriceVisible.value = false;
            replacePriceVisible.value = false;
            if (leftActive.value == 2) {
                // 安装费置空
                selectedData.value['installUnitFee'] = null;
            } else {
                // 单价置空
                selectedData.value['unitPrice'] = null;
            }
        }
    };
    const specialQuotaList = ['AZ1011','AZ1012','AZ1013','AZ1014','AZ1015','AZ1016','AZ1017','AZ1018','AZ1019','AZ1020','AZ1039','AZ1040','AZ1041','AZ1042','AZ1043','AZ1044','AZ1045','AZ1046'];
    const specialModel = ['600t', '800t', '1000t', '1200t'];
    // 请求某个定额中的费用项
    const getQuotaPrice = async (quotaCatalogId, quotaCode, record) => {
        console.log(quotaCatalogId, quotaCode, record, '-----获取某个定额中的费用项');
        console.log(selectedData.value, '选中的');
        if (
            (record.replaceQuotaList && record.replaceQuotaList.length) ||
            selectedData.value.isPaste
        ) {
            // 手动添加的定额存在替换费用项情况，需要处理费用项
            const res = await getQuotaPriceByCode(quotaCatalogId, quotaCode);
            if (res.code == 200 && res.data) {
                console.log(res.data, '所有费用项');
                console.log(record);
                console.log(selectedData.value.isPaste);
// https://testmapi.wh-ge.com/admin-api/basic/quota-price/getEstimatePriceByQuotaCode/1/JZ2036
                if (selectedData.value.isPaste && selectedData.value.isPaste.quotaCodes) {
                    const res = await getQuotaPriceByQuotaCode(
                        quotaCatalogId,
                        selectedData.value.isPaste.id,
                        leftActive.value,
                        quotaCode,
                    );
                    if (res.code == 200 && res.data) {
                        quotaPriceTableData.value = res.data || [];
                    }
                } else {
                    if (record.replaceQuotaList && record.replaceQuotaList.length) {
                        for (let index = 0; index < record.replaceQuotaList.length; index++) {
                            const element = record.replaceQuotaList[index];
                            if (element['unitPriceFirstCategory'] === 'P0005') {
                                if (element['isNeedDelete']) {
                                    // 代表存在重复项，需要删除，只保留替换的那一个
                                    for (let j = res.data.length - 1; j >= 0; j--) {
                                        if (
                                            element['label'] == res.data[j]['unitPriceName'] &&
                                            element['selectedRowKeys'][0] !==
                                                res.data[j]['unitPriceCode']
                                        ) {
                                            if (specialQuotaList.includes(quotaCode) && specialModel.includes(res.data[j]['model']) || !specialQuotaList.includes(quotaCode)) {
                                                res.data.splice(j, 1);
                                            }
                                            
                                        }
                                    }
                                } else if (element['isNeedAddQuota']) {
                                    // 代表已经添加新的定额，需要删除费用项
                                    for (let j = res.data.length - 1; j >= 0; j--) {
                                        if (element['label'] == res.data[j]['unitPriceName']) {
                                            if (specialQuotaList.includes(quotaCode) && specialModel.includes(res.data[j]['model']) || !specialQuotaList.includes(quotaCode)) {
                                                res.data.splice(j, 1);
                                            }
                                        }
                                    }
                                } else if (selectedData.value) {
                                    console.log(selectedData.value, '代码1318行');
                                }
                            } else if (element['unitPriceFirstCategory'] === 'P0002') {
                                // 代表材料，需要直接替换
                                const index = res.data.findIndex(
                                    (item) => item['unitPriceName'] == element['label'],
                                );
                                console.log(index, '找打索引值')
                                if (index > -1) {
                                    res.data[index] = {
                                        unitPriceName: element['selectedRowData'][0][
                                            'unitPriceName'
                                        ]
                                            ? element['selectedRowData'][0]['unitPriceName']
                                            : element['selectedRowData'][0]['quotaName'],
                                        unitPriceCode: element['selectedRowData'][0][
                                            'unitPriceCode'
                                        ]
                                            ? element['selectedRowData'][0]['unitPriceCode']
                                            : element['selectedRowData'][0]['quotaCode'],
                                        unit: element['selectedRowData'][0]['unit'],
                                        modal: element['selectedRowData'][0]['modal'],
                                        unitPrice: element['selectedRowData'][0]['unitPrice'],
                                        unitQuantity: element['selectedRowData'][0]['unitQuantity'],
                                        quotaQuantity: element['selectedRowData'][0][
                                            'quotaQuantity'
                                        ]
                                            ? element['selectedRowData'][0]['quotaQuantity']
                                            : element['selectedRowData'][0]['quantity'],
                                        quantity: element['selectedRowData'][0][
                                            'quotaQuantity'
                                        ]
                                            ? element['selectedRowData'][0]['quotaQuantity']
                                            : element['selectedRowData'][0]['quantity'],
                                        unitPriceFirstCategory: element['unitPriceFirstCategory'],
                                    };
                                } else {
                                    // 替换
                                    console.log(element, '代码1337行')
                                }
                            }
                        }
                    }
                    quotaPriceTableData.value = res.data || [];
                }
            }
        } else if (!selectedData.value.quotaCodes) {
            // 代表本身没有替换项
            const res = await getQuotaPriceByCode(quotaCatalogId, quotaCode);
            if (res.code == 200 && res.data) {
                quotaPriceTableData.value = res.data || [];
            }
        } else {
            // 相当于已经存过的进行回显
            console.log(selectedData.value, '代码1349行');
            // 存储到数据库中的定额，已经有替换项的
            const res = await getQuotaPriceByQuotaCode(
                quotaCatalogId,
                selectedData.value.id,
                leftActive.value,
                quotaCode,
            );
            if (res.code == 200 && res.data) {
                quotaPriceTableData.value = res.data || [];
            }
        }
    };

    const customRow = (record) => {
        console.log('走进表格点击事件');
        return {
            onClick: () => {
                quotaPriceTableData.value = [];
                console.log(record);
                selectedData.value?.itemQuotaReqList.forEach((item) => {
                    item.selected = false;
                });
                record.selected = true;
                getQuotaPrice(
                    record.quotaCatalogId || route.query.quotaCatalogId,
                    record.quotaCode,
                    record,
                );
            },
        };
    };
    // 验证数据
    const checkDataValidate = async () => {
        isLoading.value = true;
        try {
            const submitTableData = JSON.parse(JSON.stringify(tableHeadData.value));
            submitTableData.children = [...tableData.value];
            // console.log(submitTableData);
            const formatData = flattenTree([submitTableData]);

            const emptyItemNameData = formatData.filter(
                (item) => item.itemName && item.itemName.trim() === '',
            );
            if (emptyItemNameData.length) {
                message.error('请填写所有费用项名称');
                return false;
            }
            // 获取所有子项的quotaCode
            const getQuotaCodes = (element) => {
                let quotaCodes = '';
                if (element.itemQuotaReqList && element.itemQuotaReqList.length) {
                    element.itemQuotaReqList.forEach((item, itemIndex) => {
                        quotaCodes +=
                            item.quotaCode +
                            (itemIndex === element.itemQuotaReqList.length - 1 ? '' : ',');
                    });
                }
                return quotaCodes;
            };
            // 费用项关联定额
            const getItemQuotaReqList = (element) => {
                const itemQuotaReqList = [];
                if (element.itemQuotaReqList && element.itemQuotaReqList.length) {
                    element.itemQuotaReqList.forEach((item, itemIndex) => {
                        const itemObj = {
                            machineryFactor: item.machineryFactor,
                            manualFactor: item.manualFactor,
                            materialFactor: item.materialFactor,
                            quantity: item.quantity,
                            quotaName: item.quotaName,
                            quotaCode: item.quotaCode,
                            unit: item.unit,
                        };
                        itemQuotaReqList.push(itemObj);
                    });
                }
                return itemQuotaReqList;
            };
            // 处理新旧替换费用项数据
            const getQuotaSwapPriceReqList = (element) => {
                console.log('司府寺', element)
                const itemQuotaSwapPriceReqList = element.quotaSwapPriceReqList && element.quotaSwapPriceReqList.length ? [
                    ...element.quotaSwapPriceReqList.filter((ele) => !ele.label),
                ] : [];
                
                if (element.itemQuotaReqList && element.itemQuotaReqList.length) {
                    for (let index = 0; index < element.itemQuotaReqList.length; index++) {
                        const item = element.itemQuotaReqList[index];
                        if (item.replaceQuotaList && item.replaceQuotaList.length) {
                            for (let key = 0; key < item.replaceQuotaList.length; key++) {
                                const replaceQuotaItem = item.replaceQuotaList[key];
                                const replaceQuotaItemObj = {
                                    quotaCode: item.quotaCode,
                                    unitPriceFirstCategory: replaceQuotaItem.unitPriceFirstCategory,
                                    unitPriceNewCode: replaceQuotaItem.selectedRowKeys[0],
                                    unitPriceOldCode:
                                        replaceQuotaItem.unitPriceFirstCategory == 'P0002'
                                            ? replaceQuotaItem.oldUnitPriceCode
                                            : replaceQuotaItem.selectedRowKeys[0],
                                };
                                itemQuotaSwapPriceReqList.push(replaceQuotaItemObj);
                            }
                        }
                    }
                }
                return itemQuotaSwapPriceReqList;
            };

            const submitFormatData = [];
            for (let index = 0; index < formatData.length; index++) {
                const element = formatData[index];
                let obj = {};
                switch (leftActive.value) {
                    case 1: // 施工辅助工程
                        obj = {
                            estimateTemplateId: element.estimateTemplateId,
                            itemName: element.itemName,
                            itemNumber: element.itemNumber,
                            parentItemNumber: element.parentItemNumber,
                            quantity: element.quantity,
                            remarks: element.remarks,
                            tag: element.tag,
                            unit: element.unit,
                            unitPrice: element.unitPrice,
                            quotaCodes: getQuotaCodes(element),
                            itemQuotaReqList: getItemQuotaReqList(element),
                            quotaSwapPriceReqList: getQuotaSwapPriceReqList(element),
                        };
                        break;
                    case 2: // 设备及安装工程
                        obj = {
                            equipmentTotalFee: element.equipmentTotalFee,
                            equipmentUnitFee: element.equipmentUnitFee,
                            estimateTemplateId: element.estimateTemplateId,
                            installTotalFee: element.installTotalFee,
                            installUnitFee: element.installUnitFee,
                            itemName: element.itemName,
                            itemNumber: element.itemNumber,
                            materialsTotalFee: element.materialsTotalFee,
                            materialsUnitFee: element.materialsUnitFee,
                            parentItemNumber: element.parentItemNumber,
                            priceCode: element.priceCode,
                            quantity: element.quantity,
                            supplyMaterialsTotalFee: element.supplyMaterialsTotalFee,
                            supplyMaterialsUnitFee: element.supplyMaterialsUnitFee,
                            remarks: element.remarks,
                            tag: element.tag,
                            totalPrice: element.totalPrice,
                            unit: element.unit,
                            quotaCodes: getQuotaCodes(element),
                            itemQuotaReqList: getItemQuotaReqList(element),
                            quotaSwapPriceReqList: getQuotaSwapPriceReqList(element),
                        };
                        break;
                    case 3:
                        obj = {
                            estimateTemplateId: element.estimateTemplateId,
                            itemName: element.itemName,
                            itemNumber: element.itemNumber,
                            parentItemNumber: element.parentItemNumber,
                            priceCode: element.priceCode,
                            quantity: element.quantity,
                            remarks: element.remarks,
                            tag: element.tag,
                            totalPrice: element.totalPrice,
                            unit: element.unit,
                            unitPrice: element.unitPrice,
                            quotaCodes: getQuotaCodes(element),
                            itemQuotaReqList: getItemQuotaReqList(element),
                            quotaSwapPriceReqList: getQuotaSwapPriceReqList(element),
                        };
                        break;
                    case 4:
                        obj = {
                            autoCalculate: element.autoCalculate,
                            calculateWay: element.calculateWay,
                            estimateTemplateId: element.estimateTemplateId,
                            itemName: element.itemName,
                            itemNumber: element.itemNumber,
                            parentItemNumber: element.parentItemNumber,
                            quantity: element.quantity,
                            remarks: element.remarks,
                            tag: element.tag,
                            totalPrice: element.totalPrice,
                            unit: element.unit,
                            unitPrice: element.unitPrice,
                            vatRate: element.vatRate,
                        };
                    default:
                        break;
                }

                submitFormatData.push(obj);
            }
            console.log(submitFormatData);
            // return;
            visible.value = false;
            let res = null;
            switch (leftActive.value) {
                case 1:
                    res = await saveConstructionServiceTree(submitFormatData);
                    break;
                case 2:
                    res = await saveDeviceInstallTree(submitFormatData);
                    break;
                case 3:
                    res = await saveConstructionTree(submitFormatData);
                    break;
                case 4:
                    res = await saveOtherCostTree(submitFormatData);
                    break;
            }
            if (res.code == 200) {
                message.success('操作成功！');
                onInitTableData();
            }
        } catch (error) {
            message.error(error.message);
            isLoading.value = false;
        }
    };
    // 展开行事件
    const expandedRowsChangeEvent = (rows) => {
        console.log(rows);
    };
    // 保存模板
    const saveTemplate = () => {
        checkDataValidate();
    };
    const onInitTableData = async () => {
        tableData.value = [];
        let res = null;
        isLoading.value = true;
        switch (leftActive.value) {
            case 1:
                res = await getConstructionServiceTree(route.query.id);
                break;
            case 2:
                res = await getDeviceInstallTree(route.query.id);
                break;
            case 3:
                res = await getConstructionTree(route.query.id);
                break;
            case 4:
                res = await getOtherCostTree(route.query.id);
                break;
        }

        if (res.code == 200) {
            defaultExpandedRowKeys.value = [];
            if (res.data.length) {
                // tableData.value = formatTableData(res.data[0]['children']) || [];
                tableData.value = res.data[0]['children'] || [];
                tableHeadData.value = res.data[0];
            }
            try {
                addSerialNumbers(tableData.value);
                nextTick(() => {
                    let tableHeadHeight = 40;
                    switch (leftActive.value) {
                        case 2:
                            tableHeadHeight = 80;
                            break;
                        case 4:
                            tableHeadHeight = 60;
                            break;
                    }
                    scrollHeight.value = window.innerHeight - tableHeadHeight - 50 - 52 - 40 - 50;
                    console.log(scrollHeight.value);
                });
            } catch (error) {}
        }
        isLoading.value = false;
        console.log(tableData.value);
    };
    const handleChangeSelectEvent = (record) => {
        console.log(record);
        if (leftActive.value == 4) {
            // 针对其他费用中自动计算相关逻辑
            if (record.autoCalculate) {
                record.calculateWay = '基数X费率';
                record.quantity = null; // 费率自动计算
                record.unitPrice = null; // 基数自动计算
            }
        }
    };
    // 其他计算模块更改计算方式触发逻辑
    const handleChangeCalculateWayEvent = (record) => {
        console.log(record);
        if (record.calculateWay == '基数X费率') {
            record.unitPrice = null; // 基数自动计算
        }
    };
    // 其他计算模块 数量*单价计算方式下，触发逻辑计算出合计值
    const calculateTotalPriceEvent = (record) => {
        // if (record.unitPrice && record.quantity) {
        //     record.totalPrice = record.unitPrice * record.quantity;
        // }
    };
    watch(
        () => leftActive.value,
        () => {
            if (route.query.id) {
                onInitTableData(); // 获取施工辅助树数据
            }
        },
        {
            deep: true,
            immediate: true,
        },
    );
    watch([x, y], () => {
        if (!startedDrag.value) {
            startX.value = x.value;
            startY.value = y.value;
            const bodyRect = document.body.getBoundingClientRect();
            const titleRect = modalTitleRef.value.getBoundingClientRect();
            dragRect.value.right = bodyRect.width - titleRect.width;
            dragRect.value.bottom = bodyRect.height - titleRect.height;
            preTransformX.value = transformX.value;
            preTransformY.value = transformY.value;
        }
        startedDrag.value = true;
    });
    watch(isDragging, () => {
        if (!isDragging) {
            startedDrag.value = false;
        }
    });
    watchEffect(() => {
        if (startedDrag.value) {
            transformX.value =
                preTransformX.value +
                Math.min(Math.max(dragRect.value.left, x.value), dragRect.value.right) -
                startX.value;
            transformY.value =
                preTransformY.value +
                Math.min(Math.max(dragRect.value.top, y.value), dragRect.value.bottom) -
                startY.value;
        }
    });
    const transformStyle = computed(() => {
        return {
            transform: `translate(${transformX.value}px, ${transformY.value}px)`,
        };
    });
    onBeforeMount(() => {
        leftActive.value = 1;
    });
    onMounted(() => {});
</script>
<style scoped lang="scss">
    .template-set {
        border-radius: 12px 0 0 0;
        margin: 8px 0 0 16px;
        display: flex;
        user-select: none;
        overflow: hidden;

        .template-set-left {
            flex: none;
            width: 15%;
            background-color: #fff;
            padding: 24px;
            margin-right: 20px;

            .template-set-left-ul {
                li {
                    padding: 10px;
                    cursor: pointer;
                    margin-bottom: 10px;

                    &:hover {
                        background-color: #e5e7f0;
                        color: #036b64;
                    }
                }

                .active {
                    background-color: #e5f0ef;
                    color: #036b64;
                    font-weight: 600;
                }
            }
        }

        .template-set-right {
            height: calc(100vh - 120px);
            background-color: #fff;
            padding: 24px;
            flex: 1;
            overflow: hidden;
            position: relative;
        }
        .loading-box {
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba($color: #ffffff, $alpha: 0.6);
            z-index: 9;
            display: flex;
            justify-content: center;
            align-items: center;
        }
        :deep(.ant-table-row-expand-icon) {
            margin-top: 9px;
            &::before {
                height: 0;
            }
        }
        :deep(.template-set-right .ant-table-row-expand-icon-expanded) {
            border: none;
            background: none;
            &::after {
                content: '';
                background: url(@/assets/img/right-icon.png) no-repeat;
                background-size: 100%;
                width: 10px;
                height: 10px;
                top: 2px;
                inset-inline-start: 3px;
            }
        }
        :deep(.template-set-right .ant-table-row-expand-icon-collapsed) {
            border: none;
            &::after {
                content: '';
                background: url(@/assets/img/right-icon.png) no-repeat;
                background-size: 100%;
                background-position: center;
                width: 10px;
                height: 10px;
                transform-origin: center;
                transform: rotate(0deg);
                inset-inline-start: 3px;
            }
        }
        .template-set-table {
            height: 100%;
        }
        .serial-number {
            // background: red;
            height: 32px;
            line-height: 32px;
            cursor: pointer;
            user-select: none;
        }
        .serial-number-line {
            // position: relative;
            i {
                position: absolute;
                width: 1px;
                top: -1px;
                height: 100%;
                border-left: 1px dashed #dadada;
                pointer-events: none;
                &:last-child {
                    // height: 50%;
                    &::after {
                        content: '';
                        position: absolute;
                        width: 6px;
                        border-top: 1px dashed #dadada;
                        top: 50%;
                    }
                }
            }
        }
    }
    :deep(.ant-drawer-content-wrapper) {
        height: calc(100vh - 300px) !important;
    }
    :deep(.warning-item) {
        cursor: pointer;
        span {
            color: #036b64;
            &.warning-item-span-del {
                color: red;
            }
        }
    }
    :deep(tbody .ant-table-cell) {
        // padding: 4px 8px !important;
        padding-top: 4px !important;
        padding-bottom: 4px !important;
    }
    :deep(.template-set-right tbody tr td) {
        &:first-child {
            border-inline-end: 1px solid #fff;
            border-inline-start: 1px solid #fff;
            // background-color: transparent !important;
            border-bottom-color: #fff !important;
        }
    }
    :deep(.template-set-right .ant-input) {
        font-size: 12px;
        height: 34px;
        line-height: 34px;
        border-color: #eee;
        background: rgba($color: #a8dad3, $alpha: 0.1);
    }
    // :deep(.template-set-right .table-striped .ant-input) {
    //     background: #fff;
    // }
    :deep(.ant-input-number) {
        font-size: 12px;
        border-color: #eee;
        background: rgba($color: #a8dad3, $alpha: 0.1);
    }
    :deep(.ant-input-number-input) {
        color: #036b64;
        font-weight: 500;
        height: 34px;
        line-height: 34px;
    }
    :deep(.ant-dropdown-menu-title-content) {
        font-size: 12px;
    }
    :deep(.table-striped td) {
        // background-color: rgb(229, 238, 239);
    }
    :deep(.table-selected td) {
        background-color: #eaefef;
    }
    .fixed-btn {
        position: fixed;
        right: 20px;
        top: 60px;
    }
    .no-result {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        text-align: center;
        color: #999;
        font-size: 12px;
        img {
            height: 100px;
            margin-bottom: 16px;
        }
    }
</style>
<style>
    .ant-tooltip {
        font-size: 12px;
    }
</style>
