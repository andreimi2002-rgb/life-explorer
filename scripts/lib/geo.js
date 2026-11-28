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

function ringArea(ring) {
  let area = 0
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) area += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1]
  return area / 2
}

function perpendicularDistance([x, y], [x1, y1], [x2, y2]) {
  const dx = x2 - x1
  const dy = y2 - y1
  if (!dx && !dy) return Math.hypot(x - x1, y - y1)
  return Math.abs(dy * x - dx * y + x2 * y1 - y2 * x1) / Math.hypot(dx, dy)
}

/** Douglas–Peucker simplification of one closed ring (tolerance in degrees). */
export function simplifyRing(ring, tolerance) {
  if (ring.length <= 4) return ring
  const keep = new Uint8Array(ring.length)
  keep[0] = 1
  keep[ring.length - 1] = 1
  const stack = [[0, ring.length - 1]]
  while (stack.length) {
    const [first, last] = stack.pop()
    let index = -1
    let max = tolerance
    for (let i = first + 1; i < last; i += 1) {
      const d = perpendicularDistance(ring[i], ring[first], ring[last])
      if (d > max) { max = d; index = i }
    }
    if (index > 0) {
      keep[index] = 1
      stack.push([first, index], [index, last])
    }
  }
  const out = ring.filter((_, i) => keep[i])
  return out.length >= 4 ? out : ring
}

/**
 * WKT for occurrence queries: outer rings only, counter-clockwise, simplified until
 * the text fits `maxLength`; tiny parts (< 0.5% of the area) are dropped.
 */
export function toQueryWkt(geometry, { maxLength = 5000 } = {}) {
  const outers = polygonsOf(geometry).map((polygon) => polygon[0]).filter((ring) => ring?.length >= 4)
  const total = outers.reduce((sum, ring) => sum + Math.abs(ringArea(ring)), 0)
  const parts = outers.filter((ring) => Math.abs(ringArea(ring)) >= total * 0.005)
  for (let tolerance = 0.0005; tolerance < 1; tolerance *= 2) {
    const rings = parts
      .map((ring) => simplifyRing(ring, tolerance))
      .map((ring) => (ringArea(ring) < 0 ? [...ring].reverse() : ring))
      .map((ring) => `((${ring.map(([x, y]) => `${x.toFixed(4)} ${y.toFixed(4)}`).join(',')}))`)
    const wkt = rings.length === 1 ? `POLYGON${rings[0]}` : `MULTIPOLYGON(${rings.join(',')})`
    if (wkt.length <= maxLength) return wkt
  }
  const box = bbox(geometry)
  return `POLYGON((${box[0]} ${box[1]},${box[2]} ${box[1]},${box[2]} ${box[3]},${box[0]} ${box[3]},${box[0]} ${box[1]}))`
}

function segmentsCross(a, b, c, d) {
  const orient = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]))
  return orient(a, b, c) * orient(a, b, d) < 0 && orient(c, d, a) * orient(c, d, b) < 0
}

export function ringSelfIntersects(ring) {
  const n = ring.length - 1
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 2; j < n; j += 1) {
      if (i === 0 && j === n - 1) continue
      if (segmentsCross(ring[i], ring[i + 1], ring[j], ring[j + 1])) return true
    }
  }
  return false
}

export function convexHull(points) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lower = []
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower.at(-2), lower.at(-1), p) <= 0) lower.pop()
    lower.push(p)
  }
  const upper = []
  for (const p of sorted.reverse()) {
    while (upper.length >= 2 && cross(upper.at(-2), upper.at(-1), p) <= 0) upper.pop()
    upper.push(p)
  }
  const hull = [...lower.slice(0, -1), ...upper.slice(0, -1)]
  return [...hull, hull[0]] // counter-clockwise, closed
}

/**
 * Valid WKT polygons for occurrence queries (one per part, combined by the API with OR):
 * simplified, counter-clockwise, never self-intersecting (a part that still crosses itself
 * after simplification is replaced by its convex hull). Tiny parts are dropped.
 */
export function toQueryPolygons(geometry, { maxLength = 5000, hull = false } = {}) {
  const outers = polygonsOf(geometry).map((polygon) => polygon[0]).filter((ring) => ring?.length >= 4)
  const total = outers.reduce((sum, ring) => sum + Math.abs(ringArea(ring)), 0)
  const parts = outers
    .filter((ring) => Math.abs(ringArea(ring)) >= total * 0.005)
    .sort((a, b) => Math.abs(ringArea(b)) - Math.abs(ringArea(a)))
    .slice(0, 10)
  const text = (ring) => `POLYGON((${ring.map(([x, y]) => `${x.toFixed(4)} ${y.toFixed(4)}`).join(',')}))`
  for (let tolerance = 0.0005; tolerance < 1; tolerance *= 2) {
    const polygons = parts.map((ring) => {
      let simple = simplifyRing(ring, tolerance)
      if (ringArea(simple) < 0) simple = [...simple].reverse()
      if (hull || simple.length < 4 || ringSelfIntersects(simple)) simple = convexHull(ring.slice(0, -1))
      return text(simple)
    })
    if (polygons.join('').length <= maxLength) return polygons
  }
  return [text(convexHull(parts.flat()))]
}
