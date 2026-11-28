import React from 'react'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Twelve small bars, one per month; highlighted months are drawn in the accent colour. */
export default function MonthBars({ values, highlight = [], label }) {
  const max = Math.max(...values, 0) || 1
  return (
    <figure className="month-bars" aria-label={label}>
      <ol>
        {values.map((value, i) => {
          const best = highlight.includes(i + 1)
          return (
            <li key={MONTHS[i]} className={best ? 'is-best' : ''} title={`${MONTHS[i]}: ${Math.round((value / max) * 100)}%`}>
              <span className="bar" style={{ height: `${Math.max(4, (value / max) * 100)}%` }} />
              <span className="month">{MONTHS[i][0]}<span className="month-rest">{MONTHS[i].slice(1)}</span></span>
            </li>
          )
        })}
      </ol>
    </figure>
  )
}

export function monthNames(numbers) {
  return numbers.map((n) => MONTHS[n - 1]).join(', ')
}
