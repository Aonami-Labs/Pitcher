import React from 'react'
import { I } from '../icons.jsx'
import { TOTAL_WEIGHT } from '../rubric.js'

const BAND_CHIP = {
  success: 'chip-success',
  blue: 'chip-blue',
  warning: 'chip-warning',
  error: 'chip-error',
}
const BAND_FILL = {
  success: 'var(--success)',
  blue: 'var(--blue)',
  warning: 'var(--warning)',
  error: 'var(--error)',
}

export function ScoreCard({ result }) {
  const { score, band, breakdown } = result
  const fill = BAND_FILL[band.tone] || 'var(--blue)'

  return (
    <section className="card score-card">
      <div className="section-head">
        <div className="ch-titles">
          <span className="eyebrow">Readiness score</span>
          <span className="h-card"><I.Gauge size={15} /> Score breakdown</span>
        </div>
        <span className="section-note muted">Summed from the rubric — reproducible</span>
      </div>

      <div className="score-hero">
        <div className="score-number">
          <span className="score-num mono" style={{ color: fill }}>{score}</span>
          <span className="score-denom mono">/ {TOTAL_WEIGHT}</span>
        </div>
        <span className={`chip ${BAND_CHIP[band.tone] || 'chip-blue'} band-chip`}>{band.label}</span>
      </div>

      <ul className="bars">
        {breakdown.map((b) => {
          const pct = Math.round((b.earned / b.weight) * 100)
          return (
            <li className="bar-row" key={b.id}>
              <div className="bar-top">
                <span className="bar-label">{b.label}</span>
                <span className="bar-val mono">{b.earned}<span className="muted"> / {b.weight}</span></span>
              </div>
              <div className="bar-track">
                <span className="bar-fill" style={{ width: `${pct}%`, background: fill }} />
              </div>
              {b.justification && <span className="bar-just muted">{b.justification}</span>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
