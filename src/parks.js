// Park type labels and map colours (shared by list, map and park pages).
export const PARK_TYPE_ORDER = [
  'national-park',
  'national-preserve',
  'national-seashore',
  'national-wildlife-refuge',
  'national-forest',
  'state-park',
]

export const PARK_TYPE_COLORS = {
  'national-park': '#1f4d3a',
  'national-preserve': '#5b7a2e',
  'national-seashore': '#1d5876',
  'national-wildlife-refuge': '#b8752a',
  'national-forest': '#2f6b4f',
  'state-park': '#3d8a7a',
  other: '#6b766f',
}

export function formatAcres(acres) {
  const km2 = acres * 0.00404686
  return `${Math.round(acres).toLocaleString('en-US')} acres (${km2 >= 10 ? Math.round(km2).toLocaleString('en-US') : km2.toFixed(1)} km²)`
}
