// Light / dark theme. 'auto' follows the device; the choice is remembered on this device.
import { useEffect, useState } from 'react'

const KEY = 'wildlife-atlas-theme'
const media = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null

export function storedChoice() {
  try {
    const value = localStorage.getItem(KEY)
    return ['light', 'dark'].includes(value) ? value : 'auto'
  } catch {
    return 'auto'
  }
}

export function resolveTheme(choice = storedChoice()) {
  if (choice === 'light' || choice === 'dark') return choice
  return media?.matches ? 'dark' : 'light'
}

export function applyTheme(choice = storedChoice()) {
  const theme = resolveTheme(choice)
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0f1a15' : '#1f4d3a')
  window.dispatchEvent(new CustomEvent('themechange', { detail: theme }))
  return theme
}

/** Current theme ('light' | 'dark'), updated when it changes. */
export function useTheme() {
  const [theme, setTheme] = useState(() => resolveTheme())
  useEffect(() => {
    const onChange = (event) => setTheme(event.detail)
    window.addEventListener('themechange', onChange)
    return () => window.removeEventListener('themechange', onChange)
  }, [])
  return theme
}

/** Auto → Light → Dark → Auto. */
export function useThemeChoice() {
  const [choice, setChoice] = useState(storedChoice)
  useEffect(() => {
    applyTheme(choice)
    try {
      if (choice === 'auto') localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, choice)
    } catch {
      // private mode: the choice lasts for this visit only
    }
    if (choice !== 'auto' || !media) return undefined
    const follow = () => applyTheme('auto')
    media.addEventListener('change', follow)
    return () => media.removeEventListener('change', follow)
  }, [choice])
  const next = () => setChoice((value) => (value === 'auto' ? 'light' : value === 'light' ? 'dark' : 'auto'))
  return { choice, next }
}
