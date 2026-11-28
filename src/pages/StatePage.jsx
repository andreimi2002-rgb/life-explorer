import React from 'react'
import { Link, useParams } from 'react-router-dom'
import { PendingNotice, TopoLines, usePageTitle } from '../components/Layout.jsx'
import { useStates } from '../data.js'
import { t } from '../i18n.js'
import NotFound from './NotFound.jsx'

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

export default function StatePage() {
  const { state } = useStateBySlug()
  usePageTitle(state?.name)
  return (
    <StateGate>
      {(active) => (
        <>
          <PageHeader kicker={t('state.kicker')} title={active.name} />
          <div className="section-inner section state-sections">
            <section className="panel">
              <h2>{t('state.parksTitle')}</h2>
              <PendingNotice>{t('state.parksPending', { state: active.name })}</PendingNotice>
              <Link className="text-link" to={`/states/${active.slug}/parks`}>{t('state.viewParks')} →</Link>
            </section>
            <section className="panel">
              <h2>{t('state.speciesTitle')}</h2>
              <PendingNotice>{t('state.speciesPending', { state: active.name })}</PendingNotice>
              <Link className="text-link" to="/species">{t('state.viewSpecies')} →</Link>
            </section>
          </div>
        </>
      )}
    </StateGate>
  )
}
