// Builds the species snapshot for one state.
//   npm run data:species -- --state=fl [--group=birds] [--refresh]
// Sources: iNaturalist (research-grade observations, taxonomy, status, photos),
// English Wikipedia (description), Wikidata (identity check), Wikimedia Commons (photos).
// Every response is cached in .cache/, so an interrupted run continues where it stopped.
import { readdir, readFile, unlink } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { getJson, parseArgs, ROOT, writeJson } from './lib/http.js'
import { licensedINaturalistPhoto } from './lib/photos.js'
import { slugify } from './lib/text.js'
import { claimValues, fetchCommonsPhotos, fetchWikidataClaims, fetchWikipediaPages, leadImageName } from './lib/wiki.js'
import { GROUPS } from './groups.js'
import { getState } from './states.js'

const INAT = 'https://api.inaturalist.org/v1'
const INAT_RATE = { minIntervalMs: 1000 }
const OPEN_LICENSES = 'cc0,cc-by,cc-by-sa'
const MAX_PHOTOS = 4

const IUCN = {
  LC: 'Least Concern', NT: 'Near Threatened', VU: 'Vulnerable', EN: 'Endangered',
  CR: 'Critically Endangered', EW: 'Extinct in the Wild', EX: 'Extinct', DD: 'Data Deficient',
}

export function esaLabel(code = '') {
  const value = code.trim().toUpperCase()
  if (value.startsWith('T (S/A)') || value === 'SAT') return 'Threatened (similarity of appearance)'
  if (value.startsWith('XN') || value.startsWith('EXP')) return 'Experimental population'
  if (value.startsWith('E')) return 'Endangered'
  if (value.startsWith('T')) return 'Threatened'
  if (value.startsWith('C')) return 'Candidate'
  return ''
}

/** Status facts from iNaturalist conservation statuses (global IUCN, U.S. federal ESA, state list). */
export function conservationFor(statuses = [], placeId) {
  const iucnEntry = statuses.find((item) => /IUCN/i.test(item.authority || '') && !item.place)
  const esaEntry = statuses.find((item) => /Fish (&|and) Wildlife Service/i.test(item.authority || '') && item.place?.name === 'United States')
  const stateEntry = statuses.find((item) => item.place?.id === placeId && !/NatureServe/i.test(item.authority || ''))
  const iucn = iucnEntry && IUCN[String(iucnEntry.status).toUpperCase()] ? String(iucnEntry.status).toUpperCase() : ''
  const esa = esaEntry ? esaLabel(esaEntry.status) : ''
  const state = stateEntry ? { authority: stateEntry.authority.trim(), status: stateEntry.status_name || stateEntry.status } : null
  const threatened = ['VU', 'EN', 'CR'].includes(iucn) || esa === 'Endangered' || esa === 'Threatened'
  return { iucn, iucnLabel: IUCN[iucn] || '', esa, state, threatened }
}

export function establishmentFor(taxon, placeId) {
  const direct = taxon.establishment_means
  if (direct?.place?.id === placeId && direct.establishment_means) return direct.establishment_means
  const listed = (taxon.listed_taxa || []).find((item) => item.place?.id === placeId && item.establishment_means)
  if (listed) return listed.establishment_means
  // Safe inference only one way: introduced in the whole country means introduced in every state.
  // (Native in the country does not prove native in this state, so that stays unknown.)
  const national = (taxon.listed_taxa || []).find((item) => item.place?.name === 'United States')
  if (national?.establishment_means === 'introduced' || (direct?.place?.name === 'United States' && direct.establishment_means === 'introduced')) {
    return 'introduced'
  }
  return 'unknown'
}

export function dangerFor(names, rules) {
  const rule = rules.find((item) => names.includes(item.taxon))
  return rule ? rule.reason : ''
}

/** Higher = better known and better documented. Used as the default order everywhere. */
export function prominence({ stateObservations = 0, articleBytes = 0, globalObservations = 0 }) {
  const part = (value, max) => Math.min(Math.log10(value + 1) / max, 1)
  return Math.round((0.45 * part(stateObservations, 5) + 0.35 * part(articleBytes, 5.2) + 0.2 * part(globalObservations, 6)) * 1000)
}

/**
 * Is this Wikipedia article about this iNaturalist species? Accepted evidence, strongest first:
 * the Wikidata item carries the iNaturalist ID; or the same scientific name; or the same species
 * epithet (only the genus was renamed, e.g. Grus/Antigone canadensis); or the article title is
 * exactly the species' English name.
 */
export function articleMatchesTaxon(page, taxon, itemClaims) {
  if (claimValues(itemClaims, 'P3151').map(String).includes(String(taxon.id))) return true
  const names = claimValues(itemClaims, 'P225').filter((value) => typeof value === 'string')
  if (names.includes(taxon.name)) return true
  const epithet = taxon.name.split(' ').at(-1)
  if (names.some((value) => value.split(' ').length === 2 && value.split(' ').at(-1) === epithet)) return true
  const common = (taxon.preferred_common_name || '').toLowerCase().replace(/[’']/g, "'")
  if (common && page.title.toLowerCase().replace(/[’']/g, "'") === common) return true
  // e.g. a one-species genus article: "The pinfish (Lagodon rhomboides) is…"
  return typeof page.extract === 'string' && page.extract.slice(0, 400).includes(taxon.name)
}

function ancestor(taxon, rank) {
  const item = (taxon.ancestors || []).find((entry) => entry.rank === rank)
  return item ? { name: item.name, common: item.preferred_common_name || '' } : null
}

function titleFromUrl(url) {
  if (!url) return ''
  try {
    return decodeURIComponent(new URL(url.replace(/ /g, '_')).pathname.replace(/^\/wiki\//, '')).replace(/_/g, ' ')
  } catch {
    return ''
  }
}

function smallThumb(photo) {
  if (!photo) return null
  const url = photo.source === 'iNaturalist'
    ? photo.url.replace('/medium.', '/small.')
    : photo.url.replace(/\/\d+px-/, '/500px-')
  return { url, attribution: photo.attribution, license: photo.license }
}

async function speciesCounts(placeId, group, refresh) {
  const results = []
  for (let page = 1; page < 20; page += 1) {
    const url = new URL(`${INAT}/observations/species_counts`)
    url.search = new URLSearchParams({
      place_id: String(placeId), taxon_id: group.inaturalistTaxonIds.join(','), quality_grade: 'research',
      hrank: 'species', lrank: 'species', per_page: '500', page: String(page),
      ...(group.withoutTaxonIds ? { without_taxon_id: group.withoutTaxonIds.join(',') } : {}),
    })
    const data = await getJson(url, { group: 'inaturalist', refresh, ...INAT_RATE })
    results.push(...(data.results || []))
    if (results.length >= data.total_results || !data.results?.length) break
  }
  return results
}

async function taxonDetails(ids, placeId, refresh) {
  const details = new Map()
  for (let i = 0; i < ids.length; i += 30) {
    const batch = ids.slice(i, i + 30)
    const url = new URL(`${INAT}/taxa/${batch.join(',')}`)
    url.search = new URLSearchParams({ preferred_place_id: String(placeId), locale: 'en' })
    const data = await getJson(url, { group: 'inaturalist', refresh, ...INAT_RATE })
    for (const taxon of data.results || []) details.set(taxon.id, taxon)
    process.stdout.write('.')
  }
  process.stdout.write('\n')
  return details
}

async function observationPhoto(taxon, placeId, refresh) {
  const url = new URL(`${INAT}/observations`)
  url.search = new URLSearchParams({
    taxon_id: String(taxon.id), place_id: String(placeId), photos: 'true', photo_license: OPEN_LICENSES,
    quality_grade: 'research', per_page: '10', order_by: 'votes',
  })
  const data = await getJson(url, { group: 'inaturalist', refresh, ...INAT_RATE })
  for (const observation of data.results || []) {
    if (observation.taxon?.id !== taxon.id) continue
    for (const photo of observation.photos || []) {
      const selected = licensedINaturalistPhoto(photo, { name: taxon.name }, { canonicalName: taxon.name, rank: 'SPECIES' })
      if (selected) return { ...selected, observationUrl: `https://www.inaturalist.org/observations/${observation.id}` }
    }
  }
  return null
}

export async function buildSpecies({ stateId, groupId = '', refresh = false }) {
  const state = getState(stateId)
  const placeId = state.inaturalistPlaceId
  if (!placeId) throw new Error(`No iNaturalist place id for ${state.name} in scripts/states.js`)
  const rules = JSON.parse(await readFile(path.join(ROOT, 'scripts', 'curation', 'dangerous.json'), 'utf8')).rules
  const groups = GROUPS.filter((group) => !groupId || group.id === groupId)

  // 1. Species observed in the state, per group, above the threshold.
  const candidates = []
  const report = { belowThreshold: 0, noDescription: [], noPhoto: [], overLimit: 0 }
  for (const group of groups) {
    const counts = await speciesCounts(placeId, group, refresh)
    // Hybrids (names with ×) are not species pages of their own.
    const kept = counts.filter((row) => row.count >= group.minObservations && !row.taxon.extinct && !row.taxon.name.includes('×'))
    report.belowThreshold += counts.length - kept.length
    console.log(`${group.label}: ${counts.length} species observed, ${kept.length} with ≥${group.minObservations} observations`)
    candidates.push(...kept.map((row) => ({ group, count: row.count, taxonId: row.taxon.id })))
  }

  // 2. Full taxon records (classification, status, establishment, photos, Wikipedia link).
  console.log('iNaturalist taxon details…')
  const details = await taxonDetails(candidates.map((item) => item.taxonId), placeId, refresh)

  // 3. Wikipedia articles, checked against Wikidata (iNaturalist ID or exact scientific name).
  const titleFor = (taxon) => titleFromUrl(taxon.wikipedia_url) || taxon.name
  console.log('Wikipedia…')
  const pages = await fetchWikipediaPages([...details.values()].map(titleFor), { refresh })
  const claims = await fetchWikidataClaims([...pages.values()].map((page) => page.pageprops?.wikibase_item), { refresh })
  const verifiedPage = (taxon) => {
    const page = pages.get(titleFor(taxon))
    if (!page?.extract || (page.pageprops && 'disambiguation' in page.pageprops)) return null
    const itemClaims = claims.get(page.pageprops?.wikibase_item)
    return articleMatchesTaxon(page, taxon, itemClaims) ? page : null
  }

  // 4. Commons lead images for every verified article, in batches.
  const leadNames = new Map()
  for (const taxon of details.values()) {
    const page = verifiedPage(taxon)
    const name = page && leadImageName(page)
    if (name) leadNames.set(taxon.id, name)
  }
  console.log('Wikimedia Commons…')
  const commons = await fetchCommonsPhotos([...leadNames.values()], { refresh })
  // Hand-picked photos (scripts/curation/photos.json), licence-checked like any other.
  const manual = JSON.parse(await readFile(path.join(ROOT, 'scripts', 'curation', 'photos.json'), 'utf8')).species || {}
  const manualPhotos = await fetchCommonsPhotos(Object.values(manual).map((item) => item.commons), { refresh })

  // 5. Assemble, with an observation photo as the last resort.
  const species = []
  const usedSlugs = new Set()
  let fallbackRequests = 0
  for (const candidate of candidates) {
    const taxon = details.get(candidate.taxonId)
    if (!taxon) continue
    // Domestic animals (pets, livestock) are not wildlife.
    if (/^domestic /i.test(taxon.preferred_common_name || '')) { report.domestic = (report.domestic || 0) + 1; continue }
    const page = verifiedPage(taxon)
    if (!page) { report.noDescription.push(`${taxon.preferred_common_name || taxon.name} (${taxon.name})`); continue }

    const photos = []
    for (const item of taxon.taxon_photos || []) {
      const photo = licensedINaturalistPhoto(item.photo, { name: taxon.name }, { canonicalName: taxon.name, rank: 'SPECIES' })
      if (photo && photos.length < MAX_PHOTOS) photos.push(photo)
    }
    const lead = commons.get(leadNames.get(taxon.id))
    if (lead) photos.unshift(lead)
    const pick = manual[slugify(taxon.preferred_common_name || taxon.name)]
    const chosen = pick && manualPhotos.get(pick.commons)
    if (pick && !chosen) report.manualPhotoRejected = [...(report.manualPhotoRejected || []), pick.commons]
    if (chosen) photos.unshift(chosen)
    if (!photos.length) {
      fallbackRequests += 1
      const observed = await observationPhoto(taxon, placeId, refresh)
      if (observed) photos.push(observed)
    }
    if (!photos.length) { report.noPhoto.push(`${taxon.preferred_common_name || taxon.name} (${taxon.name})`); continue }

    const names = [taxon.name, ...(taxon.ancestors || []).map((item) => item.name)]
    const commonName = taxon.preferred_common_name || ''
    let slug = slugify(commonName || taxon.name)
    // A page with this name may belong to another species (another state, same English name).
    const owner = await readFile(path.join(ROOT, 'public', 'data', 'species', `${slug}.json`), 'utf8').then((text) => JSON.parse(text).id).catch(() => null)
    if (usedSlugs.has(slug) || (owner && owner !== taxon.id)) slug = slugify(taxon.name)
    usedSlugs.add(slug)
    const conservation = conservationFor(taxon.conservation_statuses, placeId)
    const establishment = establishmentFor(taxon, placeId)
    const danger = dangerFor(names, rules)
    const articleBytes = page.length || 0
    const record = {
      id: taxon.id,
      slug,
      name: commonName || taxon.name,
      commonName,
      scientificName: taxon.name,
      group: candidate.group.id,
      groupLabel: candidate.group.label,
      kind: candidate.group.kind,
      taxonomy: {
        class: ancestor(taxon, 'class'),
        order: ancestor(taxon, 'order'),
        family: ancestor(taxon, 'family'),
        genus: ancestor(taxon, 'genus'),
      },
      conservation,
      establishment,
      danger,
      prominence: prominence({ stateObservations: candidate.count, articleBytes, globalObservations: taxon.observations_count }),
      states: { [state.code]: { observations: candidate.count, establishment, prominence: prominence({ stateObservations: candidate.count, articleBytes, globalObservations: taxon.observations_count }) } },
      description: {
        text: page.extract,
        source: 'Wikipedia',
        title: page.title,
        url: page.fullurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
        license: 'CC BY-SA 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      },
      photos,
      links: {
        inaturalist: `https://www.inaturalist.org/taxa/${taxon.id}`,
        wikipedia: page.fullurl || '',
        wikidata: page.pageprops?.wikibase_item ? `https://www.wikidata.org/wiki/${page.pageprops.wikibase_item}` : '',
      },
      sources: [
        { name: 'iNaturalist', url: `https://www.inaturalist.org/taxa/${taxon.id}`, use: 'Observations, classification, status, establishment', license: 'CC BY-NC (data); photos per licence' },
        { name: 'Wikipedia', url: page.fullurl, use: 'Description', license: 'CC BY-SA 4.0' },
        { name: 'Wikidata', url: `https://www.wikidata.org/wiki/${page.pageprops?.wikibase_item}`, use: 'Identity check of the article', license: 'CC0' },
      ],
      generatedAt: new Date().toISOString().slice(0, 10),
    }
    species.push(record)
  }

  // Caps for very large groups: keep the most prominent species only.
  for (const group of groups.filter((item) => item.limit)) {
    const members = species.filter((item) => item.group === group.id).sort((a, b) => b.prominence - a.prominence)
    const cap = group.sparseLimit && members.length < group.limit ? group.sparseLimit : group.limit
    for (const extra of members.slice(cap)) {
      species.splice(species.indexOf(extra), 1)
      report.overLimit += 1
    }
  }

  species.sort((a, b) => b.prominence - a.prominence)

  // Remove this state's species pages that are no longer published (only those of the groups rebuilt).
  const speciesDir = path.join(ROOT, 'public', 'data', 'species')
  const keep = new Set(species.map((item) => `${item.slug}.json`))
  const rebuilt = new Set(groups.map((group) => group.id))
  for (const file of await readdir(speciesDir).catch(() => [])) {
    if (keep.has(file)) continue
    const old = JSON.parse(await readFile(path.join(speciesDir, file), 'utf8'))
    if (!rebuilt.has(old.group) || !old.states?.[state.code]) continue
    const codes = Object.keys(old.states)
    if (codes.length === 1) {
      await unlink(path.join(speciesDir, file))
    } else {
      // Still published by another state: only this state's section goes.
      delete old.states[state.code]
      await writeJson(`public/data/species/${file}`, old)
    }
  }
  // Multi-state: a species page is shared. Keep the other states' sections; this state's section is replaced.
  for (const record of species) {
    const existing = await readFile(path.join(speciesDir, `${record.slug}.json`), 'utf8').then(JSON.parse).catch(() => null)
    if (existing && existing.id === record.id) {
      for (const [code, value] of Object.entries(existing.states || {})) {
        if (code !== state.code) record.states[code] = value
      }
      if (existing.sections && !record.sections) record.sections = existing.sections
      record.prominence = Math.max(record.prominence, existing.prominence || 0)
    }
    await writeJson(`public/data/species/${record.slug}.json`, record)
  }

  const summaryFile = `public/data/states/${state.id}/species.json`
  let previous = []
  if (groupId) {
    try {
      previous = JSON.parse(await readFile(path.join(ROOT, summaryFile), 'utf8')).species.filter((item) => item.group !== groupId)
    } catch {
      previous = []
    }
  }
  const summary = [...previous, ...species.map((item) => ({
    slug: item.slug,
    name: item.name,
    scientificName: item.scientificName,
    group: item.group,
    kind: item.kind,
    order: item.taxonomy.order,
    family: item.taxonomy.family,
    observations: item.states[state.code].observations,
    prominence: item.states[state.code].prominence, // this state's order
    thumb: smallThumb(item.photos[0]),
    iucn: item.conservation.iucn,
    esa: item.conservation.esa,
    threatened: item.conservation.threatened,
    establishment: item.establishment,
    dangerous: Boolean(item.danger),
  }))].sort((a, b) => b.prominence - a.prominence)
  const generatedAt = new Date().toISOString().slice(0, 10)
  await writeJson(summaryFile, { state: state.code, generatedAt, groups: GROUPS.map(({ id, label, kind }) => ({ id, label, kind })), species: summary })
  await writeJson(`reports/species-${state.id}${groupId ? `-${groupId}` : ''}.json`, { generatedAt, published: species.length, ...report })

  const byGroup = Object.fromEntries(groups.map((group) => [group.id, species.filter((item) => item.group === group.id).length]))
  console.log(`Published: ${species.length}`, byGroup)
  console.log(`Left out: ${report.noDescription.length} without a verified article, ${report.noPhoto.length} without an open-licence photo; ${fallbackRequests} observation-photo lookups`)
  return species
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = parseArgs()
  buildSpecies({ stateId: args.state || 'fl', groupId: args.group || '', refresh: Boolean(args.refresh) }).catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}
