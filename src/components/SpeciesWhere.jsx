import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { t } from '../i18n.js'
import { PARK_TYPE_COLORS } from '../parks.js'
import { PendingNotice } from './Layout.jsx'
import MonthBars, { monthNames } from './MonthBars.jsx'

const SHOWN = 8

/** "Where to see it": best months in the state and the parks where the species is observed. */
export default function SpeciesWhere({ item, states }) {
  const [expanded, setExpanded] = useState(false)
  const allEntries = Object.entries(item.states)
  // Several states: one tab per state, the state where it is seen most first.
  const sorted = [...allEntries].sort((a, b) => (b[1].observations || 0) - (a[1].observations || 0))
  const [tab, setTab] = useState(sorted[0]?.[0])
  if (!allEntries.some(([, value]) => value.parks || value.months)) {
    return <PendingNotice>{t('speciesPage.wherePending')}</PendingNotice>
  }
  const entries = sorted.filter(([code]) => sorted.length === 1 || code === tab)
  const tabs = sorted.length > 1 && (
    <div className="kind-tabs state-tabs" role="tablist" aria-label={t('speciesPage.stateTabs')}>
      {sorted.map(([code]) => (
        <button key={code} type="button" role="tab" aria-selected={tab === code} className={tab === code ? 'is-active' : ''} onClick={() => { setTab(code); setExpanded(false) }}>
          {states.find((entry) => entry.code === code)?.name || code}
        </button>
      ))}
    </div>
  )
  return [tabs, ...entries.map(([code, value]) => {
    const stateName = states.find((entry) => entry.code === code)?.name || code
    const parks = value.parks || []
    const shown = expanded ? parks : parks.slice(0, SHOWN)
    const max = parks[0]?.count || 1
    return (
      <div key={code} className="where-block">
        {value.months?.index && (
          <>
            <h3 className="subheading">
              {value.months.best.length
                ? t('speciesPage.bestMonths', { months: monthNames(value.months.best), state: stateName })
                : t('speciesPage.allYear', { state: stateName })}
            </h3>
            <MonthBars values={value.months.index} highlight={value.months.best} label={t('speciesPage.monthsLabel')} />
            <p className="attribution">{t('speciesPage.monthsNote')}</p>
          </>
        )}
        <h3 className="subheading">{t('speciesPage.parksTitle', { n: parks.length, state: stateName })}</h3>
        {parks.length === 0 ? (
          <p className="muted">{t('speciesPage.noParks')}</p>
        ) : (
          <>
            <ol className="park-rank">
              {shown.map((park) => (
                <li key={park.slug}>
                  <Link to={`/parks/${park.slug}`}>
                    <span className="park-rank-name">
                      <i className="chip-dot" style={{ '--type-color': PARK_TYPE_COLORS[park.type] }} aria-hidden="true" />
                      {park.name}
                    </span>
                    <span className="park-rank-bar" aria-hidden="true"><span style={{ width: `${Math.max(3, (park.count / max) * 100)}%` }} /></span>
                    <span className="park-rank-count">{t('speciesPage.observationsShort', { n: park.count.toLocaleString('en-US') })}</span>
                  </Link>
                </li>
              ))}
            </ol>
            {parks.length > SHOWN && (
              <div className="more-row">
                <button type="button" className="button-ghost" onClick={() => setExpanded(!expanded)}>
                  {expanded ? t('park.showFewer') : t('speciesPage.showAllParks', { n: parks.length })}
                </button>
              </div>
            )}
          </>
        )}
        <p className="attribution">{t('speciesPage.parksNote')}</p>
      </div>
    )
  })]
}
