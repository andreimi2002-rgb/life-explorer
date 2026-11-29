import React, { useEffect, useState } from 'react'
import { loadData } from '../data.js'
import { t } from '../i18n.js'

/** Endemic / specialty / only-in labels for a species page. */
export function StateLabels({ item, states }) {
  const active = states.filter((state) => state.status === 'active')
  const entries = Object.entries(item.states || {})
  const name = (code) => states.find((state) => state.code === code)?.name || code
  const labels = []
  for (const [code, value] of entries) {
    if (value.establishment === 'endemic') labels.push(<span key={`e${code}`} className="badge badge-endemic">{t('labels.endemic', { state: name(code) })}</span>)
    if (value.usShare >= 0.5) {
      labels.push(
        <span key={`s${code}`} className="badge badge-specialty" title={t('labels.specialtyTitle')}>
          {t('labels.specialty', { state: name(code), share: Math.round(value.usShare * 100) })}
        </span>,
      )
    }
  }
  // Only meaningful once the atlas covers more than one state, and clearly partial.
  if (active.length > 1 && entries.length === 1) {
    labels.push(<span key="only" className="badge badge-only" title={t('labels.onlyTitle')}>{t('labels.only', { state: name(entries[0][0]) })}</span>)
  }
  return labels.length ? <span className="badge-row state-labels">{labels}</span> : null
}

// Lower 48 in a simple projection (longitude scaled by the cosine of 38°N).
const BOX = { west: -125, east: -66.5, south: 24, north: 49.5 }
const K = Math.cos((38 * Math.PI) / 180)
const W = 600
const H = Math.round(((BOX.north - BOX.south) / ((BOX.east - BOX.west) * K)) * W)
const project = ([lon, lat]) => [((lon - BOX.west) * K / ((BOX.east - BOX.west) * K)) * W, ((BOX.north - lat) / (BOX.north - BOX.south)) * H]

function pathOf(geometry) {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  return polygons.map((polygon) => polygon.map((ring) => `M${ring.map((point) => project(point).map((v) => v.toFixed(1)).join(',')).join('L')}Z`).join('')).join('')
}

/** Small U.S. map: states where the species is in the atlas, and the states not built yet. */
export function UsMiniMap({ present = [], states = [] }) {
  const [shapes, setShapes] = useState(null)
  useEffect(() => {
    loadData('us-states.json').then((data) => setShapes(data.features.filter((f) => !['AK', 'HI'].includes(f.properties.code)))).catch(() => {})
  }, [])
  if (!shapes) return null
  const activeCodes = new Set(states.filter((state) => state.status === 'active').map((state) => state.code))
  return (
    <figure className="us-mini-map">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('labels.mapLabel')}>
        {shapes.map((feature) => {
          const code = feature.properties.code
          const cls = present.includes(code) ? 'is-present' : activeCodes.has(code) ? 'is-built' : ''
          return <path key={code} d={pathOf(feature.geometry)} className={cls}><title>{feature.properties.name}</title></path>
        })}
      </svg>
      <figcaption>
        <span><i className="legend is-present" /> {t('labels.legendPresent')}</span>
        <span><i className="legend" /> {t('labels.legendNotYet')}</span>
      </figcaption>
    </figure>
  )
}
