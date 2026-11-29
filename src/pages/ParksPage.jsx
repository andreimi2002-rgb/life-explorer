import React, { Suspense, lazy, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { usePageTitle } from '../components/Layout.jsx'
import { useMergedData } from '../data.js'
import { t } from '../i18n.js'
import ParkCard from '../components/ParkCard.jsx'
import { PARK_TYPE_COLORS, PARK_TYPE_ORDER } from '../parks.js'
import { normalizeText } from '../search.js'
import { PageHeader, StateGate } from './StatePage.jsx'
import { Skeleton } from '../components/Bits.jsx'
import { ScopeSwitcher, useScope } from '../components/Scope.jsx'
import NotFound from './NotFound.jsx'
import { RandomButton } from '../components/Discover.jsx'

// Cards rendered at a time: keeps phones (iOS Safari) well within their memory limits.
const PAGE = 24

const MapView = lazy(() => import('../components/MapView.jsx'))

function ParksExplorer({ state }) {
  const { status, data, error } = useMergedData(state.ids, 'parks.json')
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const type = params.get('type') || ''
  const county = params.get('county') || ''
  const text = params.get('q') || ''
  const view = params.get('view') === 'map' ? 'map' : 'list'
  const biome = params.get('biome') || ''
  const [shown, setShown] = useState(PAGE)

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
    setShown(PAGE)
  }

  const parks = data?.parks || []
  const counties = useMemo(() => [...new Set(parks.flatMap((park) => park.counties))].sort(), [parks])
  const typeCounts = useMemo(() => Object.fromEntries(PARK_TYPE_ORDER.map((key) => [key, parks.filter((park) => park.type === key).length])), [parks])
  const filtered = useMemo(() => {
    const terms = normalizeText(text).split(' ').filter(Boolean)
    return parks.filter((park) => (
      (!type || park.type === type) &&
      (!county || park.counties.includes(county)) &&
      (!biome || park.biome?.ecoregion === biome || park.biome?.name === biome) &&
      terms.every((term) => normalizeText(park.name).includes(term))
    ))
  }, [parks, type, county, text, biome])
  const biomes = useMemo(() => [...new Set(parks.map((park) => park.biome?.ecoregion).filter(Boolean))].sort(), [parks])

  if (status === 'loading') return <Skeleton count={8} />
  if (status === 'error') return <p className="error-text" role="alert">{error}</p>

  return (
    <>
      <div className="filters">
        <div className="chip-row" role="group" aria-label={t('parks.filterType')}>
          <button type="button" className={`chip ${!type ? 'is-active' : ''}`} aria-pressed={!type} onClick={() => setParam('type', '')}>
            {t('parks.allTypes')} <span>{parks.length}</span>
          </button>
          {PARK_TYPE_ORDER.filter((key) => typeCounts[key]).map((key) => (
            <button
              key={key}
              type="button"
              className={`chip ${type === key ? 'is-active' : ''}`}
              aria-pressed={type === key}
              style={{ '--type-color': PARK_TYPE_COLORS[key] }}
              onClick={() => setParam('type', type === key ? '' : key)}
            >
              <i className="chip-dot" aria-hidden="true" />{t(`parkType.${key}`)} <span>{typeCounts[key]}</span>
            </button>
          ))}
        </div>
        <div className="filter-row">
          <label className="field">
            <span>{t('parks.filterName')}</span>
            <input type="search" value={text} placeholder={t('parks.filterNamePlaceholder')} onChange={(event) => setParam('q', event.target.value)} />
          </label>
          <label className="field">
            <span>{t('parks.filterCounty')}</span>
            <select value={county} onChange={(event) => setParam('county', event.target.value)}>
              <option value="">{t('parks.allCounties')}</option>
              {counties.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
          <label className="field">
            <span>{t('parks.filterBiome')}</span>
            <select value={biome} onChange={(event) => setParam('biome', event.target.value)}>
              <option value="">{t('parks.allBiomes')}</option>
              {biomes.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
          <div className="view-toggle" role="group" aria-label={t('parks.view')}>
            <button type="button" aria-pressed={view === 'list'} className={view === 'list' ? 'is-active' : ''} onClick={() => setParam('view', '')}>{t('parks.viewList')}</button>
            <button type="button" aria-pressed={view === 'map'} className={view === 'map' ? 'is-active' : ''} onClick={() => setParam('view', 'map')}>{t('parks.viewMap')}</button>
          </div>
        </div>
        <p className="result-count" role="status">{t('parks.count', { n: filtered.length })}</p>
      </div>

      {view === 'map' ? (
        <Suspense fallback={<div className="map-loading">{t('common.loading')}</div>}>
          <MapView stateCode={state.code} parks={filtered} height={560} label={t('parks.mapLabel', { state: state.name })} onSelect={(slug) => navigate(`/parks/${slug}`)} />
        </Suspense>
      ) : filtered.length ? (
        <>
          <ul className="park-grid">
            {filtered.slice(0, shown).map((park) => <li key={park.slug}><ParkCard park={park} showStates={state.all} /></li>)}
          </ul>
          {shown < filtered.length && (
            <div className="more-row">
              <button type="button" className="button-ghost" onClick={() => setShown(shown + PAGE)}>
                {t('species.showMore', { n: Math.min(PAGE, filtered.length - shown) })}
              </button>
            </div>
          )}
        </>
      ) : (
        <p className="empty-note">{t('parks.none')}</p>
      )}
      <p className="data-note">{t('parks.dataNote', { date: data.generatedAt })}</p>
    </>
  )
}

export default function ParksPage() {
  const { status, scope, active } = useScope()
  usePageTitle(scope ? (scope.all ? t('parks.titleAll') : t('parks.title', { state: scope.name })) : '')
  if (status === 'missing') return <NotFound />
  if (!scope) return <div className="section-inner section"><Skeleton count={8} /></div>
  const body = (
    <>
      <PageHeader kicker={scope.all ? t('scope.kickerAll') : scope.name} title={scope.all ? t('parks.titleAll') : t('parks.title', { state: scope.name })}>
        <p className="page-lead">{t('parks.lead')}</p>
        <ScopeSwitcher base="parks" active={active} />
        <div className="header-actions"><RandomButton kind="park" label={t('daily.randomPark')} /></div>
      </PageHeader>
      <div className="section-inner section-tight">
        <ParksExplorer key={scope.ids.join(',')} state={scope} />
      </div>
    </>
  )
  return scope.all ? body : <StateGate>{() => body}</StateGate>
}
