import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeText, searchItems } from './search.js'

const items = [
  { kind: 'park', name: 'Everglades National Park', slug: 'everglades-national-park', detail: 'National Park · Florida' },
  { kind: 'park', name: 'Big Cypress National Preserve', slug: 'big-cypress', detail: 'National Preserve · Florida' },
  { kind: 'park', name: 'Myakka River State Park', slug: 'myakka', detail: 'State Park · Florida' },
  { kind: 'park', name: 'Everglades Headwaters National Wildlife Refuge', slug: 'headwaters', detail: 'National Wildlife Refuge · Florida' },
]

test('normalizeText removes accents and punctuation', () => {
  assert.equal(normalizeText("O'Leno  State-Park É"), 'o leno state park e')
})

test('searchItems ranks the best name match first and needs every word', () => {
  assert.deepEqual(searchItems(items, 'everglades').map((item) => item.slug), ['everglades-national-park', 'headwaters'])
  assert.deepEqual(searchItems(items, 'myak').map((item) => item.slug), ['myakka'])
  assert.deepEqual(searchItems(items, 'everglades refuge').map((item) => item.slug), ['headwaters'])
  assert.deepEqual(searchItems(items, 'zebra'), [])
  assert.deepEqual(searchItems(items, 'e'), [])
})
