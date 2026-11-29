// Polite, cached HTTP for the data scripts.
// - Every response is saved in .cache/<group>/ so re-runs make no new requests.
// - One request at a time per host, with a minimum interval (default 1 s).
// - Retries on 429 / 5xx with backoff. Generic User-Agent, no personal data.
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
export const CACHE_DIR = path.join(ROOT, '.cache')
export const USER_AGENT = 'american-wildlife-atlas-data/0.2 (personal, non-commercial; low request rate)'

const lastRequestAt = new Map()
const hostQueues = new Map()

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function cacheFile(group, url) {
  const hash = createHash('sha1').update(url).digest('hex')
  return path.join(CACHE_DIR, group, `${hash}.json`)
}

async function throttled(host, minIntervalMs, task) {
  const previous = hostQueues.get(host) || Promise.resolve()
  const next = previous.catch(() => {}).then(async () => {
    const wait = (lastRequestAt.get(host) || 0) + minIntervalMs - Date.now()
    if (wait > 0) await sleep(wait)
    try {
      return await task()
    } finally {
      lastRequestAt.set(host, Date.now())
    }
  })
  hostQueues.set(host, next)
  return next
}

/**
 * GET a JSON document, from the disk cache when present.
 * `headers` are sent but never part of the cache key (keeps API keys out of it).
 */
export async function getJson(url, {
  group = 'misc',
  headers = {},
  minIntervalMs = 1000,
  refresh = false,
  retries = 6,
  fetchImpl = fetch,
} = {}) {
  const href = url.toString()
  const file = cacheFile(group, href)
  if (!refresh) {
    try {
      const cached = JSON.parse(await readFile(file, 'utf8'))
      return cached.body
    } catch {
      // not cached yet
    }
  }

  const host = new URL(href).host
  let attempt = 0
  for (;;) {
    const response = await throttled(host, minIntervalMs, () => fetchImpl(href, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json', ...headers },
    }))
    if (response.ok) {
      const body = await response.json()
      await mkdir(path.dirname(file), { recursive: true })
      await writeFile(file, JSON.stringify({ url: href, retrievedAt: new Date().toISOString(), body }))
      return body
    }
    if ((response.status === 429 || response.status >= 500) && attempt < retries) {
      attempt += 1
      const retryAfter = Number(response.headers?.get?.('retry-after')) || 0
      const wait = Math.max(retryAfter * 1000, 5000 * attempt)
      console.warn(`  ${host} answered ${response.status}; waiting ${Math.round(wait / 1000)} s (try ${attempt}/${retries})`)
      await sleep(wait)
      continue
    }
    throw new Error(`${host} request failed (${response.status}) for ${href}`)
  }
}

export function parseArgs(argv = process.argv.slice(2)) {
  const args = {}
  for (const item of argv) {
    const match = item.match(/^--([^=]+)(?:=(.*))?$/)
    if (match) args[match[1]] = match[2] ?? true
  }
  return args
}

export async function loadEnv() {
  try {
    const text = await readFile(path.join(ROOT, '.env'), 'utf8')
    for (const line of text.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
      if (match && !(match[1] in process.env)) process.env[match[1]] = match[2]
    }
  } catch {
    // no .env: keys must come from the environment
  }
}

export async function writeJson(relativePath, data) {
  const file = path.join(ROOT, relativePath)
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, `${JSON.stringify(data)}\n`)
  return file
}
