// Park type labels and map colours (shared by list, map and park pages).
export const PARK_TYPE_ORDER = [
  'national-park',
  'national-preserve',
  'national-seashore',
  'national-wildlife-refuge',
  'national-forest',
  'state-park',
  'national-marine-sanctuary',
  'national-recreation-area',
  'national-historic-park',
]

export const PARK_TYPE_COLORS = {
  'national-park': '#1f4d3a',
  'national-preserve': '#5b7a2e',
  'national-seashore': '#1d5876',
  'national-wildlife-refuge': '#b8752a',
  'national-forest': '#2f6b4f',
  'state-park': '#3d8a7a',
  'national-marine-sanctuary': '#2a7fa8',
  'national-recreation-area': '#4a8f3c',
  'national-historic-park': '#8a6a3d',
  other: '#6b766f',
}

export const BIOME_ICONS = {
  'Tropical Wet Forests': '🌴',
  'Eastern Temperate Forests': '🌳',
  'Great Plains': '🌾',
  'North American Deserts': '🌵',
  'Mediterranean California': '🌿',
  'Northwestern Forested Mountains': '🏔',
  'Marine West Coast Forest': '🌲',
  'Temperate Sierras': '⛰',
  'Southern Semiarid Highlands': '🏜',
  'Northern Forests': '🌲',
  Taiga: '🌲',
  Tundra: '❄',
  'Hudson Plain': '🌾',
  Marine: '🌊',
}

export function formatAcres(acres) {
  const km2 = acres * 0.00404686
  return `${Math.round(acres).toLocaleString('en-US')} acres (${km2 >= 10 ? Math.round(km2).toLocaleString('en-US') : km2.toFixed(1)} km²)`
}
