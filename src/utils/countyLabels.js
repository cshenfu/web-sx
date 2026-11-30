import { pointOnFeature } from '@turf/turf'

/**
 * 将县级面要素转换为地图文字标注点。
 * 优先使用接口规范字段 county_name/name，并兼容 properties 字符串中
 * 的“县级”“地名”等历史字段。
 */
function readCountyProperties(properties = {}) {
  if (typeof properties !== 'string') return properties || {}
  try {
    const parsed = JSON.parse(properties)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function resolveCountyName(feature) {
  const props = feature?.properties || {}
  const nested = readCountyProperties(props.properties)
  const candidates = [
    props.county_name,
    props.name,
    props.countyName,
    props['县级'],
    props['地名'],
    nested.county_name,
    nested.name,
    nested['县级'],
    nested['地名'],
  ]
  const value = candidates.find((item) => typeof item === 'string' && item.trim())
  return value ? value.trim() : ''
}

export function buildCountyLabelGeoJSON(counties) {
  const features = []

  for (const feature of counties?.features || []) {
    const name = resolveCountyName(feature)
    if (!name || !feature?.geometry) continue

    try {
      const point = pointOnFeature(feature)
      features.push({
        type: 'Feature',
        id: feature.id ?? feature.properties?.code ?? name,
        geometry: point.geometry,
        properties: {
          county_label: name,
          county_code: feature.properties?.county_code
            || feature.properties?.code
            || readCountyProperties(feature.properties?.properties).county_code
            || readCountyProperties(feature.properties?.properties).code
            || '',
          city_name: feature.properties?.city_name
            || readCountyProperties(feature.properties?.properties).city_name
            || readCountyProperties(feature.properties?.properties)['地级']
            || '',
        },
      })
    } catch (error) {
      console.warn('[county-label] 县名标注点生成失败:', name, error)
    }
  }

  return {
    type: 'FeatureCollection',
    features,
  }
}
