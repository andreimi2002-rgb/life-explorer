import React from 'react'
import { ExternalIcon, usePageTitle } from '../components/Layout.jsx'
import { t } from '../i18n.js'
import { SOURCES } from '../sources.js'
import { PageHeader } from './StatePage.jsx'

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
