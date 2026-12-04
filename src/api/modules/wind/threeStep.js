import { publicService } from '@/api/base';

// TJ 风电项目第三步参数接口。
export async function getThreeStepParam(projectId) {
  return publicService.get('/web/project/detail/step3-default-param/' + projectId);
}
export async function getThreeStepDynamicParam(projectType, projectId) {
  return publicService.get('/web/project/detail/step3-default-param_v2/' + projectId + '/' + projectType);
}
export async function getUserThreeStepParam(projectId) {
  return publicService.get('/web/project/detail/step3-user-param/' + projectId);
}
export async function submitThreeStepParam(type, data) {
  return publicService.post('/web/project/detail/step3/save/' + type, data);
}
