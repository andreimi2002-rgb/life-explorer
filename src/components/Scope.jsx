import React from 'react'
import { NavLink, useParams } from 'react-router-dom'
import { useStates } from '../data.js'
import { t } from '../i18n.js'

/**
 * What a list page shows: every available state together ("All states"), or one state.
 * Returns { status, scope } where scope = { all, ids, codes, name, slug, code, state }.
 */
export function useScope() {
  const { stateSlug } = useParams()
  const { status, states } = useStates()
  const active = states.filter((state) => state.status === 'active')
  if (status !== 'success') return { status, scope: null, active }
  if (!stateSlug) {
    return {
      status,
      active,
      scope: { all: true, ids: active.map((s) => s.id), codes: active.map((s) => s.code), name: t('scope.all'), slug: '', code: '' },
    }
  }
  const state = states.find((s) => s.slug === stateSlug)
  if (!state) return { status: 'missing', scope: null, active }
  return { status, active, scope: { all: false, ids: [state.id], codes: [state.code], name: state.name, slug: state.slug, code: state.code, state } }
}

/** "All states | Florida | Georgia" — switch between the combined view and one state. */
export function ScopeSwitcher({ base, active }) {
  if (active.length < 2) return null
  return (
    <nav className="kind-tabs scope-switcher" aria-label={t('scope.label')}>
      <NavLink to={`/${base}`} end className={({ isActive }) => (isActive ? 'is-active' : '')}>{t('scope.all')}</NavLink>
      {active.map((state) => (
        <NavLink key={state.code} to={`/states/${state.slug}/${base}`} className={({ isActive }) => (isActive ? 'is-active' : '')}>{state.name}</NavLink>
      ))}
    </nav>
  )
}

/** Small state codes on cards in the combined view. */
export function StateCodes({ codes }) {
  if (!codes?.length) return null
  return <span className="state-codes">{codes.map((code) => <span key={code}>{code}</span>)}</span>
}
