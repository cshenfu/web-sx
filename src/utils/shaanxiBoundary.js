// 陕西省 / 市 / 县三级行政区划边界数据
// 行政区划使用独立 GeoJSON，不复用避让区域图层或避让区域接口。
// 省界、县界来自 public/geojson；市界使用项目内置的地市级 GeoJSON。

import shaanxiCities from '@/assets/geojson/shanxi.json'

let provincePromise = null
let citiesPromise = null
let countiesPromise = null

async function fetchPublicGeoJSON(path, label) {
  // 项目当前 Vite base 为 './'，但地图路由可能处于多级路径下，
  // public 文件统一从站点根路径读取，避免相对当前路由拼出错误地址。
  const url = `/geojson/${path}`
  const resp = await fetch(url)
  if (!resp.ok) {
    throw new Error(`[${label}] 行政区划文件加载失败：HTTP ${resp.status}（${url}）`)
  }

  const data = await resp.json()
  if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features) || !data.features.length) {
    throw new Error(`[${label}] 行政区划 GeoJSON 为空或格式异常`)
  }

  console.info(`[shaanxi-boundary] ${label} 加载完成：`, {
    featureCount: data.features.length,
    geometryTypes: [...new Set(data.features.map(feature => feature?.geometry?.type).filter(Boolean))],
  })
  return data
}

/** 陕西省级边界：public/geojson/610000.json，1 个省级面。 */
export function loadShaanxiProvince() {
  if (!provincePromise) {
    provincePromise = fetchPublicGeoJSON('610000.json', 'province')
      .catch(error => {
        provincePromise = null
        throw error
      })
  }
  return provincePromise
}

/** 陕西全部地市边界：src/assets/geojson/shanxi.json，10 个市级面。 */
export function loadShaanxiCities() {
  if (!citiesPromise) {
    citiesPromise = Promise.resolve().then(() => {
      if (shaanxiCities?.type !== 'FeatureCollection' || !Array.isArray(shaanxiCities.features) || !shaanxiCities.features.length) {
        throw new Error('[cities] 陕西地市 GeoJSON 为空或格式异常')
      }
      return shaanxiCities
    }).catch(error => {
      citiesPromise = null
      throw error
    })
  }
  return citiesPromise
}

/** 陕西全部县/区边界：public/geojson/shanxi.geojson，107 个区县面，包含 name/adcode/parent。 */
export function loadShaanxiCounties() {
  if (!countiesPromise) {
    countiesPromise = fetchPublicGeoJSON('shanxi.geojson', 'counties')
      .then(data => {
        const districtFeatures = data.features.filter(feature =>
          feature?.properties?.level === 'district' && feature?.geometry
        )
        if (!districtFeatures.length) {
          throw new Error('[counties] 陕西区县 GeoJSON 中没有有效的 district 面要素')
        }
        return {
          ...data,
          features: districtFeatures,
        }
      })
      .catch(error => {
        countiesPromise = null
        throw error
      })
  }
  return countiesPromise
}

/** 按地市行政区划编码获取单个市界。 */
export function loadCityByCode(code) {
  return loadShaanxiCities().then(data => {
    const feature = data.features.find(item =>
      String(item?.properties?.adcode ?? item?.properties?.code ?? '') === String(code)
    )
    if (!feature) throw new Error(`未找到陕西行政区划编码为 ${code} 的地市边界`)
    return {
      type: 'FeatureCollection',
      features: [feature],
    }
  })
}
