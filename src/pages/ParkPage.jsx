import React, { Suspense, lazy } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ExternalIcon, usePageTitle } from '../components/Layout.jsx'
import { useData, useStates } from '../data.js'
import { t } from '../i18n.js'
import { BIOME_ICONS, PARK_TYPE_COLORS, formatAcres } from '../parks.js'
import NotFound from './NotFound.jsx'
import PhotoFrame from '../components/PhotoFrame.jsx'
import { ReadMore, Skeleton } from '../components/Bits.jsx'
import ParkWildlife from '../components/ParkWildlife.jsx'

const MapView = lazy(() => import('../components/MapView.jsx'))

function PhotoCredit({ photo }) {
  return (
    <figcaption>
      {photo.caption && <span className="photo-caption">{photo.caption}</span>}
      <span>
        <a href={photo.pageUrl} target="_blank" rel="noreferrer">{photo.attribution}</a>
        {' · '}
        {photo.licenseUrl
          ? <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a>
          : photo.license}
        {' · '}{photo.source}
      </span>
    </figcaption>
  )
}

function Description({ description }) {
  if (!description) return null
  return (
    <>
      <ReadMore text={description.text} />
      <p className="attribution">
        {description.source === 'Wikipedia' ? (
          <>
            {t('attribution.wikipedia')}{' '}
            <a href={description.url} target="_blank" rel="noreferrer">“{description.title}”</a>
            {' · '}
            <a href={description.licenseUrl} target="_blank" rel="noreferrer">{description.license}</a>
          </>
        ) : (
          <>
            {t('attribution.source')}{' '}
            <a href={description.url} target="_blank" rel="noreferrer">{description.source}</a>
            {' · '}{description.license}
          </>
        )}
      </p>
    </>
  )
}

const ACCESS_TEXT = {
  open: 'park.access.open',
  restricted: 'park.access.restricted',
  closed: 'park.access.closed',
  unknown: 'park.access.unknown',
}

export default function ParkPage() {
  const { parkSlug } = useParams()
  const { status, data: park, error } = useData(`parks/${parkSlug}.json`)
  const { states } = useStates()
  usePageTitle(park?.name)

  if (status === 'loading') return <div className="section-inner section"><Skeleton count={4} /></div>
  if (status === 'error') return /\(404\)/.test(error) ? <NotFound /> : <div className="section-inner section"><p className="error-text" role="alert">{error}</p></div>

  const state = states.find((item) => park.states.includes(item.code))
  const [photo, ...morePhotos] = park.photos
  return (
    <article className="park-page">
      <section className={`park-hero ${photo ? 'has-photo' : ''}`}>
        <div className="park-hero-inner">
          <div className="park-hero-text">
            {state && (
              <Link className="breadcrumb" to={`/states/${state.slug}/parks`}>← {t('parks.title', { state: state.name })}</Link>
            )}
            <span className="type-badge" style={{ '--type-color': PARK_TYPE_COLORS[park.type] }}>{park.typeLabel}</span>
            <h1>{park.name}</h1>
            <p className="park-hero-meta">
              {park.counties.join(' · ')}{state ? ` · ${state.name}` : ''}
            </p>
          </div>
          {photo && (
            <figure className="park-hero-photo">
              <PhotoFrame src={photo.url} alt={photo.caption || park.name} ratio={3 / 2} className="hero-frame" eager />
              <PhotoCredit photo={photo} />
            </figure>
          )}
        </div>
      </section>

      <div className="section-inner park-layout">
        <div className="park-main">
          <section className="panel">
            <h2>{t('park.about')}</h2>
            <Description description={park.description} />
          </section>

          <section className="panel">
            <h2>{t('park.mapTitle')}</h2>
            <Suspense fallback={<div className="map-loading">{t('common.loading')}</div>}>
              <MapView stateCode={park.states[0]} outline={park.geometry} bbox={park.bbox} height={380} label={t('park.mapLabel', { name: park.name })} />
            </Suspense>
            <p className="attribution">{t('park.boundaryNote')}</p>
          </section>

          <section className="panel">
            <h2>{t('park.wildlifeTitle')}</h2>
            <ParkWildlife park={park} />
          </section>

          {morePhotos.length > 0 && (
            <section className="panel">
              <h2>{t('park.photos')}</h2>
              <div className="photo-strip">
                {morePhotos.map((item) => (
                  <figure key={item.url}>
                    <img src={item.url} alt={item.caption || park.name} loading="lazy" />
                    <PhotoCredit photo={item} />
                  </figure>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="park-side">
          <section className="panel facts">
            <h2>{t('park.facts')}</h2>
            <dl>
              <div><dt>{t('park.type')}</dt><dd>{park.typeLabel}</dd></div>
              {park.biome && <div><dt>{t('park.biome')}</dt><dd>{BIOME_ICONS[park.biome.name] || '◆'} {park.biome.name}{park.biome.ecoregion && park.biome.ecoregion !== park.biome.name ? <span className="muted small-block">{park.biome.ecoregion}{park.biome.region ? ` · ${park.biome.region}` : ''}</span> : null}</dd></div>}
              <div><dt>{t('park.manager')}</dt><dd>{park.manager}</dd></div>
              <div><dt>{t('park.area')}</dt><dd>{formatAcres(park.acres)}</dd></div>
              <div><dt>{t('park.counties')}</dt><dd>{park.counties.join(', ') || '—'}</dd></div>
              <div><dt>{t('park.accessLabel')}</dt><dd>{t(ACCESS_TEXT[park.access] || ACCESS_TEXT.unknown)}</dd></div>
              {park.nps?.hours && <div><dt>{t('park.hours')}</dt><dd>{park.nps.hours}</dd></div>}
            </dl>
            <div className="link-list">
              {park.officialUrl && <a href={park.officialUrl} target="_blank" rel="noreferrer">{t('park.official')} <ExternalIcon /></a>}
              {park.nps?.directionsUrl && <a href={park.nps.directionsUrl} target="_blank" rel="noreferrer">{t('park.directions')} <ExternalIcon /></a>}
              {park.wikipedia && <a href={park.wikipedia.url} target="_blank" rel="noreferrer">Wikipedia <ExternalIcon /></a>}
            </div>
          </section>

          {park.nps?.activities?.length > 0 && (
            <section className="panel">
              <h2>{t('park.activities')}</h2>
              <ul className="tag-list">
                {park.nps.activities.map((activity) => <li key={activity}>{activity}</li>)}
              </ul>
              <p className="attribution">{t('park.activitiesSource')}</p>
            </section>
          )}

          {park.nps?.weatherInfo && (
            <section className="panel">
              <h2>{t('park.season')}</h2>
              <p className="small-text">{park.nps.weatherInfo}</p>
              <p className="attribution">{t('park.activitiesSource')}</p>
            </section>
          )}

          <section className="panel">
            <h2>{t('park.sources')}</h2>
            <ul className="source-mini">
              {park.sources.map((source) => (
                <li key={source.name}>
                  <a href={source.url} target="_blank" rel="noreferrer">{source.name}</a>
                  <span>{source.use} · {source.license}</span>
                </li>
              ))}
            </ul>
            <p className="attribution">{t('park.generated', { date: park.generatedAt })}</p>
          </section>
        </aside>
      </div>
    </article>
  )
}
