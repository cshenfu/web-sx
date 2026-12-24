// 陕西省 / 市 / 县三级行政区划边界数据
// 行政区划与避让区域数据分离：本文件统一从 GIS WFS 服务获取行政区划，
// 不再复用避让区域页面的 shanxi.json，避免其只有地市级边界、缺少县级边界及县名的问题。

const WFS_BASE =
  'https://gis.wh-ge.com/sx-map-service/prod/ows' +
  '?service=WFS&version=1.1.0&request=GetFeature' +
  '&typeName=prod:base_boundary&outputFormat=application/json'

// 模块级缓存：同一会话内每个行政级别只请求一次
let provincePromise = null
let citiesPromise = null
let countiesPromise = null

function buildUrl(cql) {
  return `${WFS_BASE}&CQL_FILTER=${encodeURIComponent(cql)}`
}

/**
 * WFS 返回 GeoJSON 时统一解析并校验。
 * 使用 text + JSON.parse，便于在服务端返回 XML/异常文本时输出真实响应，
 * 避免直接 resp.json() 只得到不明确的解析异常。
 */
async function fetchGeoJSON(url, label) {
  const resp = await fetch(url)
  const body = await resp.text()

  if (!resp.ok) {
    throw new Error(`[${label}] WFS HTTP ${resp.status}: ${body.slice(0, 500)}`)
  }

  let geojson
  try {
    geojson = JSON.parse(body)
  } catch {
    throw new Error(
      `[${label}] WFS 未返回 GeoJSON（Content-Type: ${resp.headers.get('content-type') || 'unknown'}），响应内容：${body.slice(0, 1000)}`
    )
  }

  if (geojson?.type !== 'FeatureCollection' || !Array.isArray(geojson.features) || !geojson.features.length) {
    throw new Error(`[${label}] WFS 返回空数据或格式异常`)
  }

  console.info(`[shaanxi-boundary] ${label} 行政区划加载完成：`, {
    featureCount: geojson.features.length,
    geometryTypes: [...new Set(geojson.features.map(feature => feature?.geometry?.type).filter(Boolean))],
  })

  return geojson
}

/** 陕西省级边界（code=610000，1 个 Feature） */
export function loadShaanxiProvince() {
  if (!provincePromise) {
    provincePromise = fetchGeoJSON(buildUrl("code='610000'"), 'province')
      .catch(error => {
        provincePromise = null
        throw error
      })
  }
  return provincePromise
}

/** 陕西全部地市边界（level=city，通常为 10 个 Feature） */
export function loadShaanxiCities() {
  if (!citiesPromise) {
    citiesPromise = fetchGeoJSON(buildUrl("level='city'"), 'cities')
      .catch(error => {
        citiesPromise = null
        throw error
      })
  }
  return citiesPromise
}

/** 陕西全部县级行政区边界（level=county），包含县/区名称及编码属性 */
export function loadShaanxiCounties() {
  if (!countiesPromise) {
    countiesPromise = fetchGeoJSON(buildUrl("level='county'"), 'counties')
      .catch(error => {
        countiesPromise = null
        throw error
      })
  }
  return countiesPromise
}

/** 按行政区划编码获取单个区域边界 */
export function loadCityByCode(code) {
  return fetchGeoJSON(buildUrl(`code='${String(code).replace(/'/g, "''")}'`), `region-${code}`)
}
