import { publicService4,publicService5 } from '@/api/base';

// ==============================layer=====================================

// 后评价报告创建
export async function createPostReview(data) {
    return await publicService4.post('/ai/api/post_review/create', data);
}

 // 后评价报告更新（entity 为请求 Body）
export async function updatePostReview(entity) {
    return await publicService4.post('/ai/api/post_review/update', entity);
}

// 根据后评价记录 ID 查询详情
export async function getPostReview(id) {
    return await publicService4.get(`/ai/api/post_review/get/${id}`);
}

// 删除后评价记录（ID 来自项目报告通用分页）
export async function deletePostReview(id) {
    return await publicService4.post(`/ai/api/post_review/delete/${id}`);
}

// 开始计算后评价报告
export async function startPostReviewCalculation(id) {
    return await publicService4.post(`/ai/api/post_review/startCal/${id}`);
}

// 请示文件
export async function createQXReport(data) {
    return await publicService4.post('/ai/sx-report/request-document/params',data);
}


// 立项申请报告
export async function createLXReport(data) {
    return await publicService4.post('/ai/sx-report/initiation/params',data);
}

// 投审会
export async function createTSHReport(data) {
    return await publicService4.post('/ai/sx-report/meeting-notice/params',data);
}


// 承诺书
export async function createCNSReport(data) {
    return await publicService4.post('/api/commitment/report/calc',data);
}


// 投资决策
export async function createTZJCReport(data) {
    return await publicService4.post('/api/investDecision/report/calc',data);
}



// 竞配文件
export async function createJPReport(data) {
    return await publicService4.post('/api/competAllocat/report/calc',data);
}

// 根据 AI 项目 ID 获取竞配申请报告附件列表
export async function getCompetitiveReportFiles(aiProjectId) {
    return await publicService4.get(`/api/competAllocat/report/get/${aiProjectId}`);
}



// 创建智能评审报告关联
export async function createZNPSReport(data) {
    return await publicService4.post('/api/reviewRelation/create',data);
}

// 删除智能评审报告关联
export async function deleteZNPSReport(id) {
    return await publicService4.post(`/api/reviewRelation/delete/${id}`);
}


// 根据智能评审项目和关联项目 ID 计算智能评审报告填充参数
export async function getIntelligentReviewReportCalc(params) {
    return await publicService4.get('/api/IntelligentReview/report/calc', params);
}

// 根据智能评审ID获取智能评审报告关联详情
export async function getZNPSReport(id) {
    return await publicService4.get(`/api/reviewRelation/get/${id}`);
}

// 分页查询智能评审报告
export async function getZNPSPage(data) {
    return await publicService4.post('/api/reviewRelation/page',data);
}


// 分页查询智能评审报告
export async function getCompanyData(id) {
    return await publicService4.post(`/api/shanxi/report/enterprise-info/calc?enterpriseId=${id}`);
}


// 项目评审参数获取
export async function getZNPSReportData(data) {
    return await publicService4.get(`/api/reviewRelation/get/${id}`);
}