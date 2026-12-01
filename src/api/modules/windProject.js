import { publicService } from '@/api/base'

/** 获取可研/智能评审项目详情 */
export function getWindProjectDetail(projectId) {
  return publicService.get(`/admin-api/wind/project/get/${projectId}`)
}
