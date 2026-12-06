import { publicService3, publicService4 } from '@/api/base';

// TJ 同源校验接口：可研/项目建议书第二步的文件、气象、测风塔及点位关系校验
export async function checkWindTowerFileData(data) {
    return await publicService3.post('/web/project/checkWindFileData', data, { __isModifyHeader: true });
}
export async function checkWindTowerFileCsvData(data) {
    return await publicService3.post('/web/project/checkWindCsvFileData', data, { __isModifyHeader: true });
}
export async function checkWindMesoscaleFileData(data) {
    return await publicService3.post('/web/check/checkMesoscaleFileData', data, { __isModifyHeader: true });
}
export async function checkMesoscaleAndWindTowerAndRegion(data) {
    return await publicService3.post('/web/check/mesoscale-region-tower-data', data);
}
export async function checkRadius(data) {
    return await publicService3.post('/web/project/checkRadius', data);
}
export async function checkClimateFile(data) {
    return await publicService3.post('/web/project/file/check-weather', data);
}
export async function checkAccessAndBooster(data) {
    return await publicService3.post('/web/project/checkStepTwo', data);
}
export async function checkBoosterAndDevicePoints(data) {
    return await publicService3.post('/web/project/checkStepOne', data);
}

// ==============================layer=====================================

// 创建项目
export async function createProject(data) {
    return await publicService4.post('/ai/api/aiProject/create',data);
}


// 获取项目列表
export async function getPageList(data) {
    return await publicService4.post(`/ai/api/aiProject/page`,data);
}



// 删除项目列表
export async function deletProject(id) {
    const fd = new FormData()
    fd.append('id', id)
    return await publicService4.del(`/ai/api/aiProject/delete`,fd);
}



// // 删除项目列表
// export async function getPageList(data) {
    // return await publicService4.post(`/ai/api/aiProject/page`,data);
// }
// 获取项目阶段列表
export async function getStageList() {
    return await publicService4.get('/ai/api/aiProject/stage-list');
}




// 生成保存风电项目
export async function saveUpdateProject(data) {
    return await publicService3.post(`/web/shanxi/project/save_update_project`,data);
}

// 第三步生成：与 TJ windFarmStep/threeStep/ThreeStep.vue 保持一致
export async function submitThreeStepParam(type, data) {
    return await publicService3.post('/web/project/detail/step3/save/' + type, data);
}

// 项目建议书第二步：获取投资参数、保存投资参数（与 TJ 项目建议书流程一致）
export async function getProposalStep3DefaultParam(projectId) {
    return await publicService3.get('/web/project/detail/step3-default-param_v2/' + projectId + '/3');
}

// TJ 同源接口：读取项目建议书第三步已保存的用户调整参数。
export async function getProposalStep3UserParam(projectId) {
    return await publicService3.get('/web/project/detail/step3-user-param/' + projectId);
}

// 陕西平台第三步保存：可研与项目建议书均使用该接口。
export async function saveShanxiStep3(type, data) {
    return await publicService3.post('/web/shanxi/project/detail/step3/sx_save/' + type, data);
}

// 兼容已有项目建议书调用，统一转发陕西第三步保存接口。
export async function saveProposalStep3(type, data) {
    return await saveShanxiStep3(type, data);
}


export async function getThreeStepDynamicParam(projectType, projectId) {
    return await publicService3.get('/web/project/detail/step3-default-param_v2/' + projectId + '/' + projectType);
}


//获取ai项目主要信息
export async function getAiProjectData(projectId) {
    return await publicService4.get(`/ai/api/projectRelation/main-info?aiProjectId=${projectId}`);
}




//变更项目状态
export async function updateProjectStage(data) {
    return await publicService4.put(`/ai/api/aiProject/update-stage`,data);
}




//更新项目
export async function updateSXProject(projectId,data) {
    return await publicService4.put(`/ai/api/aiProject/update/${projectId}`,data);
}




//获取线路
export async function getRoadData(projectId) {
    return await publicService4.get(`/ai/api/aiProject/roadLine/${projectId}`);
}
