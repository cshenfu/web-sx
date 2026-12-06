import { publicService4, publicService6 } from '@/api/base'

// ========================================================
// 支持性文件解析
// ========================================================
export async function fileParse(data) {
  return await publicService6.post('/api/parse', data)
}

// ========================================================
// 0. 查询流程文件材料类型枚举关系
//    GET /ai/api/aiProjectFile/projectStageFileEnum
//    返回：[{ stageCode, stageDesc, children: [{ fileCode, fileDesc }] }]
// ========================================================

// 根据报告项目查询报告生成状态及文件信息
// GET /ai/ai-project/report/list-by-report-project
// params: { aiProjectId, reportProjectId }
export async function getReportByProject(data) {
  return await publicService4.get('/ai/ai-project/report/list-by-report-project', data)
}

export async function getFileType() {
  return await publicService4.get('/ai/api/aiProjectFile/projectStageFileEnum')
}

// 阶段性必要支持文件 / 其他文件面板均按实际项目阶段隔离查询。
export function shouldSendProjectStage(stageCode, fileCode) {
  const stage = String(stageCode || '').trim()
  const file = String(fileCode || '').trim()
  return (
    (stage === 'PROJECT_RESERVE' && file === 'PROJECT_INITIATION_MATERIALS') ||
    (stage === 'PROJECT_INITIATION' && file === 'PROJECT_INITIATION_MATERIALS') ||
    (stage === 'FEASIBILITY_REVIEW' && file === 'INVESTMENT_DECISION_MATERIALS') ||
    (stage === 'INVESTMENT_DECISION' && file === 'INVESTMENT_DECISION_MATERIALS')
  )
}

// 根据阶段编码或页面阶段名称，解析后端 projectStage 枚举。
// 只返回接口实际提供的阶段编码；尚未接入的阶段返回空字符串。
let projectStageEnumPromise = null

export async function getProjectStageCode(stage) {
  const raw = String(stage || '').trim()
  if (!raw) return ''

  try {
    if (!projectStageEnumPromise) {
      projectStageEnumPromise = getFileType().then((res) => {
        const list = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.data?.list) ? res.data.list : []
        return list
      }).catch((error) => {
        projectStageEnumPromise = null
        throw error
      })
    }

    const stages = await projectStageEnumPromise
    const directMatch = stages.find((item) => String(item.stageCode || '').trim() === raw)
    if (directMatch?.stageCode) return directMatch.stageCode

    const normalized = raw.replace(/\s/g, '')
    const stageDesc = normalized === 'PROJECT_RESERVE' || normalized.includes('储备') || normalized.includes('立项')
      ? '项目立项'
      : normalized.includes('可研')
        ? '可研审查'
        : normalized.includes('投资决策') || normalized.includes('投决')
          ? '投资决策'
          : normalized

    const matched = stages.find((item) =>
      String(item.stageDesc || '').replace(/\s/g, '') === stageDesc
    )
    return matched?.stageCode || ''
  } catch (error) {
    console.error('[projectFile] 获取项目阶段枚举失败:', error)
    return ''
  }
}

// ========================================================
// 1. 根据项目ID和阶段查询文件列表
//    GET /ai/api/aiProjectFile/list-by-project
//    params: { aiProjectId, firstBusinessTitle? }
// ========================================================
export async function getFileListByProjectid(data) {
  return await publicService4.get('/ai/api/aiProjectFile/list-by-project', data)
}

// ========================================================
// 1.1 根据项目ID、一级文件类型、二级业务标题、configDataParentId 初始化数据
//     GET /ai/api/aiProjectFile/init-by-configDataParentId
//     params: { aiProjectId, configDataParentId, firstBusinessTitle, secondaryBusinessTitle }
// ========================================================
export async function initFileByConfig(data) {
  return await publicService4.get('/ai/api/aiProjectFile/init-by-configDataParentId', data)
}

// ========================================================
// 2. 新增上传文件
//    POST /ai/api/aiProjectFile/upload
//    body: AiProjectFileSaveReqVO
// ========================================================
export async function addFileType(data) {
  return await publicService4.post('/ai/api/aiProjectFile/upload', data)
}

// ========================================================
// 3. 修改文件信息
//    PUT /ai/api/aiProjectFile/update
//    body: AiProjectFileSaveReqVO（id 必填）
// ========================================================
export async function updateFile(data) {
  return await publicService4.put('/ai/api/aiProjectFile/update', data)
}

// ========================================================
// 3. 分配任务人
//    PUT /ai/api/aiProjectFile/assign
//    body: AiProjectFileSaveReqVO
// ========================================================
export async function assignTask(data) {
  return await publicService4.put('/ai/api/aiProjectFile/assign', data)
}

// ========================================================
// 4. 删除数据（删除文件类型，或类型下没有文件时调用）
//    DELETE /ai/api/aiProjectFile/delete?id=xx
// ========================================================
export async function delFileType(id) {
  return await publicService4.del(`/ai/api/aiProjectFile/delete?id=${id}`)
}

// ========================================================
// 5. 批量新增上传文件
//    POST /ai/api/aiProjectFile/upload-batch
//    body: AiProjectFileSaveReqVO[]
// ========================================================
export async function addFileBatch(data) {
  return await publicService4.post('/ai/api/aiProjectFile/upload-batch', data)
}

// ========================================================
// 6. 批量修改文件信息
//    PUT /ai/api/aiProjectFile/update-batch
//    body: AiProjectFileSaveReqVO[]
// ========================================================
export async function updateFileBatch(data) {
  return await publicService4.put('/ai/api/aiProjectFile/update-batch', data)
}

// ========================================================
// 7. 触发文件自动生成
//    PUT /ai/api/aiProjectFile/trigger-generate?id=xx
// ========================================================
export async function triggerGenerate(data) {
  return await publicService4.put('/ai/api/aiProjectFile/trigger-generate', data)
}

// ========================================================
// 8. 重新生成文件（用于失败后重试）
//    PUT /ai/api/aiProjectFile/retry-generate?id=xx
// ========================================================
export async function retryGenerate(data) {
  return await publicService4.put('/ai/api/aiProjectFile/retry-generate', data)
}

// ========================================================
// 获取详情
//    GET /ai/api/aiProjectFile/get?id=xx
// ========================================================
export async function getFileDetail(data) {
  return await publicService4.get('/ai/api/aiProjectFile/get', data)
}

// ========================================================
// 分页查询
//    GET /ai/api/aiProjectFile/page
//    params: { pageNo, pageSize, ...filters }
// ========================================================
export async function pageFile(data) {
  return await publicService4.get('/ai/api/aiProjectFile/page', data)
}

// ========================================================
// 批量设置任务及通知时间
//    PUT /ai/api/aiProjectFile/batch-set-task
//    body: { items: [{ id, advanceDays, assignedUploaderId, ... }] }
// ========================================================
export async function batchSetTask(data) {
  return await publicService4.put('/ai/api/aiProjectFile/batch-set-task', data)
}