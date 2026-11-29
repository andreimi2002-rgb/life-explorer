import React, { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { SITE } from '../config.js'
import { t } from '../i18n.js'
import { SOURCES } from '../sources.js'
import SearchBox from './SearchBox.jsx'
import { useThemeChoice } from '../theme.js'

export const ACTIVE_STATE = { slug: 'florida', name: 'Florida' }

const STATE_KEY = 'wildlife-atlas-state'
/** The state the visitor is exploring: the last state page opened (Florida by default). */
function useCurrentStateSlug(pathname) {
  const match = pathname.match(/^\/states\/([a-z-]+)/)
  if (match) {
    try { localStorage.setItem(STATE_KEY, match[1]) } catch { /* private mode */ }
    return match[1]
  }
  try { return localStorage.getItem(STATE_KEY) || ACTIVE_STATE.slug } catch { return ACTIVE_STATE.slug }
}

export function BrandMark() {
  // Original mark: a ridge line over water inside a compass ring.
  return (
    <svg className="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="18" className="brand-ring" />
      <path d="M7 24 L15 14 L20 19 L25 12 L33 24 Z" className="brand-ridge" />
      <path d="M8 28.5c3-1.6 5-1.6 8 0s5 1.6 8 0 5-1.6 8 0" className="brand-water" />
    </svg>
  )
}

export function ExternalIcon() {
  return (
    <svg className="external-icon" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M11.5 3.5h5v5M16.2 3.8 9 11M15 10.5v5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 3 15.5v-9A1.5 1.5 0 0 1 4.5 5h5" />
    </svg>
  )
}

// Decorative contour lines, drawn by hand (no map data).
export function TopoLines({ className = '' }) {
  const rings = [0, 1, 2, 3, 4, 5, 6, 7]
  return (
    <svg className={`topo-lines ${className}`} viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {rings.map((i) => (
        <path
          key={`a${i}`}
          d={`M${560 - i * 34},${250} C${560 - i * 34},${150 - i * 26} ${700 + i * 20},${120 - i * 30} ${760 + i * 22},${210 - i * 6} S${720 + i * 26},${390 + i * 22} ${640 + i * 6},${370 + i * 24} S${560 - i * 34},${330 + i * 10} ${560 - i * 34},${250} Z`}
        />
      ))}
      {rings.slice(0, 6).map((i) => (
        <path
          key={`b${i}`}
          d={`M${60 - i * 30},${120} C${120},${40 - i * 22} ${300 + i * 24},${60 - i * 18} ${320 + i * 30},${140} S${220 + i * 20},${260 + i * 26} ${120 - i * 10},${230 + i * 22} S${60 - i * 30},${170} ${60 - i * 30},${120} Z`}
        />
      ))}
    </svg>
  )
}

export function PendingNotice({ title, children }) {
  return (
    <div className="pending-notice" role="status">
      <span className="pending-badge">{t('pending.badge')}</span>
      {title && <h3>{title}</h3>}
      <p>{children}</p>
    </div>
  )
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE.name}` : `${SITE.name} · Animals and parks of the United States`
  }, [title])
}

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { choice, next } = useThemeChoice()
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  const { pathname } = useLocation()
  useEffect(() => { setMenuOpen(false) }, [pathname])

  const current = useCurrentStateSlug(pathname)
  const nav = [
    [`/states/${current}`, t('nav.states')],
    [`/states/${current}/parks`, t('nav.parks')],
    [`/states/${current}/species`, t('nav.species')],
    ['/sources', t('nav.sources')],
  ]

  return (
    <div className="app-shell">
      <ScrollToTop />
      <a className="skip-link" href="#main">Skip to content</a>
      <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="header-inner">
          <Link className="brand" to="/">
            <BrandMark />
            <span className="brand-text">
              <span className="brand-lead">{SITE.nameLead}</span>
              <span className="brand-rest">{SITE.nameRest}</span>
            </span>
          </Link>
          {pathname !== '/' && <SearchBox variant="header" />}
          <button
            type="button"
            className="theme-toggle"
            onClick={next}
            title={t(`theme.${choice}`)}
            aria-label={t(`theme.${choice}`)}
          >
            <span aria-hidden="true">{choice === 'dark' ? '☾' : choice === 'light' ? '☀' : '◐'}</span>
          </button>
          <button
            type="button"
            className="menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="main-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="visually-hidden">Menu</span>
            <span className="menu-bars" aria-hidden="true" />
          </button>
          <nav id="main-nav" className={`header-nav ${menuOpen ? 'is-open' : ''}`} aria-label={t('nav.menu')}>
            {nav.map(([to, label]) => (
              <NavLink key={to} to={to} end>{label}</NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main id="main">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <Link className="brand brand-on-dark" to="/">
              <BrandMark />
              <span className="brand-text">
                <span className="brand-lead">{SITE.nameLead}</span>
                <span className="brand-rest">{SITE.nameRest}</span>
              </span>
            </Link>
            <p>{t('footer.tagline')}</p>
            <p className="footer-small">{t('footer.independent')}</p>
          </div>
          <div className="footer-sources">
            <span className="eyebrow">{t('nav.sources')}</span>
            <ul>
              {SOURCES.map((source) => (
                <li key={source.name}>
                  <a href={source.url} target="_blank" rel="noreferrer">
                    {source.name}<ExternalIcon />
                  </a>
                </li>
              ))}
            </ul>
            <Link className="footer-link" to="/sources">{t('sources.title')} →</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
