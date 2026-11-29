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

// Species brought by the most recently added state ("New" until the next state arrives).
const active = statesFile.states.filter((state) => state.status === 'active' && state.activatedAt)
  .sort((a, b) => a.activatedAt.localeCompare(b.activatedAt))
const latest = active.length > 1 ? active.at(-1) : null
let newCount = 0
for (const state of active) {
  const file = path.join(ROOT, 'public', 'data', 'states', state.code.toLowerCase(), 'species.json')
  let summary
  try { summary = JSON.parse(await readFile(file, 'utf8')) } catch { continue }
  for (const item of summary.species) {
    const record = JSON.parse(await readFile(path.join(ROOT, 'public', 'data', 'species', `${item.slug}.json`), 'utf8'))
    item.states = Object.keys(record.states).sort() // every state where it is in the atlas, for the cards
    const isNew = Boolean(latest && state.code === latest.code && item.states.length === 1)
    if (isNew) { item.isNew = true; newCount += 1 } else delete item.isNew
  }
  summary.newIn = latest && state.code === latest.code ? latest.code : undefined
  await writeJson(path.relative(ROOT, file), summary)
  const parksFile = path.join(ROOT, 'public', 'data', 'states', state.code.toLowerCase(), 'parks.json')
  try {
    const parksSummary = JSON.parse(await readFile(parksFile, 'utf8'))
    for (const park of parksSummary.parks) {
      const detail = JSON.parse(await readFile(path.join(ROOT, 'public', 'data', 'parks', `${park.slug}.json`), 'utf8'))
      park.states = [...(detail.states || [state.code])].sort()
    }
    await writeJson(path.relative(ROOT, parksFile), parksSummary)
  } catch {
    // no parks for this state
  }
}
console.log(latest ? `New in ${latest.name}: ${newCount} species` : 'New: none (only one state)')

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

// A small file for the Home page: best-known animals and parks of every published state.
const featured = { generatedAt: new Date().toISOString().slice(0, 10), species: [], parks: [] }
for (const stateId of await readdir(path.join(ROOT, 'public', 'data', 'states')).catch(() => [])) {
  try {
    const { species } = JSON.parse(await readFile(path.join(ROOT, 'public', 'data', 'states', stateId, 'species.json'), 'utf8'))
    const withPhoto = species.filter((item) => item.thumb && item.establishment !== 'introduced')
    featured.species.push(
      ...withPhoto.filter((item) => item.kind !== 'invertebrate').slice(0, 8),
      ...withPhoto.filter((item) => item.kind === 'invertebrate').slice(0, 4),
    )
    const { parks } = JSON.parse(await readFile(path.join(ROOT, 'public', 'data', 'states', stateId, 'parks.json'), 'utf8'))
    featured.parks.push(...[
      ...parks.filter((park) => park.type === 'national-park' && park.thumb),
      ...parks.filter((park) => park.type !== 'national-park' && park.thumb).sort((a, b) => (b.speciesCount || 0) - (a.speciesCount || 0)),
    ].slice(0, 6))
  } catch {
    // state without species or parks yet
  }
}
await writeJson('public/data/featured.json', featured)

// "Of the day" pools: shuffled once with a fixed seed, so day N shows item N (no repeats for a year).
function shuffled(list, seed = 20261129) {
  const out = [...list]
  let state = seed
  const random = () => ((state = (state * 1664525 + 1013904223) % 4294967296) / 4294967296)
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
const daily = { generatedAt: featured.generatedAt, species: [], parks: [] }
for (const stateId of await readdir(path.join(ROOT, 'public', 'data', 'states')).catch(() => [])) {
  try {
    const { species } = JSON.parse(await readFile(path.join(ROOT, 'public', 'data', 'states', stateId, 'species.json'), 'utf8'))
    daily.species.push(...species
      .filter((item) => item.thumb && item.establishment !== 'introduced')
      .slice(0, 365)
      .map(({ slug, name, scientificName, group, kind, thumb, iucn, esa, threatened, establishment, dangerous }) => ({ slug, name, scientificName, group, kind, thumb, iucn, esa, threatened, establishment, dangerous })))
    const { parks } = JSON.parse(await readFile(path.join(ROOT, 'public', 'data', 'states', stateId, 'parks.json'), 'utf8'))
    daily.parks.push(...parks.filter((park) => park.thumb))
  } catch {
    // state without data yet
  }
}
daily.species = shuffled(daily.species)
daily.parks = shuffled(daily.parks, 7)
await writeJson('public/data/daily.json', daily)
console.log(`Featured: ${featured.species.length} animals, ${featured.parks.length} parks`)
console.log(`Search index: ${items.length} items`)
