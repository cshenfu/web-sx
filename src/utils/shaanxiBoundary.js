// 陕西行政区划边界统一数据源
// 与避让区域页面保持一致，直接复用 src/assets/geojson/shanxi.json（地市级边界）。
// 该文件包含陕西各地市面要素，不再通过 WFS 重复请求省界、市界。
import shaanxiBoundary from '@/assets/geojson/shanxi.json'
import { feature as turfFeature, featureCollection as turfFeatureCollection, union as turfUnion } from '@turf/turf'

let provincePromise = null
let citiesPromise = null
let countiesPromise = null

/**
 * 避让区域使用的 shanxi.json 是地市级 FeatureCollection。
 * 将全部地市融合为一个省级面，供省界线和省外遮罩使用。
 */
export function loadShaanxiProvince() {
  if (!provincePromise) {
    provincePromise = Promise.resolve().then(() => {
      const cityFeatures = (shaanxiBoundary?.features || [])
        .filter(item => ['Polygon', 'MultiPolygon'].includes(item?.geometry?.type))
        .map(item => turfFeature(item.geometry, item.properties || {}))

      if (!cityFeatures.length) {
        throw new Error('陕西行政区划文件中没有有效的地市边界')
      }

      const provinceFeature = cityFeatures.length === 1
        ? cityFeatures[0]
        : turfUnion(turfFeatureCollection(cityFeatures))

      if (!provinceFeature?.geometry) {
        throw new Error('陕西地市边界合并省界失败')
      }

      provinceFeature.properties = {
        adcode: 610000,
        name: '陕西省',
        level: 'province',
      }

      return {
        type: 'FeatureCollection',
        features: [provinceFeature],
      }
    }).catch(error => {
      provincePromise = null
      throw error
    })
  }

  return provincePromise
}

/** 市界直接返回避让区域正在使用的同一份地市级 GeoJSON。 */
export function loadShaanxiCities() {
  if (!citiesPromise) {
    citiesPromise = Promise.resolve(shaanxiBoundary).then(data => {
      if (data?.type !== 'FeatureCollection' || !data.features?.length) {
        throw new Error('陕西地市边界数据为空或格式异常')
      }
      return data
    }).catch(error => {
      citiesPromise = null
      throw error
    })
  }
  return citiesPromise
}

const COUNTY_WFS_BASE =
  'https://gis.wh-ge.com/sx-map-service/prod/ows' +
  '?service=WFS&version=1.1.0&request=GetFeature' +
  '&typeName=prod:base_boundary&outputFormat=application/json'

function buildCountyUrl(cql) {
  return `${COUNTY_WFS_BASE}&CQL_FILTER=${encodeURIComponent(cql)}`
}

async function fetchCountyGeoJSON(url, label) {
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
      `[${label}] WFS 返回的不是 GeoJSON（Content-Type: ${resp.headers.get('content-type') || 'unknown'}），响应内容：${body.slice(0, 1000)}`
    )
  }

  if (geojson?.type !== 'FeatureCollection' || !geojson.features?.length) {
    throw new Error(`[${label}] WFS 返回空或格式异常`)
  }
  return geojson
}

/**
 * 注意：避让区域复用的 shanxi.json 只包含地市级边界，不包含县级面。
 * 县界暂时仍由原 WFS 图层提供，避免把市界错误地当成县界展示。
 */
export function loadShaanxiCounties() {
  if (!countiesPromise) {
    countiesPromise = fetchCountyGeoJSON(buildCountyUrl("level='county'"), 'counties')
      .catch(error => {
        countiesPromise = null
        throw error
      })
  }
  return countiesPromise
}

/** 按需：单个市界（比如只关心西安），复用本地地市数据。 */
export function loadCityByCode(code) {
  const feature = (shaanxiBoundary?.features || []).find(item =>
    String(item?.properties?.adcode ?? item?.properties?.code ?? '') === String(code)
  )
  if (!feature) return Promise.reject(new Error(`未找到陕西行政区划编码为 ${code} 的地市边界`))
  return Promise.resolve({
    type: 'FeatureCollection',
    features: [feature],
  })
}
