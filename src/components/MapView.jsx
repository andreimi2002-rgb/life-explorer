// MapLibre map with OpenFreeMap tiles (free, no key). Loaded lazily: pages
// that show no map never download it.
import 'maplibre-gl/dist/maplibre-gl.css'
import * as maplibregl from 'maplibre-gl'
// MapLibre 6 runs tile work in a separate module worker; Vite publishes it as its own file.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import React, { useEffect, useRef } from 'react'
import { PARK_TYPE_COLORS } from '../parks.js'
import { useTheme } from '../theme.js'
import { loadData } from '../data.js'

const STYLES = { light: 'https://tiles.openfreemap.org/styles/liberty', dark: 'https://tiles.openfreemap.org/styles/dark' }
maplibregl.setWorkerUrl(workerUrl)

const typeColor = ['match', ['get', 'type'], ...Object.entries(PARK_TYPE_COLORS).flat(), PARK_TYPE_COLORS.other]

function boundsOf(points) {
  const bounds = new maplibregl.LngLatBounds()
  for (const point of points) bounds.extend(point)
  return bounds
}

/**
 * parks: [{ slug, name, type, typeLabel, center:[lon,lat] }] → clickable points.
 * outline: GeoJSON geometry of one park → filled area.
 */
export default function MapView({ parks = [], outline = null, bbox = null, height = 460, onSelect, label, stateCode = '' }) {
  const theme = useTheme()
  const container = useRef(null)
  const map = useRef(null)
  const latest = useRef({ parks, onSelect })
  latest.current = { parks, onSelect }

  useEffect(() => {
    // Start already framed on the park (or the parks), before tiles finish loading.
    const { parks: initialParks } = latest.current
    const initialBox = bbox || (initialParks.length ? boundsOf(initialParks.map((park) => park.center)).toArray().flat() : null)
    const instance = new maplibregl.Map({
      container: container.current,
      style: STYLES[theme] || STYLES.light,
      ...(initialBox
        ? { bounds: [[initialBox[0], initialBox[1]], [initialBox[2], initialBox[3]]], fitBoundsOptions: { padding: 40, maxZoom: 11 } }
        : { center: [-82.5, 28], zoom: 5.5 }),
      attributionControl: { compact: true },
      cooperativeGestures: true,
    })
    map.current = instance
    instance.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')

    // 'style.load' comes as soon as the style is ready (also after a rebuilt style),
    // so park data shows without waiting for every background tile.
    instance.on('style.load', () => {
      if (instance.getSource('parks')) return
      // State borders: the current state clearly outlined, the others dimmed.
      instance.addSource('us-states', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      const dim = theme === 'dark' ? '#0f1a15' : '#fbf8f0'
      const line = theme === 'dark' ? '#8fd0a8' : '#1f4d3a'
      instance.addLayer({ id: 'states-dim', type: 'fill', source: 'us-states', filter: ['!=', ['get', 'code'], stateCode || ''], paint: { 'fill-color': dim, 'fill-opacity': stateCode ? 0.5 : 0 } })
      instance.addLayer({ id: 'states-lines', type: 'line', source: 'us-states', paint: { 'line-color': line, 'line-opacity': 0.35, 'line-width': 1 } })
      instance.addLayer({ id: 'state-outline', type: 'line', source: 'us-states', filter: ['==', ['get', 'code'], stateCode || ''], paint: { 'line-color': line, 'line-width': 2.4, 'line-opacity': 0.9 } })
      loadData('us-states.json')
        .then((states) => instance.getSource('us-states')?.setData(states))
        .catch(() => {}) // the map works without borders
      if (outline) {
        instance.addSource('park', { type: 'geojson', data: { type: 'Feature', geometry: outline, properties: {} } })
        instance.addLayer({ id: 'park-fill', type: 'fill', source: 'park', paint: { 'fill-color': '#1f4d3a', 'fill-opacity': 0.28 } })
        instance.addLayer({ id: 'park-line', type: 'line', source: 'park', paint: { 'line-color': '#143326', 'line-width': 1.6 } })
      }
      instance.addSource('parks', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      instance.addLayer({
        id: 'parks-points',
        type: 'circle',
        source: 'parks',
        paint: {
          'circle-color': typeColor,
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 5, 10, 9],
          'circle-stroke-color': '#fffdf8',
          'circle-stroke-width': 1.5,
        },
      })
      const popup = new maplibregl.Popup({ closeButton: false, offset: 10 })
      instance.on('mouseenter', 'parks-points', (event) => {
        instance.getCanvas().style.cursor = 'pointer'
        const feature = event.features[0]
        const content = document.createElement('div')
        const title = document.createElement('strong')
        title.textContent = feature.properties.name
        const kind = document.createElement('span')
        kind.textContent = feature.properties.typeLabel
        content.append(title, document.createElement('br'), kind)
        popup.setLngLat(feature.geometry.coordinates).setDOMContent(content).addTo(instance)
      })
      instance.on('mouseleave', 'parks-points', () => {
        instance.getCanvas().style.cursor = ''
        popup.remove()
      })
      instance.on('click', 'parks-points', (event) => {
        latest.current.onSelect?.(event.features[0].properties.slug)
      })
      instance.fire('parks-ready')
    })

    return () => instance.remove()
  }, [outline, theme, stateCode])

  // Points follow the filters without re-creating the map.
  useEffect(() => {
    const instance = map.current
    if (!instance) return undefined
    const update = () => {
      const source = instance.getSource('parks')
      if (!source) return
      source.setData({
        type: 'FeatureCollection',
        features: parks.map((park) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: park.center },
          properties: { slug: park.slug, name: park.name, type: park.type, typeLabel: park.typeLabel },
        })),
      })
      const box = bbox || (parks.length ? boundsOf(parks.map((park) => park.center)).toArray().flat() : null)
      if (box) instance.fitBounds([[box[0], box[1]], [box[2], box[3]]], { padding: 40, maxZoom: 11, duration: 0 })
    }
    if (instance.getSource('parks')) update()
    else instance.once('parks-ready', update)
    return () => instance.off('parks-ready', update)
  }, [parks, bbox, outline, theme])

  return <div className="map-view" ref={container} style={{ height }} role="region" aria-label={label} />
}
