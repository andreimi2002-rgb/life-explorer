import React, { Suspense, lazy } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PendingNotice, TopoLines, usePageTitle } from '../components/Layout.jsx'
import { useData, useStates } from '../data.js'
import { t } from '../i18n.js'
import { PARK_TYPE_COLORS, PARK_TYPE_ORDER } from '../parks.js'
import NotFound from './NotFound.jsx'
import { Skeleton } from '../components/Bits.jsx'
import ParkCard from '../components/ParkCard.jsx'
import SpeciesCard from '../components/SpeciesCard.jsx'
import { GROUP_ICONS, KINDS } from '../species.js'

const MapView = lazy(() => import('../components/MapView.jsx'))

export function useStateBySlug() {
  const { stateSlug } = useParams()
  const { status, states, error } = useStates()
  return { status, error, state: states.find((item) => item.slug === stateSlug) || null }
}

export function PageHeader({ kicker, title, children }) {
  return (
    <section className="page-header">
      <TopoLines className="is-subtle" />
      <div className="page-header-inner">
        {kicker && <span className="kicker">{kicker}</span>}
        <h1>{title}</h1>
        {children}
      </div>
    </section>
  )
}

export function StateGate({ children }) {
  const { status, error, state } = useStateBySlug()
  if (status === 'loading') return <div className="section-inner"><p className="muted" role="status">Loading…</p></div>
  if (status === 'error') return <div className="section-inner"><p className="error-text" role="alert">{error}</p></div>
  if (!state) return <NotFound />
  if (state.status !== 'active') {
    return (
      <>
        <PageHeader kicker={t('state.kicker')} title={state.name} />
        <div className="section-inner section">
          <PendingNotice title={t('state.plannedTitle', { state: state.name })}>
            {t('state.plannedText', { state: state.name })}
          </PendingNotice>
          <Link className="text-link" to="/">← {t('common.back')}</Link>
        </div>
      </>
    )
  }
  return children(state)
}

function StateParks({ state }) {
  const { status, data, error } = useData(`states/${state.id}/parks.json`)
  const navigate = useNavigate()
  if (status === 'loading') return <Skeleton count={6} />
  if (status === 'error') return <p className="error-text" role="alert">{error}</p>
  const parks = data.parks
  const counts = PARK_TYPE_ORDER.map((key) => [key, parks.filter((park) => park.type === key).length]).filter(([, n]) => n)
  // Featured: every national park, then the largest other parks that have a photo.
  const featured = [
    ...parks.filter((park) => park.type === 'national-park'),
    ...parks.filter((park) => park.type !== 'national-park' && park.thumb).sort((a, b) => b.acres - a.acres),
  ].slice(0, 6)

  return (
    <>
      <div className="stat-row">
        <div className="stat-tile stat-total">
          <span className="stat-number">{parks.length}</span>
          <span className="stat-label">{t('state.statParks')}</span>
        </div>
        {counts.map(([key, n]) => (
          <Link key={key} className="stat-tile" to={`/states/${state.slug}/parks?type=${key}`} style={{ '--type-color': PARK_TYPE_COLORS[key] }}>
            <span className="stat-number">{n}</span>
            <span className="stat-label"><i className="chip-dot" aria-hidden="true" />{t(`parkType.${key}`)}</span>
          </Link>
        ))}
      </div>
      <Suspense fallback={<div className="map-loading">{t('common.loading')}</div>}>
        <MapView stateCode={state.code} parks={parks} height={460} label={t('parks.mapLabel', { state: state.name })} onSelect={(slug) => navigate(`/parks/${slug}`)} />
      </Suspense>
      <div className="section-head">
        <h2>{t('state.featured')}</h2>
        <Link className="text-link" to={`/states/${state.slug}/parks`}>{t('state.viewParks')} →</Link>
      </div>
      <ul className="park-grid">
        {featured.map((park) => <li key={park.slug}><ParkCard park={park} /></li>)}
      </ul>
    </>
  )
}

function SpeciesShelf({ title, lead, items, link, linkLabel }) {
  if (!items.length) return null
  return (
    <>
      <div className="section-head">
        <div>
          <h2>{title}</h2>
          {lead && <p className="section-lead">{lead}</p>}
        </div>
        <Link className="text-link" to={link}>{linkLabel} →</Link>
      </div>
      <ul className="species-grid">
        {items.map((item) => <li key={item.slug}><SpeciesCard item={item} /></li>)}
      </ul>
    </>
  )
}

function StateWildlife({ state }) {
  const { status, data, error } = useData(`states/${state.id}/species.json`)
  if (status === 'loading') return <Skeleton count={6} />
  if (status === 'error') return <PendingNotice>{t('state.speciesPending', { state: state.name })}</PendingNotice>
  const species = data.species
  const base = `/states/${state.slug}/species`
  const fresh = species.filter((item) => item.isNew)
  return (
    <>
      {fresh.length > 0 && (
        <SpeciesShelf
          title={t('state.newTitle', { state: state.name })}
          lead={t('state.newLead', { state: state.name })}
          items={fresh.slice(0, 8)}
          link={`${base}?new=1`}
          linkLabel={t('state.viewAll')}
        />
      )}
      {KINDS.map((kind) => {
        const members = species.filter((item) => (item.kind || 'vertebrate') === kind)
        if (!members.length) return null
        return (
          <section key={kind} className="kind-block">
            <h3 className="kind-title">{t(`kind.${kind}`)}</h3>
            <div className="stat-row">
              <Link className="stat-tile stat-total" to={`${base}?kind=${kind}`}>
                <span className="stat-number">{members.length.toLocaleString('en-US')}</span>
                <span className="stat-label">{t('state.statSpecies')}</span>
              </Link>
              {data.groups.filter((group) => (group.kind || 'vertebrate') === kind).map((group) => {
                const n = members.filter((item) => item.group === group.id).length
                return n ? (
                  <Link key={group.id} className="stat-tile" to={`${base}?group=${group.id}`}>
                    <span className="stat-number">{n}</span>
                    <span className="stat-label">{GROUP_ICONS[group.id]} {t(`group.${group.id}`)}</span>
                  </Link>
                ) : null
              })}
            </div>
            <SpeciesShelf
              title={t(kind === 'vertebrate' ? 'state.topVertebrates' : 'state.topInvertebrates')}
              items={members.slice(0, 8)}
              link={`${base}?kind=${kind}`}
              linkLabel={t('state.viewSpecies')}
            />
          </section>
        )
      })}
      <SpeciesShelf
        title={t('state.protectedTitle')}
        lead={t('state.protectedLead')}
        items={species.filter((item) => item.threatened && item.establishment !== 'introduced').slice(0, 8)}
        link={`${base}?threatened=1`}
        linkLabel={t('state.viewAll')}
      />
      <SpeciesShelf
        title={t('state.invasiveTitle')}
        lead={t('state.invasiveLead')}
        items={species.filter((item) => item.establishment === 'introduced').slice(0, 8)}
        link={`${base}?origin=introduced`}
        linkLabel={t('state.viewAll')}
      />
    </>
  )
}

export default function StatePage() {
  const { state } = useStateBySlug()
  usePageTitle(state?.name)
  return (
    <StateGate>
      {(active) => (
        <>
          <PageHeader kicker={t('state.kicker')} title={active.name}>
            <p className="page-lead">{t('state.lead', { state: active.name })}</p>
          </PageHeader>
          <div className="section-inner section-tight">
            <h2 className="section-title">{t('state.parksTitle')}</h2>
            <StateParks state={active} />
          </div>
          <div className="section-inner section-tight">
            <h2 className="section-title">{t('state.speciesTitle')}</h2>
            <StateWildlife state={active} />
          </div>
        </>
      )}
    </StateGate>
  )
}
