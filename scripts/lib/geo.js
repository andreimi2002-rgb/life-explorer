// Small geometry helpers for GeoJSON Polygon / MultiPolygon in lon/lat.

export function polygonsOf(geometry) {
  if (!geometry) return []
  if (geometry.type === 'Polygon') return [geometry.coordinates]
  if (geometry.type === 'MultiPolygon') return geometry.coordinates
  return []
}

export function mergeGeometries(geometries) {
  const coordinates = geometries.flatMap(polygonsOf)
  return coordinates.length ? { type: 'MultiPolygon', coordinates } : null
}

export function bbox(geometry) {
  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity
  for (const polygon of polygonsOf(geometry)) {
    for (const [x, y] of polygon[0] || []) {
      if (x < minX) minX = x
      if (y < minY) minY = y
      if (x > maxX) maxX = x
      if (y > maxY) maxY = y
    }
  }
  return Number.isFinite(minX) ? [minX, minY, maxX, maxY] : null
}

// Signed planar area and centroid of one ring (good enough at park scale).
function ringStats(ring) {
  let area = 0; let cx = 0; let cy = 0
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[j]
    const [x2, y2] = ring[i]
    const cross = x1 * y2 - x2 * y1
    area += cross
    cx += (x1 + x2) * cross
    cy += (y1 + y2) * cross
  }
  area /= 2
  return area ? { area, cx: cx / (6 * area), cy: cy / (6 * area) } : { area: 0, cx: 0, cy: 0 }
}

/** A point guaranteed to be inside the largest polygon (its centroid, if inside). */
export function labelPoint(geometry) {
  let best = null
  for (const polygon of polygonsOf(geometry)) {
    const stats = ringStats(polygon[0] || [])
    if (!best || Math.abs(stats.area) > Math.abs(best.stats.area)) best = { polygon, stats }
  }
  if (!best) return null
  const centroid = [best.stats.cx, best.stats.cy]
  if (pointInPolygon(centroid, best.polygon)) return round(centroid)
  // Concave shape: fall back to the middle of the outer ring's vertices nearest the centroid.
  const ring = best.polygon[0]
  let nearest = ring[0]
  let distance = Infinity
  for (const point of ring) {
    const d = (point[0] - centroid[0]) ** 2 + (point[1] - centroid[1]) ** 2
    if (d < distance) { distance = d; nearest = point }
  }
  return round(nearest)
}

function round([x, y]) {
  return [Math.round(x * 1e5) / 1e5, Math.round(y * 1e5) / 1e5]
}

function pointInRing([x, y], ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

export function pointInPolygon(point, polygon) {
  if (!polygon.length || !pointInRing(point, polygon[0])) return false
  return !polygon.slice(1).some((hole) => pointInRing(point, hole))
}

export function pointInGeometry(point, geometry) {
  return polygonsOf(geometry).some((polygon) => pointInPolygon(point, polygon))
}

export function bboxContains(box, [x, y]) {
  return box && x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3]
}

/** Every vertex of the geometry (outer rings only), thinned to at most `max` points. */
export function samplePoints(geometry, max = 400) {
  const points = polygonsOf(geometry).flatMap((polygon) => polygon[0] || [])
  if (points.length <= max) return points
  const step = points.length / max
  return Array.from({ length: max }, (_, i) => points[Math.floor(i * step)])
}

/** Great-circle distance in km. */
export function distanceKm([lon1, lat1], [lon2, lat2]) {
  const rad = Math.PI / 180
  const dLat = (lat2 - lat1) * rad
  const dLon = (lon2 - lon1) * rad
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(a))
}
