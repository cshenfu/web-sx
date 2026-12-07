const DATA_URL = '/templates/government-agencies.json'

let agencyDataPromise

const REQUEST_CATEGORY_MAP = {
  'request-yafukuang': { categories: ['naturalResources'] },
  'request-wenwu': { categories: ['cultureAndTourism'] },
  'request-shuibao': { categories: ['waterConservancy'] },
  'request-huanbao': { categories: ['countyEcologyEnvironment', 'municipalEcologyEnvironment'] },
  'request-anquan': { categories: ['emergencyManagement'] },
  'request-linye': { categories: ['forestry'] },
  'request-junshi': { categories: ['armedForces'] },
  'request-yongdi': { categories: ['naturalResources'] },
  'request-qianqi': { categories: ['countyGovernment'] },
  'request-tudi': { categories: ['naturalResources'] },
}

function normalizeCode(value) {
  const code = String(value ?? '').trim()
  return /^\d{6}$/.test(code) ? code : ''
}

function firstCode(...values) {
  for (const value of values) {
    const code = normalizeCode(value)
    if (code) return code
  }
  return ''
}

function getProjectDivisionCodes(project = {}) {
  // 列表转详情时会保留原始项目数据 rawProject；优先合并原始字段，
  // 避免详情对象未显式透传行政区划字段导致全部匹配失败。
  const raw = project.rawProject || project.raw || {}
  const source = { ...raw, ...project }
  const division = source.administrativeDivision || source.division || source.region || raw.administrativeDivision || raw.division || raw.region || {}
  const provinceCode = firstCode(
    source.provinceCode, source.province, source.provinceId,
    division.provinceCode, division.province, division.provinceId,
  )
  const cityCode = firstCode(
    source.cityCode, source.city, source.cityId,
    division.cityCode, division.city, division.cityId,
  )
  const districtCode = firstCode(
    source.districtCode, source.district, source.districtId,
    source.countyCode, source.county, division.districtCode, division.district,
    division.districtId, division.countyCode,
  )
  const resolvedCityCode = cityCode || (districtCode ? `${districtCode.slice(0, 4)}00` : '')
  const resolvedProvinceCode = provinceCode || (districtCode || resolvedCityCode ? `${(districtCode || resolvedCityCode).slice(0, 2)}0000` : '')
  return { provinceCode: resolvedProvinceCode, cityCode: resolvedCityCode, districtCode }
}

export async function loadGovernmentAgencies() {
  if (!agencyDataPromise) {
    agencyDataPromise = fetch(DATA_URL)
      .then((response) => {
        if (!response.ok) throw new Error(`政府机构数据加载失败（${response.status}）`)
        return response.json()
      })
      .then((data) => {
        if (!Array.isArray(data?.records)) throw new Error('政府机构 JSON 数据格式不正确')
        return data.records
      })
      .catch((error) => {
        agencyDataPromise = null
        throw error
      })
  }
  return agencyDataPromise
}

export async function resolveRequestAgency(project, requestTypeKey) {
  const logPrefix = '[请示单位匹配]'
  const config = REQUEST_CATEGORY_MAP[requestTypeKey]

  console.groupCollapsed(`${logPrefix} 开始：${requestTypeKey || '未知类型'}`)
  console.log('项目传入对象字段：', project ? Object.keys(project) : project)
  console.log('请示类型配置：', config || '未配置')

  if (!config) {
    console.warn('匹配终止：未找到该请示类型的类别映射', { requestTypeKey })
    console.groupEnd()
    return { name: '', matchedLevel: '', reason: 'unknown-type' }
  }

  const divisionCodes = getProjectDivisionCodes(project)
  const { provinceCode, cityCode, districtCode } = divisionCodes
  console.log('解析后的行政区划代码：', divisionCodes)

  if (!provinceCode && !cityCode && !districtCode) {
    console.warn('匹配终止：项目没有解析出有效的六位行政区划代码', {
      province: project?.province,
      city: project?.city,
      district: project?.district,
      provinceCode: project?.provinceCode,
      cityCode: project?.cityCode,
      districtCode: project?.districtCode,
      rawProject: project?.rawProject ? {
        province: project.rawProject.province,
        city: project.rawProject.city,
        district: project.rawProject.district,
        provinceCode: project.rawProject.provinceCode,
        cityCode: project.rawProject.cityCode,
        districtCode: project.rawProject.districtCode,
      } : undefined,
    })
    console.groupEnd()
    return { name: '', matchedLevel: '', reason: 'missing-division-code' }
  }

  let records
  try {
    records = await loadGovernmentAgencies()
  } catch (error) {
    console.error('政府机构数据加载失败：', error)
    console.groupEnd()
    throw error
  }

  console.log('机构数据概况：', {
    total: records.length,
    administrativeLevels: [...new Set(records.map(item => item.administrativeLevel))],
    categoryKeys: [...new Set(records.map(item => item.categoryKey))],
  })

  const levels = [
    { code: districtCode, level: 'district' },
    { code: cityCode, level: 'city' },
    { code: provinceCode, level: 'province' },
  ]

  for (const { code, level } of levels) {
    if (!code) {
      console.log(`跳过${level}级：没有可用编码`)
      continue
    }

    const categories = level === 'city' && requestTypeKey === 'request-huanbao'
      ? ['municipalEcologyEnvironment', ...config.categories]
      : config.categories

    const sameCode = records.filter(item => item.administrativeCode === code)
    const sameLevel = sameCode.filter(item => item.administrativeLevel === level)
    const sameCategory = sameLevel.filter(item => categories.includes(item.categoryKey))
    const matched = sameCategory.find(item => String(item.agencyName || '').trim())

    console.group(`检查${level}级：${code}`)
    console.log('允许匹配的类别：', categories)
    console.log('该编码记录数：', sameCode.length, sameCode)
    console.log('编码 + 层级匹配数：', sameLevel.length)
    console.log('编码 + 层级 + 类别匹配数：', sameCategory.length, sameCategory)
    if (matched) {
      console.info('匹配成功：', {
        name: matched.agencyName,
        administrativeCode: matched.administrativeCode,
        administrativeLevel: matched.administrativeLevel,
        categoryKey: matched.categoryKey,
        sequence: matched.sequence,
      })
      console.groupEnd()
      console.groupEnd()
      return { name: matched.agencyName, matchedLevel: level, reason: '' }
    }

    console.warn('该层级未命中，原因统计：', {
      codeRecordCount: sameCode.length,
      levelMismatchCount: sameCode.filter(item => item.administrativeLevel !== level).length,
      categoryMismatchCount: sameLevel.filter(item => !categories.includes(item.categoryKey)).length,
      emptyAgencyNameCount: sameCategory.filter(item => !String(item.agencyName || '').trim()).length,
    })
    console.groupEnd()
  }

  console.warn('所有行政层级均未匹配到请示单位', { requestTypeKey, divisionCodes, categories: config.categories })
  console.groupEnd()
  return { name: '', matchedLevel: '', reason: 'agency-not-found' }
}
