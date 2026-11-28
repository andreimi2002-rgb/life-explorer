// Builds public/data/search-index.json from every published state's snapshot.
//   npm run data:search
// Parks now; species are added here in M3.
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { ROOT, writeJson } from './lib/http.js'

const statesFile = JSON.parse(await readFile(path.join(ROOT, 'public', 'data', 'states.json'), 'utf8'))
const stateNames = Object.fromEntries(statesFile.states.map((state) => [state.code, state.name]))
const items = []
const seen = new Set()

for (const stateId of await readdir(path.join(ROOT, 'public', 'data', 'states')).catch(() => [])) {
  const parksFile = path.join(ROOT, 'public', 'data', 'states', stateId, 'parks.json')
  let data
  try {
    data = JSON.parse(await readFile(parksFile, 'utf8'))
  } catch {
    continue
  }
  for (const park of data.parks) {
    if (seen.has(`park:${park.slug}`)) continue
    seen.add(`park:${park.slug}`)
    items.push({
      kind: 'park',
      name: park.name,
      slug: park.slug,
      detail: `${park.typeLabel} · ${stateNames[data.state] || data.state}`,
      type: park.type,
    })
  }
}

await writeJson('public/data/search-index.json', { generatedAt: new Date().toISOString().slice(0, 10), items })
console.log(`Search index: ${items.length} items`)
