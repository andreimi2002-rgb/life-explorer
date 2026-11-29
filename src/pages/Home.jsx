import React, { Suspense, lazy } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ACTIVE_STATE, TopoLines, usePageTitle } from '../components/Layout.jsx'
import { useData, useMergedData, useStates } from '../data.js'
import { Skeleton } from '../components/Bits.jsx'
import ParkCard from '../components/ParkCard.jsx'
import SpeciesCard from '../components/SpeciesCard.jsx'
import { t } from '../i18n.js'
import SearchBox from '../components/SearchBox.jsx'
import OfTheDay from '../components/Discover.jsx'

function StateGrid() {
  const { status, states, error } = useStates()
  if (status === 'loading') return <p className="muted" role="status">Loading states…</p>
  if (status === 'error') return <p className="error-text" role="alert">{error}</p>
  return (
    <ul className="state-grid">
      {states.map((state) => (
        <li key={state.id}>
          {state.status === 'active' ? (
            <Link className="state-chip is-active" to={`/states/${state.slug}`}>
              <span className="state-code">{state.code}</span>
              <span className="state-name">{state.name}</span>
              <span className="state-status">{t('state.active')}</span>
            </Link>
          ) : (
            <Link className="state-chip" to={`/states/${state.slug}`}>
              <span className="state-code">{state.code}</span>
              <span className="state-name">{state.name}</span>
              <span className="state-status">{t('state.planned')}</span>
            </Link>
          )}
        </li>
      ))}
    </ul>
  )
}

const HOW = [
  ['species', '✦'],
  ['parks', '▲'],
  ['link', '⇄'],
]

function Featured() {
  const { status, data } = useData('featured.json')
  if (status === 'error') return null
  return (
    <section className="section featured-section">
      <div className="section-inner">
        <div className="section-head">
          <div>
            <span className="kicker">{ACTIVE_STATE.name}</span>
            <h2 className="section-title">{t('home.featuredAnimals')}</h2>
          </div>
          <Link className="text-link" to={`/states/${ACTIVE_STATE.slug}/species`}>{t('state.viewSpecies')} →</Link>
        </div>
        {status === 'loading' ? <Skeleton count={8} /> : (
          <ul className="species-grid">
            {data.species.map((item) => <li key={item.slug}><SpeciesCard item={item} /></li>)}
          </ul>
        )}
        <div className="section-head">
          <h2 className="section-title">{t('home.featuredParks')}</h2>
          <Link className="text-link" to={`/states/${ACTIVE_STATE.slug}/parks`}>{t('state.viewParks')} →</Link>
        </div>
        {status === 'loading' ? <Skeleton count={6} /> : (
          <ul className="park-grid">
            {data.parks.map((park) => <li key={park.slug}><ParkCard park={park} /></li>)}
          </ul>
        )}
      </div>
    </section>
  )
}

const MapView = lazy(() => import('../components/MapView.jsx'))

/** Every park of every available state on one map. */
function AllParksMap({ height = 520 }) {
  const { states } = useStates()
  const ids = states.filter((state) => state.status === 'active').map((state) => state.id)
  const { status, data } = useMergedData(ids, 'parks.json')
  const navigate = useNavigate()
  if (!ids.length || status !== 'success') return <Skeleton count={1} />
  return (
    <Suspense fallback={<div className="map-loading">{t('common.loading')}</div>}>
      <MapView parks={data.parks} height={height} label={t('home.mapLabel')} onSelect={(slug) => navigate(`/parks/${slug}`)} />
    </Suspense>
  )
}

export function StatesIndex() {
  usePageTitle(t('home.statesTitle'))
  return (
    <section className="section">
      <div className="section-inner">
        <h1 className="section-title">{t('home.statesTitle')}</h1>
        <p className="section-lead">{t('states.lead')}</p>
        <div className="all-map"><AllParksMap /></div>
        <StateGrid />
      </div>
    </section>
  )
}

export default function Home() {
  usePageTitle('')
  return (
    <>
      <section className="hero">
        <TopoLines />
        <div className="hero-inner">
          <span className="kicker">{t('home.kicker')}</span>
          <h1>
            {t('home.title.before')}<br />
            <em>{t('home.title.em')}</em>
          </h1>
          <p className="hero-lead">{t('home.lead')}</p>
          <SearchBox variant="hero" />
          <div className="hero-actions">
            <Link className="button-primary" to={`/states/${ACTIVE_STATE.slug}`}>
              {t('home.cta.state', { state: ACTIVE_STATE.name })} →
            </Link>
            <Link className="button-ghost" to="/sources">{t('home.cta.sources')}</Link>
          </div>
        </div>
      </section>

      <OfTheDay />

      <Featured />

      <section className="section">
        <div className="section-inner">
          <div className="section-head">
            <h2 className="section-title">{t('home.mapTitle')}</h2>
            <Link className="text-link" to="/parks?view=map">{t('state.viewParks')} →</Link>
          </div>
          <AllParksMap height={460} />
        </div>
      </section>

      <section className="section how-section">
        <div className="section-inner">
          <h2 className="section-title">{t('home.howTitle')}</h2>
          <div className="how-grid">
            {HOW.map(([key, icon]) => (
              <article key={key} className={`how-card how-${key}`}>
                <span className="how-icon" aria-hidden="true">{icon}</span>
                <h3>{t(`home.how.${key}.title`)}</h3>
                <p>{t(`home.how.${key}.text`)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section states-section">
        <div className="section-inner">
          <h2 className="section-title">{t('home.statesTitle')}</h2>
          <p className="section-lead">{t('home.statesLead', { state: ACTIVE_STATE.name })}</p>
          <StateGrid />
        </div>
      </section>
    </>
  )
}
