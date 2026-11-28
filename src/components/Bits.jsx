import React, { useState } from 'react'
import { t } from '../i18n.js'

/** Placeholder cards while data loads. */
export function Skeleton({ count = 8, line = false }) {
  return (
    <div className={`skeleton ${line ? 'is-line' : ''}`} role="status" aria-label={t('common.loading')}>
      {Array.from({ length: count }, (_, i) => <span key={i} />)}
    </div>
  )
}

/** Long text, shortened with a soft fade until the reader asks for more. */
export function ReadMore({ text, limit = 650 }) {
  const long = text.length > limit
  const [open, setOpen] = useState(!long)
  return (
    <div className={`read-more ${open ? '' : 'is-collapsed'}`}>
      <p className="lead-text">{text}</p>
      {long && (
        <button type="button" className="read-more-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? t('common.readLess') : t('common.readMore')}
        </button>
      )}
    </div>
  )
}
