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

export async function saveFormData(data) {
  return publicService3.post('/web/pv/project/proposal/saveProjectProposal', data);
}

export async function updateFormData(data) {
  return publicService3.post('/web/pv/project/proposal/updateProposalProject', data);
}

export async function selectProjectInfoById(projectId) {
  return publicService3.post('/web/pv/project/proposal/selectSunProjectById?projectId=' + projectId);
}

export async function getStepParam(projectId) {
  return publicService3.post('/web/pv/project/proposal/getTwoStepDefaultPvProposalParam?projectId=' + projectId);
}
