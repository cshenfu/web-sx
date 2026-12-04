import { publicService3 as publicService } from '@/api/base';

// TJ 风资源 AI 搜索接口。
export function uniqueIdentification() {
  const value = Math.random().toString(36).slice(2, 15) + Math.random().toString(36).slice(2, 15);
  return value.toLocaleUpperCase();
}
export async function checkAreaPointData(data) {
  return publicService.post('/web/project/importPointsExcel', data, { __isModifyHeader: true });
}
export async function checkPointInArea(data) {
  return publicService.post('/web/project/importDevicePointsExcel', data, { __isModifyHeader: true });
}
export async function saveFormData(data) {
  return publicService.post('/web/project/auto/saveAutoProject', data);
}
export async function updateFormData(data) {
  return publicService.post('/web/project/auto/adjust/adjustAutoProject', data);
}
export async function selectProjectInfoById(data) {
  return publicService.post('/web/project/selectProjectInfoById', data);
}
export async function getSimpleCapacityList() {
  return publicService.get('/web/device/simple-capacity-list');
}

export async function checkPackageEffective(data) {
  return publicService.post('/web/package/checkPackageEffectiveByUserId', data);
}
export async function checkAdjustProjectIsDeductTimesByAuto(data) {
  return publicService.post('/web/project/auto/checkTriggerDeductionAutoProject', data);
}
