<template>
  <div class="wind-detail-page">
    <header class="page-header">
      <el-button text @click="router.back()">返回</el-button>
      <div class="header-title">
        <strong>{{ projectName }}</strong>
        <span>所属公司：{{ companyName }}</span>
      </div>
      <el-tag type="success">已完成</el-tag>
    </header>
    <div v-loading="loading" class="detail-layout">
      <aside class="project-summary">
        <h3>项目基本信息</h3>
        <div class="summary-name">{{ projectName }}</div>
        <div class="summary-item"><span>项目编号</span><b>{{ base.projectCode || '-' }}</b></div>
        <div class="summary-item"><span>项目类型</span><b>{{ base.itemTypeStr || (projectType === 'review' ? '可研评审' : '一键可研') }}</b></div>
        <div class="summary-item"><span>项目区域</span><b>{{ regionName }}</b></div>
        <div class="summary-item"><span>总规划容量</span><b>{{ showValue(base.totalProjectCapacity) }} MW</b></div>
        <div class="summary-item"><span>本期装机容量</span><b>{{ showValue(base.currentProjectCapacity) }} MW</b></div>
      </aside>
      <main class="detail-main">
        <nav class="detail-tabs">
          <button v-for="tab in tabs" :key="tab.key" :class="{active: activeTab === tab.key}" @click="activeTab = tab.key">{{ tab.label }}</button>
        </nav>
        <section v-if="activeTab === 'basic'" class="detail-section">
          <h3>项目基本信息</h3>
          <div class="info-grid">
            <div v-for="item in basicFields" :key="item.label" class="info-item"><span>{{ item.label }}</span><b>{{ showValue(base[item.key]) }}</b></div>
          </div>
          <h3>客户信息</h3>
          <div class="info-grid">
            <div v-for="item in companyFields" :key="item.label" class="info-item"><span>{{ item.label }}</span><b>{{ showValue(company[item.key]) }}</b></div>
          </div>
        </section>
        <section v-else-if="activeTab === 'condition'" class="detail-section">
          <h3>项目建设条件</h3>
          <div class="info-grid">
            <div v-for="item in conditionFields" :key="item.label" class="info-item"><span>{{ item.label }}</span><b>{{ showValue(condition[item.key]) }}</b></div>
          </div>
          <div v-for="group in fileGroups" :key="group.label" class="file-group">
            <h4>{{ group.label }}</h4>
            <div v-if="filesOf(condition[group.key]).length" class="file-list">
              <div v-for="file in filesOf(condition[group.key])" :key="file.objectKey || file.filename" class="file-item">{{ file.filename || '-' }}</div>
            </div>
            <span v-else class="empty">-</span>
          </div>
        </section>
        <section v-else class="detail-section">
          <h3>项目投资设置</h3>
          <table class="investment-table">
            <thead><tr><th>类型</th><th>费用项</th><th>单位</th><th>调整值</th></tr></thead>
            <tbody>
              <template v-for="group in investmentGroups" :key="group.type">
                <tr v-for="(item,index) in group.items.filter(item => item.show !== false || Number(info.energyStorage) === 1)" :key="item.dataIndex">
                  <td v-if="index === 0" :rowspan="group.items.filter(item => item.show !== false || Number(info.energyStorage) === 1).length" class="type-cell">{{ group.type }}</td>
                  <td>{{ item.name }}<small v-if="item.desc">{{ item.desc }}</small></td>
                  <td>{{ item.unit }}</td><td>{{ showValue(investment[item.dataIndex]) }}</td>
                </tr>
              </template>
            </tbody>
          </table>
        </section>
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getWindProjectDetail } from '@/api/modules/windProject'
const route = useRoute()
const router = useRouter()
const projectId = route.query.projectId
const projectType = route.query.projectType || 'feasibility'
const loading = ref(false)
const detail = ref({})
const activeTab = ref('basic')
const tabs = [{key:'basic',label:'基本信息'},{key:'condition',label:'建设条件'},{key:'investment',label:'投资设置'}]
const base = computed(() => detail.value.projectBaseInfo || {})
const company = computed(() => detail.value.companyDetailInfo || {})
const condition = computed(() => detail.value.projectBuildCondition || {})
const investment = computed(() => detail.value.projectInvestmentSetup || {})
const info = computed(() => detail.value.info || {})
const projectName = computed(() => base.value.projectName || detail.value.info?.projectName || '-')
const companyName = computed(() => company.value.companyName || '-')
const regionName = computed(() => [base.value.provinceName,base.value.cityName,base.value.districtName].filter(Boolean).join('') || '-')
const showValue = value => value === null || value === undefined || value === '' ? '-' : value
const basicFields = [
  {label:'项目编号',key:'projectCode'},{label:'项目名称',key:'projectName'},{label:'项目类型',key:'itemTypeStr'},{label:'项目区域',key:'provinceName'},
  {label:'规划装机容量方式',key:'capacityModeStr'},{label:'总规划装机容量（MW）',key:'totalProjectCapacity'},{label:'本期项目装机容量（MW）',key:'currentProjectCapacity'},
  {label:'场区地形',key:'terrainType'},{label:'倾向轮毂高度（m）',key:'preferHubHeight'},{label:'倾向轮毂类型',key:'hubType'},{label:'送出工程单价',key:'sendOutUnitPrice'}
]
const companyFields = [{label:'客户主体名称',key:'companyName'},{label:'客户编码',key:'companyCode'},{label:'公司类别',key:'companyLevel'},{label:'客户经理',key:'accountManagerName'},{label:'客户经理电话',key:'accountManagerTel'},{label:'详细地址',key:'companyAddress'}]
const conditionFields = [{label:'拟接入变电站名称',key:'accessSubstationName'},{label:'拟接入变电站位置',key:'accessSubstationPoints'},{label:'线路铺设方式',key:'cableLayingMethodDesc'},{label:'拟接入变电站额定电压',key:'substationRatedVoltage'},{label:'覆冰厚度',key:'iceThicknessDesc'},{label:'电网污秽等级',key:'powerGridDirtLevelDesc'},{label:'地址勘查报告场区类型',key:'geologicalReportType'}]
const fileGroups = [{label:'场区图',key:'terrainFiles'},{label:'地形图',key:'topographicMapFile'},{label:'拐点坐标文件',key:'coordinateFile'},{label:'测风塔数据',key:'windTowerDataFiles'},{label:'中尺度数据',key:'mesoscaleFile'},{label:'风机点位文件',key:'windTurbineFile'},{label:'可布机区域',key:'canDeployableAreaFiles'},{label:'避让区域',key:'avoidAreasFiles'},{label:'环评报告',key:'eiaReportFile'},{label:'水土保持报告',key:'waterConservationReportFile'},{label:'接入系统报告',key:'systemReportFile'},{label:'地质勘查报告',key:'geologicalSurveyReportFile'},{label:'气象站数据',key:'weatherStationDataFile'}]
const filesOf = value => { if (!value) return []; const files = Array.isArray(value) ? value : [value]; return files.flatMap(item => [item, ...(item.attachments || [])]).filter(item => item && (item.filename || item.objectKey)) }
const sourceItems = [
{name:'风机单价',dataIndex:'windTurbineUnitPrice',unit:'元/kW',type:'设备相关'},
{name:'塔筒单价',dataIndex:'towerBarrelUnitPrice',unit:'元/t',type:'设备相关'},
{name:'主变单价',dataIndex:'mainTransformerUnitPrice',unit:'元/MVA',type:'设备相关'},
{name:'箱变单价',dataIndex:'boxTransformerUnitPrice',unit:'元/kVA',type:'设备相关'},
{name:'无功率补偿装置SVG单价',dataIndex:'svgUnitPrice',unit:'元/Mvar',type:'设备相关'},
{name:'送出工程总费用',dataIndex:'sendOutTotalPrice',unit:'万元',type:'设备相关',desc:'系统确认升压站位置后自动计算。若调整价格，则以调整的价格为准'},
{name:'储能设备费',dataIndex:'energyStorageDeviceFee',unit:'万元/MWh',type:'设备相关',show:false},
{name:'项目资金比例',dataIndex:'fundingRatio',unit:'%',type:'资金及费率'},
{name:'长期贷款利率',dataIndex:'longLoanRate',unit:'%',type:'资金及费率'},
{name:'短期贷款利率',dataIndex:'shortLoanRate',unit:'%',type:'资金及费率'},
{name:'基本预备费费率',dataIndex:'basicContingencyRate',unit:'%',type:'预备费'},
{name:'上网电价',dataIndex:'feedInTariff',unit:'元/kWh',type:'发电上网'},
{name:'限电比例',dataIndex:'powerRationingRatio',unit:'%',type:'发电上网'},
{name:'工程前期费',dataIndex:'preConstructionFee',unit:'万元',type:'其他'},
{name:'勘查费',dataIndex:'surveyFee',unit:'万元',type:'其他'},
{name:'设计费',dataIndex:'designFee',unit:'万元',type:'其他'},
{name:'环境保护工程',dataIndex:'environmentalProtectionFee',unit:'万元',type:'其他'},
{name:'水土保持工程',dataIndex:'waterSoilConservationFee',unit:'万元',type:'其他'},
{name:'劳动安全与职业卫生工程',dataIndex:'laborSafetyOccupationalHygieneFee',unit:'万元',type:'其他'},
{name:'水土保持补偿费',dataIndex:'waterSoilConservationCompensationFee',unit:'万元',type:'其他'},
{name:'定员人数',dataIndex:'fixNumPerson',unit:'人',type:'运维'},
{name:'人工工资（不含福利）',dataIndex:'wages',unit:'元/人/年',type:'运维'},
{name:'风机质保期',dataIndex:'deviceWarranty',unit:'年',type:'运维'},
{name:'材料费（质保期内）',dataIndex:'warrantyInMaterial',unit:'元/kW',type:'运维'},
{name:'材料费（质保期外）',dataIndex:'warrantyOutMaterial',unit:'元/kW',type:'运维'},
{name:'其他费',dataIndex:'otherFee',unit:'元/kW',type:'运维'},
{name:'保险费率',dataIndex:'safeRate',unit:'%',type:'运维'},
{name:'修理费（质保期内）',dataIndex:'warrantyInFix',unit:'元/kW',type:'运维'},
{name:'修理费（质保期外）',dataIndex:'warrantyOutFix',unit:'元/kM',type:'运维'},
{name:'折旧年限',dataIndex:'depreciationPeriod',unit:'年',type:'运维'},
{name:'折旧残值',dataIndex:'depreciationResidual',unit:'%',type:'运维'},
{name:'永久征地费',dataIndex:'landAcquisitionFee',unit:'元/亩',type:'用地'},
{name:'长期征地费',dataIndex:'longLandAcquisitionFee',unit:'元/亩',type:'用地'},
{name:'永久征地补偿费',dataIndex:'landCompensation',unit:'元/亩',type:'用地'},
{name:'临时用地租用费',dataIndex:'tempLandRentalFee',unit:'元/亩',type:'用地'},
{name:'土地使用税',dataIndex:'landUseTax',unit:'元/亩',type:'用地'},
{name:'土地复垦费',dataIndex:'landReclamationFee',unit:'元/亩',type:'用地'},
{name:'青苗补偿费',dataIndex:'youngCropCompensationFee',unit:'元/亩',type:'用地'},
{name:'青苗补偿占用面积',dataIndex:'youngCropCompensationOccupiedArea',unit:'亩',type:'用地'},
{name:'林地林木补偿费',dataIndex:'forestLandCompensationFee',unit:'元/亩',type:'用地'},
{name:'林地林木占用面积',dataIndex:'forestLandOccupiedArea',unit:'亩',type:'用地'},
{name:'耕地占用税',dataIndex:'farmlandOccupiedTax',unit:'元/亩',type:'用地'},
{name:'耕地占用面积',dataIndex:'farmlandOccupiedArea',unit:'亩',type:'用地'}
]
const investmentGroups = computed(() => { const groups = []; sourceItems.forEach(item => { let group = groups.find(g => g.type === item.type); if (!group) { group = {type:item.type,items:[]}; groups.push(group) }; group.items.push(item) }); return groups })
onMounted(async () => {
  if (!projectId) { ElMessage.error('缺少项目 ID'); return }
  loading.value = true
  try { const res = await getWindProjectDetail(projectId); detail.value = res?.data || {}; if (res?.code !== undefined && ![0,200].includes(res.code)) throw new Error(res.msg || '获取详情失败') }
  catch (error) { ElMessage.error(error?.message || '获取项目详情失败') }
  finally { loading.value = false }
})
</script>

<style scoped lang="scss">
.wind-detail-page{height:100%;min-height:0;display:flex;flex-direction:column;padding:16px 20px;background:#f4f7fb;color:#263445;overflow:auto;font-size:14px}
.page-header{display:flex;align-items:center;gap:18px;padding:12px 16px;background:#fff;border-radius:8px;margin-bottom:14px}
.header-title{display:flex;flex-direction:column;gap:6px;flex:1}.header-title strong{font-size:18px}.header-title span{font-size:12px;color:#8492a6}
.detail-layout{display:grid;grid-template-columns:280px minmax(0,1fr);gap:14px;min-height:0;flex:1}
.project-summary,.detail-main{background:#fff;border-radius:8px;padding:18px;overflow:auto}
.project-summary h3,.detail-section h3{font-size:16px;margin:0 0 18px;font-weight:600}.summary-name{font-weight:600;margin-bottom:18px;line-height:1.6}
.summary-item{display:flex;flex-direction:column;gap:6px;padding:12px 0;border-bottom:1px solid #edf0f4}.summary-item span,.info-item span{font-size:12px;color:#8492a6}.summary-item b,.info-item b{font-weight:500;word-break:break-word}
.detail-tabs{display:flex;gap:28px;border-bottom:1px solid #e9edf3;margin-bottom:18px}.detail-tabs button{border:0;background:none;padding:0 4px 14px;color:#68788c;cursor:pointer;font-size:14px}.detail-tabs button.active{color:#1677ff;border-bottom:2px solid #1677ff}
.info-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px 24px;margin-bottom:28px}.info-item{display:flex;flex-direction:column;gap:8px;min-height:48px}
.file-group{padding:14px 0;border-top:1px solid #edf0f4}.file-group h4{font-size:14px;margin:0 0 10px}.file-list{display:flex;flex-wrap:wrap;gap:10px}.file-item{padding:8px 12px;border-radius:4px;background:#f4f7fb;color:#3974b8}.empty{color:#a0aab8}
.investment-table{width:100%;border-collapse:collapse}.investment-table th,.investment-table td{padding:11px 14px;border:1px solid #e8edf3;text-align:left;vertical-align:middle}.investment-table th{background:#f3f7fc;font-weight:600}.investment-table .type-cell{background:#f8fafd;font-weight:600;min-width:110px}.investment-table small{display:block;color:#8b98a9;font-size:12px;margin-top:4px}
@media(max-width:900px){.detail-layout{grid-template-columns:1fr}.info-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style>
