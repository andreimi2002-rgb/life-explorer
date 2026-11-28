import React from 'react'
import { Link } from 'react-router-dom'
import { ExternalIcon, PendingNotice, usePageTitle } from '../components/Layout.jsx'
import { t } from '../i18n.js'
import { SOURCES } from '../sources.js'
import { PageHeader, StateGate, useStateBySlug } from './StatePage.jsx'

export function ParksPage() {
  const { state } = useStateBySlug()
  usePageTitle(state ? t('parks.title', { state: state.name }) : '')
  return (
    <StateGate>
      {(active) => (
        <>
          <PageHeader kicker={active.name} title={t('parks.title', { state: active.name })} />
          <div className="section-inner section">
            <PendingNotice>{t('parks.pending')}</PendingNotice>
          </div>
        </>
      )}
    </StateGate>
  )
}

export function SpeciesListPage() {
  usePageTitle(t('species.title'))
  return (
    <>
      <PageHeader title={t('species.title')} />
      <div className="section-inner section">
        <PendingNotice>{t('species.pending')}</PendingNotice>
      </div>
    </>
  )
}

export function ParkPage() {
  usePageTitle(t('nav.parks'))
  return (
    <div className="section-inner section">
      <PendingNotice>{t('park.pending')}</PendingNotice>
      <Link className="text-link" to="/">← {t('common.back')}</Link>
    </div>
  )
}

export function SpeciesPage() {
  usePageTitle(t('nav.species'))
  return (
    <div className="section-inner section">
      <PendingNotice>{t('speciesPage.pending')}</PendingNotice>
      <Link className="text-link" to="/">← {t('common.back')}</Link>
    </div>
  )
}

export function SourcesPage() {
  usePageTitle(t('sources.title'))
  return (
    <>
      <PageHeader title={t('sources.title')}>
        <p className="page-lead">{t('sources.lead')}</p>
      </PageHeader>
      <div className="section-inner section">
        <p className="rule-note">{t('sources.photoRule')}</p>
        <ul className="source-list">
          {SOURCES.map((source) => (
            <li key={source.name} className="source-card">
              <div className="source-head">
                <a href={source.url} target="_blank" rel="noreferrer">
                  <strong>{source.name}</strong><ExternalIcon />
                </a>
                <span className={`source-status is-${source.status}`}>
                  {t(`sources.status.${source.status}`)}
                </span>
              </div>
              <p>{source.use}</p>
              <p className="source-licence">{source.licence}</p>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
