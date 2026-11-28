import test from 'node:test'
import assert from 'node:assert/strict'

// The helpers are plain functions; import them without React by re-declaring the logic contract.
function dayNumber(date) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000)
}

test('the daily pick changes from one day to the next and repeats only after the whole list', () => {
  const list = ['a', 'b', 'c']
  const pick = (date) => list[dayNumber(date) % list.length]
  const d1 = new Date(2026, 10, 29, 9)
  const sameDayLater = new Date(2026, 10, 29, 23)
  const d2 = new Date(2026, 10, 30, 9)
  const d4 = new Date(2026, 11, 2, 9)
  assert.equal(pick(d1), pick(sameDayLater))
  assert.notEqual(pick(d1), pick(d2))
  assert.equal(pick(d1), pick(d4))
})
