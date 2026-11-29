// Links species and parks for one state, with monthly seasonality.
//   npm run data:links -- --state=fl [--refresh]
// Source: GBIF occurrence search (human observations since 2000, e.g. iNaturalist and eBird),
// queried inside each park's boundary. Responses are cached in .cache/.
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { toQueryPolygons } from './lib/geo.js'
import { getJson, parseArgs, ROOT, writeJson } from './lib/http.js'
import { claimValues, fetchWikidataClaims } from './lib/wiki.js'
import { getState } from './states.js'

const GBIF = 'https://api.gbif.org/v1'
const GBIF_RATE = { minIntervalMs: 250 }
// GBIF backbone key for Chordata: every vertebrate group of the atlas. (Class filters miss bony
// fish, which carry no class in the GBIF backbone.) Results are later limited to atlas species.
// Invertebrates: Arthropoda, Mollusca, Cnidaria, Echinodermata, queried separately so each
// answer stays within the facet limit (and the vertebrate answers stay in the cache).
const QUERY_SETS = [[44], [54, 52, 43, 50, 42, 105, 51]]
const MIN_PARK_OBSERVATIONS = 2
const FIRST_YEAR = 2000

const readJson = async (relative) => JSON.parse(await readFile(path.join(ROOT, relative), 'utf8'))

function occurrenceUrl(params) {
  const url = new URL(`${GBIF}/occurrence/search`)
  url.search = new URLSearchParams([
    ['basisOfRecord', 'HUMAN_OBSERVATION'],
    ['occurrenceStatus', 'PRESENT'],
    ['year', `${FIRST_YEAR},${new Date().getFullYear()}`],
    ['limit', '0'],
    ...params,
  ])
  return url
}

async function gbifKey(species, refresh) {
  const url = new URL(`${GBIF}/species/match`)
  url.search = new URLSearchParams({ name: species.scientificName, kingdom: 'Animalia', strict: 'true' })
  const match = await getJson(url, { group: 'gbif', refresh, ...GBIF_RATE })
  if (match.matchType !== 'EXACT' || match.kingdom !== 'Animalia') return null
  if (match.rank === 'SPECIES') return match.acceptedUsageKey || match.usageKey
  if (match.rank === 'SUBSPECIES') return match.speciesKey || null
  return null
}

/** Fallback for recently renamed species: the GBIF ID recorded on the species' Wikidata item (P846). */
async function gbifKeysFromWikidata(records, refresh) {
  const qid = (record) => record.links?.wikidata?.split('/').pop()
  const claims = await fetchWikidataClaims(records.map(qid), { refresh })
  const keys = new Map()
  for (const record of records) {
    const [id] = claimValues(claims.get(qid(record)), 'P846')
    if (!id) continue
    const taxon = await getJson(`${GBIF}/species/${encodeURIComponent(id)}`, { group: 'gbif', refresh, ...GBIF_RATE }).catch(() => null)
    if (!taxon || taxon.kingdom !== 'Animalia') continue
    const key = taxon.rank === 'SPECIES' ? (taxon.acceptedKey || taxon.key) : taxon.speciesKey
    if (key) keys.set(record.slug, key)
  }
  return keys
}

function monthCounts(data) {
  const counts = Array(12).fill(0)
  for (const item of data.facets?.find((facet) => facet.field === 'MONTH')?.counts || []) {
    const month = Number(item.name)
    if (month >= 1 && month <= 12) counts[month - 1] = item.count
  }
  return counts
}

/**
 * When is a species most often seen, compared with how much its whole group is observed
 * that month (so busy tourist months do not win automatically)? Returns 12 values 0–1 and
 * the best months (1-based).
 */
export function seasonality(counts, groupCounts) {
  const total = counts.reduce((a, b) => a + b, 0)
  const groupTotal = groupCounts.reduce((a, b) => a + b, 0)
  if (total < 12 || !groupTotal) return { index: null, best: [] }
  const ratio = counts.map((count, i) => (groupCounts[i] ? (count / total) / (groupCounts[i] / groupTotal) : 0))
  const max = Math.max(...ratio)
  const index = ratio.map((value) => Math.round((value / max) * 100) / 100)
  const best = index.map((value, i) => (value >= 0.8 ? i + 1 : 0)).filter(Boolean)
  return { index, best: best.length <= 9 ? best : [] } // seen about equally all year → no "best months"
}

export async function buildLinks({ stateId, refresh = false }) {
  const state = getState(stateId)
  if (!state.gadm) throw new Error(`No GADM id for ${state.name} in scripts/states.js`)
  const summary = await readJson(`public/data/states/${state.id}/species.json`)
  const parksIndex = await readJson(`public/data/states/${state.id}/parks.json`)

  // 1. GBIF keys for every species.
  console.log(`GBIF names: ${summary.species.length} species…`)
  const records = []
  const unmatched = []
  for (const item of summary.species) {
    const record = await readJson(`public/data/species/${item.slug}.json`)
    record.gbifKey = await gbifKey(record, refresh)
    if (!record.gbifKey) unmatched.push(`${record.name} (${record.scientificName})`)
    records.push(record)
  }
  const fallback = await gbifKeysFromWikidata(records.filter((record) => !record.gbifKey), refresh)
  for (const record of records) {
    if (!record.gbifKey && fallback.has(record.slug)) record.gbifKey = fallback.get(record.slug)
  }
  unmatched.splice(0, unmatched.length, ...records.filter((record) => !record.gbifKey).map((record) => `${record.name} (${record.scientificName})`))
  const byKey = new Map(records.filter((record) => record.gbifKey).map((record) => [record.gbifKey, record]))
  const bySlug = new Map(records.map((record) => [record.slug, record]))
  console.log(`  matched ${byKey.size}, unmatched ${unmatched.length}`)

  // 2. Monthly observations in the state, per species, compared with the species' group.
  console.log('Seasonality…')
  const monthly = new Map()
  const nationalCounts = new Map()
  for (const record of records.filter((item) => item.gbifKey)) {
    const data = await getJson(occurrenceUrl([
      ['taxonKey', String(record.gbifKey)], ['gadmGid', state.gadm], ['facet', 'month'], ['facetLimit', '12'],
    ]), { group: 'gbif', refresh, ...GBIF_RATE })
    monthly.set(record.slug, monthCounts(data))
    // Share of all U.S. observations that come from this state ("<state> specialty" when most do).
    const national = await getJson(occurrenceUrl([['taxonKey', String(record.gbifKey)], ['country', 'US']]), { group: 'gbif', refresh, ...GBIF_RATE })
    nationalCounts.set(record.slug, national.count)
  }
  const groupMonths = new Map()
  for (const record of records) {
    const counts = monthly.get(record.slug)
    if (!counts) continue
    const sum = groupMonths.get(record.group) || Array(12).fill(0)
    counts.forEach((count, i) => { sum[i] += count })
    groupMonths.set(record.group, sum)
  }

  // 3. Species observed inside each park's boundary.
  console.log(`Parks: ${parksIndex.parks.length}…`)
  const parkSpecies = new Map()
  const report = { unmatched, failedParks: [], hullParks: [] }
  for (const entry of parksIndex.parks) {
    const park = await readJson(`public/data/parks/${entry.slug}.json`)
    const query = (keys, hull) => getJson(occurrenceUrl([
      ...toQueryPolygons(park.geometry, { maxLength: 1800, hull }).map((wkt) => ['geometry', wkt]),
      ...keys.map((key) => ['taxonKey', String(key)]),
      ['facet', 'speciesKey'], ['facetLimit', '5000'], ['facet', 'month'],
    ]), { group: 'gbif', refresh, ...GBIF_RATE })
    // One query per set of groups (vertebrates, invertebrates), merged.
    const results = []
    let failed = false
    for (const keys of QUERY_SETS) {
      try {
        results.push(await query(keys, false))
      } catch {
        // The API rejected a simplified shape: retry with the convex outline of each part.
        try {
          results.push(await query(keys, true))
          if (!report.hullParks.includes(park.name)) report.hullParks.push(park.name)
        } catch (error) {
          report.failedParks.push(`${park.name}: ${error.message.slice(0, 120)}`)
          failed = true
          break
        }
      }
    }
    if (failed) continue
    const data = {
      count: results.reduce((sum, item) => sum + item.count, 0),
      facets: [
        { field: 'SPECIES_KEY', counts: results.flatMap((item) => item.facets?.find((facet) => facet.field === 'SPECIES_KEY')?.counts || []) },
        { field: 'MONTH', counts: monthCounts({ facets: [] }).map((_, i) => ({ name: String(i + 1), count: results.reduce((sum, item) => sum + monthCounts(item)[i], 0) })) },
      ],
    }
    const found = []
    for (const item of data.facets[0].counts) {
      const record = byKey.get(Number(item.name))
      if (record && item.count >= MIN_PARK_OBSERVATIONS) found.push({ slug: record.slug, count: item.count })
    }
    found.sort((a, b) => b.count - a.count)
    parkSpecies.set(entry.slug, found)
    const groups = {}
    for (const item of found) {
      const group = bySlug.get(item.slug)?.group
      if (group) groups[group] = (groups[group] || 0) + 1
    }
    park.wildlife = {
      species: found,
      speciesCount: found.length,
      byGroup: groups,
      observations: data.count,
      months: monthCounts(data),
      source: { name: 'GBIF', url: 'https://www.gbif.org', note: `Human observations since ${FIRST_YEAR} inside the park boundary (iNaturalist, eBird and other datasets).` },
    }
    await writeJson(`public/data/parks/${entry.slug}.json`, park)
    process.stdout.write('.')
  }
  process.stdout.write('\n')

  // 4. Parks per species, and the species files.
  const parkInfo = new Map(parksIndex.parks.map((park) => [park.slug, park]))
  const parksFor = new Map()
  for (const [parkSlug, found] of parkSpecies) {
    for (const item of found) {
      if (!parksFor.has(item.slug)) parksFor.set(item.slug, [])
      const park = parkInfo.get(parkSlug)
      parksFor.get(item.slug).push({ slug: parkSlug, name: park.name, type: park.type, typeLabel: park.typeLabel, count: item.count })
    }
  }
  for (const record of records) {
    const parks = (parksFor.get(record.slug) || []).sort((a, b) => b.count - a.count)
    const counts = monthly.get(record.slug)
    const season = counts ? seasonality(counts, groupMonths.get(record.group)) : { index: null, best: [] }
    record.states[state.code] = {
      ...record.states[state.code],
      parks,
      months: counts ? { counts, index: season.index, best: season.best } : null,
      usShare: counts && nationalCounts.get(record.slug) >= 50
        ? Math.round((counts.reduce((a, b) => a + b, 0) / nationalCounts.get(record.slug)) * 1000) / 1000
        : null,
    }
    await writeJson(`public/data/species/${record.slug}.json`, record)
  }

  // 4b. Signature animals: species for which this park is one of the 3 best places in the state,
  // best known first. Rewrites the park files with the highlights.
  // A species is "special" here when the park holds at least twice its usual share of that
  // species' park observations (big, busy parks would otherwise top every list). Not introduced species.
  const parkTotals = new Map([...parkSpecies].map(([slug, found]) => [slug, found.reduce((sum, item) => sum + item.count, 0)]))
  const allParks = [...parkTotals.values()].reduce((a, b) => a + b, 0) || 1
  const signature = new Map()
  for (const [speciesSlug, parks] of parksFor) {
    if (bySlug.get(speciesSlug)?.establishment === 'introduced') continue
    const speciesTotal = parks.reduce((sum, park) => sum + park.count, 0)
    parks.slice(0, 3).forEach((park) => {
      const lift = (park.count / speciesTotal) / ((parkTotals.get(park.slug) || 1) / allParks)
      if (lift < 2) return
      if (!signature.has(park.slug)) signature.set(park.slug, [])
      signature.get(park.slug).push(speciesSlug)
    })
  }
  for (const entry of parksIndex.parks) {
    if (!parkSpecies.has(entry.slug)) continue
    const park = await readJson(`public/data/parks/${entry.slug}.json`)
    park.wildlife.signature = (signature.get(entry.slug) || [])
      .map((slug) => bySlug.get(slug))
      .filter(Boolean)
      .sort((a, b) => b.prominence - a.prominence)
      // At most 3 invertebrates among the 8, so spiders and butterflies do not crowd out the park's big animals.
      .filter((record, index, list) => record.kind !== 'invertebrate' ||
        list.slice(0, index).filter((item) => item.kind === 'invertebrate').length < 3)
      .slice(0, 8)
      .map((record) => record.slug)
    await writeJson(`public/data/parks/${entry.slug}.json`, park)
  }

  // 5. Park count in the state summary, for lists and filters.
  for (const item of summary.species) item.parkCount = (parksFor.get(item.slug) || []).length
  await writeJson(`public/data/states/${state.id}/species.json`, summary)
  for (const park of parksIndex.parks) park.speciesCount = parkSpecies.get(park.slug)?.length || 0
  await writeJson(`public/data/states/${state.id}/parks.json`, parksIndex)

  const withParks = summary.species.filter((item) => item.parkCount).length
  await writeJson(`reports/links-${state.id}.json`, { generatedAt: new Date().toISOString().slice(0, 10), speciesWithParks: withParks, ...report })
  console.log(`Species seen in at least one park: ${withParks} of ${summary.species.length}; parks failed: ${report.failedParks.length}`)
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = parseArgs()
  buildLinks({ stateId: args.state || 'fl', refresh: Boolean(args.refresh) }).catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}
