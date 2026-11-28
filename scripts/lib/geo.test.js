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
