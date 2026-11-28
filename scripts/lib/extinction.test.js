import assert from 'node:assert/strict'
import test from 'node:test'
import { classifyExtinction, loadExtinctionStatus } from './extinction.js'

const response = (body, status = 200) => ({
  ok: status < 200 || status >= 300 ? false : true,
  status,
  json: async () => body,
})

test('no evidence stays unknown, never living', () => {
  assert.equal(classifyExtinction({}).state, 'unknown')
})

test('GBIF extinct flag gives extinct with evidence', () => {
  const result = classifyExtinction({ gbifExtinct: true })
  assert.equal(result.state, 'extinct')
  assert.ok(result.evidence.length > 0)
})

test('living needs positive evidence', () => {
  assert.equal(classifyExtinction({ gbifExtinct: false }).state, 'living')
  assert.equal(classifyExtinction({ iucnStatuses: ['least concern'] }).state, 'living')
})

test('extinct and living evidence together is a conflict, shown as unknown', () => {
  const result = classifyExtinction({ gbifExtinct: true, iucnStatuses: ['least concern'] })
  assert.equal(result.state, 'unknown')
  assert.equal(result.conflict, true)
})

test('extinct in the wild is reported as such', () => {
  const result = classifyExtinction({ iucnStatuses: ['extinct in the wild'] })
  assert.equal(result.state, 'extinct')
  assert.equal(result.kind, 'wild')
})

test('loadExtinctionStatus keeps source failures visible and not as living', async () => {
  const fetchImpl = async (request) => {
    const url = new URL(request)
    if (url.hostname === 'api.gbif.org') return response({}, 503)
    return response({ results: [] })
  }
  const result = await loadExtinctionStatus(
    { key: 1, canonicalName: 'Foo bar', rank: 'SPECIES' },
    { fetchImpl },
  )
  assert.equal(result.state, 'unknown')
  assert.ok(result.errors.length >= 1)
})
