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
  try {
    const speciesData = JSON.parse(await readFile(path.join(ROOT, 'public', 'data', 'states', stateId, 'species.json'), 'utf8'))
    const labels = Object.fromEntries(speciesData.groups.map((group) => [group.id, group.label]))
    for (const item of speciesData.species) {
      if (seen.has(`species:${item.slug}`)) continue
      seen.add(`species:${item.slug}`)
      items.push({
        kind: 'species',
        name: item.name,
        scientificName: item.scientificName,
        slug: item.slug,
        detail: `${labels[item.group] || item.group} · ${item.scientificName}`,
      })
    }
  } catch {
    // no species published for this state yet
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
