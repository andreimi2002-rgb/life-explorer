// Per-state settings for the data scripts. States are added automatically by
// `npm run state -- --state=<name>` (saved in scripts/states.generated.json);
// entries here are hand-checked and take precedence. Optional curation file:
// scripts/curation/<id>.json.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const MANUAL = {
  fl: { code: 'FL', fips: '12', name: 'Florida', slug: 'florida', inaturalistPlaceId: 21, gadm: 'USA.10_1' },
}

function generated() {
  try {
    return JSON.parse(readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'states.generated.json'), 'utf8'))
  } catch {
    return {}
  }
}

export const STATES = { ...generated(), ...MANUAL }

export function getState(id) {
  const state = STATES[String(id || '').toLowerCase()]
  if (!state) {
    throw new Error(`Unknown or not yet configured state "${id}". Run: npm run state -- --state=<name>. Configured: ${Object.keys(STATES).join(', ')}`)
  }
  return { id: String(id).toLowerCase(), ...state }
}
