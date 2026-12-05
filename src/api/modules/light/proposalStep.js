import { publicService3 } from '@/api/base';

// 与 TJ src/api/modules/light/proposalStep.js 保持一致。
// TJ publicService 在测试环境指向 testapi.wh-ge.com，在生产环境指向 api.wh-ge.com。
export function uniqueIdentification() {
  const value = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  return String.prototype.toLocaleUpperCase.call(value);
}

export async function checkAreaPointData(data) {
  return publicService3.post('/web/project/importPointsExcel', data, { __isModifyHeader: true });
}

export async function checkPointInArea(data) {
  return publicService3.post('/web/project/importDevicePointsExcel', data, { __isModifyHeader: true });
}

// 项目建议书第一步、第二步统一使用 SX 专用新增/调整接口。
export async function addOrAdjustSX(data) {
  return publicService3.post('/web/project/proposal/addOrAdjustSX', data);
}

// 兼容现有调用方，新增与调整统一走同一接口。
export async function saveFormData(data) {
  return addOrAdjustSX(data);
}

export async function updateFormData(data) {
  return addOrAdjustSX(data);
}

export async function selectProjectInfoById(projectId) {
  return publicService3.post('/web/pv/project/selectSunProjectById?projectId=' + projectId);
}

export async function getStepParam(projectId) {
  return publicService3.post('/web/pv/project/proposal/getTwoStepDefaultPvProposalParam?projectId=' + projectId);
}
