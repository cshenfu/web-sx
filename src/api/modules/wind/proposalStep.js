import { publicService } from '@/api/base';

// TJ 风电项目建议书第一步接口。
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
  return publicService.post('/web/project/proposal/addOrAdjust', data);
}
export async function updateFormData(type, data) {
  return publicService.post('/web/project/detail/step3/save/' + type, data);
}
export async function selectProjectInfoById(data) {
  return publicService.post('/web/project/selectProjectInfoById', data);
}
