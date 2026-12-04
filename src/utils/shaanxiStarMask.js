const WORLD_OUTER_RAW = [
  [-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85],
]

function ensureClosed(ring) {
  if (!Array.isArray(ring) || ring.length < 3) return ring || []
  const first = ring[0]
  const last = ring[ring.length - 1]
  return first[0] === last[0] && first[1] === last[1]
    ? ring
    : [...ring, [first[0], first[1]]]
}

function signedArea(ring) {
  let area = 0
  for (let i = 0; i < ring.length - 1; i += 1) {
    area += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1]
  }
  return area / 2
}

function orientRing(ring, counterClockwise) {
  const closed = ensureClosed(ring)
  const isCounterClockwise = signedArea(closed) >= 0
  return isCounterClockwise === counterClockwise ? closed : closed.slice().reverse()
}

/** 构建世界范围外遮罩，并将陕西省界作为透明内环。 */
export function buildShaanxiOutsideMask(boundary) {
  const holes = []
  for (const feature of boundary?.features || []) {
    const geometry = feature?.geometry
    if (!geometry) continue
    const polygons = geometry.type === 'Polygon'
      ? [geometry.coordinates]
      : geometry.type === 'MultiPolygon'
        ? geometry.coordinates
        : []
    for (const polygon of polygons) {
      if (polygon?.[0]?.length >= 4) {
        holes.push(orientRing(polygon[0], false))
      }
    }
  }

  if (!holes.length) {
    return { type: 'FeatureCollection', features: [] }
  }

  return {
    type: 'FeatureCollection',
    features: [{
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'Polygon',
        coordinates: [orientRing(WORLD_OUTER_RAW, true), ...holes],
      },
    }],
  }
}

/** 创建与 MapGL / SiteMapPage 一致的黑色星空纹理。 */
export function ensureShaanxiStarPattern(map, imageId = 'shaanxi-starfield-mask') {
  if (!map || map.hasImage(imageId)) return
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) throw new Error('无法创建星空遮罩纹理')

  context.fillStyle = '#030817'
  context.fillRect(0, 0, size, size)

  let seed = 0x51a7
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }

  for (let i = 0; i < 180; i += 1) {
    const x = random() * size
    const y = random() * size
    const radius = random() < 0.9 ? 0.5 + random() * 0.7 : 1.2 + random() * 1.1
    const alpha = 0.35 + random() * 0.65
    const blueStar = random() < 0.22
    context.beginPath()
    context.arc(x, y, radius, 0, Math.PI * 2)
    context.fillStyle = blueStar
      ? `rgba(150, 210, 255, ${alpha})`
      : `rgba(245, 249, 255, ${alpha})`
    if (radius > 1.7) {
      context.shadowBlur = 5
      context.shadowColor = 'rgba(120, 190, 255, 0.8)'
    }
    context.fill()
    context.shadowBlur = 0
  }

  map.addImage(imageId, context.getImageData(0, 0, size, size), { pixelRatio: 1 })
}

/** 在陕西省外绘制星空遮罩；陕西省内保持透明。 */
export function addShaanxiStarMask(
  map,
  boundary,
  {
    layerId = 'shaanxi-mask',
    sourceId = layerId,
    patternId = 'shaanxi-starfield-mask',
    opacity = 1,
  } = {},
) {
  if (!map || !boundary) return false
  const geojson = buildShaanxiOutsideMask(boundary)
  if (!geojson.features.length) return false

  ensureShaanxiStarPattern(map, patternId)
  if (map.getSource(sourceId)) {
    map.getSource(sourceId).setData(geojson)
  } else {
    map.addSource(sourceId, { type: 'geojson', data: geojson })
  }

  if (map.getLayer(layerId)) {
    map.setPaintProperty(layerId, 'fill-pattern', patternId)
    map.setPaintProperty(layerId, 'fill-opacity', opacity)
  } else {
    map.addLayer({
      id: layerId,
      type: 'fill',
      source: sourceId,
      paint: {
        'fill-pattern': patternId,
        'fill-opacity': opacity,
      },
    })
  }
  raiseShaanxiStarMask(map, layerId)
  return true
}

export function raiseShaanxiStarMask(map, layerId = 'shaanxi-mask') {
  if (!map?.getLayer?.(layerId)) return
  const layers = map.getStyle()?.layers || []
  if (layers[layers.length - 1]?.id !== layerId) map.moveLayer(layerId)
}
