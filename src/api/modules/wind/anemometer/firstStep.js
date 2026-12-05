import { publicService3 as publicService } from '@/api/base';

// 保存测风塔分析项目
export async function saveFormData(data) {
  return await publicService.post('/web/tt/project/save', data);
}

// 更新测风塔分析项目
export async function updateFormData(data) {
  return await publicService.post('/web/project/projectAdjustSaveOrUpdate', data);
}

// 查询测风塔分析项目详情
export async function selectProjectInfoById(data) {
  return await publicService.post('/web/project/selectProjectInfoById', data);
}
