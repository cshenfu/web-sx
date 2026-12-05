<template>
    <div class="second-step" v-loading="[formLoading, true]">
        <a-form
            class="second-step-form"
            ref="formRef"
            :colon="false"
            :model="formState"
            :rules="rules"
            :label-col="labelCol"
            :wrapper-col="wrapperCol"
            :scrollToFirstError="true"
        >
            <a-form-item label="项目名称" name="projectName">
                <a-input
                    v-model:value="formState.projectName"
                    placeholder="请输入您的项目名称"
                    autocomplete="off"
                    :maxlength="30"
                    show-count
                />
            </a-form-item>
            <a-form-item label="测风塔数据" name="isAnemometerTowerData" class="form-item-margin">
                <AnemometerTower
                    style="margin-top: -16px; margin-bottom: 8px"
                    v-if="formState.isAnemometerTowerData == 1"
                    ref="anemometerTowerFileRef"
                    @upAnemomentTowerFiles="getAnemomentTowerFiles"
                ></AnemometerTower>
            </a-form-item>
            <a-form-item label="推算轮毂高度" name="calculatePreferHubHeight">
                <a-input
                    v-model:value="formState.calculatePreferHubHeight"
                    placeholder="请输入，最大支持到200m"
                    autocomplete="off"
                    suffix="m"
                />
                <p class="tip">支持多个输入，已逗号隔开(如100,110),可分别生成对应高度的测风塔文件数据</p>
            </a-form-item>
            <a-form-item label="选定轮毂高度" name="preferHubHeight">
                <a-input
                    v-model:value="formState.preferHubHeight"
                    placeholder="请输入，最大支持到200m"
                    autocomplete="off"
                    suffix="m"
                />
                <p class="tip">支持单个输入，会依据选定轮毂高度生成测风塔分析报告</p>
            </a-form-item>
            <a-form-item ref="name" name="isWeatherStationData">
                <template v-slot:label>
                    <div class="custom-bable">
                        <span>气象站相关数据 </span>
                        <a-popover trigger="hover" style="width: 400px">
                            <template #content>
                                <ClimateTip></ClimateTip>
                            </template>
                            <iconpark-icon
                                name="bangzhu"
                                size="14"
                                class="tip-data"
                            ></iconpark-icon>
                        </a-popover>
                    </div>
                </template>
                <a-radio-group
                    v-model:value="formState.isWeatherStationData"
                    @change="changeEmptyData('weatherStationFile')"
                    :class="formState.isWeatherStationData == 1 ? 'position-margin' : ''"
                >
                    <a-radio :value="1">有</a-radio>
                    <a-radio :value="0">暂无</a-radio>
                </a-radio-group>
                <a-form-item
                    label=""
                    name="weatherStationFile"
                    v-if="formState.isWeatherStationData == 1"
                >
                    <div class="custom-content">
                        <div class="custom-btn">
                            <a href="javascript:;">点击这里先</a
                            ><span @click="downTemplate">下载导入模版.xlsx</span>
                        </div>
                        <Upload
                            ref="weatherStationFileRef"
                            v-model:defaultFiles="formState.weatherStationFile"
                            class="weather-file-content"
                            fileTypes="xlsx,xls"
                            :fileSize="200"
                            :dataObj="dataObj"
                            :maxCount="1"
                            fileTypeMessage="文件类型只支持xlsx"
                            fileSizeMessage="文件最大200M"
                            @deleteFile="changeWeatherImgShow"
                            @upFileList="(val) => getUploadFile(val, 'weatherStationFile')"
                        >
                            <template #tip>
                                <div class="tip"
                                    >目前支持 xlsx,xls格式<br />
                                    最多上传1个文件，文件最大200M
                                </div>
                            </template>
                        </Upload>
                    </div>
                </a-form-item>
                <a-form-item
                    label="气象图片"
                    v-if="formState.isWeatherStationData == 1 && weatherStationFileIsPass"
                    class="form-item-margin-zero"
                >
                    <div class="weather-content">
                        <Upload
                            v-model:defaultFiles="formState.weatherStationImageFile"
                            name="pic"
                            :showUploadList="false"
                            class="input-margin-top"
                            fileTypes="jpg,jpeg,png"
                            :fileSize="5"
                            :dataObj="dataObj"
                            :maxCount="1"
                            fileTypeMessage="文件类型只支持jpg,jpeg,png"
                            fileSizeMessage="文件最大5M"
                            @upFileList="(val) => getUploadFile(val, 'weatherStationImageFile')"
                        >
                        </Upload>
                        <ul class="img-list">
                            <li
                                v-for="(item, childrenIndex) in formState.weatherStationImageFile"
                                :key="childrenIndex"
                            >
                                <img :src="item.filePath" alt="" />
                                <iconpark-icon
                                    name="guanbi"
                                    size="14"
                                    class="upload-img-shanchu"
                                    @click="changeEmptyData('weatherStationImageFile')"
                                ></iconpark-icon>
                            </li>
                        </ul>
                    </div>
                    <div class="tip weather-tip"
                        >目前支持jpg、jpeg、png 格式，最多上传1个文件，文件最大5M</div
                    >
                </a-form-item>
            </a-form-item>
            <a-form-item name="isMesoscaleFile" class="mesocale-file-label">
                <template v-slot:label>
                    <div class="custom-bable">
                        <span>中尺度数据 </span>
                        <a-popover trigger="hover" style="width: 400px">
                            <template #content>
                                <MesoscaleTip></MesoscaleTip>
                            </template>
                            <iconpark-icon
                                name="bangzhu"
                                size="14"
                                class="tip-data"
                            ></iconpark-icon>
                        </a-popover>
                    </div>
                </template>

                <a-radio-group
                    v-model:value="formState.isMesoscaleFile"
                    @change="changeEmptyData('mesoscalePointFile')"
                    :class="formState.isMesoscaleFile == 1 ? 'position-margin' : ''"
                >
                    <a-radio :value="1">有</a-radio>
                    <a-radio :value="0">暂无</a-radio>
                </a-radio-group>

                <div class="custom-content" v-if="formState.isMesoscaleFile == 1">
                    <div class="custom-btn">
                        <a href="javascript:;">点击这里先</a
                        ><span @click="downMesoscaleTemplate">下载数据模版.txt</span>
                    </div>
                    <MesoscalePoint
                        v-if="formState.isMesoscaleFile == 1"
                        ref="mesoscalePointFileRef"
                        @upMesoscaleFiles="getMesoscalePointFiles"
                    ></MesoscalePoint>
                </div>
            </a-form-item>
            <a-form-item class="form-btn-footer" :wrapperCol="{ style: { width: '100%' } }">
                <a-button
                    :disabled="disabled"
                    class="next-step"
                    v-softDog="{
                        callback: nextThreetStep,
                        params: 'next',
                        packageType: PACKAGE_TYPE_TT['anemometer'],
                    }"
                    type="primary"
                    >提交</a-button
                >
            </a-form-item>
        </a-form>
    </div>
</template>

<script setup>
    import dayjs from 'dayjs';
    import { useDebounceFn } from '@vueuse/core';
    import { ref, nextTick, onMounted, watch, h, createVNode } from 'vue';
    import { useRoute, useRouter } from 'vue-router';
    import eventBus from '@/utils/eventBus';
    import Upload from '@/components/steps/components/upload/Upload.vue';
    import AnemometerTower from '@/components/anemometerTower/AnemometerTower.vue';
    import ClimateTip from '@/components/steps/components/ClimateTip.vue';
    import { message, Modal } from 'ant-design-vue';
    import {
        checkClimateFile,
        checkMesoscaleAndWindTowerAndRegion,
    } from '@/api/modules/wind/secondStep';
    import { saveFormData } from '@/api/modules/wind/anemometer/firstStep';
    import { useOssUpload } from '@/components/ossClient/modifytUpload';
    import { cloneDeep } from 'lodash-es';
    import { templatePath, PACKAGE_TYPE, PACKAGE_TYPE_TT } from '@/assets/js/static.js';
    
    import MesoscalePoint from '@/components/steps/components/mesoscalePoint/mesoscalePoint.vue';
    import MesoscaleTip from '@/components/steps/components/MesoscaleTip.vue';
    import { generateWindProfile } from '@/utils/generateWind.js';
    const route = useRoute();
    // 将 OSS 完整地址统一转换为后端保存的对象路径
    const extractOssPath = (value) => {
        if (!value) return '';
        const raw = String(value).trim();
        if (!/^https?:\\/\\//i.test(raw)) return raw.split('?')[0];
        try {
            const parsed = new URL(raw);
            const host = parsed.hostname;
            const path = decodeURIComponent(parsed.pathname.replace(/^\\/+/, ''));
            const bucketPrefix = host.includes('aliyuncs.com') ? '' : '';
            return (bucketPrefix + path).split('?')[0];
        } catch (error) {
            return raw.split('?')[0];
        }
    };
    const router = useRouter();
    const props = defineProps({
        stepProps: {
            type: Number,
        },
    });
    const anemometerTowerFileRef = ref(null);
    const weatherStationFileRef = ref(null);
    const pointList = ref([]);
    const mesoscalePoint = ref([]); // 中尺度数据点位
    const weatherStationFileIsPass = ref(false);
    const ossUpload = useOssUpload();
    const formLoading = ref(false);
    const dataObj = ref({
        id: 1,
        val: 2,
    });
    // 本期容量超过140或者等于100能选择220V，未超过只能选110V
    const currentProjectCapacity = ref(0);
    // 对象字段对应的值
    const detailObj = {
        3: 'anemometerTowerFile',
        4: 'geologicalReportFile',
        5: 'topographicMapFile',
        6: 'systemReportFile',
        7: 'weatherStationFile',
        8: 'eiaReportFile',
        9: 'waterConservationReportFile',
        12: 'weatherStationImageFile',
        16: 'mesoscalePointFile',
    };
    const formRef = ref();
    const mesoscalePointFileRef = ref();
    const labelCol = {
        style: {
            width: '180px',
            marginRight: '8px',
        },
    };
    const disabled = ref(false);
    const wrapperCol = {
        style: {
            width: '534px',
        },
    };
    // 客服信息
    const customInfos = ref();
    //form表单字段
    const formState = ref({
        projectName: '',
        isAnemometerTowerData: 1,
        anemometerTowerFile: [],
        isWeatherStationData: 0,
        weatherStationFile: [],
        weatherStationImageFile: [],
        isMesoscaleFile: 0,
        mesoscalePointFile: [], // 中尺度文件数据
        eachHeightSpeed: [], // 降尺度风速数据
    });
    // 获取中尺度数据
    const getMesoscalePointFiles = (val) => {
        console.log('获取中尺度数据', val);
        formState.value.mesoscalePointFile = val.file;
        mesoscalePoint.value = val.pointList;
        eventBus.emit('uploadTower1', mesoscalePoint.value);
        let isAllHasMsg = val.file.every((item) => !item.msg);
        if (isAllHasMsg) {
            formRef.value.validateFields(['mesoscalePointFile']);
            formRef.value.validateFields(['isMesoscaleFile']);
        }
    };
    const waitHandle = [
        // 'anemometerTowerFile',
        'geologicalReportFile',
        'accessSubstationPoints',
        'topographicMapFile',
        'systemReportFile',
        // 'weatherStationFile',
        // 'weatherStationImageFile',
        'eiaReportFile',
        'waterConservationReportFile',
    ];
    const checkFilePathUpload = (rule, value, callback) => {
        if (value.length > 0) {
            return new Promise((resolve, reject) => {
                let isAllHasPassed = value.some(
                    (item) => item.isPassed && item.isPassed === 'false',
                );
                if (isAllHasPassed) {
                    return reject('');
                }
                let isAllHasFilePath = value.every((item) => item.filePath);
                if (!isAllHasFilePath) {
                    return reject('请等待文件全部上传成功后再提交');
                } else {
                    resolve();
                }
            });
        } else {
            return Promise.reject(`${rule.fieldMessage}`);
        }
    };
    const validatorPreferHubHeight = (rule, value, callback) => {
        if (!value) {
            return Promise.reject('请输入推算轮毂高度');
        }
        if (isNaN(Number(value))) {
            return Promise.reject('请输入50~200之前的整数');
        } else {
            const formateValue = parseInt(Number(value));
            if (formateValue < 50 || formateValue > 200) {
                return Promise.reject('请输入50~200之间的整数');
            } else {
                formState.value.preferHubHeight = formateValue;
                return Promise.resolve();
            }
        }
    };
    const validatorcalculatePreferHubHeight = (rule, value, callback) => {
        const processString = (str) => {
            // return str
            //     // 去除所有空格
            //     .replace(/\s+/g, '')
            //     // 中英文逗号统一为英文逗号
            //     .replace(/，/g, ',')
            //     // 提取数字（包括小数）
            //     .match(/\d*\.?\d+/g)
            //     ?.filter(num => num !== '')
            //     .join(',') || '';
            return str
            // 1. 去除所有空格
            .replace(/\s+/g, '')
            // 2. 中英文逗号统一为英文逗号
            .replace(/，/g, ',')
            // 3. 提取数字并用英文逗号分隔
            .match(/\d+/g)
            ?.join(',') || '';
        }
        let formatValue = value ? processString(value) : '';
        if (formatValue) {
            let formatValueArr = formatValue.split(',');
            for( let index = formatValueArr.length - 1; index >= 0; index--) {
                formatValueArr[index] = Number(formatValueArr[index]);
                if (isNaN(formatValueArr[index]) || formatValueArr[index] < 50 || formatValueArr[index] > 200) {
                    formatValueArr.splice(index, 1);
                }
            }
            if (formatValueArr.length) {
                // 数组去重
                formatValueArr = [...new Set(formatValueArr)];
                // 数组长度大于5只要前五个
                if (formatValueArr.length > 5) {
                    formatValueArr.splice(5, formatValueArr.length - 5);
                }
                formState.value.calculatePreferHubHeight = formatValueArr.join(',');
                return Promise.resolve();
            } else {
                formState.value.calculatePreferHubHeight = '';
                return Promise.reject('推算轮毂高度范围在50~200之间，请重新输入');
            }            
        } else {
            formState.value.calculatePreferHubHeight = '';
            return Promise.reject('请输入推算轮毂高度，多个轮毂高度请用英文逗号隔开');
        }
    }
    const checkIsMesoscaleFile = (_rule, value, callback) => {
        console.log(value, 'value', _rule);
        if (value) {
            if (formState.value.mesoscalePointFile.length) {
                return Promise.resolve();
            } else {
                message.error('请上传中尺度数据');
                return Promise.reject('请上传中尺度数据');
            }
        } else {
            return Promise.resolve();
        }
    }
    // 表单校验规则
    const rules = {
        projectName: [
            {
                required: true,
                message: '请输入项目名称',
                trigger: 'blur',
            },
        ],
        preferHubHeight: [
            {
                required: true,
                trigger: 'blur',
                validator: validatorPreferHubHeight,
            },
        ],
        calculatePreferHubHeight: [
            {
                required: true,
                trigger: 'blur',
                validator: validatorcalculatePreferHubHeight,
            }
        ],
        isAnemometerTowerData: [
            {
                required: true,
                message: '请选择测风塔数据',
                trigger: 'change',
            },
        ],
        anemometerTowerFile: [
            {
                required: true,
                trigger: ['blur'],
                fieldMessage: '请上传测风塔文件',
                validator: checkFilePathUpload,
            },
        ],
        isWeatherStationData: [
            {
                required: true,
                trigger: ['change'],
                message: '请选择气象站相关数据',
            },
        ],
        weatherStationFile: [
            {
                required: true,
                trigger: ['blur'],
                fieldMessage: '请上传气象站文件',
                validator: checkFilePathUpload,
            },
        ],
        isMesoscaleFile: [
            {
                required: true,
                message: '请上传中尺度数据',
                trigger: 'change',
                validator: checkIsMesoscaleFile
            },
        ],
        mesoscalePointFile: [
            {
                required: true,
                trigger: ['blur'],
                fieldMessage: '请上传中尺度数据文件',
                validator: checkFilePathUpload,
            },
        ],
    };
    // obs上传文件路径
    const obsFilePath = ref('');

    // 获取测风塔数据
    const getAnemomentTowerFiles = (val) => {
        formState.value.anemometerTowerFile = val.file;
        pointList.value = val.pointList;
        eventBus.emit('uploadTower', pointList.value);
        let isAllHasMsg = val.file.every((item) => !item.msg);
        if (isAllHasMsg) {
            formRef.value.validateFields(['anemometerTowerFile']);
        }
    };
    // 校验中尺度文件
    const checkMesoscaleFileIsPass = async () => {
        let result = true;
        console.log('进入校验事件');
        // try {
        // 校验降尺度风速数据
        const eachHeightSpeedData = mesoscalePointFileRef.value ? mesoscalePointFileRef.value.getData() : [];
        console.log(eachHeightSpeedData, 'eachHeightSpeedData');
        console.log(formState.value.mesoscalePointFile);
        // if (!eachHeightSpeedData) {
        //     formState.value.mesoscalePointFile[0]['msg'] = '请至少完整填写3个降尺度风速数据';
        //     mesoscalePointFileRef.value.recordData(formState.value.mesoscalePointFile);
        //     message.error('请至少完整填写3个降尺度风速数据');
        //     formState.value.eachHeightSpeed = [];
        //     return false;
        // } else {
        //     formState.value.mesoscalePointFile[0]['msg'] = '';
        //     formState.value.eachHeightSpeed = eachHeightSpeedData;
        // }
        formState.value.eachHeightSpeed = eachHeightSpeedData;
        console.log(mesoscalePoint.value, '中尺度点位数据');
        // console.log(fieldFanDataStore.pointData, '场区点位数据');
        console.log(pointList.value, '测风塔点位数据');
        const mesoscaleData = JSON.parse(JSON.stringify(mesoscalePoint.value[0]));
        delete mesoscaleData.alt;
        mesoscaleData.latitude = parseFloat(mesoscaleData.latitude);
        mesoscaleData.longitude = parseFloat(mesoscaleData.longitude);
        const rew = await checkMesoscaleAndWindTowerAndRegion({
            towerPoints: pointList.value,
            mesoscalePoint: mesoscaleData,
            regionPoints: [],
        });
        if (rew.code !== 200) {
            formState.value.mesoscalePointFile[0]['msg'] = rew.msg;
            message.error(rew.msg);
            mesoscalePointFileRef.value && mesoscalePointFileRef.value.recordData(formState.value.mesoscalePointFile);
            return false;
        }
        console.log(rew, '结果数据');
        return true;
        // } catch (err) {
        //     return (result = false);
        // }
    };
    // 单选按钮更改时，需要变更数据
    const changeEmptyData = (e) => {
        formState.value[e] = [];
        if (e === 'weatherStationFile') {
            formState.value.weatherStationImageFile = [];
            weatherStationFileIsPass.value = false;
        }
    };
    // 获取上传文件
    const getUploadFile = async (val, type) => {
        console.log('val', val);
        if (type == 'weatherStationImageFile') {
            let result = cloneDeep([val]);
            result.forEach((item, index) => {
                getObsImgPath2(item, index, 'weather');
            });
            formRef.value.validateFields([type]);
            return false;
        }
        if (type == 'weatherStationFile') {
            // 校验文件，联调接口
            let result = await checkWeatherFile(val);
            formState.value[type] = [val];
            if (!result.data) {
                formState.value[type][0]['isPassed'] = result.data ? `${result.data}` : 'false';
                formState.value[type][0]['msg'] = `${result.msg}` || '文件校验失败';
            } else {
                weatherStationFileIsPass.value = true;
            }
            weatherStationFileRef.value.updateFileData(formState.value[type]);
            formRef.value.validateFields([type]);

            // console.log(formState.value[type],'--校验文件---',result);
            return false;
        }
        formState.value[type] = [val];
        formRef.value.validateFields([type]);
    };
    // 校验表单数据
    const validateForm = async () => {
        let flag = false;
        return formRef.value
            .validate()
            .then(async () => {
                if (formState.value.isAnemometerTowerData == 1) {
                    // let result = await checkWindTowerFileIsPass();
                    // result ? (flag = true) : (flag = false);
                    flag = true;
                }
                if (formState.value.isMesoscaleFile == 1) {
                    console.log('mesoscale');
                    let result = await checkMesoscaleFileIsPass();
                    result ? (flag = true) : (flag = false);
                } else {
                    flag = true;
                }
                return flag;
            })
            .catch((error) => {
                // formRef.value.scrollToField(error.errorFields[0].name); // 滚动到对应字段位置
                console.log('error', error);
                setTimeout(() => {
                    const errorDiv = document.getElementsByClassName('ant-form-item-explain-error');
                    errorDiv.length &&
                        errorDiv[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 20);
                return (flag = false);
            });
    };
    // 保存数据
    const submitFormData = (data, type) => {
        formLoading.value = true;
        saveFormData(data)
            .then((res) => {
                formLoading.value = false;
                if (res.code === 200) {
                    message.success('保存成功');
                    if (type === 'next') {
                        const savedId = res.data?.projectId || res.data?.id || res.data?.projectInfoId || res.data;
                        if (savedId && (typeof savedId === 'string' || typeof savedId === 'number')) {
                            sessionStorage.setItem('projectId', String(savedId));
                        }
                        sessionStorage.setItem('projectName', formState.value.projectName);
                        router.push('/anemometer/project/result');
                    } else {
                        gtag('event', 'save_draft', {
                            user_info_id: sessionStorage.getItem('userId'),
                            project_info_id: sessionStorage.getItem('projectID'),
                        });
                        // router.push({
                        //     path: router.currentRoute.value.fullPath,
                        //     query: {
                        //         type: 'draft',
                        //     },
                        // });
                    }
                } else {
                    if (res.code == 409) {
                        Modal.warning({
                            title: '温馨提示',
                            content: h('div', { class: 'modal-content-div' }, [
                                h('p', res.msg),
                                h('p', { class: 'modal-content-desc' }),
                                h('p', { class: 'modal-content-desc' }, `平台客服：155-6259-8617`),
                            ]),
                            okText: '我知道了',
                            onOk: () => {
                                console.log('关闭，并回到第一步！');
                            },
                        });
                    }
                    message.error(res.msg);
                }
            })
            .catch((err) => {
                formLoading.value = false;
            });
    };

    const transformObjToString = (obj) => {
        let newObj = {};
        for (let key in obj) {
            if (waitHandle.includes(key)) {
                newObj[key] = JSON.stringify(obj[key]);
            } else {
                newObj[key] = obj[key];
            }
        }
        delete newObj.weatherStationImageFile;
        delete newObj.accessSubstationLat;
        delete newObj.accessSubstationLng;
        return newObj;
    };
    // 项目名称格式处理，结尾没有工程、项目两个字要拼接“工程”
    const checkProjectName = (name) => {
        if (name.indexOf('项目') > -1 || name.indexOf('工程') > -1) {
            return name;
        } else {
            return name + '工程';
        }
    };
    const downMesoscaleTemplate = () => {
        window.open(templatePath['windMesoscale']);
    };
    // 提交
    const nextThreetStep = useDebounceFn(async (type) => {
        let result = await validateForm();
        if (!result) return;
        let checkweatherImg =
            formState.value.weatherStationImageFile &&
            formState.value.weatherStationImageFile.length > 0
                ? formState.value.weatherStationImageFile.map((item) => {
                      let pathDetail = extractOssPath(item.filePath);
                      return {
                          ...item,
                          filePath: pathDetail,
                          fileType: '12',
                      };
                  })
                : [];
        formState.value.weatherStationFile.forEach((item) => {
            item.fileType = '7';
        });

        const formatWeatherStationFileEvent = (weatherFile, weatherImgFile) => {
            console.log(weatherFile, weatherImgFile);
            const file = { ...weatherFile };
            if (weatherImgFile && weatherImgFile.length > 0) {
                file.children = [weatherImgFile[0]['filePath']];
            } else {
                file.children = [];
            }
            return JSON.stringify([file]);
        };

        let data = {
            ...transformObjToString(formState.value),
            projectName: checkProjectName(formState.value.projectName),
            preferHubHeight: formState.value.preferHubHeight,
            calculatePreferHubHeight: formState.value.calculatePreferHubHeight,
            itemType: PACKAGE_TYPE_TT['anemometer'],
            obsPath: obsFilePath.value,
            cftPointList: JSON.stringify(pointList.value),
            mesoscalePoint: JSON.stringify(mesoscalePoint.value.length ? mesoscalePoint.value[0] : []), // 中尺度数据坐标
        };
        if (formState.value.isWeatherStationData) {
            data.weatherStationFile = formatWeatherStationFileEvent(
                formState.value.weatherStationFile[0],
                checkweatherImg,
            );
        } else {
            delete data.weatherStationFile;
        }
        let anemometerTowerFile = data.anemometerTowerFile.map((item) => {
            return {
                fileName: item.fileName,
                filePath: item.filePath,
                children: item?.children.map((child) => {
                    let pathDetail = extractOssPath(child);
                    return pathDetail;
                }),
            };
        });
        data.anemometerTowerFile = JSON.stringify(anemometerTowerFile);

        let mesoscaleFile = data.mesoscalePointFile.map((item) => {
            return {
                fileName: item.fileName,
                filePath: item.filePath,
                fileSuffix: item.fileName.split('.')[item.fileName.split('.').length - 1],
            };
        });
        data.mesoscaleFile = JSON.stringify(mesoscaleFile[0]); // 第一版中尺度
        delete data.mesoscalePointFile;
        if (formState.value.eachHeightSpeed?.length) {
            // 存在降尺度风速情况下，需要计算出风切变数据
            const alphaObj = generateWindProfile(formState.value.eachHeightSpeed);
            console.log(alphaObj);
            data.eachHeightSpeed = JSON.stringify(alphaObj.profile);
        } else {
            data.eachHeightSpeed = '[]';
        }
        if (!formState.value.isMesoscaleFile) {
            data.mesoscaleFile = '';
            data.mesoscalePoint = null;
            data.eachHeightSpeed = '[]';
        }
        console.log(formState.value.weatherStationFile, '提交数据', data);
        if (!data.calculatePreferHubHeight) {
            message.error('请输入推算轮毂高度数据！');
            return false;
        }
        // 提交数据至后台
        submitFormData(data, 'next');
    });
    const getObsImgPath2 = (path, index, childIndex, type) => {
        if (type == 'anemometerTowerFile') {
            // 测风塔
            if (path.includes('http')) {
                formState.value.anemometerTowerFile[index].children[childIndex] = path;
                return;
            }
            ossUpload
                .getFileUrl(decodeURIComponent(path), sessionStorage.getItem('obsFilePath') || '')
                .then((res) => {
                    formState.value.anemometerTowerFile[index].children[childIndex] = res;
                });
        } else {
            // 气象站图片
            if (path.filePath.includes('http')) {
                formState.value.weatherStationImageFile[index] = {
                    fileName: path.fileName,
                    filePath: path.filePath,
                    suffix: path.suffix || path.fileSuffix,
                };
                return;
            }
            ossUpload
                .getFileUrl(
                    decodeURIComponent(path.filePath),
                    sessionStorage.getItem('obsFilePath') || '',
                )
                .then((res) => {
                    formState.value.weatherStationImageFile[index] = {
                        fileName: path.fileName,
                        filePath: res,
                        suffix: path.suffix || path.fileSuffix,
                    };
                });
        }
    };
    const downTemplate = () => {
        window.open(templatePath['weather']);
    };
    // 删除文件之后
    const changeWeatherImgShow = () => {
        weatherStationFileIsPass.value = false;
        formState.value.weatherStationImageFile = [];
        formRef.value.validateFields(['weatherStationFile']);
    };
    // 校验气象文件
    const checkWeatherFile = async (val) => {
        weatherStationFileIsPass.value = false;
        try {
            let params = {
                objectKey: val.filePath,
            };
            let res = await checkClimateFile(params);
            return res;
        } catch (err) {}
    };

    const createRandom = (n) => {
        return parseInt(Math.random() * Math.pow(10, n));
    };
    // 生成项目专属随机码
    const getProjectRandom = () => {
        return dayjs(new Date()).format('YYYYMMDDHHmmss').toString() + createRandom(6);
    };
    onMounted(() => {
        if (sessionStorage.getItem('customerInfo')) {
            customInfos.value = JSON.parse(sessionStorage.getItem('customerInfo'));
        }
        // 新增项目创建一个路径地址
        obsFilePath.value =
            sessionStorage.getItem('userName') +
            '/tt/wind/pro-' +
            createRandom(6) +
            '/' +
            getProjectRandom() +
            '/od/';
        sessionStorage.setItem('obsFilePath', obsFilePath.value);
    });
</script>

<style scoped lang="scss">
    @import './createProjectForm.scss';
</style>
