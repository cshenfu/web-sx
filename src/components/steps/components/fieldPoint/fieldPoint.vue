<template>
    <!-- 批量导入逻辑 -->
    <div class="left-indent" v-show="props.pointType == 0" v-loading="pointAreaLoading">
        <p class="line-download">
            <span>说明：支持xlsx/kmz/kml/ovkml格式数据，xlsx数据需</span>
            <a href="javascript:;" @click.stop="downLoadFile(templatePath['point'])"
                >下载数据模板.xlsx</a
            >
        </p>
        <Upload
            ref="pointLocationRef"
            :fileTypes="'xlsx,kml,kmz,ovkml'"
            v-model:defaultFiles="pointFile"
            :fileSizeMessage="'每个文件最大限制为5M'"
            :fileTypeMessage="'请上传.xlsx格式模板数据文件'"
            :isImmediatelyUpload="false"
            @upFileList="upPointFileList"
        >
            <template v-slot:tip>
                <span class="illustrate">上传已填写的模板数据</span>
            </template>
        </Upload>
        <template v-if="pointErrorInfos.length">
            <p class="error-info-title">
                <InfoCircleOutlined style="color: #fe830f" />
                导入数据存在以下异常，请修正后重新上传
            </p>
            <ul class="error-info-list">
                <template v-for="(item, index) in pointErrorInfos" :key="index">
                    <li v-if="item">
                        {{ item }}
                    </li>
                </template>
            </ul>
        </template>
    </div>
    <!-- 手动录入逻辑 -->
    <div class="left-indent" v-show="props.pointType == 1">
        <handlePoint
            :pointData="pointData || []"
            ref="handlePointRef"
            @updatePointData="updatePointData"
        ></handlePoint>
        <p class="form-item-illustrate">
            <span>说明：</span>
            <span>
                手动输入暂不支持4个点以上点位数据，超过4个点请使用批量导入功能。请按照封闭区域点位顺序添加。经纬度需是基于CGCS
                2000坐标系
            </span>
        </p>
    </div>
</template>
<style scoped lang="scss">
    @import './fieldPoint.scss';
</style>
<script setup>
    import { ref, watch, nextTick } from 'vue';
    import { templatePath } from '@/assets/js/static.js';
    import Upload from '@/components/steps/components/upload/Upload.vue';
    import handlePoint from '../handlePoint/handlePoint.vue';
    import eventBus from '@/utils/eventBus';
    import { useOssUpload } from '@/components/ossClient/modifytUpload';
    import { InfoCircleOutlined } from '@ant-design/icons-vue';
    import {
        checkAreaPointData, // 检测场区坐标文件上传
    } from '@/api/modules/wind/firstStep';
    import { coverPoints } from '@/api/modules/wind/firstStep.js';
    import usefieldFanDataStore from '@/pinia/modules/fieldFanData';
    import JSZip from 'jszip';
    import { formatKMLFileEvent } from '@/utils/formatKMLFile';
    import { message } from 'ant-design-vue';
    let fieldFanDataStore = usefieldFanDataStore();
    const handlePointRef = ref(null);
    const pointLocationRef = ref(null);
    const ossUpload = useOssUpload('fd/');
    const pointAreaLoading = ref(false);
    const emits = defineEmits(['checkFormValidateFields']);
    const props = defineProps({
        pointType: {
            type: Number,
            default: 1,
        },
    });
    // 拐点文件
    const pointFile = ref([]);
    const pointFileList = ref([]);
    const pointFileData = ref([]);
    const pointFileInfo = ref([]);
    // 拐点数据
    const pointData = ref([]);
    // 传给天地图格式的拐点数据
    const tdMapPointData = ref([]);
    // 拐点错误信息
    const pointErrorInfos = ref([]);
    // 下载模板文件
    const downLoadFile = (path) => {
        window.open(path);
    };
    // 经纬度格式化处理，大地坐标转十进制经纬度
    const formatLatLng = async (data, lngStr, latStr) => {
        const formatData = [];
        const result = [];
        data.length &&
            data.map((ele) => {
                formatData.push({
                    longitude: ele[lngStr] + '',
                    latitude: ele[latStr] + '',
                });
            });
        console.log({ points: formatData });
        try {
            const res = await coverPoints({ points: formatData });
            console.log(res);
            if (res.code == 200) {
                if (res.data && JSON.parse(res.data).length) {
                    JSON.parse(res.data).map((item) => {
                        const objItem = {};
                        objItem[lngStr] = item.longitude;
                        objItem[latStr] = item.latitude;
                        result.push(objItem);
                    });
                    console.log(result, '转完的结果');
                    return result;
                }
            } else {
                return [];
            }
        } catch (error) {
            console.log(error);
            return [];
        }
    };

    // 场区坐标文件预处理
    const proFormatKMLFile = async (file) => {
        let kmlResultData = null;
        const handleKmlFileData = (kmlResultData) => {
            // 文件存在有效数据，进行下面特殊格式处理
            const datas = [];
            kmlResultData.polygonData.map((ele, eleIndex) => {
                ele.length &&
                    ele.map((subEle) => {
                        if (isNaN(parseFloat(subEle[1])) || isNaN(parseFloat(subEle[0]))) {
                        } else {
                            datas.push({
                                regionCode: eleIndex + 1,
                                longitude: parseFloat(subEle[1]),
                                latitude: parseFloat(subEle[0]),
                            });
                        }
                    });
            });
            getFileDataToHandle(file, {
                data: datas,
            });
        };
        // kmz格式文件处理，解压出kml文件
        const kmzFileEvent = async (fileParams) => {
            const jszip = new JSZip();
            const jszipResult = await jszip.loadAsync(fileParams);
            console.log(jszipResult.files)
            // 找到kmz中kml文件索引值
            const kmlFileIndex = Object.keys(jszipResult.files).findIndex(
                (ele) => ele.indexOf('.kml') > -1
            );
            if (kmlFileIndex == -1) {
                message.error('导入数据需为单个或多个封闭区域数据，请重新上传！');
                pointLocationRef.value.deleteItem();
                return false;
            }
            const kmlFile = Object.values(jszipResult.files)[kmlFileIndex];
            if (kmlFile) {
                const kmlText = await kmlFile.async('text');
                kmlResultData = formatKMLFileEvent(kmlText);
                if (kmlResultData.polygonData && kmlResultData.polygonData.length) {
                    handleKmlFileData(kmlResultData);
                } else {
                    message.error('导入数据需为单个或多个封闭区域数据，请重新上传！');
                    pointLocationRef.value.deleteItem();
                }
            }
        };

        if (file.name.toLocaleLowerCase().indexOf('.kmz') > -1) {
            await kmzFileEvent(file);
            return false;
        } else if (file.name.toLocaleLowerCase().indexOf('.kml') > -1 || file.name.toLocaleLowerCase().indexOf('.ovkml') > -1) {
            const reader = new FileReader();
            reader.onload = function (e) {
                const kmlText = e.target.result;
                kmlResultData = formatKMLFileEvent(kmlText);
                if (kmlResultData.polygonData && kmlResultData.polygonData.length) {
                    handleKmlFileData(kmlResultData);
                } else {
                    message.error('导入数据需为单个或多个封闭区域数据，请重新上传！');
                    pointLocationRef.value.deleteItem();
                }
            };
            reader.readAsText(file);
        }
    };
    const proFormatExcelFile = async (file) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('uniqueIdentification', fieldFanDataStore.uniqueIdentificationUUID);
        try {
            const data = await checkAreaPointData(formData);
            if (data && (data.code === 200 || data.code === 10030006)) {
                // 后台解析成功后拿到数据进行后续处理
                getFileDataToHandle(file, data);
                // 存在校验信息情况下
                if (data.msg) {
                    pointErrorInfos.value = data.msg.split('/n');
                }
            } else {
                pointAreaLoading.value = false;
                // 接口失败情况下
                pointLocationRef.value.deleteItem();
                // 存在校验信息情况下
                if (data.msg) {
                    pointErrorInfos.value = data.msg.split('/n');
                    console.log(pointErrorInfos.value);
                }
            }
        } catch (error) {
            pointAreaLoading.value = false;
        }
    };
    // 拿到文件的数据进行相应的处理
    const getFileDataToHandle = async (file, data) => {
        pointFileList.value = [file];
        pointErrorInfos.value = [];
        pointAreaLoading.value = false;
        // 天地图经纬度数据格式处理
        if (data.data && data.data.length) {
            pointFileData.value = data.data;
            console.log(data.data, '后台解析出来的数据结果！');
            const pointDataObj = {};
            data.data.map((ele) => {
                if (!pointDataObj[ele.regionCode]) {
                    pointDataObj[ele.regionCode] = [];
                }
                pointDataObj[ele.regionCode].push([ele.latitude, ele.longitude]);
            });
            fieldFanDataStore.pointData = data.data;

            tdMapPointData.value = Object.values(pointDataObj);
            pointFile.value.push(file);
            fieldFanDataStore.pointFile.push(file);
            // 上传至华为云获取文件线上路径
            let uploadResult = await ossUpload.uploadFile(
                file,
                sessionStorage.getItem('obsFilePath'),
            );
            console.log('----------------', uploadResult);

            pointFileInfo.value.push({
                fileName: file.name,
                filePath: uploadResult.obsPath,
                suffix: '.' + file.name.split('.')[file.name.split('.').length - 1],
            });
            eventBus.emit('uploadPoint', tdMapPointData.value);
        } else {
            message.error('未解析到有效数据！');
        }
        emits('checkFormValidateFields');
    };
    // 场区坐标文件上传
    const upPointFileList = async (file) => {
        // 腾讯地图数据重置
        tdMapPointData.value = [];
        // 场区坐标文件重置
        pointFileList.value = [];
        // 场区坐标文件解析数据重置
        pointFileData.value = [];
        // 场区坐标文件信息重置
        pointFileInfo.value = [];
        pointFile.value = [];
        fieldFanDataStore.pointFile = [];
        eventBus.emit('clearFanData');
        // fanPointFileData.value = []; // 风机点位数据置空 (通知风机组件数据清空)
        pointErrorInfos.value = []; // 风机点位错误信息重置

        if (file.name.indexOf('.xlsx') == -1) {
            const result = await proFormatKMLFile(file);
            console.log(result, '除excel文件外的数据情况');
        } else {
            proFormatExcelFile(file);
        }
    };
    // 手动输入
    const updatePointData = async (data) => {
        console.log('执行', data);
        // (通知表单验证)
        // emits('checkFormValidateFields');
        // formRef.value.validateFields(['pointType']);
        // 数据长度为真，证明场区坐标手动录入完整，用户可以上传风机点位文件
        // （控制风机文件上传组件是否可以上传）
        // handleDisabled.value = data && data.length > 0;
        if (data && data.length) {
            console.log(data);
            let formatData = [];
            const resultData = [];
            fieldFanDataStore.pointData = [];
            const res = await formatLatLng(data, 'lng', 'lat');
            formatData = res;
            formatData.length &&
                formatData.map((ele) => {
                    resultData.push([ele.lat * 1, ele.lng * 1]);
                    fieldFanDataStore.pointData.push({
                        regionCode: 1,
                        longitude: ele.lng,
                        latitude: ele.lat,
                    });
                });
            console.log(resultData, 'resultData');
            eventBus.emit('uploadPoint', [resultData]);
            eventBus.emit('fanDisabled', false);
        } else {
            eventBus.emit('uploadPoint', []);
            eventBus.emit('fanDisabled', true);
        }
    };
    const formatKML = (kmlText) => {
        const parser = new DOMParser();
        const kmlDom = parser.parseFromString(kmlText, 'text/xml');
        console.log('kmlDom', kmlDom);
        const pointMarks = kmlDom.getElementsByTagName('Point');
        const pointData = [];
        const lineMarks = kmlDom.getElementsByTagName('LineString');
        const lineData = [];
        const polygonMarks = kmlDom.getElementsByTagName('Polygon');
        const polygonData = [];
        if (pointMarks.length) {
            // 代表点位数据
            for (let i = 0; i < pointMarks.length; i++) {
                const pointMark = pointMarks[i];
                const coordinates = pointMark.getElementsByTagName('coordinates')[0].textContent;
                const [longitude, latitude] = coordinates.split(',');
                pointData.push({
                    longitude,
                    latitude,
                });
            }
            console.log(pointData);
            pointData.length && eventBus.emit('uploadFan', pointData);
        } else if (lineMarks.length) {
            // 代表线位数据
            for (let i = 0; i < lineMarks.length; i++) {
                const lineMark = lineMarks[i];
                const parentEleDescTag = lineMark.parentNode.getElementsByTagName('description')[0];
                // console.log(parentEleDescTag.textContent);
                // 需要过滤横向纵向参考线数据
                if (
                    (parentEleDescTag &&
                        parentEleDescTag.textContent !== 'Grid Line' &&
                        parentEleDescTag.textContent !== 'Grid Line - Minor') ||
                    !parentEleDescTag
                ) {
                    const coordinates = lineMark.getElementsByTagName('coordinates')[0].textContent;
                    const lineDataArr = coordinates.split(' ').filter((ele) => ele && ele !== '\n');
                    console.log(lineDataArr);
                    lineData.push(lineDataArr);
                }
            }
            console.log(lineData);
            // 分面和线两种情况
            const formatLineData = [];
            const formatAreaData = [];
            for (let index = 0; index < lineData.length; index++) {
                const subFormatLineData = [];
                const element = lineData[index];
                for (let i = 0; i < element.length; i++) {
                    const element1 = element[i];
                    const [longitude, latitude] = element1.split(',');
                    if (longitude * 1 > 0 && latitude * 1 > 0) {
                        subFormatLineData.push([longitude * 1, latitude * 1]);
                    }
                }
                if (subFormatLineData.length) {
                    if (
                        subFormatLineData[0][0] == subFormatLineData.at(-1)[0] &&
                        subFormatLineData[0][1] == subFormatLineData.at(-1)[1]
                    ) {
                        // 代表是一个封闭面，可以渲染成多边形，数据的经纬度位置调换
                        subFormatLineData.forEach((subArray) => {
                            [subArray[0], subArray[1]] = [subArray[1], subArray[0]];
                        });
                        formatAreaData.push(subFormatLineData);
                    } else {
                        // 代表线段数据
                        formatLineData.push(subFormatLineData);
                    }
                }
            }
            console.log(formatAreaData, '处理完的面数据');
            formatAreaData.length && eventBus.emit('uploadPoint', formatAreaData);
            console.log(formatLineData, '处理完的线数据');
            formatLineData.length && eventBus.emit('uploadLine', formatLineData);
        } else if (polygonMarks.length) {
            console.log(polygonMarks);
            // 代表面数据
            for (let i = 0; i < polygonMarks.length; i++) {
                const polygonMark = polygonMarks[i];
                let coordinates = polygonMark.getElementsByTagName('coordinates')[0].textContent;
                const polygonDataArr = coordinates.split(' ').filter((ele) => ele && ele !== '\n');
                // polygonDataArr.length && polygonDataArr.map(ele => {
                //     ele = ele.split(',').filter((ele) => ele && ele !== '\n');
                //     console.log(ele);
                // })
                console.log(polygonDataArr);
                const subPolygonDataArr = [];
                if (polygonDataArr.length) {
                    for (let index = 0; index < polygonDataArr.length; index++) {
                        let element = polygonDataArr[index];
                        element = element.split(',').filter((ele) => ele && ele !== '\n');
                        console.log(element);
                        subPolygonDataArr.push([element[1], element[0]]);
                    }
                    console.log(subPolygonDataArr);
                }
                polygonData.push(subPolygonDataArr);
            }
            console.log(polygonData);
            polygonData.length && eventBus.emit('uploadPoint', polygonData);
        }
    };
    watch(
        () => pointFile.value.length,
        () => {
            console.log(props.pointType);
            if (!pointFile.value.length) {
                fieldFanDataStore.pointFile = [];
                fieldFanDataStore.pointData = [];
                fieldFanDataStore.pointPolygonFileData = [];
                fieldFanDataStore.pointPolygonData = [];
                eventBus.emit('uploadPoint', []);
                eventBus.emit('uploadFan', []);
                eventBus.emit('uploadLine', []);
                // (通知风机组件清除表单验证，eventBus风机传空数组，数据清空)
            }
            nextTick(() => {
                console.log(props.pointType);
                !props.pointType && eventBus.emit('fanDisabled', !pointFile.value.length);
            });
        },
        {
            immediate: true,
            deep: true,
        },
    );
    watch(
        () => props.pointType,
        () => {
            emits('checkFormValidateFields');
            nextTick(() => {
                if (props.pointType === 0) {
                    eventBus.emit('fanDisabled', !fieldFanDataStore.pointFile.length);
                } else if (props.pointType === 1) {
                    eventBus.emit(
                        'fanDisabled',
                        !handlePointRef.value.getData() || !handlePointRef.value.getData().length,
                    );
                } else {
                    // 引用项目数据时，直接依据已载入的场区坐标决定风机点位是否可操作。
                    eventBus.emit('fanDisabled', !fieldFanDataStore.pointData.length);
                }
            });
        },
        {
            deep: true,
        },
    );
    defineExpose({
        pointErrorInfos, // 拐点错误信息
        pointFileData,
        pointFileInfo,
        pointFileList,
        handlePointRef,
        pointLocationRef,
    });
</script>
