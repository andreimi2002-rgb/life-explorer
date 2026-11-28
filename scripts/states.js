// Per-state settings for the data scripts. Add a state here (plus an optional
// curation file in scripts/curation/<id>.json) to build it; no code changes.
export const STATES = {
  fl: { code: 'FL', fips: '12', name: 'Florida', slug: 'florida', inaturalistPlaceId: 21, gadm: 'USA.10_1' },
}

export function getState(id) {
  const state = STATES[String(id || '').toLowerCase()]
  if (!state) {
    throw new Error(`Unknown or not yet configured state "${id}". Configured: ${Object.keys(STATES).join(', ')}`)
  }
  return { id: String(id).toLowerCase(), ...state }
}
