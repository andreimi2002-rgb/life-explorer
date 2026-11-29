import React from 'react'
import { Link } from 'react-router-dom'
import { t } from '../i18n.js'
import { GROUP_ICONS, IUCN_LABELS } from '../species.js'
import PhotoFrame from './PhotoFrame.jsx'
import { StateCodes } from './Scope.jsx'

export function StatusBadges({ item, full = false }) {
  const badges = []
  if (item.esa === 'Endangered' || item.esa === 'Threatened') {
    badges.push(<span key="esa" className="badge badge-threat" title={t('species.esaTitle')}>{full ? `ESA: ${item.esa}` : item.esa}</span>)
  } else if (['VU', 'EN', 'CR'].includes(item.iucn)) {
    badges.push(<span key="iucn" className="badge badge-threat" title={t('species.iucnTitle')}>{full ? `IUCN: ${IUCN_LABELS[item.iucn]}` : IUCN_LABELS[item.iucn]}</span>)
  }
  if (item.establishment === 'introduced') badges.push(<span key="intro" className="badge badge-introduced">{t('species.introduced')}</span>)
  if (item.establishment === 'native' || item.establishment === 'endemic') {
    badges.push(<span key="native" className="badge badge-native">{t(item.establishment === 'endemic' ? 'species.endemic' : 'species.native')}</span>)
  }
  if (item.dangerous || item.danger) badges.push(<span key="danger" className="badge badge-danger">⚠ {t('species.dangerous')}</span>)
  return badges.length ? <span className="badge-row">{badges}</span> : null
}

export default function SpeciesCard({ item, note = '', showStates = false }) {
  return (
    <Link className="species-card" to={`/species/${item.slug}`}>
      {item.thumb
        ? <PhotoFrame src={item.thumb.url} ratio={4 / 3} className="species-card-photo" />
        : <div className="species-card-photo"><div className="park-card-placeholder" aria-hidden="true">{GROUP_ICONS[item.group]}</div></div>}
      <div className="species-card-body">
        <h3>{item.isNew && <span className="badge badge-new">{t('species.new')}</span>}{item.name}</h3>
        {showStates && item.stateCodes?.length > 0 && <StateCodes codes={item.stateCodes} />}
        <p className="scientific">{item.scientificName}</p>
        <StatusBadges item={item} />
        {note && <p className="card-note">{note}</p>}
        {item.thumb && <p className="park-card-credit">{item.thumb.attribution} · {item.thumb.license}</p>}
      </div>
    </Link>
  )
}
