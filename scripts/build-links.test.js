import test from 'node:test'
import assert from 'node:assert/strict'
import { seasonality } from './build-links.js'

test('seasonality compares a species with its group, so busy months do not win by default', () => {
  const group = [200, 200, 200, 100, 100, 100, 100, 100, 100, 100, 200, 200]
  // A summer species: same counts as the group in winter would be "average"; here it peaks in June–July.
  const summer = [2, 2, 2, 5, 10, 20, 20, 10, 5, 2, 2, 2]
  const result = seasonality(summer, group)
  assert.deepEqual(result.best, [6, 7])
  assert.equal(Math.max(...result.index), 1)
})

test('seasonality gives no best months for year-round or barely observed species', () => {
  const flat = Array(12).fill(100)
  assert.deepEqual(seasonality(flat, flat).best, [])
  assert.equal(seasonality([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1], flat).index, null)
})
