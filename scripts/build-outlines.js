// U.S. state outlines for the maps (Census TIGERweb, public domain), simplified for the web.
//   npm run data:outlines
import { getJson, writeJson } from './lib/http.js'

const url = new URL('https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/State_County/MapServer/0/query')
url.search = new URLSearchParams({
  where: "STATE < '57'", outFields: 'STUSAB,NAME', returnGeometry: 'true', outSR: '4326',
  maxAllowableOffset: '0.01', geometryPrecision: '3', f: 'geojson',
})
const data = await getJson(url, { group: 'census' })
const features = data.features.map((feature) => ({
  type: 'Feature',
  properties: { code: feature.properties.STUSAB, name: feature.properties.NAME },
  geometry: feature.geometry,
}))
await writeJson('public/data/us-states.json', { type: 'FeatureCollection', source: 'U.S. Census Bureau TIGERweb (public domain)', features })
console.log(`State outlines: ${features.length}`)
