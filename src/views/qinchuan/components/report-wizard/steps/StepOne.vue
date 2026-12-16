<template>
  <div class="step-one">
    <!-- 💡 顶部选择区 (未选或重新选择时显示) -->
    <div v-if="!hasSelectedProject" class="project-selector-area">
      <el-form label-width="100px" label-position="left">
        <el-form-item label="选择项目" required>
          <el-select v-model="selectedProjectId" filterable remote reserve-keyword placeholder="请输入项目名称搜索" :remote-method="searchProjects" :loading="loadingProject" style="width: 100%" @change="handleProjectChange">
            <el-option v-for="item in projectList" :key="item.id" :label="`${item.projectName} (${item.projectCode})`" :value="item.id" />
          </el-select>
          <div class="form-tip">说明：如果系统中还未录入该项目，需要先创建该项目，完善项目相关材料信息</div>
        </el-form-item>

        <el-form-item label="选择可研报告" required>
          <el-select v-model="selectedReportId" placeholder="请选择可研报告" :disabled="!selectedProjectId" :loading="loadingReport" style="width: 100%">
            <el-option v-for="item in reportList" :key="item.reportProjectId" :label="`${item.reportProjectName} (${item.reportProjectCode})`" :value="item.reportProjectId" />
          </el-select>
        </el-form-item>
      </el-form>
      <div class="action-btns">
        <el-button type="primary" :disabled="!selectedProjectId || !selectedReportId" @click="handleConfirmSelect">确认关联</el-button>
      </div>
    </div>

    <!-- 💡 原有表单区 (选好项目后显示) -->
    <div v-show="hasSelectedProject" class="original-form-area">
      <div class="selected-header">
        <div class="project-info">
          <span class="label">当前项目：</span>
          <span class="value">{{ form.projectName }}</span>
        </div>
        <el-button link type="primary" @click="hasSelectedProject = false">重新选择</el-button>
      </div>

      <div class="form-item">
        <label class="form-label required">项目名称</label>
        <input v-model.trim="form.projectName" class="text-input" maxlength="30" placeholder="请输入您的项目名称" />
        <p v-if="errors.projectName" class="field-error">{{ errors.projectName }}</p>
      </div>

      <div v-if="isProposalMode || !isDistributedMode" class="form-item">
        <label class="form-label required">项目总规划装机容量</label>
        <div class="input-with-suffix">
          <input v-model="form.totalProjectCapacity" class="text-input" inputmode="decimal" placeholder="请输入总装机容量" @blur="normalizeNumber('totalProjectCapacity')" />
          <span class="suffix">MW</span>
        </div>
        <p v-if="errors.totalProjectCapacity" class="field-error">{{ errors.totalProjectCapacity }}</p>
      </div>

      <div class="form-item">
        <label class="form-label required">本期规划装机容量</label>
        <div class="input-with-suffix">
          <input v-model="form.currentProjectCapacity" class="text-input" inputmode="decimal" placeholder="请输入本期装机容量" @blur="normalizeNumber('currentProjectCapacity')" />
          <span class="suffix">MW</span>
        </div>
        <p v-if="errors.currentProjectCapacity" class="field-error">{{ errors.currentProjectCapacity }}</p>
      </div>

      <div class="form-item">
        <label class="form-label required">储能系统</label>
        <RadioOptionGroup v-model="form.energyStorage" :options="storageOptions" name="energyStorage" @update:modelValue="handleEnergyStorageChange" />
        <p v-if="errors.energyStorage" class="field-error">{{ errors.energyStorage }}</p>
      </div>

      <div v-if="form.energyStorage === 2" class="form-item sub-item">
        <label class="form-label">租借单价</label>
        <div class="input-with-suffix short-input">
          <input v-model="form.rentalUnitPrice" class="text-input" inputmode="decimal" placeholder="请输入租借单价" />
          <span class="suffix">万元 MWh/年</span>
        </div>
        <p v-if="errors.rentalUnitPrice" class="field-error">{{ errors.rentalUnitPrice }}</p>

        <label class="form-label sub-label">费用支付方式</label>
        <select v-model="form.rentalPayType" class="select-input payment-select">
          <option value="">请选择</option>
          <option v-for="item in payTypeOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
        </select>
        <p v-if="errors.rentalPayType" class="field-error">{{ errors.rentalPayType }}</p>
      </div>

      <div v-if="form.energyStorage === 1 || form.energyStorage === 2" class="form-item sub-item">
        <label class="form-label">配置容量</label>
        <div class="storage-ratio-row">
          <span>占本期比例</span>
          <template v-if="isProposalMode">
            <div class="input-with-suffix compact-number-input">
              <input v-model="form.capacityProportion" class="text-input" inputmode="numeric" placeholder="请输入配置比例" @blur="normalizeNumber('capacityProportion')" />
              <span class="suffix">%</span>
            </div>
            <input v-model="form.storageHours" class="text-input compact-number-plain" inputmode="numeric" placeholder="储电小时" @blur="normalizeNumber('storageHours')" />
          </template>
          <template v-else>
            <select v-model="form.capacityProportion" class="select-input" :disabled="form.energyStorage === 1 && isBaseMode">
              <option value="">请选择</option>
              <option v-for="option in capacityProportionOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
            </select>
            <select v-model="form.storageHours" class="select-input">
              <option value="">请选择</option>
              <option v-for="option in storageHoursOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
            </select>
          </template>
          <span>个小时储电</span>
        </div>
        <p v-if="errors.storage" class="field-error">{{ errors.storage }}</p>
      </div>

      <div v-if="isProposalMode" class="form-item">
        <label class="form-label required">地区地形</label>
        <RadioOptionGroup v-model="form.terrainType" :options="terrainTypeOptions" name="terrainType" />
      </div>

      <div class="form-item">
        <label class="form-label required">场区坐标</label>
        <RadioOptionGroup v-model="form.fieldAreaSource" :options="fieldAreaOptions" name="fieldAreaSource" />
        <div v-if="form.fieldAreaSource === 'reference'" class="reference-wrap">
          <ReferenceBox v-if="hasReferenceData('field')" :rows="referenceRows('field')" />
          <div v-else class="reference-empty">该项目目前没有场区范围数据，请选择“自定义”手动上传</div>
        </div>
        <div v-else class="upload-wrap custom-location-wrap">
          <p v-if="isProposalMode" class="form-tip">支持 xlsx、kmz、kml、ovkml 格式；xlsx 请使用平台场区坐标模板。</p>
          <p v-if="isProposalMode" class="form-tip"><a href="javascript:;" @click.prevent="downloadTemplate(templatePath.point)">下载场区坐标模板.xlsx</a></p>
          <RadioOptionGroup v-model="fieldInputMode" :options="fieldInputModeOptions" name="fieldInputMode" />
          <div v-if="fieldInputMode === 'upload'" class="custom-upload-panel">
            <Upload ref="fieldUploadRef" fileTypes="xlsx,kml,kmz,ovkml" :maxCount="1" :fileSize="5" fileSizeMessage="每个文件最大限制为5M" fileTypeMessage="请上传 xlsx、kml、kmz 或 ovkml 文件" :isImmediatelyUpload="false" :disabled="processing.field" @upFileList="(file) => handleCustomFileUpload('field', file)" @deleteFile="() => clearCustomUpload('field')">
              <template #tip><span class="form-tip">支持 xlsx、kml、kmz、ovkml；xlsx 使用平台模板。</span></template>
            </Upload>
            <p v-if="processing.field" class="form-tip">正在解析并上传场区文件…</p>
          </div>
          <div v-else class="manual-coordinate-panel">
            <div class="point-count-row"><span>场区拐点数：</span><button v-for="count in manualFieldPointCounts" :key="count" type="button" class="point-count-btn" :class="{ active: manualFieldPointCount === count }" @click="setManualFieldPointCount(count)">{{ count }}</button></div>
            <div v-for="(point, index) in manualFieldPoints" :key="index" class="custom-coordinate-row">
              <span class="coordinate-index">{{ index + 1 }}</span>
              <input v-model.trim="point.lng" class="text-input" inputmode="decimal" placeholder="请输入经度 / X" @blur="syncManualFieldPoints" />
              <input v-model.trim="point.lat" class="text-input" inputmode="decimal" placeholder="请输入纬度 / Y" @blur="syncManualFieldPoints" />
            </div>
            <p class="form-tip">支持十进制度经纬度或 CGCS 2000 平面坐标；1 个点按场区中心点处理。</p>
          </div>
          <p v-if="errors.field" class="field-error">{{ errors.field }}</p>
        </div>
      </div>

      <div class="divider" />

      <div v-show="showAdvanced || isProposalMode" class="advanced-block">
        <div class="form-item">
          <label class="form-label">倾向风机类型</label>
          <RadioOptionGroup v-model="form.fanTypeMode" :options="fanTypeModeOptions" name="fanTypeMode" @update:modelValue="handleFanTypeModeChange" />
          <div v-if="form.fanTypeMode === 'prefer'" class="fan-type-box">
            <div class="fan-type-head"><span>机型库来源</span><span>风机设备</span><button type="button" class="icon-add" :disabled="fanTypeRows.length >= 5" @click="addFanTypeRow">+</button></div>
            <div v-for="(row, index) in fanTypeRows" :key="row.id" class="fan-type-row">
              <select v-model="row.source" class="source-select" @change="handleFanSourceChange(row)"><option value="1">平台库</option><option value="2">个人库</option></select>
              <el-select v-model="row.model" filterable remote clearable reserve-keyword class="table-input fan-device-select" :remote-method="(keyword) => searchFanDevices(row.source, keyword)" :loading="getFanDeviceLoading(row.source)" :placeholder="row.source === '1' ? '输入机型名称搜索平台设备' : '输入机型名称搜索个人设备'" @visible-change="(visible) => visible && searchFanDevices(row.source, '')" @change="handleFanDeviceChange(row)">
                <el-option v-for="device in getFanDeviceOptions(row.source)" :key="getFanDeviceKey(device, row.source)" :label="getFanDeviceLabel(device, row.source)" :value="getFanDeviceName(device, row.source)" />
              </el-select>
              <button v-if="fanTypeRows.length > 1" type="button" class="row-remove" @click="removeFanTypeRow(index)">×</button>
            </div>
            <p v-if="platformDeviceLoading || fanDeviceLoading" class="form-tip">正在搜索风机设备库…</p>
            <p v-else-if="fanTypeRows.some(row => row.source === '1') && !platformDeviceList.length" class="form-tip">平台机型库暂无可选设备</p>
            <p v-else-if="fanTypeRows.some(row => row.source === '2') && !userDeviceList.length" class="form-tip">个人机型库暂无可选设备</p>
          </div>
        </div>

        <div class="form-item">
          <label class="form-label required">倾向轮毂高度</label>
          <RadioOptionGroup v-model="form.hubType" :options="hubTypeOptions" name="hubType" @update:modelValue="handleHubTypeChange" />
          <select v-model="form.preferHubHeight" class="select-input hub-height-select">
            <option value="">请选择轮毂高度</option>
            <option v-for="option in preferHubHeightOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
          </select>
        </div>

        <div v-if="isProposalMode" class="form-item mesoscale-form-item">
          <label class="form-label required">中尺度数据</label>
          <RadioOptionGroup v-model="form.isMesoscaleFile" :options="mesoscaleOptions" name="isMesoscaleFile" @update:modelValue="handleMesoscaleModeChange" />
          <div v-if="form.isMesoscaleFile === 1" class="mesoscale-upload-panel">
            <MesoscaleTip />
            <p class="form-tip">请按照模板数据格式上传一个 TXT 文件。<a href="javascript:;" @click.prevent="downloadTemplate(templatePath.windMesoscale)">下载数据模板.txt</a></p>
            <MesoscalePoint ref="mesoscalePointRef" @upMesoscaleFiles="handleMesoscaleFiles" @uploading="(value) => { processing.mesoscale = value }" />
          </div>
          <p v-if="errors.mesoscale" class="field-error">{{ errors.mesoscale }}</p>
        </div>

        <div v-if="isProposalMode" class="form-item">
          <label class="form-label">企业简介</label>
          <textarea v-model="companyProfile" class="text-input company-profile" rows="4" disabled placeholder="企业简介" />
          <p class="form-tip">如需更改企业介绍，可联系平台客服</p>
        </div>

        <div v-if="!isProposalMode" class="form-item">
          <label class="form-label required">风机点位</label>
          <RadioOptionGroup v-model="form.fanLocationSource" :options="fanLocationOptions" name="fanLocationSource" />
          <div v-if="form.fanLocationSource === 'reference'" class="reference-wrap">
            <ReferenceBox v-if="hasReferenceData('fan')" :rows="referenceRows('fan')" />
            <div v-else class="reference-empty">该项目目前没有风机点位数据</div>
          </div>
          <div v-else-if="form.fanLocationSource === 'custom'" class="upload-wrap custom-location-wrap">
            <Upload ref="fanUploadRef" fileTypes="xlsx,kml,kmz,ovkml" :maxCount="1" :fileSize="5" fileSizeMessage="每个文件最大限制为5M" fileTypeMessage="请上传 xlsx、kml、kmz 或 ovkml 文件" :isImmediatelyUpload="false" :disabled="processing.fan || !hasFieldData" @upFileList="(file) => handleCustomFileUpload('fan', file)" @deleteFile="() => clearCustomUpload('fan')">
              <template #tip><span class="form-tip">支持 xlsx、kml、kmz、ovkml；请先填写场区坐标。</span></template>
            </Upload>
            <p v-if="processing.fan" class="form-tip">正在解析并上传风机文件…</p>
            <p v-if="errors.fan" class="field-error">{{ errors.fan }}</p>
          </div>
          <div v-else class="auto-tip">系统将根据场区范围和建设条件自动布置风机</div>
        </div>

        <div v-if="!isProposalMode && !isDistributedMode" class="form-item">
          <label class="form-label required">升压站点位</label>
          <RadioOptionGroup v-model="form.boosterLocationSource" :options="boosterLocationOptions" name="boosterLocationSource" />
          <div v-if="form.boosterLocationSource === 'reference'" class="reference-wrap">
            <ReferenceBox v-if="hasReferenceData('booster')" :rows="referenceRows('booster')" />
            <div v-else class="reference-empty">该项目目前没有升压站点位数据</div>
          </div>
          <div v-else-if="form.boosterLocationSource === 'custom'" class="upload-wrap custom-location-wrap">
            <RadioOptionGroup v-model="boosterInputMode" :options="boosterInputModeOptions" name="boosterInputMode" />
            <div v-if="boosterInputMode === 'manual'" class="manual-coordinate-panel">
              <div class="point-count-row"><span>升压站数量：</span><button v-for="count in boosterPointCounts" :key="count" type="button" class="point-count-btn" :class="{ active: boosterPointCount === count }" @click="setBoosterPointCount(count)">{{ count }}</button></div>
              <div v-for="(point, index) in manualBoosterPoints" :key="index" class="custom-coordinate-row booster-coordinate-row">
                <span class="coordinate-index">{{ index + 1 }}</span>
                <input v-model.trim="point.lng" class="text-input" inputmode="decimal" placeholder="请输入经度 / X" @blur="syncManualBoosterPoints" />
                <input v-model.trim="point.lat" class="text-input" inputmode="decimal" placeholder="请输入纬度 / Y" @blur="syncManualBoosterPoints" />
                <select v-model.number="point.isBest" class="select-input" @change="syncManualBoosterPoints"><option :value="1">最优</option><option :value="0">非最优</option></select>
              </div>
              <p class="form-tip">坐标需位于场区中心点 20 公里范围内。</p>
            </div>
            <div v-else class="custom-upload-panel">
              <RadioOptionGroup v-model="boosterGeometryMode" :options="boosterGeometryOptions" name="boosterGeometryMode" />
              <Upload ref="boosterUploadRef" fileTypes="xlsx,kml,kmz,ovkml" :maxCount="1" :fileSize="5" fileSizeMessage="每个文件最大限制为5M" fileTypeMessage="请上传 xlsx、kml、kmz 或 ovkml 文件" :isImmediatelyUpload="false" :disabled="processing.booster || !hasFieldData" @upFileList="(file) => handleCustomFileUpload('booster', file)" @deleteFile="() => clearCustomUpload('booster')">
                <template #tip><span class="form-tip">中心点模式需 1 个点；封闭区域模式需 1 个闭合区域。请先填写场区坐标。</span></template>
              </Upload>
              <div class="booster-best-row"><label>是否最优</label><select v-model.number="boosterImportedIsBest" class="select-input"><option :value="1">最优</option><option :value="0">非最优</option></select></div>
              <p v-if="processing.booster" class="form-tip">正在解析并上传升压站文件…</p>
            </div>
            <p v-if="errors.booster" class="field-error">{{ errors.booster }}</p>
          </div>
          <div v-else class="auto-tip">系统将根据场区范围和风机点位自动选择升压站位置</div>
        </div>

        <div v-if="!isProposalMode" class="form-item">
          <label class="form-label">地形现场照片</label>
          <UploadBox accept=".jpg,.jpeg,.png" tip="非必填，支持 JPG、PNG 格式" @upload="handleTerrainFileUpload" @remove="clearTerrainFile" />
        </div>
      </div>

      <div v-if="!isProposalMode" class="show-more-row">
        <button type="button" class="show-more-btn" @click="showAdvanced = !showAdvanced">
          {{ showAdvanced ? '收起' : '高级参数设置' }}
          <svg viewBox="0 0 16 16" class="chevron" :class="{ up: showAdvanced }"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" /></svg>
        </button>
      </div>

      <p v-if="submitError" class="submit-error">{{ submitError }}</p>

      <div class="footer-actions">
        <button type="button" class="btn" :disabled="submitting || anyUploadProcessing" @click="submitStep(true)">
          {{ submitting && submitMode === 'draft' ? '保存中…' : '保存草稿' }}
        </button>
        <button type="button" class="btn primary" :disabled="submitting || anyUploadProcessing" @click="submitStep(false)">
          {{ submitting && submitMode === 'next' ? '提交中…' : '下一步' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch, onMounted, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import RadioOptionGroup from '@/views/qinchuan/components/shared/RadioOptionGroup.vue'
import ReferenceBox from '@/views/qinchuan/components/shared/ReferenceBox.vue'
import UploadBox from '@/views/qinchuan/components/shared/UploadBox.vue'
import Upload from '@/components/steps/components/upload/Upload.vue'
import JSZip from 'jszip'
import * as XLSX from 'xlsx'
import { checkAreaPointData, coverPoints, getDeviceSetting } from '@/api/modules/wind/firstStep'
import { getwindPowerList } from '@/api/modules/windPower'
import { formatKMLFileEvent } from '@/utils/formatKMLFile'
import { useOssUpload } from '@/components/ossClient/index'
import { PACKAGE_TYPE } from '@/views/qinchuan/js/Reportwizardmockdata'
import * as newApi from '@/api/modules/project'
import { saveFormData as saveProposalStepOne, updateFormData as updateProposalStepOne, uniqueIdentification as createProposalUniqueIdentification } from '@/api/modules/light/proposalStep'
import { getPageList } from '@/api/modules/project'
import { pageReport } from '@/api/modules/aiProject'
import { createZNPSReport } from '@/api/modules/report'
import { getAiProjectData } from '@/api/modules/project'
import MesoscalePoint from '@/components/steps/components/mesoscalePoint/mesoscalePoint.vue'
import MesoscaleTip from '@/components/steps/components/MesoscaleTip.vue'
import { generateWindProfile } from '@/utils/generateWind.js'
import { getCustomer, getDictionary } from '@/api/modules/base.js'
import { templatePath } from '@/assets/js/static.js'
import { downloadFileByUrl } from '@/utils/downloadFile'

const props = defineProps({
  createProjectMode: { type: Number, default: PACKAGE_TYPE.default },
  initialProjectName: { type: String, default: '' },
  project: { type: Object, default: () => null },
  reportType: { type: String, default: '' },
})

const uniqueIdentification = computed(() => props.project?.uniqueIdentification || 'report-step-one-' + (props.project?.id || 'new'))
const proposalUniqueIdentification = ref(sessionStorage.getItem('proposalUniqueIdentification') || createProposalUniqueIdentification())
const proposalProjectId = ref(props.project?.proposalProjectId == null ? '' : String(props.project.proposalProjectId))
const emit = defineEmits(['save-draft', 'next', 'project-selected', 'map-data-updated', 'report-data-loaded'])

// ================= 💡 选择项目与报告逻辑 =================
const hasSelectedProject = ref(false)
const projectList = ref([])
const loadingProject = ref(false)
const selectedProjectId = ref(null)
const reportList = ref([])
const loadingReport = ref(false)
const selectedReportId = ref(null)
const selectedProjectInfo = ref(null)
const selectedReportInfo = ref(null)

const fetchProjects = async (keyword = '') => {
  loadingProject.value = true
  try {
    const res = await getPageList({ pageNo: 1, pageSize: 20, province: '610000', projectName: keyword })
    if (res.code === 200) projectList.value = res.data.list || []
  } catch (e) { console.error(e) } finally { loadingProject.value = false }
}
const searchProjects = (query) => fetchProjects(query)

const handleProjectChange = async (projectId) => {
  selectedReportId.value = null
  reportList.value = []
  if (!projectId) return
  loadingReport.value = true
  try {
    const res = await pageReport({
      aiProjectId: projectId, pageNo: 1, pageSize: 50, status: "COMPLETED", reportType: "FEASIBILITY_STUDY", fileName: ""
    })
    if (res.code === 200) reportList.value = res.data.list || []
  } catch (e) { console.error(e) } finally { loadingReport.value = false }
}

const handleConfirmSelect = async () => {
  if (!selectedProjectId.value || !selectedReportId.value) return
  selectedProjectInfo.value = projectList.value.find(item => String(item.id) === String(selectedProjectId.value)) || selectedProjectInfo.value
  selectedReportInfo.value = reportList.value.find(item => String(item.reportProjectId) === String(selectedReportId.value))

  if (selectedProjectInfo.value) {
    form.projectName = selectedProjectInfo.value.projectName
    form.currentProjectCapacity = selectedProjectInfo.value.currentProjectCapacity
    form.totalProjectCapacity = selectedProjectInfo.value.currentProjectCapacity
  }

  // 💡 明确把 sxProjectId 交给父组件
  emit('project-selected', {
    ...selectedProjectInfo.value,
    aiProjectId: selectedProjectInfo.value?.aiProjectId ?? selectedProjectInfo.value?.id,
    sxProjectId: selectedProjectInfo.value?.sxProjectId ?? selectedProjectInfo.value?.id,
  })
  hasSelectedProject.value = true

  try {
    const res = await getAiProjectData(selectedProjectId.value)
    if (res.code === 200 && res.data) {
      emit('report-data-loaded', res.data)
    }
  } catch (error) {
    console.error('获取 AI 项目数据失败:', error)
  }

  setTimeout(() => syncMapDataToParent(), 0)
  ElMessage.success('项目与报告已关联')
}

// ================= 原有表单逻辑 =================
const showAdvanced = ref(false)
const submitting = ref(false)
const submitMode = ref('')
const submitError = ref('')
const fieldUploadRef = ref(null)
const mesoscalePointRef = ref(null)
const companyProfile = ref('')
const mesoscaleFiles = ref([])
const mesoscalePoints = ref([])
const mesoscaleOptions = [{ label: '有', value: 1 }, { label: '暂无', value: 0 }]
const terrainTypeOptions = [{ label: '山地', value: 1 }, { label: '平原', value: 3 }, { label: '丘陵', value: 2 }]
const fanUploadRef = ref(null)
const boosterUploadRef = ref(null)
const fieldInputMode = ref('upload')
const manualFieldPointCount = ref(1)
const manualFieldPoints = ref([{ lng: '', lat: '' }])
const boosterInputMode = ref('manual')
const boosterGeometryMode = ref('point')
const boosterPointCount = ref(1)
const manualBoosterPoints = ref([{ lng: '', lat: '', isBest: 1 }])
const boosterImportedIsBest = ref(1)
const processing = reactive({ field: false, fan: false, booster: false, terrain: false, mesoscale: false })
const anyUploadProcessing = computed(() => Object.values(processing).some(Boolean))
const ossUpload = useOssUpload()

const errors = reactive({ projectName: '', totalProjectCapacity: '', currentProjectCapacity: '', energyStorage: '', rentalUnitPrice: '', rentalPayType: '', storage: '', field: '', fan: '', booster: '', mesoscale: '' })

const form = reactive({
  projectName: props.initialProjectName || getProjectName(props.project),
  totalProjectCapacity: props.project?.totalProjectCapacity ?? props.project?.rawProject?.totalProjectCapacity ?? '',
  currentProjectCapacity: props.project?.currentProjectCapacity ?? props.project?.rawProject?.currentProjectCapacity ?? '',
  energyStorage: toNumber(props.project?.energyStorage ?? props.project?.rawProject?.energyStorage, 3),
  rentalUnitPrice: props.project?.rentalUnitPrice ?? props.project?.rawProject?.rentalUnitPrice ?? '',
  rentalPayType: props.project?.rentalPayType ?? props.project?.rawProject?.rentalPayType ?? '',
  capacityProportion: props.project?.capacityProportion ?? props.project?.rawProject?.capacityProportion ?? '',
  storageHours: props.project?.storageHours ?? props.project?.rawProject?.storageHours ?? '',
  fieldAreaSource: 'reference',
  fanTypeMode: 'auto',
  fanLocationSource: 'reference',
  boosterLocationSource: 'reference',
  hubType: toNumber(props.project?.hubType ?? props.project?.rawProject?.hubType, 0),
  preferHubHeight: props.project?.preferHubHeight ?? props.project?.rawProject?.preferHubHeight ?? 140,
  terrainType: toNumber(props.project?.terrainType ?? props.project?.rawProject?.terrainType, 1),
  isMesoscaleFile: toNumber(props.project?.isMesoscaleFile ?? props.project?.rawProject?.isMesoscaleFile, 0),
  eachHeightSpeed: [],
})

const uploadState = reactive({
  field: { files: [], points: [], polygons: [] },
  fan: { files: [], points: [], polygons: [] },
  booster: { files: [], points: [], polygons: [] },
  terrain: { files: [], points: [], polygons: [] },
})
const fanTypeRows = reactive([{ id: 1, model: '', power: '', source: '1' }])
const savedFanRows = String(props.project?.preferDeviceCodes ?? props.project?.rawProject?.preferDeviceCodes ?? '').split(';').filter(Boolean).map((entry, index) => {
  const [model = '', power = '', source = '1'] = entry.split(',')
  return { id: index + 1, model, power, source: String(Number(source) === 2 ? 2 : 1) }
})
if (savedFanRows.length) {
  fanTypeRows.splice(0, fanTypeRows.length, ...savedFanRows)
  form.fanTypeMode = 'prefer'
}
let nextFanTypeId = Math.max(2, ...fanTypeRows.map((row) => Number(row.id) + 1))
const userDeviceList = ref([])
const platformDeviceList = ref([])
const fanDeviceLoading = ref(false)
const platformDeviceLoading = ref(false)
let fanDeviceRequestId = 0
let platformDeviceRequestId = 0
let fanDeviceSettingsRequestId = 0
const fanDeviceKeywords = reactive({ 1: null, 2: null })

const storageOptions = [{ label: '自建', value: 1 }, { label: '租借', value: 2 }, { label: '不配置', value: 3 }]
const capacityProportionOptions = [{ label: '10%', value: 10 }, { label: '15%', value: 15 }, { label: '20%', value: 20 }, { label: '30%', value: 30 }]
const storageHoursOptions = [{ label: '1', value: 1 }, { label: '2', value: 2 }, { label: '4', value: 4 }]
const payTypeOptions = ref([{ label: '每年支付', value: 1 }, { label: '每5年支付', value: 2 }, { label: '每10年支付', value: 3 }, { label: '一次性全部支付', value: 4 }])
const fieldAreaOptions = [{ label: '引用项目数据', value: 'reference' }, { label: '自定义', value: 'custom' }]
const fieldInputModeOptions = [{ label: '批量导入', value: 'upload' }, { label: '手动录入', value: 'manual' }]
const manualFieldPointCounts = [1, 3, 4]
const boosterInputModeOptions = [{ label: '手动录入', value: 'manual' }, { label: '导入数据', value: 'upload' }]
const boosterGeometryOptions = [{ label: '中心点', value: 'point' }, { label: '封闭区域', value: 'polygon' }]
const boosterPointCounts = [1, 2]
const fanLocationOptions = [{ label: '引用项目数据', value: 'reference' }, { label: '自定义', value: 'custom' }, { label: '自动布机', value: 'auto' }]
const boosterLocationOptions = [{ label: '引用项目数据', value: 'reference' }, { label: '自定义', value: 'custom' }, { label: '自动选址', value: 'auto' }]
const fanTypeModeOptions = [{ label: '有', value: 'prefer' }, { label: '系统自动比选', value: 'auto' }]
const hubTypeOptions = [{ label: '倾向', value: 0 }, { label: '指定', value: 1 }]
const preferHubHeightOptions = [100, 110, 120, 130, 140, 150, 160].map(v => ({ label: `${v}m`, value: v }))

const isProposalMode = computed(() => props.reportType === 'PROJECT_PROPOSAL')
const isDistributedMode = computed(() => props.createProjectMode === PACKAGE_TYPE.distributedDefault)
const isBaseMode = computed(() => props.createProjectMode === PACKAGE_TYPE.baseDefault)

const referenceData = computed(() => {
  const project = props.project || {}
  const source = project.rawProject || project.aiProjectData?.rawProject || project.aiProjectData || project
  return {
    field: { points: toArray(source.coordinate || source.fieldArea), files: findProjectFiles(source, 'field'), polygons: [] },
    fan: { points: toArray(source.windTurbinePoints || source.devicePoints), files: findProjectFiles(source, 'fan'), polygons: toArray(source.devicePointsPlane) },
    booster: { points: toArray(source.boosterStationLocations), files: findProjectFiles(source, 'booster'), polygons: toArray(source.userBoosterStationAreaPoint) },
  }
})

watch(
  () => [props.initialProjectName, props.project?.name, props.project?.projectName],
  () => {
    if (!form.projectName || form.projectName === getProjectName(props.project)) {
      form.projectName = props.initialProjectName || getProjectName(props.project)
    }
  }
)

function getProjectName(project) { return project?.projectName || project?.name || '' }
function toNumber(value, fallback = 0) {
  if (value === '' || value === null || value === undefined) return fallback
  const result = Number(value)
  return Number.isFinite(result) ? result : fallback
}
function toArray(value) {
  if (Array.isArray(value)) return value
  if (typeof value !== 'string' || !value.trim()) return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch { return [] }
}
function findProjectFiles(project, kind) {
  const allFiles = [
    ...(Array.isArray(project.fileCollection) ? project.fileCollection : []),
    ...(Array.isArray(project.files) ? project.files : []),
    ...(Array.isArray(project.projectFileList) ? project.projectFileList : []),
  ]
  const aliases = {
    field: ['场区范围', '场区文件', '场区坐标', 'FIELD_AREA', 'REGION'],
    fan: ['风机点位', '风机文件', '风机坐标', 'DEVICE_POINTS', 'WIND_TURBINE'],
    booster: ['升压站点位', '升压站文件', '开关站点位', 'BOOSTER_STATION'],
  }[kind]
  return allFiles.filter((file) => {
    const typeText = [file?.fileBusinessType, file?.businessType, file?.fileType, file?.fileTypeTag].filter(Boolean).join('|')
    return aliases.some((alias) => typeText === alias || typeText.includes(alias))
  })
}
function hasReferenceData(kind) {
  const data = referenceData.value[kind]
  return Boolean(data?.points?.length || data?.files?.length)
}
function pointLabel(point, index) {
  const lng = point?.longitude ?? point?.lng ?? point?.x ?? '-'
  const lat = point?.latitude ?? point?.lat ?? point?.y ?? '-'
  return `${index + 1}. ${lng}, ${lat}`
}
function fileLabel(file) {
  return file?.fileName || file?.name || file?.path || file?.filePath || '已上传文件'
}
function referenceRows(kind) {
  const data = referenceData.value[kind]
  const rows = []
  data.points.slice(0, 8).forEach((point, index) => {
    rows.push({ label: kind === 'field' ? '场区坐标' : '点位', value: pointLabel(point, index) })
  })
  data.files.forEach((file) => { rows.push({ label: '引用文件', value: fileLabel(file) }) })
  return rows.length ? rows : [{ label: '引用数据', value: '暂无数据' }]
}
async function downloadTemplate(url) {
  if (!url) return
  try {
    const fileName = String(url).split('?')[0].split('/').pop() || '场区坐标模板.xlsx'
    await downloadFileByUrl(url, decodeURIComponent(fileName))
  } catch (error) {
    console.error('[报告向导] 模板下载失败:', error)
    ElMessage.error(error?.message || '模板下载失败')
  }
}

function parseMesoscaleValue(value) {
  if (value == null || value === '') return null
  if (typeof value === 'object') return value
  if (typeof value === 'string') {
    try { return JSON.parse(value) } catch { return null }
  }
  return null
}

async function loadProposalPayTypes() {
  try {
    const response = await getDictionary({ dictType: 'rental_pay_type' })
    if (Number(response?.code) === 200 && Array.isArray(response.data) && response.data.length) {
      payTypeOptions.value = response.data
    }
  } catch (error) {
    console.warn('获取储能费用支付方式失败:', error)
  }
}

function handleMesoscaleModeChange(value) {
  const enabled = Number(value) === 1
  form.isMesoscaleFile = enabled ? 1 : 0
  if (!enabled) {
    mesoscaleFiles.value = []
    mesoscalePoints.value = []
    if (mesoscalePointRef.value?.recordData) mesoscalePointRef.value.recordData([])
    if (mesoscalePointRef.value?.recordPointList) mesoscalePointRef.value.recordPointList([])
  }
  errors.mesoscale = ''
}

function handleMesoscaleFiles(value) {
  mesoscaleFiles.value = Array.isArray(value?.file) ? value.file : []
  mesoscalePoints.value = Array.isArray(value?.pointList) ? value.pointList : []
  errors.mesoscale = ''
}

async function loadProposalCompanyProfile() {
  try {
    const response = await getCustomer()
    if (Number(response?.code) === 200) {
      companyProfile.value = response.data?.companyProfile || ''
      const customerInfo = {
        name: response.data?.customerManagerName,
        phone: response.data?.customerManagerPhone,
        companyProfile: companyProfile.value,
      }
      sessionStorage.setItem('customerInfo', JSON.stringify(customerInfo))
    } else {
      companyProfile.value = JSON.parse(sessionStorage.getItem('customerInfo') || '{}')?.companyProfile || ''
    }
  } catch (error) {
    companyProfile.value = JSON.parse(sessionStorage.getItem('customerInfo') || '{}')?.companyProfile || ''
    console.warn('获取企业简介失败:', error)
  }
}

async function validateProposalMesoscale() {
  if (!isProposalMode.value || Number(form.isMesoscaleFile) !== 1) return true
  const file = mesoscaleFiles.value[0]
  if (!file) { errors.mesoscale = '请选择并上传中尺度数据文件'; return false }
  if (file.msg || file.isPassed === 'false') { errors.mesoscale = file.msg || '中尺度文件校验未通过'; return false }
  if (!file.filePath) { errors.mesoscale = '请等待中尺度文件上传成功'; return false }
  const heightData = mesoscalePointRef.value?.getData?.()
  if (!heightData) { errors.mesoscale = '请完善中尺度文件对应的降尺度风速数据'; return false }
  const point = mesoscalePoints.value[0]
  if (!point || !Number.isFinite(Number(point.longitude)) || !Number.isFinite(Number(point.latitude))) {
    errors.mesoscale = '未获取到有效的中尺度数据坐标'; return false
  }
  const fieldPoints = getSelectedFieldPoints()
  if (!fieldPoints.length) { errors.mesoscale = '请先完善场区坐标，再校验中尺度数据'; return false }
  try {
    const mesoscalePoint = { ...point, latitude: Number(point.latitude), longitude: Number(point.longitude) }
    delete mesoscalePoint.alt
    const response = await newApi.checkMesoscaleAndWindTowerAndRegion({ towerPoints: [], mesoscalePoint, regionPoints: fieldPoints })
    if (Number(response?.code) !== 200) throw new Error(response?.msg || '中尺度数据与场区范围校验失败')
    form.eachHeightSpeed = heightData
    errors.mesoscale = ''
    return true
  } catch (error) {
    errors.mesoscale = error?.message || '中尺度数据校验失败'
    return false
  }
}

function handleEnergyStorageChange(value) {
  if (value !== undefined) form.energyStorage = Number(value)
  if (form.energyStorage === 3) {
    form.rentalUnitPrice = ''
    form.rentalPayType = ''
    form.capacityProportion = ''
    form.storageHours = ''
  }
}
function handleHubTypeChange(value) {
  if (value !== undefined) form.hubType = Number(value)
  if (form.hubType === 1 && Number(form.preferHubHeight) < 115) {
    form.preferHubHeight = ''
  }
}
async function loadFanDeviceSettings(deviceNames = '') {
  const requestId = ++fanDeviceSettingsRequestId
  try {
    // 建议书固定使用 itemType=3；一键可研沿用当前项目模式。
    const itemType = isProposalMode.value ? PACKAGE_TYPE.proposal : (Number(props.createProjectMode) || 1)
    const params = { itemType }
    if (deviceNames) params.deviceNames = deviceNames
    const response = await getDeviceSetting(params)
    if (requestId !== fanDeviceSettingsRequestId) return
    if (Number(response?.code) === 200) {
      const heights = response.data?.hubHeightList
      if (Array.isArray(heights) && heights.length) {
        preferHubHeightOptions.splice(0, preferHubHeightOptions.length, ...heights.map(value => ({ label: `${value}m`, value: Number(value) })))
      }
    }
  } catch (error) {
    if (requestId !== fanDeviceSettingsRequestId) return
    console.error('获取风机配置失败:', error)
    ElMessage.error('获取个人风机设备库失败，请稍后重试')
  }
}

// 平台库、个人库统一复用风机设备库页面的分页接口，仅 source 不同。
async function searchFanDevices(source, keyword = '') {
  const sourceKey = String(source) === '2' ? '2' : '1'
  const requestId = sourceKey === '1' ? ++platformDeviceRequestId : ++fanDeviceRequestId
  const loadingRef = sourceKey === '1' ? platformDeviceLoading : fanDeviceLoading
  const listRef = sourceKey === '1' ? platformDeviceList : userDeviceList
  const normalizedKeyword = String(keyword || '').trim()
  if (normalizedKeyword === fanDeviceKeywords[sourceKey] && listRef.value.length) return
  fanDeviceKeywords[sourceKey] = normalizedKeyword
  loadingRef.value = true
  try {
    const response = await getwindPowerList({
      source: Number(sourceKey),
      pageNo: 1,
      pageSize: 20,
      ...(normalizedKeyword ? { deviceModel: normalizedKeyword } : {})
    })
    const currentRequestId = sourceKey === '1' ? platformDeviceRequestId : fanDeviceRequestId
    if (requestId !== currentRequestId) return
    if (Number(response?.code) !== 200) throw new Error(response?.msg || '获取风机设备列表失败')
    listRef.value = Array.isArray(response.data?.list) ? response.data.list : []
  } catch (error) {
    console.error('获取风机设备列表失败:', error)
    ElMessage.error(error?.message || '获取风机设备列表失败，请稍后重试')
  } finally {
    const currentRequestId = sourceKey === '1' ? platformDeviceRequestId : fanDeviceRequestId
    if (requestId === currentRequestId) loadingRef.value = false
  }
}
function getFanDeviceLoading(source) {
  return String(source) === '1' ? platformDeviceLoading.value : fanDeviceLoading.value
}

function getFanDeviceOptions(source) {
  return String(source) === '1' ? platformDeviceList.value : userDeviceList.value
}
function getFanDeviceName(device, source) {
  return String(device?.deviceModel ?? device?.name ?? '')
}
function getFanDeviceKey(device, source) {
  return device?.id ?? device?.deviceCode ?? getFanDeviceName(device, source)
}
function getFanDevicePower(device, source) {
  if (String(source) === '2') {
    return device?.capacity ?? device?.deviceCapacity ?? ''
  }
  if (device?.deviceCapacity !== undefined && device?.deviceCapacity !== null) return device.deviceCapacity
  if (device?.capacity !== undefined && device?.capacity !== null) return device.capacity
  if (device?.ratedPower !== undefined && device?.ratedPower !== null) return Number(device.ratedPower) / 1000
  return ''
}
function getFanDeviceLabel(device, source) {
  const name = getFanDeviceName(device, source) || '未命名设备'
  const brand = String(device?.manufacturer ?? device?.brand ?? '').trim()
  const power = getFanDevicePower(device, source)
  return [name, brand, power !== '' ? `${power}MW` : '功率未知'].filter(Boolean).join(' | ')
}

async function handleFanTypeModeChange(value) {
  form.fanTypeMode = value
  form.preferHubHeight = ''
  if (value === 'prefer') {
    await Promise.all([searchFanDevices('1', ''), searchFanDevices('2', '')])
  } else {
    fanTypeRows.splice(0, fanTypeRows.length, { id: nextFanTypeId++, model: '', power: '', source: '1' })
  }
}

function handleFanSourceChange(row) {
  row.model = ''
  row.power = ''
  form.preferHubHeight = ''
  void searchFanDevices(row.source, '')
}
function handleFanDeviceChange(row) {
  const device = getFanDeviceOptions(row.source).find(item => getFanDeviceName(item, row.source) === String(row.model))
  const power = getFanDevicePower(device, row.source)
  row.power = power === '' || power === null || power === undefined ? '' : String(Number(power))
  form.preferHubHeight = ''
}
function addFanTypeRow() {
  if (fanTypeRows.length >= 5) return
  fanTypeRows.push({ id: nextFanTypeId++, model: '', power: '', source: '1' })
  form.preferHubHeight = ''
  void searchFanDevices('1', '')
}
function removeFanTypeRow(index) {
  if (fanTypeRows.length > 1) fanTypeRows.splice(index, 1)
  form.preferHubHeight = ''
  void searchFanDevices('1', '')
}
function normalizeNumber(key) {
  if (form[key] === '' || form[key] === null || form[key] === undefined) return
  const value = Number(form[key])
  form[key] = Number.isFinite(value) ? value : ''
}

// ================= 原有解析函数（保持不变） =================
function parseArrayValue(value) {
  if (Array.isArray(value)) return value
  if (typeof value === 'string' && value.trim()) {
    try { return parseArrayValue(JSON.parse(value)) } catch { return [] }
  }
  if (value && typeof value === 'object') {
    if (Array.isArray(value.list)) return value.list
    if (Array.isArray(value.data)) return value.data
    if (value.data !== undefined) return parseArrayValue(value.data)
  }
  return []
}

function coordinateFromRecord(point) {
  if (Array.isArray(point)) return { longitude: Number(point[0]), latitude: Number(point[1]) }
  return {
    longitude: Number(point?.longitude ?? point?.lng ?? point?.lon ?? point?.x),
    latitude: Number(point?.latitude ?? point?.lat ?? point?.y),
  }
}

function isGeographicCoordinate(point) {
  return Number.isFinite(point.longitude) && Number.isFinite(point.latitude) &&
    Math.abs(point.longitude) <= 180 && Math.abs(point.latitude) <= 90
}

async function convertCoordinateRecords(records) {
  const normalized = records.map((item) => ({ ...item, ...coordinateFromRecord(item) }))
  if (!normalized.length || normalized.some((point) => !Number.isFinite(point.longitude) || !Number.isFinite(point.latitude))) {
    throw new Error('文件中存在无效经纬度坐标')
  }
  if (normalized.every(isGeographicCoordinate)) return normalized

  const response = await coverPoints({
    points: normalized.map((point) => ({ longitude: String(point.longitude), latitude: String(point.latitude) })),
  })
  if (Number(response?.code) !== 200) throw new Error(response?.msg || '平面坐标转换失败')
  const converted = parseArrayValue(response.data?.data ?? response.data)
  if (converted.length !== normalized.length) throw new Error('坐标转换结果数量不匹配')
  return normalized.map((point, index) => ({
    ...point,
    longitude: Number(converted[index].longitude),
    latitude: Number(converted[index].latitude),
  }))
}

function pointOnSegment(x, y, x1, y1, x2, y2) {
  const cross = (x - x1) * (y2 - y1) - (y - y1) * (x2 - x1)
  if (Math.abs(cross) > 1e-9) return false
  const dot = (x - x1) * (x - x2) + (y - y1) * (y - y2)
  return dot <= 1e-9
}

function checkPointInArea([x, y], points) {
  if (!Array.isArray(points) || points.length < 3) return false
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [x1, y1] = points[j]
    const [x2, y2] = points[i]
    if (pointOnSegment(x, y, x1, y1, x2, y2)) return true
    const crosses = ((y1 > y) !== (y2 > y)) &&
      (x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1)
    if (crosses) inside = !inside
  }
  return inside
}

function distanceKm(first, second) {
  const radians = (value) => (value * Math.PI) / 180
  const lat1 = radians(first.latitude)
  const lat2 = radians(second.latitude)
  const dLat = lat2 - lat1
  const dLng = radians(second.longitude - first.longitude)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function polygonCenter(ring) {
  const points = ring.map(coordinateFromRecord).filter((point) => Number.isFinite(point.longitude) && Number.isFinite(point.latitude))
  if (points.length > 1 && points[0].longitude === points[points.length - 1].longitude && points[0].latitude === points[points.length - 1].latitude) points.pop()
  if (!points.length) return null
  let area = 0
  let xSum = 0
  let ySum = 0
  for (let i = 0; i < points.length; i++) {
    const current = points[i]
    const next = points[(i + 1) % points.length]
    const cross = current.longitude * next.latitude - next.longitude * current.latitude
    area += cross
    xSum += (current.longitude + next.longitude) * cross
    ySum += (current.latitude + next.latitude) * cross
  }
  if (Math.abs(area) < 1e-12) {
    return {
      longitude: points.reduce((sum, point) => sum + point.longitude, 0) / points.length,
      latitude: points.reduce((sum, point) => sum + point.latitude, 0) / points.length,
    }
  }
  return { longitude: xSum / (3 * area), latitude: ySum / (3 * area) }
}

function getSelectedFieldPoints() {
  const selected = getSelectedData('field')
  return Array.isArray(selected?.points) ? selected.points : []
}

function getFieldRings() {
  const groups = new Map()
  getSelectedFieldPoints().forEach((item, index) => {
    const point = coordinateFromRecord(item)
    if (!Number.isFinite(point.longitude) || !Number.isFinite(point.latitude)) return
    const key = item?.regionCode ?? 'region-1'
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push([point.longitude, point.latitude])
  })
  return Array.from(groups.values())
}

function capacityRadiusKm() {
  const capacity = Number(form.currentProjectCapacity)
  if (capacity > 100 && capacity <= 200) return 15
  if (capacity > 50 && capacity <= 100) return 10
  return 5
}

function isPointInsideCurrentField(point) {
  const target = coordinateFromRecord(point)
  if (!Number.isFinite(target.longitude) || !Number.isFinite(target.latitude)) return false
  const rings = getFieldRings().filter((ring) => ring.length >= 3)
  if (rings.length) return rings.some((ring) => checkPointInArea([target.longitude, target.latitude], ring))
  const centers = getSelectedFieldPoints().map(coordinateFromRecord).filter((item) => Number.isFinite(item.longitude) && Number.isFinite(item.latitude))
  return centers.some((center) => distanceKm(center, target) <= capacityRadiusKm())
}

function getFieldCenter() {
  const rings = getFieldRings().filter((ring) => ring.length >= 3)
  const centers = rings.map((ring) => polygonCenter(ring)).filter(Boolean)
  const points = centers.length ? centers : getSelectedFieldPoints().map(coordinateFromRecord).filter((item) => Number.isFinite(item.longitude) && Number.isFinite(item.latitude))
  if (!points.length) return null
  return {
    longitude: points.reduce((sum, point) => sum + point.longitude, 0) / points.length,
    latitude: points.reduce((sum, point) => sum + point.latitude, 0) / points.length,
  }
}

function isBoosterWithinField(point) {
  const center = getFieldCenter()
  const target = coordinateFromRecord(point)
  return Boolean(center && Number.isFinite(target.longitude) && Number.isFinite(target.latitude) && distanceKm(center, target) <= 20)
}

async function parseKmlFile(file) {
  let text = ''
  if (/\.kmz$/i.test(file.name)) {
    const zip = await JSZip.loadAsync(file)
    const entry = Object.values(zip.files).find((item) => !item.dir && /\.kml$/i.test(item.name))
    if (!entry) throw new Error('KMZ 文件中没有找到 KML 数据')
    text = await entry.async('text')
  } else {
    text = await file.text()
  }
  const parsed = formatKMLFileEvent(text)
  if (!parsed || (!parsed.pointData?.length && !parsed.polygonData?.length)) throw new Error('未解析到有效的点位或封闭区域')
  return parsed
}

function kmlPoints(parsed) {
  return (parsed.pointData || []).map((point) => ({
    ...point,
    longitude: Number(point.longitude),
    latitude: Number(point.latitude),
  }))
}

function kmlPolygons(parsed) {
  return (parsed.polygonData || []).map((ring) => (ring || []).map((pair) => ({
    longitude: Number(pair[1]),
    latitude: Number(pair[0]),
  })).filter((point) => Number.isFinite(point.longitude) && Number.isFinite(point.latitude)))
    .filter((ring) => ring.length >= 3)
}

async function parseExcelCoordinates(file) {
  const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' })
  const sheet = workbook.Sheets[workbook.SheetNames[0]]
  if (!sheet) throw new Error('Excel 文件没有可读取的工作表')
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: null })
  if (!rows.length) throw new Error('Excel 文件没有坐标数据')
  const headers = Object.keys(rows[0])
  const longitudeKey = headers.find((key) => {
    const normalized = String(key).trim().toLowerCase()
    return normalized.includes('经度') || normalized.includes('longitude') || ['lng', 'lon', 'x'].includes(normalized) || normalized.startsWith('x/')
  })
  const latitudeKey = headers.find((key) => {
    const normalized = String(key).trim().toLowerCase()
    return normalized.includes('纬度') || normalized.includes('latitude') || ['lat', 'y'].includes(normalized) || normalized.startsWith('y/')
  })
  if (!longitudeKey || !latitudeKey) throw new Error('Excel 表头需包含“经度/X”和“纬度/Y”列')
  const reserveKey = headers.find((key) => /预留|备用|reserve/i.test(String(key)))
  const bestKey = headers.find((key) => /最优|isbest/i.test(String(key)))
  const points = rows.map((row) => {
    const longitudeValue = row[longitudeKey]
    const latitudeValue = row[latitudeKey]
    if (longitudeValue === null || longitudeValue === '' || latitudeValue === null || latitudeValue === '') return null
    return {
      longitude: Number(longitudeValue),
      latitude: Number(latitudeValue),
      ...(reserveKey ? { isReserve: Number(row[reserveKey]) || 0 } : {}),
      ...(bestKey ? { isBest: Number(row[bestKey]) } : {}),
    }
  }).filter((point) => point && Number.isFinite(point.longitude) && Number.isFinite(point.latitude))
  if (!points.length) throw new Error('Excel 文件中没有有效坐标行')
  return points
}

async function uploadFileToOss(file) {
  const result = await ossUpload.uploadFile(file)
  if (!result?.obsPath) throw new Error(result?.msg || '文件上传失败，未获得文件路径')
  const extension = file.name.includes('.') ? '.' + file.name.split('.').pop().toLowerCase() : ''
  return { fileName: file.name, filePath: result.obsPath, suffix: extension }
}

function resetLocationData(kind) {
  uploadState[kind].files = []
  uploadState[kind].points = []
  uploadState[kind].polygons = []
}

function clearCustomUpload(kind) {
  resetLocationData(kind)
  errors[kind] = ''
  if (kind === 'field') {
    resetLocationData('fan')
    resetLocationData('booster')
    fanUploadRef.value?.deleteItem?.()
    boosterUploadRef.value?.deleteItem?.()
  }
  syncMapDataToParent()
}

function setManualFieldPointCount(count) {
  manualFieldPointCount.value = count
  manualFieldPoints.value = Array.from({ length: count }, () => ({ lng: '', lat: '' }))
  syncManualFieldPoints()
}

function setBoosterPointCount(count) {
  boosterPointCount.value = count
  manualBoosterPoints.value = Array.from({ length: count }, (_, index) => ({ lng: '', lat: '', isBest: index === 0 ? 1 : 0 }))
  syncManualBoosterPoints()
}

async function syncManualFieldPoints() {
  if (fieldInputMode.value !== 'manual') return false
  const raw = manualFieldPoints.value.map((point) => ({ longitude: point.lng, latitude: point.lat, regionCode: 1 }))
  if (raw.some((point) => point.longitude === '' || point.latitude === '')) {
    uploadState.field.points = []
    uploadState.field.polygons = []
    syncMapDataToParent()
    return false
  }
  try {
    const converted = await convertCoordinateRecords(raw)
    uploadState.field.points = converted.map((point) => ({ ...point, regionCode: 1 }))
    uploadState.field.files = []
    syncMapDataToParent()
    return true
  } catch (error) {
    errors.field = error?.message || '场区坐标转换失败'
    return false
  }
}

async function syncManualBoosterPoints() {
  if (boosterInputMode.value !== 'manual') return false
  const raw = manualBoosterPoints.value.map((point) => ({ longitude: point.lng, latitude: point.lat, isBest: Number(point.isBest) }))
  if (raw.some((point) => point.longitude === '' || point.latitude === '')) {
    uploadState.booster.points = []
    uploadState.booster.polygons = []
    syncMapDataToParent()
    return false
  }
  try {
    const converted = await convertCoordinateRecords(raw)
    uploadState.booster.points = converted.map((point) => ({ lng: point.longitude, lat: point.latitude, isBest: point.isBest }))
    uploadState.booster.files = []
    syncMapDataToParent()
    return true
  } catch (error) {
    errors.booster = error?.message || '升压站坐标转换失败'
    return false
  }
}

async function processFieldFile(file) {
  const extension = file.name.split('.').pop().toLowerCase()
  let points = []
  let polygons = []
  if (extension === 'xlsx') {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('uniqueIdentification', isProposalMode.value ? proposalUniqueIdentification.value : uniqueIdentification.value)
    const response = await checkAreaPointData(formData)
    if (![200, 10030006].includes(Number(response?.code))) throw new Error(response?.msg || '场区 Excel 解析失败')
    points = parseArrayValue(response?.data?.data ?? response?.data?.list ?? response?.data)
      .map((point) => ({ ...point, regionCode: point.regionCode ?? 1 }))
    points = await convertCoordinateRecords(points)
  } else {
    const parsed = await parseKmlFile(file)
    polygons = kmlPolygons(parsed)
    if (!polygons.length) throw new Error('场区文件必须包含至少一个封闭区域')
    const flat = []
    polygons.forEach((ring, ringIndex) => ring.forEach((point) => flat.push({ ...point, regionCode: ringIndex + 1 })))
    const converted = await convertCoordinateRecords(flat)
    points = converted
    let offset = 0
    polygons = polygons.map((ring) => {
      const next = converted.slice(offset, offset + ring.length)
      offset += ring.length
      return next
    })
  }
  if (!points.length) throw new Error('场区文件中没有有效坐标')
  return { points, polygons }
}

async function processFanFile(file) {
  let points = []
  let polygons = []
  if (/\.xlsx$/i.test(file.name)) {
    points = await parseExcelCoordinates(file)
  } else {
    const parsed = await parseKmlFile(file)
    points = kmlPoints(parsed)
    polygons = kmlPolygons(parsed)
    if (!points.length && !polygons.length) throw new Error('风机文件中没有点位或封闭区域')
  }
  if (polygons.length) {
    const flat = polygons.flat()
    const converted = await convertCoordinateRecords(flat)
    let offset = 0
    polygons = polygons.map((ring) => {
      const next = converted.slice(offset, offset + ring.length)
      offset += ring.length
      return next
    })
    points = polygons.map((ring) => polygonCenter(ring)).filter(Boolean)
  } else {
    points = await convertCoordinateRecords(points)
  }
  if (!points.length) throw new Error('风机文件中没有有效点位')
  if (points.some((point) => !isPointInsideCurrentField(point))) throw new Error('风机点位不在场区范围内，请检查坐标或场区数据')
  return {
    points: points.map((point) => ({ ...point, isReserve: Number(point.isReserve) || 0 })),
    polygons: polygons.map((ring) => ring.map((point) => [point.latitude, point.longitude])),
  }
}

async function processBoosterFile(file) {
  let points = []
  let polygons = []
  if (/\.xlsx$/i.test(file.name)) {
    points = await parseExcelCoordinates(file)
  } else {
    const parsed = await parseKmlFile(file)
    points = kmlPoints(parsed)
    polygons = kmlPolygons(parsed)
  }
  const best = Number(boosterImportedIsBest.value)
  if (boosterGeometryMode.value === 'point') {
    if (points.length !== 1 || polygons.length) throw new Error('中心点模式要求文件中恰好包含 1 个点')
    points = await convertCoordinateRecords(points)
    if (!isBoosterWithinField(points[0])) throw new Error('升压站点位距离场区中心超过 20 公里')
    return { points: [{ lng: points[0].longitude, lat: points[0].latitude, isBest: best }], polygons: [] }
  }
  let ring = []
  if (polygons.length) {
    if (polygons.length !== 1 || points.length) throw new Error('封闭区域模式要求文件中恰好包含 1 个封闭区域')
    ring = polygons[0]
  } else if (points.length >= 3) {
    ring = points
  } else {
    throw new Error('封闭区域模式至少需要 3 个坐标点')
  }
  ring = await convertCoordinateRecords(ring)
  const center = polygonCenter(ring)
  if (!center || !isBoosterWithinField(center)) throw new Error('升压站区域中心距离场区中心超过 20 公里')
  return {
    points: [{ lng: center.longitude, lat: center.latitude, isBest: best }],
    polygons: [{ isBest: best, boosterStationPointList: ring.map((point) => ({ lng: point.longitude, lat: point.latitude })) }],
  }
}

async function handleCustomFileUpload(kind, file) {
  if (!file) return
  if (kind !== 'field' && !getSelectedFieldPoints().length) {
    errors[kind] = '请先提供场区坐标，再导入点位文件'
    ElMessage.error(errors[kind])
    return
  }
  processing[kind] = true
  errors[kind] = ''
  resetLocationData(kind)
  try {
    let result
    if (kind === 'field') result = await processFieldFile(file)
    else if (kind === 'fan') result = await processFanFile(file)
    else result = await processBoosterFile(file)
    const fileInfo = await uploadFileToOss(file)
    uploadState[kind].points = result.points
    uploadState[kind].polygons = result.polygons || []
    uploadState[kind].files = [fileInfo]
    syncMapDataToParent()
    ElMessage.success('文件解析并上传成功')
  } catch (error) {
    resetLocationData(kind)
    errors[kind] = error?.message || '文件解析失败，请检查文件内容后重试'
    ElMessage.error(errors[kind])
    syncMapDataToParent()
  } finally {
    processing[kind] = false
  }
}

async function handleTerrainFileUpload(file) {
  if (!file) return
  processing.terrain = true
  try {
    uploadState.terrain.files = [await uploadFileToOss(file)]
    ElMessage.success('地形照片上传成功')
  } catch (error) {
    uploadState.terrain.files = []
    submitError.value = error?.message || '地形照片上传失败'
    ElMessage.error(submitError.value)
  } finally {
    processing.terrain = false
  }
}

function clearTerrainFile() {
  uploadState.terrain.files = []
}

// ... 其他代码保持不变，只替换 syncMapDataToParent 和 onMounted 部分
const syncMapDataToParent = () => {
  if (!hasSelectedProject.value) return
  
  const field = getSelectedData('field')
  const fan = getSelectedData('fan')
  const booster = getSelectedData('booster')

  const coordinate = (field.points || []).map(p => {
    const c = coordinateFromRecord(p)
    return { longitude: c.longitude, latitude: c.latitude, regionCode: p.regionCode || 1 }
  }).filter(p => Number.isFinite(p.longitude) && Number.isFinite(p.latitude))

  const windTurbinePoints = (fan.points || []).map(p => {
    const c = coordinateFromRecord(p)
    return { longitude: c.longitude, latitude: c.latitude, isReserve: Number(p.isReserve) || 0 }
  }).filter(p => Number.isFinite(p.longitude) && Number.isFinite(p.latitude))

  const boosterStationLocations = (booster.points || []).map(p => {
    const c = coordinateFromRecord(p)
    return { lng: c.longitude, lat: c.latitude, isBest: p.isBest ?? 1 }
  }).filter(p => Number.isFinite(p.lng) && Number.isFinite(p.lat))

  // 💡 增加调试日志，按 F12 看看有没有打印出来
  console.log('【StepOne 抛出地图数据】', {
    场区点数: coordinate.length,
    风机点数: windTurbinePoints.length,
    升压站点数: boosterStationLocations.length,
    风机数据: windTurbinePoints
  })

  emit('map-data-updated', { coordinate, windTurbinePoints, boosterStationLocations })
}

watch(() => [form.fieldAreaSource, form.fanLocationSource, form.boosterLocationSource], () => syncMapDataToParent())
watch(() => uploadState, () => syncMapDataToParent(), { deep: true })

onMounted(async () => {
  if (props.reportType === 'PROJECT_PROPOSAL' && !props.project?.proposalProjectId) {
    proposalProjectId.value = ''
    sessionStorage.removeItem('proposalProjectID')
    sessionStorage.removeItem('proposalUniqueIdentification')
    sessionStorage.removeItem('proposalObsPath')
    sessionStorage.removeItem('obsFilePath')
    proposalUniqueIdentification.value = createProposalUniqueIdentification()
  } else if (props.reportType === 'PROJECT_PROPOSAL' && proposalProjectId.value) {
    sessionStorage.setItem('proposalProjectID', proposalProjectId.value)
    sessionStorage.setItem('proposalUniqueIdentification', proposalUniqueIdentification.value)
  }
  if (props.project?.id != null || props.project?.aiProjectId != null) {
    const aiProjectId = props.project.aiProjectId ?? props.project.id
    const preselectedProject = {
      ...props.project,
      id: aiProjectId,
      aiProjectId,
      sxProjectId: props.project.sxProjectId ?? props.project.id,
      projectName: props.project.projectName || props.project.name || props.initialProjectName || '',
    }
    form.projectName = preselectedProject.projectName
    form.currentProjectCapacity = preselectedProject.currentProjectCapacity || ''
    form.totalProjectCapacity = preselectedProject.totalProjectCapacity || preselectedProject.currentProjectCapacity || ''
    if (props.reportType === 'FEASIBILITY_STUDY') {
      projectList.value = [preselectedProject]
      selectedProjectId.value = aiProjectId
      selectedProjectInfo.value = preselectedProject
      // 可研流程仍需选择并确认引用的已完成可研报告。
      await handleProjectChange(aiProjectId)
    } else {
      hasSelectedProject.value = true
      emit('project-selected', preselectedProject)
    }
    setTimeout(() => syncMapDataToParent(), 300)
  } else {
    fetchProjects()
  }
})


// ================= 工具函数与提交 =================
function clearErrors() { Object.keys(errors).forEach((key) => { errors[key] = '' }); submitError.value = '' }

function isTjCoordinateValid(point) {
  const { longitude, latitude } = coordinateFromRecord(point)
  const longitudeValid =
    (longitude >= 73.33 && longitude <= 135.05) ||
    (longitude >= 20727653.648 && longitude <= 45503314.048)
  const latitudeValid =
    (latitude >= 3.51 && latitude <= 53.33) ||
    (latitude >= 453351.689 && latitude <= 5935831.83)
  return Number.isFinite(longitude) && Number.isFinite(latitude) && longitudeValid && latitudeValid
}

function validateForm() {
  clearErrors()
  let valid = true
  const fail = (key, message) => { if (key && errors[key] !== undefined) errors[key] = message; else submitError.value = message; valid = false }

  if (!form.projectName || form.projectName.trim().length < 2) fail('projectName', '项目名称最少两个字符')

  const total = Number(form.totalProjectCapacity)
  const current = Number(form.currentProjectCapacity)
  if (isProposalMode.value) {
    if (!Number.isFinite(total) || total <= 0 || total > 1000) fail('totalProjectCapacity', '总装机容量范围为0~1000MW')
    if (!Number.isFinite(current) || current <= 0 || current > 1000) fail('currentProjectCapacity', '本期装机容量范围为0~1000MW')
    else if (Number.isFinite(total) && current > total) fail('currentProjectCapacity', '本期装机容量不能大于总装机容量')
  } else {
    if (!isDistributedMode.value) {
      const [min, max] = isBaseMode.value ? [200, 500] : [30, 500]
      if (!Number.isFinite(total)) fail('totalProjectCapacity', '请输入总规划装机容量')
      else if (total < min || total > max) fail('totalProjectCapacity', `总装机容量范围为${min}~${max}MW`)
    }
    const [currentMin, currentMax] = isDistributedMode.value ? [5, 40] : isBaseMode.value ? [200, 500] : [30, 200]
    if (!Number.isFinite(current)) fail('currentProjectCapacity', '请输入本期装机容量')
    else {
      if (current < currentMin || current > currentMax) fail('currentProjectCapacity', `本期装机容量范围为${currentMin}~${currentMax}MW`)
      if (!isDistributedMode.value && Number.isFinite(total)) {
        if (current > total) fail('currentProjectCapacity', '本期装机容量不能大于总装机容量')
        else if (total - current > 0 && total - current <= 50) fail('currentProjectCapacity', '总规划容量与本期规划容量的差值需为0或大于50MW')
      }
    }
  }

  const storageMode = Number(form.energyStorage)
  if (![1, 2, 3].includes(storageMode)) fail('energyStorage', '请选择储能系统配置方式')
  if (!isProposalMode.value && storageMode === 1) {
    if (Number.isFinite(current) && current <= 40) fail('energyStorage', '本期装机容量小于等于40MW时暂不支持自建储能')
    if (!isDistributedMode.value && !isBaseMode.value && Number.isFinite(total) && total > 200) fail('energyStorage', '总装机容量大于200MW时暂不支持自建储能')
  }
  if (storageMode === 1 || storageMode === 2) {
    if (isProposalMode.value) {
      const ratio = Number(form.capacityProportion)
      const hours = Number(form.storageHours)
      if (!Number.isInteger(ratio) || ratio <= 0 || ratio >= 100) fail('storage', '配置比例范围为0~100之间的正整数')
      if (!Number.isInteger(hours) || hours <= 0 || hours > 24) fail('storage', '配置小时数为0~24的正整数')
    } else {
      if (form.capacityProportion === '' || form.capacityProportion == null) fail('storage', '请选择配置容量占本期比例')
      if (form.storageHours === '' || form.storageHours == null) fail('storage', '请选择储电小时')
    }
  }
  if (storageMode === 2) {
    if (!Number.isFinite(Number(form.rentalUnitPrice)) || Number(form.rentalUnitPrice) <= 0) fail('rentalUnitPrice', '请输入有效的储能租借单价')
    if (!form.rentalPayType) fail('rentalPayType', '请选择储能费用支付方式')
  }

  if (form.fieldAreaSource === 'reference' && !hasReferenceData('field')) fail('field', '该项目目前没有场区范围数据，请手动上传')
  if (form.fieldAreaSource === 'custom') {
    if (fieldInputMode.value === 'manual') {
      const complete = manualFieldPoints.value.length > 0 &&
        manualFieldPoints.value.every((point) => point.lng !== '' && point.lat !== '' && isTjCoordinateValid({ longitude: point.lng, latitude: point.lat }))
      if (!complete || !uploadState.field.points.length) fail('field', '请完整录入有效的场区坐标')
    } else if (!uploadState.field.points.length || !uploadState.field.files.length) fail('field', '请上传并解析场区范围文件')
  }
  if (form.fieldAreaSource === 'custom' && uploadState.field.points.some((point) => !isTjCoordinateValid(point))) fail('field', '场区坐标格式有误，请检查经纬度')

  if (isProposalMode.value && ![1, 2, 3].includes(Number(form.terrainType))) fail(null, '请选择地区地形')

  if (!isProposalMode.value && form.fanLocationSource === 'reference' && !hasReferenceData('fan')) fail('fan', '该项目目前没有风机点位数据，请手动上传')
  if (!isProposalMode.value && form.fanLocationSource === 'custom') {
    if (!uploadState.fan.points.length || !uploadState.fan.files.length) fail('fan', '请上传并解析风机点位文件')
    else if (uploadState.fan.points.some((point) => !isTjCoordinateValid(point))) fail('fan', '风机点位坐标格式有误，请检查经纬度')
    else if (uploadState.fan.points.some((point) => !isPointInsideCurrentField(point))) fail('fan', '风机点位不在场区范围内，请检查坐标')
  }

  if (form.fanTypeMode === 'prefer') {
    const rows = fanTypeRows.filter((row) => row.model || row.power)
    if (!rows.length) fail('fan', '请至少输入一组有效的风机类型信息')
    if (rows.some((row) => !row.model || !row.power || !Number.isFinite(Number(row.power)) || Number(row.power) <= 0)) fail('fan', '请完善风机类型和单机容量')
    if (rows.length > 5) fail('fan', '最多只能添加5组倾向风机类型')
    const keys = rows.map((row) => `${row.model}|${row.power}`)
    if (new Set(keys).size !== keys.length) fail('fan', '风机类型信息中存在重复项')
  }

  if (!isProposalMode.value && !isDistributedMode.value && form.boosterLocationSource === 'reference' && !hasReferenceData('booster')) fail('booster', '该项目目前没有升压站点位数据，请手动上传')
  if (!isProposalMode.value && !isDistributedMode.value && form.boosterLocationSource === 'custom') {
    if (!uploadState.booster.points.length) fail('booster', boosterInputMode.value === 'manual' ? '请完整录入升压站坐标' : '请上传并解析升压站点位文件')
    else {
      if (uploadState.booster.points.some((point) => !isTjCoordinateValid(point))) fail('booster', '升压站经纬度坐标格式有误')
      const bestCount = uploadState.booster.points.filter((point) => Number(point.isBest) === 1).length
      const pointKeys = uploadState.booster.points.map((point) => { const value = coordinateFromRecord(point); return value.longitude.toFixed(8) + ',' + value.latitude.toFixed(8) })
      if (new Set(pointKeys).size !== pointKeys.length) fail('booster', '升压站点位存在重复情况，请重新录入')
      else if (bestCount !== 1) fail('booster', '请且仅选择一个最优升压站点位')
      else if (uploadState.booster.points.some((point) => !isBoosterWithinField(point))) fail('booster', '升压站点位距离场区中心超过20公里')
      if (boosterInputMode.value === 'upload' && !uploadState.booster.files.length) fail('booster', '请重新上传升压站文件')
    }
  }

  if (![0, 1].includes(Number(form.hubType))) fail(null, '请选择轮毂高度类型')
  if (!form.preferHubHeight || !Number.isFinite(Number(form.preferHubHeight))) fail(null, '请选择轮毂高度')
  else if (Number(form.hubType) === 1 && Number(form.preferHubHeight) < 115) fail(null, '指定轮毂高度不能低于115m')

  return valid
}

function getSelectedData(kind) {
  if (kind === 'field') { if (form.fieldAreaSource === 'reference') return referenceData.value.field; return uploadState.field }
  if (kind === 'fan') { if (form.fanLocationSource === 'reference') return referenceData.value.fan; if (form.fanLocationSource === 'auto') return { points: [], files: [], polygons: [] }; return uploadState.fan }
  if (form.boosterLocationSource === 'reference') return referenceData.value.booster
  if (form.boosterLocationSource === 'auto') return { points: [], files: [], polygons: [] }
  return uploadState.booster
}

const hasFieldData = computed(() => getSelectedFieldPoints().length > 0)

function serialize(value) { return JSON.stringify(Array.isArray(value) ? value : value || []) }
function normalizeItemType() { const mode = Number(props.createProjectMode); if (Number.isFinite(mode) && mode > 0) return mode; return props.project?.itemType === 'FD' ? 1 : 2 }
function buildPreferDeviceCodes() {
  if (form.fanTypeMode === 'auto') return ''
  return fanTypeRows
    .filter(row => String(row.model || '').trim() && row.power !== '' && row.power !== null && row.power !== undefined)
    .map(row => `${String(row.model).trim()},${Number(row.power)},${Number(row.source) || 1}`)
    .join(';')
}
function toProjectId(value) { if (value === '' || value === null || value === undefined) return 0; const id = Number(value); return Number.isFinite(id) ? id : 0 }

function buildPayload(isDraft) {
  const field = getSelectedData('field')
  const fan = getSelectedData('fan')
  const booster = getSelectedData('booster')
  const project = props.project || {}
  const fieldFiles = field.files || []
  const fanFiles = fan.files || []
  const boosterFiles = booster.files || []

  const editProjectWindReqDTO = {
    projectCode: project.projectCode || project.code,
    projectName: form.projectName,
    itemType: normalizeItemType(),
    step: 1, isDraft,
    projectAdjustFlag: Boolean(project.id), projectAdjustOneStepFlag: true,
    uniqueIdentification: uniqueIdentification.value,
    totalProjectCapacity: isDistributedMode.value ? Number(form.currentProjectCapacity) : Number(form.totalProjectCapacity),
    currentProjectCapacity: Number(form.currentProjectCapacity),
    energyStorage: Number(form.energyStorage), collocationMethod: Number(form.energyStorage),
    rentalUnitPrice: form.energyStorage === 2 ? Number(form.rentalUnitPrice) : 0,
    rentalPayType: form.energyStorage === 2 ? Number(form.rentalPayType) : undefined,
    capacityProportion: form.energyStorage !== 3 ? Number(form.capacityProportion) : 0,
    storageHours: form.energyStorage !== 3 ? Number(form.storageHours) : 0,
    coordinate: serialize(field.points),
    regionFilePath: serialize(fieldFiles),
    isHaveDevicePoints: form.fanLocationSource === 'auto' ? 0 : fan.points.length || fanFiles.length ? 1 : 0,
    devicePoints: serialize(fan.points || []),
    devicePointsPlane: serialize(fan.polygons || []),
    deviceWindFilePath: serialize(fanFiles),
    boosterStationLocations: serialize(booster.points || []),
    userBoosterStationAreaPoint: serialize(booster.polygons || []),
    boosterStationFilePath: serialize(boosterFiles),
    preferDeviceCodes: buildPreferDeviceCodes(), hubType: Number(form.hubType),
    preferHubHeight: Number(form.preferHubHeight) || undefined,
    isTerrainImage: uploadState.terrain.files.length ? 1 : 0, terrainImageFile: serialize(uploadState.terrain.files),
  }
  if (form.boosterLocationSource === 'auto') { editProjectWindReqDTO.boosterStationLocations = '[]'; editProjectWindReqDTO.userBoosterStationAreaPoint = '[]'; editProjectWindReqDTO.boosterStationFilePath = '[]' }
  
  return { editProjectWindReqDTO: removeUndefined(editProjectWindReqDTO), sxProjectId: toProjectId(project.sxProjectId ?? project.id) }
}

let proposalObsPath = ''
function ensureProposalObsPath() {
  if (proposalObsPath) return proposalObsPath
  proposalObsPath = sessionStorage.getItem('proposalObsPath') || (proposalProjectId.value ? sessionStorage.getItem('obsFilePath') : '') || ''
  if (proposalObsPath) return proposalObsPath
  const userName = sessionStorage.getItem('userName') || 'sx-user'
  const random = Math.floor(Math.random() * 900000) + 100000
  proposalObsPath = `${userName}/zdbj/pro-${random}/${Date.now()}${Math.floor(Math.random() * 900000) + 100000}/od/`
  sessionStorage.setItem('obsFilePath', proposalObsPath)
  return proposalObsPath
}

function buildProposalPayload(isDraft) {
  const field = getSelectedData('field')
  const projectName = String(form.projectName || props.initialProjectName || '').trim()
  const normalizedName = projectName && !/(项目|工程)$/.test(projectName) ? projectName + '工程' : projectName
  const projectProposalReqDTO = {
    itemType: 3,
    step: 1,
    proposalStep: 1,
    projectAdjustOneStepFlag: true,
    projectAdjustFlag: Boolean(proposalProjectId.value),
    uniqueIdentification: proposalUniqueIdentification.value,
    projectName: normalizedName,
    totalProjectCapacity: Number(form.totalProjectCapacity || form.currentProjectCapacity) || 0,
    currentProjectCapacity: Number(form.currentProjectCapacity) || 0,
    energyStorage: Number(form.energyStorage),
    collocationMethod: Number(form.energyStorage),
    rentalUnitPrice: Number(form.energyStorage) === 2 ? Number(form.rentalUnitPrice) || 0 : 0,
    rentalPayType: Number(form.energyStorage) === 2 ? Number(form.rentalPayType) : undefined,
    capacityProportion: Number(form.energyStorage) !== 3 ? Number(form.capacityProportion) || 0 : 0,
    storageHours: Number(form.energyStorage) !== 3 ? Number(form.storageHours) || 0 : 0,
    coordinate: serialize(field.points || []),
    regionFilePath: serialize(field.files || []),
    preferDeviceCodes: buildPreferDeviceCodes(),
    preferHubHeight: Number(form.preferHubHeight) || undefined,
    hubType: Number(form.hubType) || 0,
    substationRatedVoltage: props.project?.substationRatedVoltage ?? null,
    terrainType: Number(form.terrainType),
    isMesoscaleFile: Number(form.isMesoscaleFile),
    mesoscalePoint: Number(form.isMesoscaleFile) === 1 && mesoscalePoints.value[0]
      ? JSON.stringify({ latitude: Number(mesoscalePoints.value[0].latitude), longitude: Number(mesoscalePoints.value[0].longitude) })
      : null,
    mesoscaleFilePath: Number(form.isMesoscaleFile) === 1 && mesoscaleFiles.value[0]
      ? JSON.stringify({ fileName: mesoscaleFiles.value[0].fileName, filePath: mesoscaleFiles.value[0].filePath, fileSuffix: String(mesoscaleFiles.value[0].fileName || '').split('.').pop() })
      : '',
    eachHeightSpeed: Number(form.isMesoscaleFile) === 1 && form.eachHeightSpeed?.length
      ? JSON.stringify(generateWindProfile(form.eachHeightSpeed).profile)
      : null,
    obsPath: ensureProposalObsPath(),
    isDraft: Boolean(isDraft),
  }
  // 第二次保存（包括保存草稿后继续）使用接口约定的项目 id 字段。
  if (proposalProjectId.value) {
    projectProposalReqDTO.id = proposalProjectId.value
  }
  return {
    projectProposalReqDTO: removeUndefined(projectProposalReqDTO),
    sxProjectId: props.project?.sxProjectId ?? props.project?.id ?? undefined,
  }
}

function removeUndefined(object) { return Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined)) }
function extractSavedProjectId(response) {
  // SX 接口通常由响应拦截器直接返回业务体；部分环境/代理可能再包一层 data。
  // 一键可研的成功结构为 { code: 200, data: "项目ID", msg: "" }，data 本身就是 ID。
  const body = response?.data && typeof response.data === 'object' ? response.data : null
  const nestedBody = body?.data && typeof body.data === 'object' ? body.data : null
  const candidates = [
    typeof response?.data === 'string' || typeof response?.data === 'number' ? response.data : null,
    typeof body?.data === 'string' || typeof body?.data === 'number' ? body.data : null,
    typeof nestedBody?.data === 'string' || typeof nestedBody?.data === 'number' ? nestedBody.data : null,
    body?.id,
    body?.projectId,
    body?.projectProposalReqDTO?.id,
    body?.editProjectWindReqDTO?.id,
    nestedBody?.id,
    nestedBody?.projectId,
    response?.result?.id,
    response?.id,
  ]
  const id = candidates.find((value) => value !== '' && value !== null && value !== undefined && /^\d+$/.test(String(value)))
  return id === undefined ? null : String(id)
}

async function submitStep(isDraft) {
  submitError.value = ''
  if (anyUploadProcessing.value) { submitError.value = '文件仍在解析或上传中，请稍候再提交'; return }
  if (form.fieldAreaSource === 'custom' && fieldInputMode.value === 'manual') await syncManualFieldPoints()
  if (!isDistributedMode.value && form.boosterLocationSource === 'custom' && boosterInputMode.value === 'manual') await syncManualBoosterPoints()

  if (isProposalMode.value) {
    if (!validateForm()) { submitError.value = '请先完善页面中标红的必填项'; return }
    if (!(await validateProposalMesoscale())) { submitError.value = errors.mesoscale; return }
  } else if (!isDraft && !validateForm()) {
    submitError.value = '请先完善页面中标红的必填项，再进入下一步'
    return
  } else if (isDraft) {
    clearErrors()
  }

  submitting.value = true
  submitMode.value = isDraft ? 'draft' : 'next'
  submitError.value = ''
  const payload = isProposalMode.value ? buildProposalPayload(isDraft) : buildPayload(isDraft)
  console.log(payload,"ddddddddddddddddddddddddddddddddddddddddddddddddddddddddd")

  try {
    const response = isProposalMode.value
      ? (proposalProjectId.value ? await updateProposalStepOne(payload) : await saveProposalStepOne(payload))
      : await newApi.saveUpdateProject(payload)
    if (response?.code !== undefined && response.code !== 200) { throw new Error(response.msg || '项目保存失败') }
    const savedProjectId = extractSavedProjectId(response)
    if (isProposalMode.value && savedProjectId) {
      proposalProjectId.value = savedProjectId
      sessionStorage.setItem('proposalProjectID', savedProjectId)
    }
    if (isProposalMode.value) {
      sessionStorage.setItem('proposalUniqueIdentification', payload.projectProposalReqDTO.uniqueIdentification)
      sessionStorage.setItem('proposalObsPath', payload.projectProposalReqDTO.obsPath)
    }

    let reportRelationResponse = null
    if (!isDraft && selectedProjectId.value && selectedReportId.value) {
      if (!savedProjectId) throw new Error('未获取到保存后的项目ID')
      reportRelationResponse = await createZNPSReport({ aiProjectId: String(selectedProjectId.value), originalProjectId: String(selectedReportInfo.value.reportProjectId), reviewProjectId: String(savedProjectId) })
      if (reportRelationResponse?.code !== undefined && reportRelationResponse.code !== 200) throw new Error(reportRelationResponse.msg || '生成智能评审报告失败')
    }

    const result = {
      form: { ...form, fanTypeRows: fanTypeRows.map((row) => ({ ...row })) },
      request: payload,
      response,
      reportRelationResponse,
      savedProjectId,
      selectedReport: selectedReportInfo.value || null,
      project: isProposalMode.value
        ? (savedProjectId
          ? { ...(props.project || {}), id: savedProjectId, proposalProjectId: savedProjectId, proposalUniqueIdentification: payload.projectProposalReqDTO.uniqueIdentification, aiProjectId: props.project?.aiProjectId ?? props.project?.id, sxProjectId: props.project?.sxProjectId ?? props.project?.id }
          : { ...(props.project || {}), proposalUniqueIdentification: payload.projectProposalReqDTO.uniqueIdentification })
        : (savedProjectId ? { ...(props.project || {}), id: savedProjectId } : props.project),
    }
    if (isDraft) emit('save-draft', result)
    else emit('next', result)
  } catch (error) {
    console.error('保存失败:', error)
    submitError.value = error?.message || '保存失败，请稍后重试'
  } finally { submitting.value = false; submitMode.value = '' }
}

onMounted(() => {
  loadFanDeviceSettings()
  if (form.fanTypeMode === 'prefer') {
    const selectedSources = [...new Set(fanTypeRows.map(row => String(row.source)))]
    selectedSources.forEach(source => { void searchFanDevices(source, '') })
  }
  if (isProposalMode.value) {
    ensureProposalObsPath()
    loadProposalCompanyProfile()
    loadProposalPayTypes()
    const source = props.project?.rawProject || props.project || {}
    const savedMesoscaleFile = parseMesoscaleValue(source.mesoscaleFilePath)
    const savedMesoscalePoint = parseMesoscaleValue(source.mesoscalePoint)
    const savedHeightSpeed = parseMesoscaleValue(source.eachHeightSpeed)
    if (savedMesoscaleFile) mesoscaleFiles.value = Array.isArray(savedMesoscaleFile) ? savedMesoscaleFile : [savedMesoscaleFile]
    if (savedMesoscalePoint) mesoscalePoints.value = Array.isArray(savedMesoscalePoint) ? savedMesoscalePoint : [savedMesoscalePoint]
    nextTick(() => {
      if (mesoscaleFiles.value.length) mesoscalePointRef.value?.recordData?.(mesoscaleFiles.value)
      if (mesoscalePoints.value.length) mesoscalePointRef.value?.recordPointList?.(mesoscalePoints.value)
      if (savedHeightSpeed) mesoscalePointRef.value?.setData?.(savedHeightSpeed)
    })
  }
  if (props.project?.id) {
    hasSelectedProject.value = true
    form.projectName = props.project.projectName || ''
    form.currentProjectCapacity = props.project.currentProjectCapacity || ''
    emit('project-selected', props.project)
    setTimeout(() => syncMapDataToParent(), 0)
  } else {
    fetchProjects()
  }
})
</script>

<style scoped>
.step-one {
  --wizard-primary: #2878d0;
  --wizard-primary-soft: #edf5ff;
  --wizard-border: #e5eaf1;
  --wizard-text: #263445;
  --wizard-muted: #8793a3;
  padding: 4px 2px 24px;
  color: var(--wizard-text);
  font-size: 14px;
}
.project-selector-area,
.original-form-area { width: 100%; }
.project-selector-area {
  padding: 22px 24px;
  border: 1px solid var(--wizard-border);
  border-radius: 10px;
  background: #fff;
  box-shadow: 0 3px 14px rgba(31, 55, 86, .045);
}
.project-selector-area :deep(.el-form-item) { margin-bottom: 20px; }
.project-selector-area :deep(.el-form-item__label) {
  color: #465467;
  font-size: 13px;
  font-weight: 500;
}
.project-selector-area :deep(.el-input__wrapper) {
  min-height: 38px;
  border-radius: 6px;
  box-shadow: 0 0 0 1px #dce3ec inset;
}
.action-btns { display: flex; justify-content: flex-end; margin-top: 8px; }
.action-btns :deep(.el-button) { min-width: 104px; height: 36px; border-radius: 6px; }
.selected-header {
  display: flex; justify-content: space-between; align-items: center;
  gap: 12px; padding: 12px 16px; margin-bottom: 22px;
  border: 1px solid #dceafa; border-left: 3px solid var(--wizard-primary);
  border-radius: 7px; background: #f6faff;
}
.selected-header .label { color: #69788b; font-size: 13px; }
.selected-header .value { color: #246fbd; font-size: 14px; font-weight: 600; }
.form-item { margin-bottom: 22px; }
.form-item.sub-item { margin-top: -8px; padding: 14px 16px; border-radius: 7px; background: #f8fafc; }
.form-label {
  display: block; margin-bottom: 9px; color: #344256;
  font-size: 13px; font-weight: 600; line-height: 20px;
}
.form-label.required::before { content: '*'; margin-right: 4px; color: #e45d5d; }
.sub-label { margin-top: 14px; }
.text-input, .select-input {
  box-sizing: border-box; height: 36px; border: 1px solid #d8e0e9;
  border-radius: 6px; outline: none; background: #fff;
  color: #344256; font-size: 13px; transition: border-color .18s, box-shadow .18s;
}
.text-input { width: 100%; padding: 0 11px; }
.text-input::placeholder { color: #a8b2bf; }
.text-input:focus, .select-input:focus {
  border-color: #78aee8; box-shadow: 0 0 0 3px rgba(40,120,208,.09);
}
.input-with-suffix { position: relative; }
.input-with-suffix .suffix {
  position: absolute; top: 50%; right: 12px; color: #8290a1;
  font-size: 12px; transform: translateY(-50%);
}
.short-input { width: 280px; max-width: 100%; }
.short-input .text-input { padding-right: 100px; }
.storage-ratio-row { display: flex; align-items: center; flex-wrap: wrap; gap: 9px; color: #596779; font-size: 13px; }
.select-input { min-width: 108px; padding: 0 9px; }
.payment-select, .hub-height-select { width: 210px; max-width: 100%; }
.select-input:disabled { cursor: not-allowed; background: #f3f5f8; }
.reference-wrap, .upload-wrap, .auto-tip {
  margin-top: 11px; padding: 13px 14px; border: 1px solid #e8edf3;
  border-radius: 7px; background: #fafcff;
}
.reference-empty, .auto-tip { color: #8793a3; font-size: 12px; line-height: 1.7; }
.advanced-block { animation: show-advanced .18s ease-out; }
.fan-type-box {
  margin-top: 12px; padding: 13px 14px;
  border: 1px solid #e5ebf3; border-radius: 8px; background: #f9fbfe;
}
.fan-type-head, .fan-type-row {
  display: grid; grid-template-columns: minmax(112px, .78fr) minmax(180px, 2fr) 28px;
  align-items: center; gap: 10px;
}
.fan-type-head { padding: 0 2px 9px; color: #8491a1; font-size: 12px; font-weight: 500; }
.fan-type-row + .fan-type-row { margin-top: 9px; }
.source-select {
  box-sizing: border-box; width: 100%; height: 36px; padding: 0 9px;
  border: 1px solid #d8e0e9; border-radius: 6px; outline: none;
  color: #344256; background: #fff; font-size: 13px;
}
.source-select:focus { border-color: #78aee8; box-shadow: 0 0 0 3px rgba(40,120,208,.08); }
/* el-select 的外层只负责布局，输入框外观由 Element Plus 内部 input 负责，避免双层边框 */
.fan-device-select { width: 100%; min-width: 0; }
.fan-device-select :deep(.el-select__wrapper) {
  min-height: 36px; padding: 0 11px; border-radius: 6px;
  box-shadow: 0 0 0 1px #d8e0e9 inset;
  background: #fff;
}
.fan-device-select :deep(.el-select__wrapper.is-focused) {
  box-shadow: 0 0 0 1px #78aee8 inset, 0 0 0 3px rgba(40,120,208,.08);
}
.fan-device-select :deep(.el-select__placeholder),
.fan-device-select :deep(.el-select__selected-item) { font-size: 13px; }
.icon-add, .row-remove {
  display: inline-flex; align-items: center; justify-content: center;
  width: 26px; height: 26px; border: 1px solid transparent;
  border-radius: 6px; cursor: pointer; color: var(--wizard-primary);
  background: transparent; font-size: 19px; line-height: 1;
}
.icon-add { border-color: #d7e7f8; background: #fff; }
.icon-add:hover { border-color: #9fc5ed; background: #edf5ff; }
.icon-add:disabled { cursor: not-allowed; opacity: .4; }
.row-remove { color: #a0aaba; font-size: 18px; }
.row-remove:hover { color: #df6262; background: #fff1f1; }
.divider { height: 1px; margin: 24px 0; background: #edf0f4; }
.show-more-row { display: flex; justify-content: center; margin: 12px 0 22px; }
.show-more-btn {
  display: inline-flex; align-items: center; gap: 7px; padding: 7px 16px;
  border: 1px solid #d8e7f7; border-radius: 18px; cursor: pointer;
  color: #397fbe; background: #f7fbff; font-size: 12px; transition: all .18s;
}
.show-more-btn:hover { border-color: #9fc5ed; background: #edf5ff; }
.chevron { width: 12px; height: 12px; transition: transform .2s; }
.chevron.up { transform: rotate(180deg); }
.field-error, .submit-error { margin: 6px 0 0; color: #df5555; font-size: 12px; line-height: 1.6; }
.submit-error { padding: 9px 12px; border-radius: 6px; background: #fff5f5; text-align: center; }
.custom-location-wrap { display: flex; flex-direction: column; gap: 10px; }
.custom-upload-panel, .manual-coordinate-panel { width: 100%; }
.point-count-row, .booster-best-row {
  display: flex; align-items: center; gap: 8px; margin: 9px 0;
  color: #687789; font-size: 12px;
}
.point-count-btn {
  width: 30px; height: 28px; border: 1px solid #dce3eb;
  border-radius: 5px; color: #647386; background: #fff; cursor: pointer;
}
.point-count-btn.active { border-color: #8db9e7; color: #2878d0; background: #edf5ff; }
.custom-coordinate-row {
  display: grid; grid-template-columns: 24px minmax(0, 1fr) minmax(0, 1fr);
  gap: 9px; align-items: center; margin: 9px 0;
}
.booster-coordinate-row { grid-template-columns: 24px minmax(0, 1fr) minmax(0, 1fr) 100px; }
.coordinate-index { color: #8d99a8; font-size: 12px; text-align: center; }
.custom-coordinate-row .text-input { min-width: 0; }
.booster-best-row { margin-top: 12px; }
.form-tip { margin-top: 7px; color: #8995a4; font-size: 12px; line-height: 1.65; }
.form-tip a { color: #2878d0; text-decoration: none; }
.form-tip a:hover { text-decoration: underline; }
.company-profile { min-height: 88px; height: auto; padding: 9px 11px; resize: vertical; }
.compact-number-input { width: 116px; }
.compact-number-input .text-input { padding-right: 34px; }
.compact-number-plain { width: 116px; }
.mesoscale-upload-panel {
  margin-top: 11px; padding: 14px; border: 1px solid #e7edf4;
  border-radius: 7px; background: #fafcff;
}
.mesoscale-upload-panel :deep(.climate-tip) {
  width: auto; padding: 0; margin: 0 0 10px; color: #7c8796;
  font-size: 12px; line-height: 1.6;
}
.footer-actions {
  display: flex; justify-content: center; flex-wrap: wrap; gap: 12px;
  padding-top: 18px; margin-top: 22px; border-top: 1px solid #edf0f4;
}
.btn {
  min-width: 108px; height: 36px; padding: 0 20px; border: 1px solid #d8e0e9;
  border-radius: 6px; cursor: pointer; color: #566477; background: #fff;
  font-size: 13px; transition: all .18s;
}
.btn:hover { border-color: #a9bfd8; color: #2878d0; }
.btn.primary {
  min-width: 132px; border-color: #2878d0; color: #fff;
  background: #2878d0; box-shadow: 0 2px 6px rgba(40,120,208,.16);
}
.btn.primary:hover { border-color: #1e69bb; background: #1e69bb; }
.btn:disabled { cursor: not-allowed; opacity: .55; box-shadow: none; }
@media (max-width: 600px) {
  .project-selector-area { padding: 16px 12px; }
  .fan-type-head, .fan-type-row { grid-template-columns: minmax(88px, .8fr) minmax(0, 1.5fr) 24px; gap: 6px; }
  .booster-coordinate-row { grid-template-columns: 24px minmax(0, 1fr) minmax(0, 1fr); }
  .booster-coordinate-row .select-input { grid-column: 2 / 4; width: 100%; }
}
@keyframes show-advanced {
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
