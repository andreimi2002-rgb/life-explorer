import test from 'node:test'
import assert from 'node:assert/strict'
import { bbox, distanceKm, labelPoint, mergeGeometries, pointInGeometry } from './geo.js'

const square = { type: 'Polygon', coordinates: [[[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]]] }
const withHole = {
  type: 'Polygon',
  coordinates: [
    [[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]],
    [[1, 1], [3, 1], [3, 3], [1, 3], [1, 1]],
  ],
}

test('pointInGeometry respects holes', () => {
  assert.equal(pointInGeometry([0.5, 0.5], withHole), true)
  assert.equal(pointInGeometry([2, 2], withHole), false)
  assert.equal(pointInGeometry([5, 5], square), false)
})

test('labelPoint is inside the largest polygon, even when concave', () => {
  assert.deepEqual(labelPoint(square), [2, 2])
  const ring = { type: 'Polygon', coordinates: withHole.coordinates }
  assert.equal(pointInGeometry(labelPoint(ring), ring), true)
})

test('mergeGeometries and bbox combine parts', () => {
  const other = { type: 'Polygon', coordinates: [[[10, 10], [11, 10], [11, 11], [10, 10]]] }
  const merged = mergeGeometries([square, other])
  assert.equal(merged.type, 'MultiPolygon')
  assert.deepEqual(bbox(merged), [0, 0, 11, 11])
})

test('distanceKm is about 111 km per degree of latitude', () => {
  assert.ok(Math.abs(distanceKm([-81, 27], [-81, 28]) - 111.2) < 0.5)
})

test('toQueryWkt simplifies, orients counter-clockwise and stays short', async () => {
  const { toQueryWkt, simplifyRing } = await import('./geo.js')
  const clockwise = [[0, 0], [0, 1], [0.5, 1.0001], [1, 1], [1, 0], [0, 0]]
  assert.equal(simplifyRing(clockwise, 0.001).length, 5)
  const wkt = toQueryWkt({ type: 'Polygon', coordinates: [clockwise] })
  assert.match(wkt, /^POLYGON\(\(0\.0000 0\.0000,1\.0000 0\.0000,/)
  const many = Array.from({ length: 4000 }, (_, i) => [Math.cos(i / 637) + Math.random() * 1e-3, Math.sin(i / 637)])
  many.push(many[0])
  assert.ok(toQueryWkt({ type: 'Polygon', coordinates: [many] }, { maxLength: 3000 }).length <= 3000)
})

test('toQueryPolygons never returns a self-intersecting ring', async () => {
  const { toQueryPolygons, ringSelfIntersects } = await import('./geo.js')
  const bowtie = [[0, 0], [2, 2], [2, 0], [0, 2], [0, 0]]
  assert.equal(ringSelfIntersects(bowtie), true)
  const [wkt] = toQueryPolygons({ type: 'Polygon', coordinates: [bowtie] })
  const ring = wkt.slice(9, -2).split(',').map((pair) => pair.split(' ').map(Number))
  assert.equal(ringSelfIntersects(ring), false)
})
