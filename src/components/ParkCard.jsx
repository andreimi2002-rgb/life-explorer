import React from 'react'
import { Link } from 'react-router-dom'
import { t } from '../i18n.js'
import { PARK_TYPE_COLORS, formatAcres } from '../parks.js'

export default function ParkCard({ park }) {
  return (
    <Link className="park-card" to={`/parks/${park.slug}`}>
      <div className="park-card-photo">
        {park.thumb ? (
          <img src={park.thumb.url} alt="" loading="lazy" />
        ) : (
          <div className="park-card-placeholder" aria-hidden="true">▲</div>
        )}
        <span className="type-badge" style={{ '--type-color': PARK_TYPE_COLORS[park.type] }}>{park.typeLabel}</span>
      </div>
      <div className="park-card-body">
        <h3>{park.name}</h3>
        <p className="park-card-meta">{park.counties.slice(0, 2).join(', ')}{park.counties.length > 2 ? ` +${park.counties.length - 2}` : ''}</p>
        <p className="park-card-meta">{formatAcres(park.acres)}</p>
        {park.speciesCount > 0 && <p className="park-card-meta park-card-species">{t('parks.speciesRecorded', { n: park.speciesCount })}</p>}
        {park.thumb && <p className="park-card-credit">Photo: {park.thumb.attribution} · {park.thumb.license}</p>}
      </div>
    </Link>
  )
}
