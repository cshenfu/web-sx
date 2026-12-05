import { publicService3 as publicService } from '@/api/base';

// 获取测风塔分析项目列表
export async function getProjectList(data) {
  return await publicService.post('/web/tt/project/list/page', data);
}

// 获取测风塔分析项目详情
export async function getProjectDetail(projectId) {
  return await publicService.get('/web/tt/project/detail/' + projectId);
}
