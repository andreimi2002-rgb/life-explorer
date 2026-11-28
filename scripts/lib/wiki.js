// Batched, cached access to English Wikipedia, Wikidata and Wikimedia Commons.
import { getJson } from './http.js'
import { commonsPhotoFromInfo, hasUsefulImageName } from './photos.js'

const WIKI_API = 'https://en.wikipedia.org/w/api.php'
const WIKIDATA_API = 'https://www.wikidata.org/w/api.php'
const COMMONS_API = 'https://commons.wikimedia.org/w/api.php'
export const WIKIMEDIA = { minIntervalMs: 1500 }

/** English Wikipedia pages for many titles, 20 per request, redirects followed. Map: requested title → page. */
export async function fetchWikipediaPages(titles, { refresh = false } = {}) {
  const pages = new Map()
  const unique = [...new Set(titles.filter(Boolean))]
  for (let i = 0; i < unique.length; i += 20) {
    const batch = unique.slice(i, i + 20)
    const url = new URL(WIKI_API)
    url.search = new URLSearchParams({
      action: 'query', format: 'json', formatversion: '2', redirects: '1',
      prop: 'extracts|coordinates|pageimages|pageprops|info', exintro: '1', explaintext: '1', exlimit: '20',
      colimit: 'max', pilimit: 'max', piprop: 'original', ppprop: 'wikibase_item|disambiguation', inprop: 'url',
      titles: batch.join('|'),
    })
    const data = await getJson(url, { group: 'wikipedia', refresh, ...WIKIMEDIA })
    const rename = new Map()
    for (const step of [...(data.query?.normalized || []), ...(data.query?.redirects || [])]) rename.set(step.from, step.to)
    const byTitle = new Map((data.query?.pages || []).map((page) => [page.title, page]))
    for (const title of batch) {
      let current = title
      for (let hops = 0; rename.has(current) && hops < 3; hops += 1) current = rename.get(current)
      const page = byTitle.get(current)
      if (page && !page.missing) pages.set(title, page)
    }
  }
  return pages
}

/** Wikidata claims for many items, 50 per request. Map: QID → claims object. */
export async function fetchWikidataClaims(qids, { refresh = false } = {}) {
  const claims = new Map()
  const ids = [...new Set(qids.filter((qid) => /^Q\d+$/.test(qid || '')))]
  for (let i = 0; i < ids.length; i += 50) {
    const url = new URL(WIKIDATA_API)
    url.search = new URLSearchParams({ action: 'wbgetentities', format: 'json', props: 'claims', ids: ids.slice(i, i + 50).join('|') })
    const data = await getJson(url, { group: 'wikidata', refresh, ...WIKIMEDIA })
    for (const [qid, entity] of Object.entries(data.entities || {})) claims.set(qid, entity.claims || {})
  }
  return claims
}

export function claimValues(claims, property) {
  return (claims?.[property] || [])
    .filter((claim) => claim.rank !== 'deprecated')
    .map((claim) => claim.mainsnak?.datavalue?.value)
    .filter((value) => value !== undefined && value !== null)
}

/** Licence-checked Commons photos for many file names, 50 per request. Map: file name → photo. */
export async function fetchCommonsPhotos(filenames, { refresh = false, width = 1200 } = {}) {
  const photos = new Map()
  const names = [...new Set(filenames.filter((name) => name && hasUsefulImageName(name)))]
  for (let i = 0; i < names.length; i += 50) {
    const batch = names.slice(i, i + 50)
    const url = new URL(COMMONS_API)
    url.search = new URLSearchParams({
      action: 'query', format: 'json', formatversion: '2', prop: 'imageinfo', iiprop: 'url|extmetadata',
      iiurlwidth: String(width), titles: batch.map((name) => `File:${name}`).join('|'),
    })
    const data = await getJson(url, { group: 'commons', refresh, ...WIKIMEDIA })
    const rename = new Map((data.query?.normalized || []).map((step) => [step.to, step.from]))
    for (const page of data.query?.pages || []) {
      const requested = (rename.get(page.title) || page.title).replace(/^File:/, '')
      const photo = commonsPhotoFromInfo(page.imageinfo?.[0])
      if (photo) photos.set(requested, photo)
      // Also register the normalised name, in case the caller used underscores.
      if (photo) photos.set(page.title.replace(/^File:/, ''), photo)
    }
  }
  return photos
}

/** File name of a page's lead image (from prop=pageimages&piprop=original). */
export function leadImageName(page) {
  const source = page?.original?.source
  if (typeof source !== 'string') return ''
  try {
    const url = new URL(source)
    if (url.hostname !== 'upload.wikimedia.org') return ''
    const segments = url.pathname.split('/').filter(Boolean)
    const thumb = segments.indexOf('thumb')
    return decodeURIComponent(thumb >= 0 ? segments[thumb + 3] : segments.at(-1)).replace(/_/g, ' ')
  } catch {
    return ''
  }
}
