console.log(process.env.NODE_ENV, '当前环境');
const fileIconList = {
    ppt: 'ppt',
    pdf: 'pdf',
    txt: 'txt',
    docx: 'doc',
    doc: 'doc',
    xls: 'exc',
    xlsx: 'exc',
    zip: 'txt',
    rar: 'txt',
};
const operationCenterData = [
    {
        title: '账号管理',
        icon: 'zhanghaoguanli',
        key: 'user',
        children: [
            {
                title: '账号列表',
                url: '/user/list',
                key: 'userList',
            },
            {
                title: '服务列表',
                url: '/package/list',
                key: 'packageList',
            },
            // {
            //   title: '光御服务列表',
            //   url: '/package/light/list',
            //   key: 'packageLightList',
            // },
            // {
            //   title: '气象服务列表',
            //   url: '/package/meteorological/list',
            //   key: 'meteorologicalServiceList',
            // },
            {
                title: '加密管理',
                url: '/encrypt/list',
                key: 'encryptList',
            },
        ],
    },
    {
        title: '天机项目',
        icon: 'fengdian-fe869311',
        key: 'project',
        children: [
            {
                title: '风电项目列表',
                url: '/projectContro/list',
                key: 'projectList',
            },
            {
                title: '风电待审核列表',
                url: '/projectControl/pendingList',
                key: 'pendingReviewList',
            },
            {
                title: '风电队列管理',
                url: '/projectControl/queue',
                key: 'queueManagment',
            },
            {
                title: '光伏项目列表',
                url: '/projectControl/light/list',
                key: 'lightProjectControList',
            },
        ],
    },
    {
        title: '天同项目',
        icon: 'fenxi',
        key: 'tianTongProject',
        children: [
            {
                title: '风电工具项目',
                url: '/tt/windUntils/list',
                key: 'windUntilsProject',
            },
        ],
    },
    // {
    //   title: '光伏项目',
    //   icon: 'guangfu-fe86931c',
    //   key: 'lightProject',
    //   children: [
    //     {
    //       title: '项目列表',
    //       url: '/projectControl/light/list',
    //       key: 'lightProjectControList',
    //     },
    //   ],
    // },
    {
        title: '线索管理',
        icon: 'xiansuoguanli',
        key: 'clue',
        children: [
            {
                title: '线索列表',
                url: '/clue/list',
                key: 'cluetList',
            },
        ],
    },
    {
        title: '代理管理',
        icon: 'dailiguanli',
        key: 'agentManagement',
        children: [
            {
                title: '代理列表',
                url: '/agent/list',
                key: 'agentList',
            },
        ],
    },
    {
        title: '辅助工具',
        icon: 'gongju',
        key: 'toolsManagement',
        children: [
            {
                title: '添加水印',
                url: '/tools',
                key: 'addWatermark',
            },
            {
                title: '暂停运行',
                url: '/tools/controlWithInRangeDate',
                key: 'controlWithInRangeDate',
            },
        ],
    },
    // {
    //   title: '数据报表',
    //     icon: 'shujubaobiao',
    //     children: [
    //     {
    //     title: '客户项目统计',
    //     url: '',
    //     headerKey:'operationCenterData'
    //     },
    //     ],
    // },
];
const dataServiceData = [
    {
        title: '项目模版管理',
        icon: 'xiangmumobanguanli',
        key: 'projectTemplateManage',
        children: [
            {
                title: '项目模板',
                url: '/template',
                key: 'projectTemplate',
            },
            // {
            //   title: '类型管理',
            //   url: '/typeList',
            //   key: 'typeManage',
            // },
            {
                title: '参数管理',
                url: '/argumentList',
                key: 'argumentManage',
            },
            {
                title: '标签管理',
                url: '/tagList',
                key: 'tagManage',
            },
        ],
    },

    {
        title: '地质数据',
        icon: 'dizhi',
        key: 'geologicalManage',
        children: [
            {
                title: '地质数据库',
                url: '/geology',
                key: 'geologicalData',
                headerKey: 'dataServiceData',
            },
            {
                title: '环评数据库',
                url: '/environment',
                key: 'environmentData',
                headerKey: 'dataServiceData',
            },
            {
                title: '水保数据库',
                url: '/waterConservayion',
                key: 'waterConservayionData',
                headerKey: 'dataServiceData',
            },
        ],
    },
    {
        title: '设备数据',
        icon: 'shebei',
        key: 'equipmentManage',
        children: [
            {
                title: '风电设备库',
                url: '/windEquipment',
                key: 'windTurbineData',
                headerKey: 'dataServiceData',
            },
            {
                title: '逆变器设备库',
                url: '/inverter',
                key: 'inverterList',
                headerKey: 'dataServiceData',
            },
            {
                title: '光伏组件设备库',
                url: '/photovoltaic',
                key: 'photovoltaicList',
                headerKey: 'dataServiceData',
            },
        ],
    },
    {
        title: '气象数据',
        icon: 'qixiang',
        key: 'meteorologicalData',
        children: [
            {
                title: '测风塔数据库',
                url: '/windTower/list',
                key: 'windTowerData',
                headerKey: 'dataServiceData',
            },
            {
                title: '气候数据库',
                url: '/climate',
                key: 'climateData',
                headerKey: 'dataServiceData',
            },
            {
                title: '太阳能资源数据',
                url: '/sourceData/sloarList',
                key: 'solarEnergyResourceData',
                headerKey: 'dataServiceData',
            },
        ],
    },
    {
        title: '电网数据',
        icon: 'dianwang',
        key: 'gridCurrentManage',
        children: [
            {
                title: '电网现状及规划',
                url: '/currentPower',
                key: 'gridCurrentData',
                headerKey: 'dataServiceData',
            },
            // {
            //   title: '数据接入管理',
            //   icon: 'shujujieruguanli',
            //   key: 'dataAccessManage',
            //   children: [
            //     {
            //       title: '数据接入列表',
            //       url: '',
            //       key: 'dataAccessList',
            //     },
            //   ],
            // },
        ],
    },
    {
        title: '造价数据',
        icon: 'zaojiashuju',
        key: 'costLibrary',
        children: [
            {
                title: '基本数据',
                url: '/costLibrary',
                key: 'costBasicData',
                headerKey: 'dataServiceData',
            },
        ],
    },
    {
        title: '概算管理',
        icon: 'gaisuanguanli',
        key: 'budgetManagement',
        children: [
            {
                title: '风电定额',
                url: '/windQuota',
                key: 'windPowerQuota',
                headerKey: 'dataServiceData',
            },
            {
                title: '概算项目',
                url: '/estimateProject',
                key: 'estimateProject',
                headerKey: 'dataServiceData',
            },
        ],
    },
    // {
    //   title: '通用数据管理',
    //     icon: 'tongyongshujuguanli',
    //     key: 'commonDataManage',
    //     children: [
    //       {
    //         title: '电气设备库',
    //         url: '/electricalEquipment',
    //         key: 'electricalData',
    //         headerKey:'dataServiceData'
    //       },
    //       {
    //         title: 'CAD制图资源',
    //         url: '/cadDrawwing',
    //         key: 'cadDrawingData',
    //         headerKey:'dataServiceData'
    //       },
    //       {
    //         title: '设计标准规范管理',
    //         url: '/design',
    //         key: 'designData',
    //         headerKey:'dataServiceData'
    //       },
    //       {
    //         title: '项目造价库',
    //         url: '/costLibrary',
    //         key: 'costLibrary',
    //         headerKey:'dataServiceData'
    //       },
    //       {
    //         title: '中尺度数据库',
    //         url: '/mediumScale',
    //         key: 'mediumScaleData',
    //         headerKey:'dataServiceData'
    //       },

    //     ],
    // },
];
const systemSettingsData = [
    {
        title: '组织管理',
        icon: 'zuzhiguanli',
        key: 'organization',
        children: [
            {
                title: '人员管理',
                url: '/staffManage',
                key: 'staffManageList',
                headerKey: 'systemSettingsData',
            },
            {
                title: '部门管理',
                url: '/departmentManage',
                key: 'departmentManage',
                headerKey: 'systemSettingsData',
            },
            {
                title: '角色管理',
                url: '/roleManage',
                key: 'roleManage',
                headerKey: 'systemSettingsData',
            },
        ],
    },
    {
        title: '日志管理',
        icon: 'rizhiguanli',
        key: 'logManage',
        children: [
            {
                title: '用户端',
                url: '/log/user',
                key: 'userLog',
                headerKey: 'systemSettingsData',
            },
        ],
    },
];
const headMenuData = [
    {
        key: 'operationCenterData',
        name: '运营中心',
        icon: 'yunyingzhongxinmoren',
        path: operationCenterData[0]['children'][0]['url'],
        activeIcoin: 'yunyingzhongxinxuanzhong',
    },
    {
        key: 'dataServiceData',
        name: '数据服务',
        icon: 'shujufuwumoren',
        path: dataServiceData[0]['children'][0]['url'],
        activeIcoin: 'shujufuwuxuanzhong',
    },
    {
        key: 'systemSettingsData',
        name: '系统设置',
        icon: 'xitongshezhimoren',
        path: systemSettingsData[0]['children'][0]['url'],
        activeIcoin: 'xitongshezhixuanzhong',
    },
];
const menumData = {
    operationCenterData,
    dataServiceData,
    systemSettingsData,
};
// 天地图Key
const tdKey = '429657aadca28e2e467243852a0b388d';
console.log(process.env.NODE_ENV, '----环境');

// 阿里云--地址
const ossClientInfo = {
    region: 'rustfs.wh-ge.com',
    bucketname: process.env.NODE_ENV == 'production' ? 'whln-prod-public' : 'whln-test-public',
    privateBucketname:
        process.env.NODE_ENV == 'production' ? 'whln-prod-public' : 'whln-test-public',
    endPointShort: 'rustfs.wh-ge.com',
};
// 所有的套餐服务
const ALL_SERVICE_TYPE_OPTIONS = [
    {
        label: '天机平台',
        value: 'tianJiPlatform',
        children: [
            {
                label: '风范 AI',
                value: 'wind',
                children: [
                    { value: 1, label: '一键风电可研（集中式）' },
                    { value: 4, label: '一键风电可研（分散式）' },
                    { value: 5, label: '一键风电可研（基地项目）' },
                    { value: 2, label: 'AI找风资源' },
                    { value: 3, label: '风电项目建议书' },
                ],
            },
            {
                label: '光御 AI',
                value: 'light',
                children: [
                    { value: 10, label: '一键光伏可研' },
                    { value: 11, label: '光伏项目建议书' },
                ],
            },
        ],
    },
    {
        label: '天同平台',
        value: 'tiantongPlatform',
        children: [
            {
                label: '风电工具',
                value: 'windUntils',
                children: [{ value: 101, label: '测风塔分析' },{ value: 102, label: '技经概算' },{ value: 105, label: '财务评价' }],
            },
            {
                label: '气象精灵',
                value: 'weather',
                children: [
                    // { value: 120000, label: 'ERA5数据下载' },
                    { value: 120, label: '气象精灵数据下载' },
                ],
            },
        ],
    },
];
// 模板地址源
const templatePath = {
  // 场区点位模板
  point: 'https://rustfs.wh-ge.com/whln-prod-public/template/%E5%9C%BA%E5%8C%BA%E5%9D%90%E6%A0%87%E6%A8%A1%E6%9D%BF.xlsx',
  // 风机点位模板
  fan: 'https://rustfs.wh-ge.com/whln-prod-public/template/%E9%A3%8E%E6%9C%BA%E5%9D%90%E6%A0%87%E6%A8%A1%E6%9D%BF.xlsx',
  // 升压站、开关站点位模板
  boosterStation: 'https://rustfs.wh-ge.com/whln-prod-public/template/%E5%8D%87%E5%8E%8B%E7%AB%99%28%E5%BC%80%E5%85%B3%E7%AB%99%29%E5%9D%90%E6%A0%87%E6%A8%A1%E6%9D%BF.xlsx',
  // 气象数据导入模板
  weather: 'https://rustfs.wh-ge.com/whln-prod-public/template/%E6%B0%94%E8%B1%A1%E6%95%B0%E6%8D%AE%E5%AF%BC%E5%85%A5%E6%A8%A1%E6%9D%BF.xlsx',
  // 设备导入模板
  device: 'https://rustfs.wh-ge.com/whln-prod-public/template/%E9%A3%8E%E6%9C%BA%E8%AE%BE%E5%A4%87%E5%BD%95%E5%85%A5%E6%A8%A1%E6%9D%BF-2025-08-19.xlsx',
  // 测风塔导入模板
  anemometerTower: 'https://rustfs.wh-ge.com/whln-prod-public/template/%E6%B5%8B%E9%A3%8E%E5%A1%94%E5%AF%BC%E5%85%A5%E6%A8%A1%E6%9D%BF.csv',
  // 中尺度导入模板
  windMesoscale: 'https://rustfs.wh-ge.com/whln-prod-public/template/%E4%B8%AD%E5%B0%BA%E5%BA%A6%E6%95%B0%E6%8D%AE%E6%A8%A1%E6%9D%BF.txt',
//   地质数据库拐点坐标
  'geologyRegion': 'https://rustfs.wh-ge.com/whln-prod-public/template/%E5%9C%BA%E5%8C%BA%E5%9D%90%E6%A0%87%E6%A8%A1%E6%9D%BF.xlsx'
}
// pdfview插件配置文件
const pdfViewConfigurationPath = `https://rustfs.wh-ge.com/whln-prod-public/configuration/viewer.properties`;



const PACKAGE_TYPE_TT = {
  'anemometer': 101,
  'light': 1020000,
  'weather': 103,
  'ERA5Download': 1200000,
  'weatherDownload': 120,
  'roadPlan': 101,
  'financeEval': 105,
   // 新增计经概算验证套餐
   'costEstimate': 102
}
const PACKAGE_TYPE_TT_LISTNAME = {
  'anemometer': 'AI测风塔分析',
  'weatherDownload': '气象精灵',
  'roadPlan': 'AI道路规划'
}
const PACKAGE_TYPE_TT_LEFTMENU = {
  'anemometer': [{
    path: '/platform/home',
    meta: {
      title: '首页',
      parentActiveKey: 'anemometer',
      iconActive: 'shouyexuanzhong1',
      icon: 'shouyeweixuan',
      leftMenu: true //左侧菜单标识
    },
  }, {
    path: '/anemometer/home',
    meta: {
      title: '创建',
      parentActiveKey: 'anemometer',
      iconActive: 'fengdian',
      icon: 'fengdian',
      leftMenu: true, //左侧菜单标识
      isNeedCheckValidity: 'anemometer'
    },
  }, {
    path: '/platform/windProject',
    meta: {
      title: '项目',
      parentActiveKey: 'anemometer',
      iconActive: 'wodexiangmuxuanzhong',
      icon: 'wodexiangmumoren',
      leftMenu: true, //左侧菜单标识
    },
  }, {
    path: '/platform/package',
    meta: {
      title: '服务',
      parentActiveKey: 'anemometer',
      iconActive: 'fuwuxuanzhong1',
      icon: 'fuwuweixuan',
      leftMenu: true, //左侧菜单标识
    },
  }],
  'weatherDownload': [{
    path: '/platform/home',
    meta: {
      title: '首页',
      parentActiveKey: 'weatherDownload',
      iconActive: 'shouyexuanzhong1',
      icon: 'shouyeweixuan',
      leftMenu: true //左侧菜单标识
    },
  }, {
    path: '/weatherAI/home',
    meta: {
      title: '查询',
      parentActiveKey: 'weatherDownload',
      iconActive: 'fengdian',
      icon: 'fengdian',
      leftMenu: true, //左侧菜单标识
    },
  }, {
    path: '/platform/weatherDownload',
    meta: {
      title: '下载',
      parentActiveKey: 'weatherDownload',
      iconActive: 'xiazaixuanzhong',
      icon: 'xiazaiweixuan',
      leftMenu: true, //左侧菜单标识
    },
  }, {
    path: '/platform/package',
    meta: {
      title: '服务',
      parentActiveKey: 'weatherDownload',
      iconActive: 'fuwuxuanzhong1',
      icon: 'fuwuweixuan',
      leftMenu: true, //左侧菜单标识
    },
  }],
  'roadPlan': [{
    path: '/platform/home',
    meta: {
      title: '首页',
      parentActiveKey: 'roadPlan',
      iconActive: 'shouyexuanzhong1',
      icon: 'shouyeweixuan',
      leftMenu: true //左侧菜单标识
    },
  }, {
    path: '/roadPlan/home',
    meta: {
      title: '创建',
      parentActiveKey: 'roadPlan',
      iconActive: 'fengdian',
      icon: 'fengdian',
      leftMenu: true, //左侧菜单标识
    },
  }, {
    path: '/platform/windProject',
    meta: {
      title: '项目',
      parentActiveKey: 'roadPlan',
      iconActive: 'wodexiangmuxuanzhong',
      icon: 'wodexiangmumoren',
      leftMenu: true, //左侧菜单标识
    },
  }, {
    path: '/platform/package',
    meta: {
      title: '服务',
      parentActiveKey: 'roadPlan',
      iconActive: 'fuwuxuanzhong1',
      icon: 'fuwuweixuan',
      leftMenu: true, //左侧菜单标识
    },
  }],
  // 计经概算
  // 在 PACKAGE_TYPE_TT_LEFTMENU 对象里追加下面这段
  'costEstimate': [
    {
      path: '/costEstimate/home',
      meta: {
        title: '首页',
        parentActiveKey: 'costEstimate',
        iconActive: 'shouyexuanzhong1',
        icon: 'shouyeweixuan',
        leftMenu: true
      },
    },
    {
      path: '/costEstimate/estimateList',
      meta: {
        title: '创建',
        parentActiveKey: 'costEstimate',
        iconActive: 'fengdian',
        icon: 'fengdian',
        leftMenu: true,
        // isNeedCheckValidity: 'costEstimate'
      },
    },
    {
      path: '/costEstimate/windProject',
      meta: {
        title: '项目',
        parentActiveKey: 'costEstimate',
        iconActive: 'wodexiangmuxuanzhong',
        icon: 'wodexiangmumoren',
        leftMenu: true,
      },
    },
    {
      path: '/costEstimate/costPrice',
      meta: {
        title: '价格',
        parentActiveKey: 'costEstimate',
        iconActive: 'xiazaixuanzhong',
        icon: 'xiazaiweixuan',
        leftMenu: true,
      },
    },
    {
      path: '/costEstimate/package',
      meta: {
        title: '服务',
        parentActiveKey: 'costEstimate',
        iconActive: 'fuwuxuanzhong1',
        icon: 'fuwuweixuan',
        leftMenu: true,
      },
    }
  ],
    // 财务评价分析
    'financeEval': [
      {
        path: '/platform/home',
        meta: {
          title: '首页',
          parentActiveKey: 'financeEval',
          iconActive: 'shouyexuanzhong1',
          icon: 'shouyeweixuan',
          leftMenu: true
        },
      },
      {
        path: '/financeEval/create',
        meta: {
          title: '创建',
          parentActiveKey: 'financeEval',
          iconActive: 'fengdian',
          icon: 'fengdian',
          leftMenu: true,
        },
      },
      {
        path: '/financeEval/windProject',
        meta: {
          title: '项目',
          parentActiveKey: 'financeEval',
          iconActive: 'wodexiangmuxuanzhong',
          icon: 'wodexiangmumoren',
          leftMenu: true,
        },
      },
      {
        path: '/platform/package',
        meta: {
          title: '服务',
          parentActiveKey: 'financeEval',
          iconActive: 'fuwuxuanzhong1',
          icon: 'fuwuweixuan',
          leftMenu: true,
        },
      }
    ],
}


const tdKeyList = ['73d12bf9ba3a754d082c3187012ae118', '145553950507d4901480f35f5ac6a065', '36adcd56a8cb23122ff2520713f0f18e', '5cad10a5ae112431c3d770ee2e13a05a', 'e186208af1ae3acf512d8e879c1b9609', '54bfd8cf9e0266857d0a77795e271d2e', '72f40b2d9e072090fc8e87fb391837de']
// 校验套餐 1.一键可研 2AI找风资源 3项目建议书
const PACKAGE_TYPE = {
  'default': 1,
  'distributedDefault': 4,
  'auto': 2,
  'proposal': 3,
  'lightDefault': 10,
}

export {
    fileIconList,
    menumData,
    headMenuData,
    tdKey,
    ALL_SERVICE_TYPE_OPTIONS,
    pdfViewConfigurationPath,
    ossClientInfo,
    templatePath,
    PACKAGE_TYPE_TT,
  PACKAGE_TYPE_TT_LEFTMENU,
  PACKAGE_TYPE_TT_LISTNAME,
  tdKeyList,
  PACKAGE_TYPE
};
