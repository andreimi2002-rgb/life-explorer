import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useData, useStates } from '../data.js'
import { t } from '../i18n.js'
import { GROUP_ICONS } from '../species.js'
import MonthBars from './MonthBars.jsx'
import { PendingNotice } from './Layout.jsx'
import SpeciesCard from './SpeciesCard.jsx'

const SHOWN = 12

/** "Animals that live here": the park's species grouped by class, most observed first. */
export default function ParkWildlife({ park }) {
  const { states } = useStates()
  const state = states.find((item) => park.states.includes(item.code))
  const { status, data } = useData(state ? `states/${state.id}/species.json` : 'states.json')
  const [group, setGroup] = useState('')
  const [expanded, setExpanded] = useState(false)

  const joined = useMemo(() => {
    if (!data?.species || !park.wildlife) return []
    const bySlug = new Map(data.species.map((item) => [item.slug, item]))
    const maxLog = Math.log10((park.wildlife.species[0]?.count || 1) + 1)
    // Owner's rule: best-known animals first. Half how often it is seen here, half how well known it is.
    return park.wildlife.species
      .map((entry) => (bySlug.has(entry.slug) ? { ...bySlug.get(entry.slug), hereCount: entry.count } : null))
      .filter(Boolean)
      .map((item) => ({ ...item, hereScore: 0.5 * (Math.log10(item.hereCount + 1) / maxLog) + 0.5 * (item.prominence / 1000) }))
      .sort((a, b) => b.hereScore - a.hereScore)
  }, [data, park])

  if (!park.wildlife) return <PendingNotice>{t('park.wildlifePending')}</PendingNotice>
  if (status === 'loading') return <p className="muted" role="status">{t('common.loading')}</p>
  if (!joined.length) return <p className="muted">{t('park.wildlifeNone')}</p>

  const groups = (data.groups || []).filter((item) => park.wildlife.byGroup[item.id])
  const signature = (park.wildlife.signature || []).map((slug) => joined.find((item) => item.slug === slug)).filter(Boolean)
  const visible = joined.filter((item) => !group || item.group === group)
  const shown = expanded ? visible : visible.slice(0, SHOWN)
  return (
    <>
      {signature.length > 0 && (
        <>
          <h3 className="subheading">{t('park.signatureTitle')}</h3>
          <p className="small-text">{t('park.signatureLead')}</p>
          <ul className="species-grid compact-grid signature-grid">
            {signature.map((item) => (
              <li key={item.slug}>
                <SpeciesCard item={item} note={t('park.observedHere', { n: item.hereCount.toLocaleString('en-US') })} />
              </li>
            ))}
          </ul>
          <h3 className="subheading">{t('park.allAnimalsTitle')}</h3>
        </>
      )}
      <p className="small-text">
        {t('park.wildlifeLead', { n: joined.length, obs: park.wildlife.observations.toLocaleString('en-US') })}
      </p>
      <div className="chip-row compact">
        <button type="button" className={`chip ${!group ? 'is-active' : ''}`} aria-pressed={!group} onClick={() => { setGroup(''); setExpanded(false) }}>
          {t('parks.allTypes')} <span>{joined.length}</span>
        </button>
        {groups.map((item) => (
          <button key={item.id} type="button" className={`chip ${group === item.id ? 'is-active' : ''}`} aria-pressed={group === item.id} onClick={() => { setGroup(item.id); setExpanded(false) }}>
            <span className="chip-icon" aria-hidden="true">{GROUP_ICONS[item.id]}</span>{t(`group.${item.id}`)} <span>{park.wildlife.byGroup[item.id]}</span>
          </button>
        ))}
      </div>
      <ul className="species-grid compact-grid">
        {shown.map((item) => (
          <li key={item.slug}>
            <SpeciesCard item={item} note={t('park.observedHere', { n: item.hereCount.toLocaleString('en-US') })} />
          </li>
        ))}
      </ul>
      {visible.length > SHOWN && (
        <div className="more-row">
          <button type="button" className="button-ghost" onClick={() => setExpanded(!expanded)}>
            {expanded ? t('park.showFewer') : t('park.showAllSpecies', { n: visible.length })}
          </button>
        </div>
      )}
      {state && (
        <p className="small-text">
          <Link className="text-link" to={`/states/${state.slug}/species?park=${park.slug}`}>{t('park.openInList')} →</Link>
        </p>
      )}
      <h3 className="subheading">{t('park.monthsTitle')}</h3>
      <MonthBars values={park.wildlife.months} label={t('park.monthsTitle')} />
      <p className="attribution">{t('park.wildlifeSource')}</p>
    </>
  )
}
