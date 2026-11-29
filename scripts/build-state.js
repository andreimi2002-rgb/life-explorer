// Builds one or more states end to end.
//   npm run state -- --state=georgia            (name, slug or code)
//   npm run state -- --state=georgia,alabama    (one after another; can run overnight)
//   add --force to redo steps already completed
// Finds the state ids by itself, runs every data step, marks the state "available"
// and writes a one-page report in reports/state-<code>.md. Interrupted runs resume.
import { spawnSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { getJson, parseArgs, ROOT, writeJson } from './lib/http.js'

const STEPS = [
  ['parks', 'build-parks.js'],
  ['species', 'build-species.js'],
  ['links', 'build-links.js'],
  ['sections', 'build-sections.js'],
  ['status', 'check-status.js'],
]
const GENERATED = path.join(ROOT, 'scripts', 'states.generated.json')
const readJsonFile = async (file, fallback) => readFile(file, 'utf8').then(JSON.parse).catch(() => fallback)

async function resolveState(query, statesList) {
  const q = query.trim().toLowerCase()
  const state = statesList.find((item) => [item.code.toLowerCase(), item.slug, item.name.toLowerCase()].includes(q))
  if (!state) throw new Error(`Unknown state "${query}"`)
  const id = state.code.toLowerCase()

  // Census FIPS code
  const tiger = new URL('https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/State_County/MapServer/0/query')
  tiger.search = new URLSearchParams({ where: `STUSAB='${state.code}'`, outFields: 'STATE', returnGeometry: 'false', f: 'json' })
  const fips = (await getJson(tiger, { group: 'census' })).features?.[0]?.attributes?.STATE
  // iNaturalist place: the U.S. state (admin level 10) with exactly this name
  const places = new URL('https://api.inaturalist.org/v1/places/autocomplete')
  places.search = new URLSearchParams({ q: state.name, per_page: '20' })
  const place = ((await getJson(places, { group: 'inaturalist' })).results || [])
    .find((item) => item.name === state.name && item.admin_level === 10 && /, US$/.test(item.display_name || ''))
  // GADM level-1 id: U.S. states and DC in alphabetical order
  const names = [...statesList.map((item) => item.name), 'District of Columbia'].sort()
  const gadm = `USA.${names.indexOf(state.name) + 1}_1`
  if (!fips || !place) throw new Error(`Could not resolve ids for ${state.name} (fips: ${fips}, iNaturalist place: ${place?.id})`)
  return { id, config: { code: state.code, fips, name: state.name, slug: state.slug, inaturalistPlaceId: place.id, gadm } }
}

function run(script, id) {
  console.log(`\n▶ ${script} --state=${id}`)
  const result = spawnSync(process.execPath, [path.join(ROOT, 'scripts', script), `--state=${id}`], { stdio: 'inherit', cwd: ROOT })
  if (result.status !== 0) throw new Error(`${script} failed (exit ${result.status})`)
}

async function report(id, name, code) {
  const parks = await readJsonFile(path.join(ROOT, 'public/data/states', id, 'parks.json'), { parks: [] })
  const species = await readJsonFile(path.join(ROOT, 'public/data/states', id, 'species.json'), { species: [] })
  const parksReport = await readJsonFile(path.join(ROOT, 'reports', `parks-${id}.json`), {})
  const speciesReport = await readJsonFile(path.join(ROOT, 'reports', `species-${id}.json`), {})
  const status = await readJsonFile(path.join(ROOT, 'reports', `status-check-${id}.json`), { disagreements: [] })
  const links = await readJsonFile(path.join(ROOT, 'reports', `links-${id}.json`), {})
  let shared = 0
  for (const item of species.species) {
    const record = await readJsonFile(path.join(ROOT, 'public/data/species', `${item.slug}.json`), { states: {} })
    if (Object.keys(record.states).some((other) => other !== code)) shared += 1
  }
  const byType = {}
  for (const park of parks.parks) byType[park.typeLabel] = (byType[park.typeLabel] || 0) + 1
  const byKind = { vertebrate: 0, invertebrate: 0 }
  for (const item of species.species) byKind[item.kind || 'vertebrate'] += 1
  const lines = [
    `# ${name}: build report`,
    '',
    `Generated ${new Date().toISOString().slice(0, 10)}.`,
    '',
    '## Parks',
    `- Published: **${parks.parks.length}**: ${Object.entries(byType).map(([type, n]) => `${type} ${n}`).join(', ')}`,
    `- Excluded: ${(parksReport.excluded || []).length} (obscure, museums, under 10 acres). See reports/parks-${id}.json`,
    `- Without a photo: ${(parksReport.noPhoto || []).length}${(parksReport.noPhoto || []).length ? `: ${parksReport.noPhoto.slice(0, 15).join(', ')}${parksReport.noPhoto.length > 15 ? '…' : ''}` : ''}`,
    `- With recorded wildlife: ${parks.parks.filter((park) => park.speciesCount).length}`,
    '',
    '## Species',
    `- Published: **${species.species.length}** (${byKind.vertebrate} vertebrates, ${byKind.invertebrate} invertebrates)`,
    `- **New to the atlas: ${species.species.length - shared}** · shared with states already built: ${shared}`,
    `- Seen in at least one park: ${species.species.filter((item) => item.parkCount).length}`,
    `- Left out: ${(speciesReport.noDescription || []).length} without a verified article, ${(speciesReport.noPhoto || []).length} without an open-licence photo`,
    '',
    '## To check by hand',
    `- **Common species in no park (200+ observations — likely a name mismatch): ${(links.commonWithoutPark || []).length}**${(links.commonWithoutPark || []).length ? `: ${links.commonWithoutPark.slice(0, 15).join('; ')}` : ''}`,
    `- IUCN status disagreements: ${status.disagreements.length}${status.disagreements.length ? `: ${status.disagreements.map((item) => `${item.name} (${item.inaturalist} vs ${item.wikidata})`).join('; ')}` : ''}`,
    `- Parks without a photo (see above): add a hand-picked photo in scripts/curation/photos.json if wanted.`,
  ]
  await writeFile(path.join(ROOT, 'reports', `state-${id}.md`), `${lines.join('\n')}\n`)
  console.log(`\n${lines.join('\n')}`)
}

const args = parseArgs()
if (!args.state) throw new Error('Use --state=<name>[,<name>…]')
const statesFile = path.join(ROOT, 'public', 'data', 'states.json')
for (const query of String(args.state).split(',')) {
  const statesData = JSON.parse(await readFile(statesFile, 'utf8'))
  const { id, config } = await resolveState(query, statesData.states)
  const generated = await readJsonFile(GENERATED, {})
  generated[id] = { ...(generated[id] || {}), ...config }
  await writeFile(GENERATED, `${JSON.stringify(generated, null, 2)}\n`)

  const progressFile = path.join(ROOT, 'reports', `state-${id}-progress.json`)
  const progress = args.force ? { done: [] } : await readJsonFile(progressFile, { done: [] })
  for (const [step, script] of STEPS) {
    if (progress.done.includes(step)) { console.log(`✓ ${step} (already done)`); continue }
    run(script, id)
    progress.done.push(step)
    await writeJson(path.relative(ROOT, progressFile), progress)
  }
  // Available on the site, then the shared files (search, featured, of-the-day).
  const fresh = JSON.parse(await readFile(statesFile, 'utf8'))
  const entry = fresh.states.find((item) => item.code === config.code)
  if (entry.status !== 'active' || !entry.activatedAt) entry.activatedAt = new Date().toISOString()
  entry.status = 'active'
  await writeFile(statesFile, `${JSON.stringify(fresh, null, 2)}\n`)
  run('build-search.js', id)
  await report(id, config.name, config.code)
}
