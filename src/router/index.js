import { createRouter, createWebHistory } from 'vue-router'
import MainLayout from '@/layout/MainLayout.vue'

// 路由表
const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/Login.vue'),
    meta: { title: '登录', public: true }
  },

  // ─────────────────────────────────────────────
  // 秦川智筹
  // ─────────────────────────────────────────────
  {
    path: '/',
    component: MainLayout,
    redirect: '/overview',
    children: [
      // AI 找风资源沿用秦川智筹主框架，保证顶部 Header 和左侧导航正常显示
      { path: 'anemometer/home', name: 'AnemometerAnalysisCreate', component: () => import('@/views/anemometer/CreateProject.vue'), meta: { title: 'AI 找风资源', module: 'qinchuan', sidebar: 'qinchuan', key: 'overview' } },
      { path: 'anemometer/project/result', name: 'AnemometerAnalysisResult', component: () => import('@/components/projectManage/anemometerProject/resultProject/ProjectResult.vue'), meta: { title: '测风塔分析结果', module: 'qinchuan', sidebar: 'qinchuan', key: 'overview' } },
      { path: 'wind-project-detail', name: 'WindProjectDetail', component: () => import('@/views/qinchuan/WindProjectDetail.vue'), meta: { title: '项目详情', module: 'qinchuan' } },
      { path: 'overview', name: 'Overview', component: () => import('@/views/qinchuan/Overview.vue'), meta: { title: '项目总览', module: 'qinchuan', sidebar: 'qinchuan', key: 'overview' } },
      { path: 'site', name: 'SiteSelect', component: () => import('@/views/qinchuan/SiteSelect.vue'), meta: { title: '智能选址', module: 'qinchuan', sidebar: 'qinchuan', key: 'site' } },
      { path: 'reserve', name: 'Reserve', component: () => import('@/views/qinchuan/Reserve.vue'), meta: { title: '项目储备', module: 'qinchuan', sidebar: 'qinchuan', key: 'reserve' } },
      { path: 'approval', name: 'Approval', component: () => import('@/views/qinchuan/Approval.vue'), meta: { title: '立项阶段', module: 'qinchuan', sidebar: 'qinchuan', key: 'approval' } },
      { path: 'research', name: 'Research', component: () => import('@/views/qinchuan/Research.vue'), meta: { title: '可研阶段', module: 'qinchuan', sidebar: 'qinchuan', key: 'research' } },
      { path: 'decision', name: 'Decision', component: () => import('@/views/qinchuan/Decision.vue'), meta: { title: '投资决策', module: 'qinchuan', sidebar: 'qinchuan', key: 'decision' } },
      { path: 'compute', name: 'Compute', component: () => import('@/views/qinchuan/Compute.vue'), meta: { title: '计算队列', module: 'qinchuan', sidebar: 'qinchuan', key: 'compute' } }
    ]
  },

  // ─────────────────────────────────────────────
  // 研评智坊
  // ─────────────────────────────────────────────
  {
    path: '/yanping',
    component: MainLayout,
    children: [
      { path: '', name: 'YanpingIndex', component: () => import('@/views/yanping/Index.vue'), meta: { title: '研评智坊', module: 'yanping' } },
      {
        path: 'review',
        redirect: '/yanping/review/project',
        children: [
          { path: 'create', name: 'ReviewCreate', component: () => import('@/views/yanping/review/Create.vue'), meta: { title: '智能评审-创建', module: 'yanping', sidebar: 'yanping-review', key: 'create' } },
          { path: 'project', name: 'ReviewProject', component: () => import('@/views/yanping/review/Project.vue'), meta: { title: '智能评审-项目', module: 'yanping', sidebar: 'yanping-review', key: 'project' } },
          { path: 'draft', name: 'ReviewDraft', component: () => import('@/views/yanping/review/Project.vue'), meta: { title: '智能评审-草稿', module: 'yanping', sidebar: 'yanping-review', key: 'draft' } },
        ]
      },
      {
        path: 'budget',
        redirect: '/yanping/budget/project',
        children: [
          { path: 'home', redirect: '/yanping' },
          { path: 'create', name: 'BudgetCreate', component: () => import('@/views/yanping/budget/estimateProject/estimateList/estimateTemplateList.vue'), meta: { title: '技经概算-创建', module: 'yanping', sidebar: 'yanping-budget', key: 'create' } },
          { path: 'project', name: 'BudgetProject', component: () => import('@/views/yanping/budget/estimateProject/estimateList/estimateList.vue'), meta: { title: '技经概算-项目', module: 'yanping', sidebar: 'yanping-budget', key: 'project' } },
          { path: 'draft', name: 'BudgetDraft', component: () => import('@/views/yanping/budget/DefaultProject.vue'), meta: { title: '技经概算-草稿', module: 'yanping', sidebar: 'yanping-budget', key: 'draft' } },
          { path: 'newTemplatePreview', name: 'BudgetNewTemplatePreview', component: () => import('@/views/yanping/budget/estimateProject/templatePreview/NewTemplatePreview.vue'), meta: { title: '新项目预览', module: 'yanping', sidebar: 'yanping-budget', key: 'project' } },
          { path: 'set', name: 'BudgetSet', component: () => import('@/views/yanping/budget/estimateProject/estimateList/index2.vue'), meta: { title: '模版设置', module: 'yanping', sidebar: 'yanping-budget', key: 'project' } }
        ]
      },
      {
        path: 'costEstimate',
        children: [
          { path: 'costPrice', name: 'CostPriceManagement', component: () => import('@/views/dataService/budgetManagement/windQuota/priceManagement.vue'), meta: { title: '价格管理', module: 'yanping', sidebar: 'yanping-budget', key: 'price' } },
          { path: 'materialLibrary', name: 'CostEstimateMaterialLibrary', component: () => import('@/views/dataService/budgetManagement/windQuota/windQuotaList.vue'), meta: { title: '全国材料库', module: 'yanping', sidebar: 'yanping-budget', key: 'price' } },
          { path: 'quotaLibrary', name: 'CostEstimateQuotaLibrary', component: () => import('@/views/dataService/budgetManagement/windQuota/quotaDetailList.vue'), meta: { title: '定额库', module: 'yanping', sidebar: 'yanping-budget', key: 'price' } },
          { path: 'feeStandard', name: 'CostEstimateFeeStandard', component: () => import('@/views/dataService/budgetManagement/windQuota/index.vue'), meta: { title: '取费标准', module: 'yanping', sidebar: 'yanping-budget', key: 'price' } },
          { path: 'fee/list', name: 'CostEstimateFeeManagementList', component: () => import('@/views/dataService/budgetManagement/windQuota/feeManagementList.vue'), meta: { title: '取费详情', module: 'yanping', sidebar: 'yanping-budget', key: 'price' } }
        ]
      },
      {
        path: 'finance',
        redirect: '/yanping/finance/project',
        children: [
          { path: 'home', redirect: '/yanping' },
          { path: 'create', name: 'FinanceCreate', component: () => import('@/views/yanping/finance/financeEval/create/Create.vue'), meta: { title: '财务评价-创建', module: 'yanping', sidebar: 'yanping-finance', key: 'create' } },
          { path: 'project', name: 'FinanceProject', component: () => import('@/views/yanping/finance/financeEval/project/Project.vue'), meta: { title: '财务评价-项目', module: 'yanping', sidebar: 'yanping-finance', key: 'project' } },
          { path: 'draft', name: 'FinanceDraft', component: () => import('@/views/yanping/finance/DefaultProject.vue'), meta: { title: '财务评价-草稿', module: 'yanping', sidebar: 'yanping-finance', key: 'draft' } },
          { path: 'preview', name: 'FinancePreview', component: () => import('@/views/yanping/finance/financeEval/preview/FinancePreview.vue'), meta: { title: '财务评价-项目预览', module: 'yanping', sidebar: 'yanping-finance', key: 'project' } }
        ]
      }
    ]
  },

  // ─────────────────────────────────────────────
  // 湖仓汇源 (地址采用 hucang，文件全部对应 commonDataManage)
  // ─────────────────────────────────────────────
  {
    path: '/hucang',
    component: MainLayout,
    redirect: '/hucang/weather/list',
    children: [
      // 1. 气象
      {
        path: 'weather',
        redirect: '/hucang/weather/list',
        children: [
          { path: 'list', name: 'HucangWeatherList', component: () => import('@/views/hucang/commonDataManage/weatherData/index.vue'), meta: { title: '气象数据库', module: 'hucang', sidebar: 'hucang', key: 'weather' } }
        ]
      },

      // 2. 气候 (对应旧项目 /climate/list)
      {
        path: 'climate',
        redirect: '/hucang/climate/list',
        children: [
          { path: 'list', name: 'HucangClimateList', component: () => import('@/views/hucang/commonDataManage/climateDataBase/climateList.vue'), meta: { title: '气候数据库', module: 'hucang', sidebar: 'hucang', key: 'climate' } },
          { path: 'edit', name: 'HucangClimateEdit', component: () => import('@/views/hucang/commonDataManage/climateDataBase/addClimate.vue'), meta: { title: '新增数据', module: 'hucang', sidebar: 'hucang', key: 'climate' } },
          { path: 'detail', name: 'HucangClimateDetail', component: () => import('@/views/hucang/commonDataManage/climateDataBase/climateDetail.vue'), meta: { title: '数据详情', module: 'hucang', sidebar: 'hucang', key: 'climate' } }
        ]
      },

      // 3. 测风塔 (对应旧项目 /windTower/list)
      {
        path: 'windTower',
        redirect: '/hucang/windTower/list',
        children: [
          { path: 'list', name: 'HucangWindTowerList', component: () => import('@/views/hucang/commonDataManage/windTowerDatabase/windTowerList.vue'), meta: { title: '测风塔数据库列表', module: 'hucang', sidebar: 'hucang', key: 'windTower' } },
          { path: 'detail', name: 'HucangWindTowerDetail', component: () => import('@/views/hucang/commonDataManage/windTowerDatabase/windTowerDetail.vue'), meta: { title: '测风塔数据库详情', module: 'hucang', sidebar: 'hucang', key: 'windTower' } }
        ]
      },

      // 4. 地质 (对应旧项目 /geology/...)
      {
        path: 'geology',
        redirect: '/hucang/geology/list',
        children: [
          { path: 'list', name: 'HucangGeologyList', component: () => import('@/views/hucang/commonDataManage/geologyData/geologyHome.vue'), meta: { title: '地质数据库', module: 'hucang', sidebar: 'hucang', key: 'geology-list' } },
          { path: 'geography', name: 'HucangGeographyManage', component: () => import('@/views/hucang/commonDataManage/geologyData/geographyManage.vue'), meta: { title: '地形数据', module: 'hucang', sidebar: 'hucang', key: 'geology-list' } },
          { path: 'detail', name: 'HucangGeologyDetail', component: () => import('@/views/hucang/commonDataManage/geologyData/geologyDetail.vue'), meta: { title: '地质数据库数据详情', module: 'hucang', sidebar: 'hucang', key: 'geology-list' } },
          { path: 'edit', name: 'HucangGeologyEdit', component: () => import('@/views/hucang/commonDataManage/geologyData/geologyEdit.vue'), meta: { title: '地质数据库数据管理', module: 'hucang', sidebar: 'hucang', key: 'geology-list' } },
          { path: 'linkage', name: 'HucangGeologyLinkage', component: () => import('@/views/hucang/commonDataManage/geologyData/geologyLinkage.vue'), meta: { title: '项目关联信息', module: 'hucang', sidebar: 'hucang', key: 'geology-list' } },
          { path: 'map', name: 'HucangGeologyMap', component: () => import('@/views/hucang/commonDataManage/geologyData/geologyMap.vue'), meta: { title: '地质数据管理', module: 'hucang', sidebar: 'hucang', key: 'geology-list' } }
        ]
      },

      // 5. 环评 (对应旧项目 /environment/...)
      {
        path: 'environment',
        redirect: '/hucang/environment/list',
        children: [
          { path: 'list', name: 'HucangEnvironmentList', component: () => import('@/views/hucang/commonDataManage/environmentalDatabase/EnvironmentDatabase.vue'), meta: { title: '环评数据库管理', module: 'hucang', sidebar: 'hucang', key: 'environment-list' } },
          { path: 'add', name: 'HucangEnvironmentAdd', component: () => import('@/views/hucang/commonDataManage/environmentalDatabase/AddEnvironment.vue'), meta: { title: '新增环评数据', module: 'hucang', sidebar: 'hucang', key: 'environment-list' } },
          { path: 'detail', name: 'HucangEnvironmentDetail', component: () => import('@/views/hucang/commonDataManage/environmentalDatabase/EnvironmentDetail.vue'), meta: { title: '环评数据详情', module: 'hucang', sidebar: 'hucang', key: 'environment-list' } }
        ]
      },

      // 6. 水保 (对应旧项目 /waterConservayion/...)
      {
        path: 'waterConservayion',
        redirect: '/hucang/waterConservayion/list',
        children: [
          { path: 'list', name: 'HucangWaterList', component: () => import('@/views/hucang/commonDataManage/waterConservationDatabase/WaterConservation.vue'), meta: { title: '水保数据库列表', module: 'hucang', sidebar: 'hucang', key: 'water-list' } },
          { path: 'add', name: 'HucangWaterAdd', component: () => import('@/views/hucang/commonDataManage/waterConservationDatabase/AddWaterConservation.vue'), meta: { title: '水保数据库新增', module: 'hucang', sidebar: 'hucang', key: 'water-list' } },
          { path: 'detail', name: 'HucangWaterDetail', component: () => import('@/views/hucang/commonDataManage/waterConservationDatabase/WaterConservationDetail.vue'), meta: { title: '水保数据库详情', module: 'hucang', sidebar: 'hucang', key: 'water-list' } }
        ]
      },

      // 7. 避让区域
            // 7. 避让区域
      {
        path: 'avoidzone',
        name: 'HucangAvoidZone',
        // 指向你刚才新建的避让区域主页面
        component: () => import('@/views/hucang/avoidance/AvoidanceArea.vue'),
        meta: { 
          title: '避让区域', 
          module: 'hucang', 
          sidebar: 'hucang', 
          key: 'avoidzone' 
        }
      },

      // 8. 电网 (对应旧项目 /currentPower/...)
      {
        path: 'currentPower',
        redirect: '/hucang/currentPower/list',
        children: [
          { path: 'list', name: 'HucangGridList',  component: () => import('@/views/hucang/commonDataManage/currentPower/PowerGridMap.vue'), meta: { title: '电网现状数据库', module: 'hucang', sidebar: 'hucang', key: 'currentPower' } },
          { path: 'add', name: 'HucangGridAdd', component: () => import('@/views/hucang/commonDataManage/currentPower/AddCurrentPower.vue'), meta: { title: '电网现状数据管理', module: 'hucang', sidebar: 'hucang', key: 'currentPower' } },
          { path: 'detail', name: 'HucangGridDetail', component: () => import('@/views/hucang/commonDataManage/currentPower/CurrentPowerDetail.vue'), meta: { title: '电网数据详情', module: 'hucang', sidebar: 'hucang', key: 'currentPower' } }
        ]
      },

      // 9. 风电设备 (对应旧项目 /windEquipment/...)
      {
        path: 'windEquipment',
        redirect: '/hucang/windEquipment/list',
        children: [
          { path: 'list', name: 'HucangEquipmentList', component: () => import('@/views/hucang/commonDataManage/windPowerEquipment/WindPowerEquipmentList.vue'), meta: { title: '风电设备库', module: 'hucang', sidebar: 'hucang', key: 'equipment-wind' } },
          { path: 'detail', name: 'HucangEquipmentDetail', component: () => import('@/views/hucang/commonDataManage/windPowerEquipment/detail/Detail.vue'), meta: { title: '设备详情', module: 'hucang', sidebar: 'hucang', key: 'equipment-wind' } },
          { path: 'add', name: 'HucangEquipmentAdd', component: () => import('@/views/hucang/commonDataManage/windPowerEquipment/addWindDevice.vue'), meta: { title: '新增设备', module: 'hucang', sidebar: 'hucang', key: 'equipment-wind' } }
        ]
      },

      // 10. 光伏组件 (对应旧项目 /photovoltaic/...)
      {
        path: 'photovoltaic',
        redirect: '/hucang/photovoltaic/list',
        children: [
          { path: 'list', name: 'HucangPhotovoltaicList', component: () => import('@/views/hucang/commonDataManage/photovoltaicEquipmentManage/photovoltaicEquipmentList.vue'), meta: { title: '光伏组件设备库', module: 'hucang', sidebar: 'hucang', key: 'equipment-pv' } },
          { path: 'detail', name: 'HucangPhotovoltaicDetail', component: () => import('@/views/hucang/commonDataManage/photovoltaicEquipmentManage/photovoltaicDetail.vue'), meta: { title: '光伏组件设备库详情', module: 'hucang', sidebar: 'hucang', key: 'equipment-pv' } }
        ]
      },

      // 11. 逆变器 (对应旧项目 /inverter/...)
      {
        path: 'inverter',
        redirect: '/hucang/inverter/list',
        children: [
          { path: 'list', name: 'HucangInverterList', component: () => import('@/views/hucang/commonDataManage/inverterManage/inverterList.vue'), meta: { title: '逆变器设备库', module: 'hucang', sidebar: 'hucang', key: 'equipment-inverter' } },
          { path: 'detail', name: 'HucangInverterDetail', component: () => import('@/views/hucang/commonDataManage/inverterManage/inverterDetail.vue'), meta: { title: '逆变器设备详情', module: 'hucang', sidebar: 'hucang', key: 'equipment-inverter' } }
        ]
      },

      // 12. 造价 (对应旧项目 /costLibrary/...)
      {
        path: 'costLibrary',
        redirect: '/hucang/costLibrary/list',
        children: [
          { path: 'list', name: 'HucangCostList', component: () => import('@/views/hucang/commonDataManage/costLibrary/components/costLibraryList.vue'), meta: { title: '造价数据', module: 'hucang', sidebar: 'hucang', key: 'costLibrary' } }
        ]
      }
    ]
  },

  // ─────────────────────────────────────────────
  // 规制中枢
  // ─────────────────────────────────────────────
  {
    path: '/guizhi',
    component: MainLayout,
    redirect: '/guizhi/role',
    children: [
      { path: 'role', name: 'RoleManage', component: () => import('@/views/guizhi/RolePage.vue'), meta: { title: '角色管理', module: 'guizhi', sidebar: 'guizhi', key: 'role' } },
      { path: 'dict', name: 'DictManage', component: () => import('@/views/guizhi/DictPage.vue'), meta: { title: '字典管理', module: 'guizhi', sidebar: 'guizhi', key: 'dict' } },
      { path: 'company', name: 'CompanyIntro', component: () => import('@/views/guizhi/CompanyIntro.vue'), meta: { title: '企业介绍', module: 'guizhi', sidebar: 'guizhi', key: 'company' } },
      { path: 'log', name: 'LogManage', component: () => import('@/views/guizhi/LogPage.vue'), meta: { title: '日志管理', module: 'guizhi', sidebar: 'guizhi', key: 'log' } }
    ]
  },

  // 404
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/NotFound.vue'),
    meta: { title: '页面不存在', public: true }
  }
]

// 创建路由
const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 })
})

// 全局路由守卫
// ─────────────────────────────────────────────
// 登录鉴权工具
// ─────────────────────────────────────────────

const LOGIN_PATH = '/login'

function clearAuth() {
  sessionStorage.removeItem('accessToken')
  // 如果你还有这些缓存，也一并清理，按你项目实际情况保留
  sessionStorage.removeItem('refreshToken')
  sessionStorage.removeItem('accessTokenExpiresAt')
  // sessionStorage.removeItem('userInfo')
}

/**
 * 解析 JWT payload
 * 如果 accessToken 不是 JWT，会返回 null
 */
function parseJwtPayload(token) {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null

    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(
      base64.length + (4 - (base64.length % 4)) % 4,
      '='
    )

    const binary = atob(padded)
    const json = decodeURIComponent(
      binary
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    )

    return JSON.parse(json)
  } catch (e) {
    return null
  }
}

/**
 * 判断 token 是否过期
 * 优先使用 sessionStorage 中的 accessTokenExpiresAt
 * 其次解析 JWT 的 exp
 * 如果无法解析，则返回 false，交给后端 401 兜底
 */
function isTokenExpired(token, skewMs = 5000) {
  if (!token) return true

  // 方案1：登录时保存了绝对过期时间
  const expiresAt = Number(sessionStorage.getItem('accessTokenExpiresAt'))
  if (Number.isFinite(expiresAt) && expiresAt > 0) {
    return Date.now() >= expiresAt - skewMs
  }

  // 方案2：accessToken 是 JWT，解析 exp
  const payload = parseJwtPayload(token)
  if (!payload || !payload.exp) {
    return false
  }

  return Date.now() >= payload.exp * 1000 - skewMs
}

function redirectToLogin(to) {
  return {
    path: LOGIN_PATH,
    query: {
      redirect: to.fullPath
    },
    replace: true
  }
}

// 全局路由守卫
router.beforeEach((to) => {
  document.title = to.meta.title
    ? `${to.meta.title} - 华电绿秦·智策新能源项目前期AI决策平台`
    : '华电绿秦·智策新能源项目前期AI决策平台'

  const token = sessionStorage.getItem('accessToken')
  const expired = isTokenExpired(token)

  // token 已过期，先清理本地登录态
  if (token && expired) {
    clearAuth()
  }

  const hasValidToken = !!token && !expired

  // 已登录且 token 有效，访问登录页则跳回目标页
  if (to.name === 'Login') {
    if (hasValidToken) {
      const redirect = to.query.redirect
      const safeRedirect =
        typeof redirect === 'string' &&
        redirect.startsWith('/') &&
        !redirect.startsWith('//')
          ? redirect
          : '/overview'

      return safeRedirect
    }

    // 未登录或 token 过期，允许进入登录页
    return true
  }

  // public 页面放行，比如登录页、404
  if (to.meta.public) {
    return true
  }

  // 没有 token 或 token 过期，跳登录页
  if (!hasValidToken) {
    return redirectToLogin(to)
  }

  return true
})

export default router