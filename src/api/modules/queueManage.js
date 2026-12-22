import { publicService } from '@/api/base'

// 计算队列列表
export function getQueueList(data) {
  return publicService.post('/admin-api/basic/queue/admin/queueList', data)
}

// 重新发送已取消任务
export function resendTask(data) {
  return publicService.get(`/admin-api/basic/queue/admin/restartRemoveQueueList/${data.reverseAppCode}/${data.projectId}`)
}

// 将排队任务置顶
export function topUpQueue(data) {
  return publicService.get(`/admin-api/basic/queue/admin/setElementToTo/${data.reverseAppCode}/${data.projectId}`)
}

// 取消已发送任务
export function deleteTask(data) {
  return publicService.get(`/admin-api/basic/queue/admin/removeAppLock/${data.reverseAppCode}/${data.projectId}`)
}

// 取消正在排队的任务
export function cancelProjectQueue(data) {
  return publicService.get(`/admin-api/basic/queue/admin/cancelProjectInLineUpQueue/${data.reverseAppCode}/${data.projectId}`)
}
