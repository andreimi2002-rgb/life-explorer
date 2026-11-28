import React, { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { loadData } from '../data.js'
import { t } from '../i18n.js'
import { itemUrl, searchItems } from '../search.js'

function SearchIcon() {
  return (
    <svg className="search-icon" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="10.8" cy="10.8" r="6.3" />
      <path d="m15.4 15.4 4.1 4.1" />
    </svg>
  )
}

export default function SearchBox({ variant = 'header', autoFocus = false }) {
  const [query, setQuery] = useState('')
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const listId = useId()
  const wrapper = useRef(null)

  const ensureIndex = () => {
    if (items || error) return
    loadData('search-index.json')
      .then((data) => setItems(data.items))
      .catch((loadError) => setError(loadError.message))
  }

  useEffect(() => { setQuery(''); setOpen(false) }, [pathname])
  useEffect(() => {
    const close = (event) => { if (!wrapper.current?.contains(event.target)) setOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])

  const results = useMemo(() => (items ? searchItems(items, query, 8) : []), [items, query])
  useEffect(() => setActive(0), [query])

  const choose = (item) => {
    setOpen(false)
    navigate(itemUrl(item))
  }

  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown') { event.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, results.length - 1)) }
    if (event.key === 'ArrowUp') { event.preventDefault(); setActive((i) => Math.max(i - 1, 0)) }
    if (event.key === 'Enter' && results[active]) { event.preventDefault(); choose(results[active]) }
    if (event.key === 'Escape') setOpen(false)
  }

  const showList = open && query.trim().length >= 2
  return (
    <div className={`search-box search-${variant}`} ref={wrapper}>
      <form role="search" onSubmit={(event) => event.preventDefault()}>
        <SearchIcon />
        <label className="visually-hidden" htmlFor={`${listId}-input`}>{t('search.label')}</label>
        <input
          id={`${listId}-input`}
          type="search"
          value={query}
          autoFocus={autoFocus}
          placeholder={t(variant === 'hero' ? 'search.placeholderHero' : 'search.placeholder')}
          autoComplete="off"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={showList && results[active] ? `${listId}-${active}` : undefined}
          onFocus={() => { ensureIndex(); setOpen(true) }}
          onChange={(event) => { ensureIndex(); setQuery(event.target.value); setOpen(true) }}
          onKeyDown={onKeyDown}
        />
      </form>
      {showList && (
        <ul className="search-results" id={listId} role="listbox">
          {error && <li className="search-note">{error}</li>}
          {!error && !items && <li className="search-note">{t('search.loading')}</li>}
          {items && results.length === 0 && <li className="search-note">{t('search.none')}</li>}
          {results.map((item, index) => (
            <li
              key={`${item.kind}-${item.slug}`}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              className={index === active ? 'is-active' : ''}
              onPointerDown={(event) => { event.preventDefault(); choose(item) }}
              onPointerEnter={() => setActive(index)}
            >
              <span className={`search-kind kind-${item.kind}`}>{t(`search.kind.${item.kind}`)}</span>
              <span className="search-name">{item.name}</span>
              <span className="search-detail">{item.detail}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
