import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { loadData, useData } from '../data.js'
import { t } from '../i18n.js'
import { itemUrl } from '../search.js'
import ParkCard from './ParkCard.jsx'
import SpeciesCard from './SpeciesCard.jsx'

/** Day number in the visitor's own calendar, so the pick changes at local midnight. */
export function dayNumber(date = new Date()) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000)
}

export function pickOfTheDay(list, date = new Date()) {
  return list.length ? list[dayNumber(date) % list.length] : null
}

/** "Random animal" / "Random park": any species or park of the atlas, a new one each click. */
export function RandomButton({ kind, label, className = 'button-ghost' }) {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const go = async () => {
    setBusy(true)
    try {
      const { items } = await loadData('search-index.json')
      const pool = items.filter((item) => item.kind === kind && !window.location.pathname.endsWith(`/${item.slug}`))
      const choice = pool[Math.floor(Math.random() * pool.length)]
      if (choice) navigate(itemUrl(choice))
    } finally {
      setBusy(false)
    }
  }
  return (
    <button type="button" className={`${className} random-button`} onClick={go} disabled={busy}>
      <span aria-hidden="true">⟳</span> {label}
    </button>
  )
}

/** Animal of the day and Park of the day, plus the random buttons. */
export default function OfTheDay() {
  const { status, data } = useData('daily.json')
  if (status !== 'success') return null
  const animal = pickOfTheDay(data.species)
  const park = pickOfTheDay(data.parks)
  if (!animal && !park) return null
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  return (
    <section className="section of-the-day">
      <div className="section-inner">
        <span className="kicker">{today}</span>
        <div className="otd-grid">
          {animal && (
            <div className="otd-item">
              <h2 className="otd-title">{t('daily.animal')}</h2>
              <SpeciesCard item={animal} />
              <RandomButton kind="species" label={t('daily.randomAnimal')} />
            </div>
          )}
          {park && (
            <div className="otd-item">
              <h2 className="otd-title">{t('daily.park')}</h2>
              <ParkCard park={park} />
              <RandomButton kind="park" label={t('daily.randomPark')} />
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
