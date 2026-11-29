import React, { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePageTitle } from '../components/Layout.jsx'
import SpeciesCard from '../components/SpeciesCard.jsx'
import { useData, useMergedData } from '../data.js'
import { t } from '../i18n.js'
import { normalizeText } from '../search.js'
import { GROUP_ICONS, KINDS, countKinds, groupBy, kindOfGroup } from '../species.js'
import { PageHeader, StateGate } from './StatePage.jsx'
import { Skeleton } from '../components/Bits.jsx'
import { ScopeSwitcher, useScope } from '../components/Scope.jsx'
import NotFound from './NotFound.jsx'
import { RandomButton } from '../components/Discover.jsx'

const PAGE = 60

function CardGrid({ items }) {
  return (
    <ul className="species-grid">
      {items.map((item) => <li key={item.slug}><SpeciesCard item={item} showStates /></li>)}
    </ul>
  )
}

function FamilyView({ items }) {
  const families = useMemo(() => groupBy(items, 'family'), [items])
  return families.map((family) => (
    <section key={family.id} className="family-block">
      <h3 className="family-title">
        {family.common || family.name}
        {family.common && <span className="scientific">{family.name}</span>}
        <span className="family-count">{family.items.length}</span>
      </h3>
      <CardGrid items={family.items} />
    </section>
  ))
}

function TreeView({ items }) {
  const orders = useMemo(() => groupBy(items, 'order'), [items])
  return (
    <div className="tree">
      {orders.map((order) => (
        <details key={order.id} className="tree-order">
          <summary>
            <strong>{order.common || order.name}</strong>
            {order.common && <span className="scientific">{order.name}</span>}
            <span className="family-count">{order.items.length}</span>
          </summary>
          {groupBy(order.items, 'family').map((family) => (
            <details key={family.id} className="tree-family">
              <summary>
                {family.common || family.name}
                {family.common && <span className="scientific">{family.name}</span>}
                <span className="family-count">{family.items.length}</span>
              </summary>
              <CardGrid items={family.items} />
            </details>
          ))}
        </details>
      ))}
    </div>
  )
}

function SpeciesExplorer({ state }) {
  const { status, data, error } = useMergedData(state.ids, 'species.json')
  const [params, setParams] = useSearchParams()
  const [shown, setShown] = useState(PAGE)
  const group = params.get('group') || ''
  const kind = params.get('kind') || kindOfGroup(group) || 'vertebrate'
  const text = params.get('q') || ''
  const origin = params.get('origin') || ''
  const threatened = params.get('threatened') === '1'
  const dangerous = params.get('dangerous') === '1'
  const view = params.get('view') || (group ? 'family' : 'list')
  const sort = params.get('sort') || 'known'
  const parkSlug = params.get('park') || ''
  const parksData = useMergedData(state.ids, 'parks.json')
  const newOnly = params.get('new') === '1'
  const parkData = useData(parkSlug ? `parks/${parkSlug}.json` : 'states.json')
  const parkSet = useMemo(() => (parkSlug && parkData.data?.wildlife ? new Set(parkData.data.wildlife.species.map((entry) => entry.slug)) : null), [parkSlug, parkData.data])

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
    setShown(PAGE)
  }

  const everything = data?.species || []
  const kindCounts = useMemo(() => countKinds(everything), [everything])
  const all = useMemo(() => everything.filter((item) => (item.kind || 'vertebrate') === kind), [everything, kind])
  const counts = useMemo(() => Object.fromEntries((data?.groups || []).map((item) => [item.id, all.filter((s) => s.group === item.id).length])), [data, all])
  const filtered = useMemo(() => {
    const terms = normalizeText(text).split(' ').filter(Boolean)
    const list = all.filter((item) => (
      (!parkSlug || (parkSet && parkSet.has(item.slug))) &&
      (!newOnly || item.isNew) &&
      (!group || item.group === group) &&
      (!threatened || (item.threatened && item.establishment !== 'introduced')) &&
      (!dangerous || item.dangerous) &&
      (!origin || (origin === 'native' ? ['native', 'endemic'].includes(item.establishment) : item.establishment === origin)) &&
      terms.every((term) => normalizeText(`${item.name} ${item.scientificName}`).includes(term))
    ))
    return sort === 'az' ? [...list].sort((a, b) => a.name.localeCompare(b.name)) : list
  }, [all, group, threatened, dangerous, origin, text, sort, parkSlug, parkSet, newOnly])
  const newCount = everything.filter((item) => item.isNew).length
  const kindGroups = (data?.groups || []).filter((item) => (item.kind || 'vertebrate') === kind)
  const switchKind = (next) => {
    const nextParams = new URLSearchParams(params)
    nextParams.set('kind', next)
    nextParams.delete('group')
    setParams(nextParams, { replace: true })
    setShown(PAGE)
  }

  if (status === 'loading') return <Skeleton count={10} />
  if (status === 'error') return <p className="error-text" role="alert">{error}</p>

  return (
    <>
      <div className="filters">
        <div className="kind-tabs" role="tablist" aria-label={t('species.kinds')}>
          {KINDS.filter((item) => kindCounts[item]).map((item) => (
            <button key={item} type="button" role="tab" aria-selected={kind === item} className={kind === item ? 'is-active' : ''} onClick={() => switchKind(item)}>
              {t(`kind.${item}`)} <span>{kindCounts[item].toLocaleString('en-US')}</span>
            </button>
          ))}
        </div>
        <div className="chip-row" role="group" aria-label={t('species.filterGroup')}>
          <button type="button" className={`chip ${!group ? 'is-active' : ''}`} aria-pressed={!group} onClick={() => setParam('group', '')}>
            {t('parks.allTypes')} <span>{all.length}</span>
          </button>
          {kindGroups.filter((item) => counts[item.id]).map((item) => (
            <button key={item.id} type="button" className={`chip ${group === item.id ? 'is-active' : ''}`} aria-pressed={group === item.id} onClick={() => setParam('group', group === item.id ? '' : item.id)}>
              <span className="chip-icon" aria-hidden="true">{GROUP_ICONS[item.id]}</span>{t(`group.${item.id}`)} <span>{counts[item.id]}</span>
            </button>
          ))}
        </div>
        <div className="filter-row">
          <label className="field">
            <span>{t('parks.filterName')}</span>
            <input type="search" value={text} placeholder={t('species.filterNamePlaceholder')} onChange={(event) => setParam('q', event.target.value)} />
          </label>
          <label className="field">
            <span>{t('species.filterOrigin')}</span>
            <select value={origin} onChange={(event) => setParam('origin', event.target.value)}>
              <option value="">{t('species.originAll')}</option>
              <option value="native">{t('species.native')}</option>
              <option value="introduced">{t('species.introduced')}</option>
            </select>
          </label>
          <label className="field">
            <span>{t('species.filterPark')}</span>
            <select value={parkSlug} onChange={(event) => setParam('park', event.target.value)}>
              <option value="">{t('species.parkAll')}</option>
              {(parksData.data?.parks || []).filter((park) => park.speciesCount).sort((a, b) => a.name.localeCompare(b.name)).map((park) => (
                <option key={park.slug} value={park.slug}>{park.name}</option>
              ))}
            </select>
          </label>
          {newCount > 0 && (
            <label className="check">
              <input type="checkbox" checked={newOnly} onChange={(event) => setParam('new', event.target.checked ? '1' : '')} />
              {t('species.filterNew', { n: newCount })}
            </label>
          )}
          <label className="check">
            <input type="checkbox" checked={threatened} onChange={(event) => setParam('threatened', event.target.checked ? '1' : '')} />
            {t('species.filterThreatened')}
          </label>
          <label className="check">
            <input type="checkbox" checked={dangerous} onChange={(event) => setParam('dangerous', event.target.checked ? '1' : '')} />
            {t('species.filterDangerous')}
          </label>
          <div className="view-toggle" role="group" aria-label={t('parks.view')}>
            {['list', 'family', 'tree'].map((key) => (
              <button key={key} type="button" aria-pressed={view === key} className={view === key ? 'is-active' : ''} onClick={() => setParam('view', key)}>
                {t(`species.view.${key}`)}
              </button>
            ))}
          </div>
        </div>
        <div className="result-line">
          <p className="result-count" role="status">{t('species.count', { n: filtered.length })}</p>
          {view === 'list' && (
            <label className="sort-field">
              {t('species.sort')}{' '}
              <select value={sort} onChange={(event) => setParam('sort', event.target.value === 'known' ? '' : event.target.value)}>
                <option value="known">{t('species.sortKnown')}</option>
                <option value="az">{t('species.sortAz')}</option>
              </select>
            </label>
          )}
        </div>
      </div>

      {filtered.length === 0 && <p className="empty-note">{t('species.none')}</p>}
      {view === 'family' && <FamilyView items={filtered} />}
      {view === 'tree' && <TreeView items={filtered} />}
      {view === 'list' && (
        <>
          <CardGrid items={filtered.slice(0, shown)} />
          {shown < filtered.length && (
            <div className="more-row">
              <button type="button" className="button-ghost" onClick={() => setShown(shown + PAGE)}>
                {t('species.showMore', { n: Math.min(PAGE, filtered.length - shown) })}
              </button>
            </div>
          )}
        </>
      )}
      <p className="data-note">{t('species.dataNote', { date: data.generatedAt })}</p>
    </>
  )
}

export default function SpeciesListPage() {
  const { status, scope, active } = useScope()
  usePageTitle(scope ? t('species.titleState', { state: scope.name }) : t('species.title'))
  if (status === 'missing') return <NotFound />
  if (!scope) return <div className="section-inner section"><Skeleton count={8} /></div>
  const body = (
    <>
      <PageHeader kicker={scope.all ? t('scope.kickerAll') : scope.name} title={scope.all ? t('species.titleAll') : t('species.titleState', { state: scope.name })}>
        <p className="page-lead">{t('species.lead')}</p>
        <ScopeSwitcher base="species" active={active} />
        <div className="header-actions"><RandomButton kind="species" label={t('daily.randomAnimal')} /></div>
      </PageHeader>
      <div className="section-inner section-tight">
        <SpeciesExplorer key={scope.ids.join(',')} state={scope} />
      </div>
    </>
  )
  return scope.all ? body : <StateGate>{() => body}</StateGate>
}
