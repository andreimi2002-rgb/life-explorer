import React from 'react'
import { Link } from 'react-router-dom'
import { t } from '../i18n.js'
import { BIOME_ICONS, PARK_TYPE_COLORS, formatAcres } from '../parks.js'
import PhotoFrame from './PhotoFrame.jsx'
import { StateCodes } from './Scope.jsx'

export default function ParkCard({ park, showStates = false }) {
  return (
    <Link className="park-card" to={`/parks/${park.slug}`}>
      {park.thumb ? (
        <PhotoFrame src={park.thumb.url} ratio={16 / 10} className="park-card-photo">
          <span className="type-badge" style={{ '--type-color': PARK_TYPE_COLORS[park.type] }}>{park.typeLabel}</span>
        </PhotoFrame>
      ) : (
        <div className="park-card-photo">
          <div className="park-card-placeholder" aria-hidden="true">▲</div>
          <span className="type-badge" style={{ '--type-color': PARK_TYPE_COLORS[park.type] }}>{park.typeLabel}</span>
        </div>
      )}
      <div className="park-card-body">
        <h3>{park.name}</h3>
        {showStates && <StateCodes codes={park.stateCodes || park.states} />}
        <p className="park-card-meta">{park.counties.slice(0, 2).join(', ')}{park.counties.length > 2 ? ` +${park.counties.length - 2}` : ''}</p>
        {park.biome && <p className="biome-tag" title={park.biome.ecoregion}>{BIOME_ICONS[park.biome.name] || '◆'} {park.biome.ecoregion || park.biome.name}</p>}
        <p className="park-card-meta">{formatAcres(park.acres)}</p>
        {park.speciesCount > 0 && <p className="park-card-meta park-card-species">{t('parks.speciesRecorded', { n: park.speciesCount })}</p>}
        {park.thumb && <p className="park-card-credit">Photo: {park.thumb.attribution} · {park.thumb.license}</p>}
      </div>
    </Link>
  )
}
