import React from 'react'
import { Link } from 'react-router-dom'
import { usePageTitle } from '../components/Layout.jsx'
import { t } from '../i18n.js'

export default function NotFound() {
  usePageTitle(t('notFound.title'))
  return (
    <div className="section-inner section not-found">
      <span className="not-found-mark" aria-hidden="true">✕</span>
      <h1>{t('notFound.title')}</h1>
      <p>{t('notFound.text')}</p>
      <Link className="button-primary" to="/">← {t('common.back')}</Link>
    </div>
  )
}
