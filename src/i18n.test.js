import test from 'node:test'
import assert from 'node:assert/strict'
import { t } from './i18n.js'

test('t fills named placeholders and keeps unknown ones', () => {
  assert.equal(t('home.cta.state', { state: 'Florida' }), 'Explore Florida')
  assert.equal(t('home.cta.state'), 'Explore {state}')
})

test('t returns the key for missing text instead of failing', () => {
  assert.equal(t('does.not.exist'), 'does.not.exist')
})
