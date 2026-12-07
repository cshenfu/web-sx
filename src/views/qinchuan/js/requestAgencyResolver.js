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
  const config = REQUEST_CATEGORY_MAP[requestTypeKey]
  if (!config) return { name: '', matchedLevel: '', reason: 'unknown-type' }

  const { provinceCode, cityCode, districtCode } = getProjectDivisionCodes(project)
  if (!provinceCode && !cityCode && !districtCode) {
    return { name: '', matchedLevel: '', reason: 'missing-division-code' }
  }

  const records = await loadGovernmentAgencies()
  const levels = [
    { code: districtCode, level: 'district' },
    { code: cityCode, level: 'city' },
    { code: provinceCode, level: 'province' },
  ]

  for (const { code, level } of levels) {
    if (!code) continue
    const categories = level === 'city' && requestTypeKey === 'request-huanbao'
      ? ['municipalEcologyEnvironment', ...config.categories]
      : config.categories
    const matched = records.find((item) =>
      item.administrativeCode === code &&
      item.administrativeLevel === level &&
      categories.includes(item.categoryKey) &&
      String(item.agencyName || '').trim(),
    )
    if (matched) {
      return { name: matched.agencyName, matchedLevel: level, reason: '' }
    }
  }

  return { name: '', matchedLevel: '', reason: 'agency-not-found' }
}
