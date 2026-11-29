import test from 'node:test'
import assert from 'node:assert/strict'
import { conservationFor, dangerFor, establishmentFor, esaLabel, prominence } from './build-species.js'

test('esaLabel reads U.S. federal codes, keeping similarity-of-appearance separate', () => {
  assert.equal(esaLabel('E'), 'Endangered')
  assert.equal(esaLabel('T'), 'Threatened')
  assert.equal(esaLabel('T (S/A)'), 'Threatened (similarity of appearance)')
  assert.equal(esaLabel('XN'), 'Experimental population')
  assert.equal(esaLabel(''), '')
})

test('conservationFor uses global IUCN, U.S. ESA and the state list; S/A is not "threatened"', () => {
  const statuses = [
    { authority: 'NatureServe', status: 'S4', place: { id: 21, name: 'Florida' } },
    { authority: 'IUCN Red List', status: 'LC', place: null },
    { authority: 'U.S. Fish & Wildlife Service', status: 'T (S/A)', place: { name: 'United States' } },
  ]
  const alligator = conservationFor(statuses, 21)
  assert.equal(alligator.iucn, 'LC')
  assert.equal(alligator.esa, 'Threatened (similarity of appearance)')
  assert.equal(alligator.state, null)
  assert.equal(alligator.threatened, false)

  const manatee = conservationFor([{ authority: 'IUCN Red List', status: 'VU', place: null }], 21)
  assert.equal(manatee.threatened, true)
  assert.equal(manatee.iucnLabel, 'Vulnerable')
})

test('establishmentFor prefers the state record and only infers "introduced" from the country', () => {
  assert.equal(establishmentFor({ establishment_means: { establishment_means: 'native', place: { id: 21 } } }, 21), 'native')
  assert.equal(establishmentFor({ listed_taxa: [{ place: { id: 21 }, establishment_means: 'introduced' }] }, 21), 'introduced')
  assert.equal(establishmentFor({ listed_taxa: [{ place: { name: 'United States' }, establishment_means: 'introduced' }] }, 21), 'introduced')
  assert.equal(establishmentFor({ listed_taxa: [{ place: { name: 'United States' }, establishment_means: 'native' }] }, 21), 'unknown')
})

test('dangerFor matches a rule anywhere in the classification', () => {
  const rules = [{ taxon: 'Viperidae', reason: 'Venomous snake.' }]
  assert.equal(dangerFor(['Crotalus adamanteus', 'Crotalus', 'Viperidae', 'Squamata'], rules), 'Venomous snake.')
  assert.equal(dangerFor(['Anolis sagrei', 'Anolis', 'Dactyloidae'], rules), '')
})

test('prominence ranks well-known, well-documented species higher', () => {
  const common = prominence({ stateObservations: 50000, articleBytes: 60000, globalObservations: 400000 })
  const obscure = prominence({ stateObservations: 12, articleBytes: 2000, globalObservations: 300 })
  assert.ok(common > obscure)
  assert.ok(common <= 1000 && obscure >= 0)
})

test('articleMatchesTaxon accepts renamed genera and exact English titles, not unrelated articles', async () => {
  const { articleMatchesTaxon } = await import('./build-species.js')
  const claims = (names, ids = []) => ({
    P225: names.map((value) => ({ rank: 'normal', mainsnak: { datavalue: { value } } })),
    P3151: ids.map((value) => ({ rank: 'normal', mainsnak: { datavalue: { value } } })),
  })
  const crane = { id: 1, name: 'Antigone canadensis', preferred_common_name: 'Sandhill Crane' }
  assert.equal(articleMatchesTaxon({ title: 'Sandhill crane' }, crane, claims(['Grus canadensis'])), true)
  const bass = { id: 2, name: 'Micropterus salmoides', preferred_common_name: 'Florida Bass' }
  assert.equal(articleMatchesTaxon({ title: 'Florida bass' }, bass, claims(['Micropterus floridanus'])), true)
  assert.equal(articleMatchesTaxon({ title: 'Largemouth bass' }, bass, claims(['Micropterus nigricans'])), false)
  assert.equal(articleMatchesTaxon({ title: 'X' }, { id: 3, name: 'A b' }, claims([], ['3'])), true)
  const pinfish = { id: 4, name: 'Lagodon rhomboides', preferred_common_name: 'Pinfish' }
  assert.equal(articleMatchesTaxon({ title: 'Lagodon', extract: 'The pinfish (Lagodon rhomboides) is a fish.' }, pinfish, claims(['Lagodon'])), true)
  assert.equal(articleMatchesTaxon({ title: 'Lagodon', extract: 'Lagodon is a genus.' }, pinfish, claims(['Lagodon'])), false)
})
