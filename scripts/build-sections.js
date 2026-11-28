// Adds selected Wikipedia sections (Description, Habitat, Behaviour, Diet, Life cycle) to the
// best-known species of a state. One request per article, cached, so it is limited by default.
//   npm run data:sections -- --state=fl [--limit=400]
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { loadArticleSections } from './lib/articleSections.js'
import { getJson, parseArgs, ROOT, writeJson } from './lib/http.js'
import { WIKIMEDIA } from './lib/wiki.js'
import { getState } from './states.js'

const args = parseArgs()
const state = getState(args.state || 'fl')
const limit = Number(args.limit || 400)
const summary = JSON.parse(await readFile(path.join(ROOT, 'public', 'data', 'states', state.id, 'species.json'), 'utf8'))
const fetchImpl = async (url) => {
  const body = await getJson(url, { group: 'wikipedia-sections', ...WIKIMEDIA })
  return { ok: true, status: 200, json: async () => body }
}

let withSections = 0
for (const item of summary.species.slice(0, limit)) {
  const file = `public/data/species/${item.slug}.json`
  const record = JSON.parse(await readFile(path.join(ROOT, file), 'utf8'))
  if (!record.description?.url) continue
  try {
    record.sections = await loadArticleSections(record.description.url, 'SPECIES', { fetchImpl })
  } catch (error) {
    console.warn(`  ${record.name}: ${error.message}`)
    continue
  }
  if (record.sections.length) withSections += 1
  await writeJson(file, record)
  process.stdout.write('.')
}
process.stdout.write('\n')
console.log(`Sections added for ${withSections} of ${Math.min(limit, summary.species.length)} species`)
