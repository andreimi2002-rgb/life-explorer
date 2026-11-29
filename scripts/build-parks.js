// Builds the park snapshot for one state.
//   npm run data:parks -- --state=fl [--refresh]
// Sources: PAD-US 4.1 (USGS), Census TIGERweb counties, NPS API (key in .env),
// English Wikipedia + Wikidata + Wikimedia Commons. All responses cached in .cache/.
import { readdir, readFile, unlink } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { bbox, bboxContains, distanceKm, labelPoint, mergeGeometries, pointInGeometry, samplePoints } from './lib/geo.js'
import { getJson, loadEnv, parseArgs, ROOT, writeJson } from './lib/http.js'
import { loadCommonsPhoto } from './lib/photos.js'
import { cleanName, slugify } from './lib/text.js'
import { getImageCandidate } from './lib/wikipedia.js'
import { fetchCommonsPhotos, fetchWikipediaPages as fetchPages } from './lib/wiki.js'
import { getState } from './states.js'

const PADUS = 'https://edits.nationalmap.gov/arcgis/rest/services/PAD-US/PAD_US_4_1/MapServer/0/query'
const TIGER_COUNTIES = 'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/State_County/MapServer/1/query'
const NPS_API = 'https://developer.nps.gov/api/v1'
const WIKI_API = 'https://en.wikipedia.org/w/api.php'
const WIKIDATA_API = 'https://www.wikidata.org/w/api.php'
const WIKIMEDIA = { minIntervalMs: 1500 }

// Which PAD-US units are parks for the atlas (generic PAD-US codes, valid for every state).
// State parks are found by type (state park, recreation area, historic site) under any state agency,
// because each state codes its park agency differently (Florida SPR, Georgia SDNR…).
export const PADUS_WHERE = "((Mang_Name='NPS') OR Des_Tp IN ('NWR','NF') OR Mang_Name='SPR' OR (Mang_Type='STAT' AND Des_Tp IN ('SP','SREC','SHCA')))"

export const PARK_TYPES = {
  'national-park': 'National Park',
  'national-preserve': 'National Preserve',
  'national-seashore': 'National Seashore',
  'national-wildlife-refuge': 'National Wildlife Refuge',
  'national-forest': 'National Forest',
  'state-park': 'State Park',
  'national-marine-sanctuary': 'National Marine Sanctuary',
  'national-recreation-area': 'National Recreation Area',
  'national-historic-park': 'Historic park (NPS)',
  other: 'Protected area',
}

export function parkType({ Des_Tp: designation, Mang_Name: manager, Mang_Type: managerType, Unit_Nm: name }) {
  if (manager === 'NPS' && designation === 'NP') return 'national-park'
  if (manager === 'NPS' && designation === 'NLS') return 'national-seashore'
  if (manager === 'NPS' && /preserve/i.test(name)) return 'national-preserve'
  if (manager === 'NPS' && (designation === 'NRA' || /recreation area/i.test(name))) return 'national-recreation-area'
  if (manager === 'NPS') return 'national-historic-park'
  if (designation === 'NWR') return 'national-wildlife-refuge'
  if (designation === 'NF') return 'national-forest'
  if (manager === 'SPR' || (managerType === 'STAT' && ['SP', 'SREC', 'SHCA'].includes(designation))) return 'state-park'
  if (designation === 'NMS') return 'national-marine-sanctuary'
  return 'other'
}

const MANAGERS = {
  NPS: 'National Park Service',
  FWS: 'U.S. Fish and Wildlife Service',
  USFS: 'U.S. Forest Service',
  SPR: 'State park agency',
  SDNR: 'State Department of Natural Resources',
  NOAA: 'NOAA Office of National Marine Sanctuaries',
}

const ACCESS = { OA: 'open', RA: 'restricted', XA: 'closed', UK: 'unknown' }
const ACCESS_RANK = { open: 3, restricted: 2, unknown: 1, closed: 0 }

const TYPE_RANK = Object.fromEntries(Object.keys(PARK_TYPES).map((key, index) => [key, index]))

function cachedFetch(group, options = {}) {
  // Adapter so modules written for fetch() read through the disk cache.
  return async (url) => {
    const body = await getJson(url, { group, ...options })
    return { ok: true, status: 200, json: async () => body }
  }
}

async function loadCuration(stateId) {
  try {
    return JSON.parse(await readFile(path.join(ROOT, 'scripts', 'curation', `${stateId}.json`), 'utf8'))
  } catch {
    return {}
  }
}

async function fetchPadus(state, refresh) {
  const features = []
  for (let offset = 0; ; offset += 1000) {
    const url = new URL(PADUS)
    url.search = new URLSearchParams({
      where: `State_Nm='${state.code}' AND ${PADUS_WHERE}`,
      outFields: 'OBJECTID,Unit_Nm,Des_Tp,Mang_Name,Mang_Type,Loc_Mang,GIS_Acres,Pub_Access,Date_Est,Source_PAID',
      returnGeometry: 'true',
      outSR: '4326',
      maxAllowableOffset: '0.001',
      geometryPrecision: '5',
      orderByFields: 'OBJECTID',
      resultOffset: String(offset),
      resultRecordCount: '1000',
      f: 'geojson',
    })
    const page = await getJson(url, { group: 'padus', refresh })
    features.push(...(page.features || []))
    if (!page.exceededTransferLimit && !(page.properties?.exceededTransferLimit)) break
  }
  return features
}

async function fetchCounties(state, refresh) {
  const url = new URL(TIGER_COUNTIES)
  url.search = new URLSearchParams({
    where: `STATE='${state.fips}'`,
    outFields: 'NAME,BASENAME,GEOID',
    returnGeometry: 'true',
    outSR: '4326',
    maxAllowableOffset: '0.002',
    geometryPrecision: '4',
    f: 'geojson',
  })
  const data = await getJson(url, { group: 'census', refresh })
  return data.features.map((feature) => ({
    name: feature.properties.NAME,
    geoid: feature.properties.GEOID,
    geometry: feature.geometry,
    box: bbox(feature.geometry),
  }))
}

function countiesFor(geometry, counties) {
  const points = samplePoints(geometry, 300)
  const found = new Map()
  for (const point of points) {
    for (const county of counties) {
      if (bboxContains(county.box, point) && pointInGeometry(point, county.geometry)) {
        found.set(county.name, (found.get(county.name) || 0) + 1)
        break
      }
    }
  }
  return [...found.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name)
}

async function fetchNpsParks(state, apiKey, refresh) {
  if (!apiKey) {
    console.warn('! NPS_API_KEY missing in .env: national park details will be skipped.')
    return []
  }
  const url = new URL(`${NPS_API}/parks`)
  url.search = new URLSearchParams({ stateCode: state.code, limit: '100' })
  const data = await getJson(url, { group: 'nps', headers: { 'X-Api-Key': apiKey }, refresh })
  return data.data || []
}

const normalize = (value) => value.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim()

function npsDetails(park) {
  const photos = (park.images || [])
    // NPS photos are U.S. government works only when credited to the NPS.
    .filter((image) => /\bNPS\b/.test(image.credit || '') && /^https:\/\/www\.nps\.gov\//.test(image.url || ''))
    .slice(0, 4)
    .map((image) => ({
      url: image.url,
      pageUrl: park.url,
      attribution: image.credit,
      license: 'Public domain (U.S. government work)',
      licenseUrl: 'https://www.usa.gov/government-works',
      source: 'National Park Service',
      caption: image.altText || image.title || '',
    }))
  return {
    parkCode: park.parkCode,
    designation: park.designation,
    url: park.url,
    description: park.description,
    activities: [...new Set((park.activities || []).map((activity) => activity.name))].sort(),
    weatherInfo: park.weatherInfo || '',
    hours: park.operatingHours?.[0]?.description || '',
    directionsUrl: park.directionsUrl || '',
    photos,
  }
}

function wikipediaFor(page, center, box, { name = '', stateName = '' } = {}) {
  if (!page) return { match: null, reason: 'no article' }
  if (page.pageprops && 'disambiguation' in page.pageprops) return { match: null, reason: 'disambiguation page' }
  if (!page.extract) return { match: null, reason: 'article has no summary' }
  const coordinates = page.coordinates?.find((item) => item.primary) || page.coordinates?.[0]
  if (coordinates) {
    // The article's point must fall inside the park's bounding box (plus ~10 km) or within 40 km of its centre.
    const point = [coordinates.lon, coordinates.lat]
    const padded = box && [box[0] - 0.1, box[1] - 0.1, box[2] + 0.1, box[3] + 0.1]
    const km = distanceKm(center, point)
    if (km > 40 && !bboxContains(padded, point)) return { match: null, reason: `article is ${Math.round(km)} km away` }
  } else {
    // No coordinates: accept only the exact park name whose summary names the state.
    const exactName = name && normalize(page.title) === normalize(name)
    if (!exactName || !stateName || !page.extract.includes(stateName)) {
      return { match: null, reason: 'article has no coordinates to verify' }
    }
  }
  return {
    match: {
      title: page.title,
      extract: page.extract,
      wikibase_item: page.pageprops?.wikibase_item || '',
      url: page.fullurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
      originalimage: page.original ? { source: page.original.source } : null,
    },
  }
}

// Official website (P856) and image (P18) for many Wikidata items, 50 per request.
async function fetchWikidataFacts(qids, refresh) {
  const facts = new Map()
  const ids = [...new Set(qids.filter((qid) => /^Q\d+$/.test(qid || '')))]
  for (let i = 0; i < ids.length; i += 50) {
    const url = new URL(WIKIDATA_API)
    url.search = new URLSearchParams({ action: 'wbgetentities', format: 'json', props: 'claims', ids: ids.slice(i, i + 50).join('|') })
    const data = await getJson(url, { group: 'wikidata', refresh, ...WIKIMEDIA })
    for (const [qid, entity] of Object.entries(data.entities || {})) {
      const value = (property) => {
        const claims = entity.claims?.[property] || []
        const claim = claims.find((item) => item.rank === 'preferred') || claims.find((item) => item.rank !== 'deprecated')
        return claim?.mainsnak?.datavalue?.value
      }
      const website = value('P856')
      const image = value('P18')
      facts.set(qid, {
        website: typeof website === 'string' && /^https?:\/\//.test(website) ? website : '',
        image: typeof image === 'string' ? image : '',
      })
    }
  }
  return facts
}

const GENERIC_WORDS = new Set(['state', 'park', 'parks', 'national', 'wildlife', 'refuge', 'preserve', 'reserve', 'historic',
  'the', 'of', 'and', 'area', 'recreation', 'trail', 'site', 'forest', 'seashore', 'conservation', 'museum'])
const distinctiveWords = (value) => normalize(value).split(' ').filter((word) => word && !GENERIC_WORDS.has(word))

/** A search result title is accepted only if it adds no words of its own and covers enough of the park's name. */
export function titleFitsName(title, name) {
  const nameWords = new Set(distinctiveWords(name))
  const titleWords = distinctiveWords(title)
  if (!titleWords.length || !nameWords.size) return false
  if (!titleWords.every((word) => nameWords.has(word))) return false
  return titleWords.length / nameWords.size >= 0.4
}

async function searchWikipedia(name, stateName, refresh) {
  const url = new URL(WIKI_API)
  url.search = new URLSearchParams({
    action: 'query', format: 'json', formatversion: '2', list: 'search', srlimit: '3', srsearch: `${name} ${stateName}`,
  })
  const data = await getJson(url, { group: 'wikipedia', refresh, ...WIKIMEDIA })
  return (data.query?.search || []).map((result) => result.title).filter((title) => titleFitsName(title, name))
}

const NOT_A_PHOTO = /\b(map|logo|seal|flag|sign|locator|location|icon|diagram|plan|chart|coat of arms|svg)\b/i

/** Another photo from the park's article, only if its file name contains a distinctive word of the park's name. */
async function articlePhoto(title, parkName, refresh) {
  const url = new URL(WIKI_API)
  url.search = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', prop: 'images', imlimit: '50', titles: title })
  const data = await getJson(url, { group: 'wikipedia', refresh, ...WIKIMEDIA })
  const words = distinctiveWords(parkName).filter((word) => word.length > 3)
  const files = (data.query?.pages?.[0]?.images || [])
    .map((image) => image.title.replace(/^File:/, ''))
    .filter((file) => /\.jpe?g$/i.test(file) && !NOT_A_PHOTO.test(file.replace(/[_-]+/g, ' ')))
    .filter((file) => words.some((word) => normalize(file).includes(word)))
  if (!files.length) return null
  const photos = await fetchCommonsPhotos(files.slice(0, 10), { refresh })
  return files.map((file) => photos.get(file)).find(Boolean) || null
}

const NMS = 'https://coast.noaa.gov/arcgis/rest/services/Hosted/NationalMarineSanctuaries/FeatureServer/0/query'
const EPA_L4 = 'https://geodata.epa.gov/arcgis/rest/services/ORD/USEPA_Ecoregions_Level_III_and_IV/MapServer/7/query'
const MARINE_BIOME = { name: 'Marine', ecoregion: 'Ocean and coastal waters', region: '', source: 'Location at sea' }

const titleCase = (value = '') => value.toLowerCase().replace(/(^|[\s-])([a-z])/g, (m, sep, ch) => sep + ch.toUpperCase()).replace(/\b(And|Of|The)\b/g, (w) => w.toLowerCase())

/** National Marine Sanctuaries (NOAA) whose waters lie within ~50 km of this state's counties. */
async function fetchMarineSanctuaries(state, counties, refresh) {
  const url = new URL(NMS)
  url.search = new URLSearchParams({
    where: '1=1', outFields: 'sitename,unitname,siteurl', returnGeometry: 'true', outSR: '4326',
    maxAllowableOffset: '0.003', geometryPrecision: '5', f: 'geojson',
  })
  const data = await getJson(url, { group: 'noaa', refresh })
  const countyPoints = counties.flatMap((county) => samplePoints(county.geometry, 200))
  const nearState = (geometry) => {
    const point = labelPoint(geometry)
    return point && countyPoints.some((item) => distanceKm(point, item) < 50)
  }
  return (data.features || [])
    .filter((feature) => feature.geometry && nearState(feature.geometry))
    .map((feature) => ({
      type: 'Feature',
      geometry: feature.geometry,
      properties: {
        Unit_Nm: feature.properties.sitename, Des_Tp: 'NMS', Mang_Name: 'NOAA', Loc_Mang: 'NOAA',
        GIS_Acres: areaAcres(feature.geometry), Pub_Access: 'OA', officialUrl: feature.properties.siteurl,
      },
    }))
}

function areaAcres(geometry) {
  let km2 = 0
  for (const polygon of geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates) {
    const ring = polygon[0] || []
    let area = 0
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) area += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1]
    const lat = (ring[0]?.[1] || 0) * Math.PI / 180
    km2 += Math.abs(area / 2) * 111.32 * 111.32 * Math.cos(lat)
  }
  return Math.round(km2 * 247.105)
}

/** EPA ecoregion at the park's centre: level I as the biome, level IV as the local ecoregion. */
async function biomeFor(point, refresh) {
  if (!point) return null
  const url = new URL(EPA_L4)
  url.search = new URLSearchParams({
    geometry: `${point[0]},${point[1]}`, geometryType: 'esriGeometryPoint', inSR: '4326', spatialRel: 'esriSpatialRelIntersects',
    outFields: 'US_L4NAME,US_L3NAME,NA_L1NAME', returnGeometry: 'false', f: 'json',
  })
  const data = await getJson(url, { group: 'epa', refresh })
  const item = data.features?.[0]?.attributes
  if (!item) return MARINE_BIOME
  return { name: titleCase(item.NA_L1NAME), ecoregion: item.US_L4NAME, region: item.US_L3NAME, source: 'U.S. EPA ecoregions (levels I and IV)' }
}

// Parks without public interest for wildlife watching are left out (reported, not silently dropped).
export function exclusionReason({ name, acres, hasWikipedia, isNps, type = '' }) {
  // Historic NPS units count only when they also hold sizeable natural land.
  if (type === 'national-historic-park' && acres < 1000) return 'small historic site'
  if (/\bmuseum\b/i.test(name)) return 'museum'
  // State land that is not a park to visit for wildlife (seen in Georgia's PAD-US records).
  if (/\b(prison|correctional|boat ramp|fishing pier|fish hatchery|hatchery|public fishing area|shooting range|airport|golf course)\b/i.test(name)) return 'not a park (facility)'
  if (acres < 10) return 'under 10 acres'
  if (!hasWikipedia && !isNps) return 'no verified Wikipedia article (obscure)'
  return ''
}

export async function buildParks({ stateId, refresh = false }) {
  await loadEnv()
  const state = getState(stateId)
  const curation = await loadCuration(state.id)
  const merge = curation.merge || {}
  const exclude = new Set(curation.exclude || [])

  console.log(`PAD-US: ${state.name}…`)
  const counties = await fetchCounties(state, refresh)
  const features = await fetchPadus(state, refresh)
  features.push(...await fetchMarineSanctuaries(state, counties, refresh))
  console.log(`  ${features.length} units`)
  console.log(`Census: ${counties.length} counties`)
  const npsParks = await fetchNpsParks(state, process.env.NPS_API_KEY, refresh)
  console.log(`NPS: ${npsParks.length} units`)

  // Group PAD-US features into parks.
  const groups = new Map()
  for (const feature of features) {
    const unit = cleanName(feature.properties.Unit_Nm)
    if (!unit || exclude.has(unit)) continue
    const name = merge[unit] || unit
    if (!groups.has(name)) groups.set(name, [])
    groups.get(name).push(feature)
  }

  const titles = [...groups.keys()].map((name) => curation.wikipediaTitle?.[name] || name)
  const wikiPages = await fetchPages(titles, { refresh })
  console.log(`Wikipedia: ${wikiPages.size} of ${titles.length} names have an article (location still to verify)`)
  // Fallback for names without a verified article: a Wikipedia search, still checked by name and location.
  const prepared = new Map()
  for (const [name, parts] of groups) {
    const geometry = mergeGeometries(parts.map((part) => part.geometry))
    if (!geometry) continue
    const center = labelPoint(geometry)
    const title = curation.wikipediaTitle?.[name] || name
    let wiki = wikipediaFor(wikiPages.get(title), center, bbox(geometry), { name, stateName: state.name })
    if (!wiki.match && !curation.wikipediaTitle?.[name]) {
      const candidates = await searchWikipedia(name, state.name, refresh)
      const found = candidates.length ? await fetchPages(candidates, { refresh }) : new Map()
      for (const candidate of candidates) {
        const attempt = wikipediaFor(found.get(candidate), center, bbox(geometry))
        if (attempt.match) { wiki = attempt; break }
      }
    }
    prepared.set(name, { geometry, center, wiki })
  }
  const verifiedQids = [...prepared.values()].map((item) => item.wiki.match?.wikibase_item)
  const wikidata = await fetchWikidataFacts(verifiedQids, refresh)
  const manual = JSON.parse(await readFile(path.join(ROOT, 'scripts', 'curation', 'photos.json'), 'utf8')).parks || {}
  const manualPhotos = await fetchCommonsPhotos(Object.values(manual).map((item) => item.commons), { refresh })
  console.log(`Wikipedia: ${verifiedQids.filter(Boolean).length} of ${prepared.size} parks matched and verified`)

  const parks = []
  const report = { excluded: [], noPhoto: [], noDescription: [] }

  // Remove this state's previous park files, so excluded or renamed parks do not linger.
  const parksDir = path.join(ROOT, 'public', 'data', 'parks')
  for (const file of await readdir(parksDir).catch(() => [])) {
    const old = JSON.parse(await readFile(path.join(parksDir, file), 'utf8'))
    if (old.states?.length === 1 && old.states[0] === state.code) await unlink(path.join(parksDir, file))
  }
  for (const [name, parts] of [...groups.entries()].sort()) {
    const main = parts.find((part) => cleanName(part.properties.Unit_Nm) === name) || parts[0]
    const type = parkType({ ...main.properties, Unit_Nm: name })
    if (!prepared.has(name)) continue
    const { geometry, center, wiki } = prepared.get(name)
    const accessValues = parts.map((part) => ACCESS[part.properties.Pub_Access] || 'unknown')
    const access = accessValues.sort((a, b) => ACCESS_RANK[b] - ACCESS_RANK[a])[0]
    const acres = Math.round(parts.reduce((sum, part) => sum + (Number(part.properties.GIS_Acres) || 0), 0))
    const slug = slugify(name)

    const nps = npsParks.find((park) => normalize(park.fullName) === normalize(name))
    const summary = wiki.match
    const excluded = exclusionReason({ name, acres, hasWikipedia: Boolean(summary), isNps: Boolean(nps), type })
    if (excluded) {
      report.excluded.push(`${name} (${excluded}${summary ? '' : `; ${wiki.reason}`})`)
      continue
    }
    const facts = (summary && wikidata.get(summary.wikibase_item)) || { website: '', image: '' }

    const photos = []
    if (nps) photos.push(...npsDetails(nps).photos)
    // Wikipedia lead image first, then the Wikidata image (P18); each must pass the licence check.
    const imageCandidates = [summary && getImageCandidate(summary), facts.image && { filename: facts.image }].filter(Boolean)
    for (const image of imageCandidates) {
      const commons = await loadCommonsPhoto(image, { fetchImpl: cachedFetch('commons', WIKIMEDIA) }).catch(() => null)
      if (commons) { photos.unshift({ ...commons, caption: '' }); break }
    }
    // Hand-picked photo, then other photos of the article whose file name names the park.
    const pick = manualPhotos.get(manual[slugify(name)]?.commons)
    if (pick) photos.unshift({ ...pick, caption: '' })
    if (!photos.length && summary) {
      const extra = await articlePhoto(summary.title, name, refresh)
      if (extra) photos.push({ ...extra, caption: '' })
    }
    if (!photos.length) report.noPhoto.push(name)

    const description = nps?.description
      ? { text: nps.description, source: 'National Park Service', url: nps.url, license: 'Public domain' }
      : summary
        ? {
            text: summary.extract,
            source: 'Wikipedia',
            title: summary.title,
            url: summary.url,
            license: 'CC BY-SA 4.0',
            licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
          }
        : null
    if (!description) report.noDescription.push(name)

    const wikipedia = summary && description?.source !== 'Wikipedia'
      ? { title: summary.title, url: summary.url }
      : null
    const managerCode = main.properties.Mang_Name
    const detail = {
      id: slug,
      slug,
      name,
      type,
      typeLabel: PARK_TYPES[type],
      states: [state.code],
      manager: MANAGERS[managerCode] || main.properties.Loc_Mang || managerCode,
      counties: countiesFor(geometry, counties),
      biome: type === 'national-marine-sanctuary' ? MARINE_BIOME : await biomeFor(center, refresh),
      center,
      bbox: bbox(geometry),
      acres,
      access,
      description,
      wikipedia,
      officialUrl: nps?.url || main.properties.officialUrl || facts.website || '',
      nps: nps ? npsDetails(nps) : null,
      photos: photos.slice(0, 5),
      geometry,
      sources: [
        { name: 'PAD-US 4.1 (USGS)', url: 'https://www.usgs.gov/programs/gap-analysis-project/science/pad-us-data-overview', use: 'Boundary, area, manager, access', license: 'Public domain' },
        nps && { name: 'National Park Service API', url: nps.url, use: 'Description, activities, hours, photos', license: 'Public domain' },
        summary && { name: 'Wikipedia', url: summary.url, use: 'Description and lead photo', license: 'CC BY-SA 4.0' },
        facts.website && { name: 'Wikidata', url: `https://www.wikidata.org/wiki/${summary.wikibase_item}`, use: 'Official website link', license: 'CC0' },
      ].filter(Boolean),
      generatedAt: new Date().toISOString().slice(0, 10),
    }
    // A park that crosses a state line (e.g. Okefenokee, FL/GA) has one page: combine the parts.
    const existing = await readFile(path.join(ROOT, 'public', 'data', 'parks', `${slug}.json`), 'utf8').then(JSON.parse).catch(() => null)
    const otherStates = (existing?.states || []).filter((code) => code !== state.code)
    if (existing && otherStates.length && existing.name === name) {
      const ownGeometry = detail.geometry
      detail.states = [...new Set([...existing.states, state.code])].sort()
      detail.parts = { ...(existing.parts || { [otherStates[0]]: { geometry: existing.geometry, acres: existing.acres, counties: existing.counties } }), [state.code]: { geometry: ownGeometry, acres, counties: detail.counties } }
      detail.geometry = mergeGeometries(Object.values(detail.parts).map((part) => part.geometry))
      detail.bbox = bbox(detail.geometry)
      detail.acres = Object.values(detail.parts).reduce((sum, part) => sum + part.acres, 0)
      detail.counties = Object.values(detail.parts).flatMap((part) => part.counties)
      if (!detail.photos.length) detail.photos = existing.photos || []
      if (existing.wildlife) detail.wildlife = existing.wildlife
    }
    await writeJson(`public/data/parks/${slug}.json`, detail)
    parks.push(detail)
    process.stdout.write('.')
  }
  process.stdout.write('\n')

  const summaryList = parks
    .sort((a, b) => TYPE_RANK[a.type] - TYPE_RANK[b.type] || b.acres - a.acres)
    .map(({ id, slug, name, type, typeLabel, counties: parkCounties, center, acres, access, photos, nps, description, biome }) => ({
      id, slug, name, type, typeLabel, counties: parkCounties, center, acres, access, biome,
      thumb: photos[0] ? { url: photos[0].url, attribution: photos[0].attribution, license: photos[0].license } : null,
      activities: nps?.activities || [],
      hasDescription: Boolean(description),
    }))
  const generatedAt = new Date().toISOString().slice(0, 10)
  await writeJson(`public/data/states/${state.id}/parks.json`, { state: state.code, generatedAt, parks: summaryList })
  await writeJson(`reports/parks-${state.id}.json`, { generatedAt, total: parks.length, ...report })

  const byType = Object.fromEntries(Object.keys(PARK_TYPES).map((key) => [key, summaryList.filter((park) => park.type === key).length]))
  console.log(`Parks: ${parks.length}`, byType)
  console.log(`Excluded: ${report.excluded.length} · without photo: ${report.noPhoto.length} · without description: ${report.noDescription.length}`)
  console.log(`Report: reports/parks-${state.id}.json`)
  return summaryList
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = parseArgs()
  buildParks({ stateId: args.state || 'fl', refresh: Boolean(args.refresh) }).catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}
