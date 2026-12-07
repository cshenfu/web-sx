import { publicService3 as publicService } from '@/api/base';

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
export async function getSimpleCapacityList() {
  return publicService.get('/web/device/simple-capacity-list');
}
export async function getDeviceSetting(data) {
  return publicService.get('/web/device/setting', data);
}
// 数基平台机型库列表（source=1）；SX 使用陕西项目对应的 publicService3。
export async function getPlatformWindDeviceList(data) {
  return publicService.get('/web/device/list/page', data);
}
export async function coverPoints(data) {
  return publicService.post('/web/project/coverPoints', data);
}
