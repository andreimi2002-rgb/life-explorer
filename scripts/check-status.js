// Cross-checks the IUCN status of every species (from iNaturalist) against Wikidata (P141).
//   npm run check:status -- --state=fl
// Writes reports/status-check-<state>.json with the species where the two sources disagree.
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { parseArgs, ROOT, writeJson } from './lib/http.js'
import { claimValues, fetchWikidataClaims } from './lib/wiki.js'
import { getState } from './states.js'

const IUCN_ITEMS = {
  Q211005: 'LC', Q719675: 'NT', Q278113: 'VU', Q11394: 'EN', Q219127: 'CR',
  Q239509: 'EW', Q237350: 'EX', Q3245245: 'DD',
}

const args = parseArgs()
const state = getState(args.state || 'fl')
const summary = JSON.parse(await readFile(path.join(ROOT, 'public', 'data', 'states', state.id, 'species.json'), 'utf8'))
const records = []
for (const item of summary.species) {
  records.push(JSON.parse(await readFile(path.join(ROOT, 'public', 'data', 'species', `${item.slug}.json`), 'utf8')))
}
const qid = (record) => record.links?.wikidata?.split('/').pop()
const claims = await fetchWikidataClaims(records.map(qid))

const disagreements = []
let compared = 0
for (const record of records) {
  const values = claimValues(claims.get(qid(record)), 'P141').map((value) => IUCN_ITEMS[value?.id]).filter(Boolean)
  const ours = record.conservation.iucn
  if (!values.length || !ours) continue
  compared += 1
  const other = values.includes(ours) ? '' : values.join('/')
  if (other) {
    disagreements.push({ name: record.name, slug: record.slug, inaturalist: ours, wikidata: other, threatened: record.conservation.threatened })
  }
  // Recorded on the species page as "sources disagree", so neither value is presented as certain.
  if ((record.conservation.iucnOther || '') !== other) {
    if (other) record.conservation.iucnOther = other
    else delete record.conservation.iucnOther
    await writeJson(`public/data/species/${record.slug}.json`, record)
  }
}
disagreements.sort((a, b) => Number(b.threatened) - Number(a.threatened))
await writeJson(`reports/status-check-${state.id}.json`, { generatedAt: new Date().toISOString().slice(0, 10), compared, disagreements })
console.log(`Compared ${compared} species; ${disagreements.length} disagree.`)
for (const item of disagreements.slice(0, 25)) console.log(`  ${item.name}: iNaturalist ${item.inaturalist} vs Wikidata ${item.wikidata}`)
