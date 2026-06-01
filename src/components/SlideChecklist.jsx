import React from 'react'
import { I } from '../icons.jsx'
import { STATUS } from '../rubric.js'

const META = {
  [STATUS.PRESENT]: { chip: 'chip-success', icon: I.Check, label: 'Present' },
  [STATUS.WEAK]: { chip: 'chip-warning', icon: I.AlertTriangle, label: 'Weak' },
  [STATUS.MISSING]: { chip: 'chip-error', icon: I.Minus, label: 'Missing' },
}

export function SlideChecklist({ items, scored, onSelectSlide }) {
  return (
    <section className="card card-flat checklist-card">
      <div className="section-head">
        <div className="ch-titles">
          <span className="eyebrow">Slide coverage</span>
          <span className="h-card"><I.List size={15} /> Expected slides</span>
        </div>
        <span className="section-note muted">
          {scored ? 'Confirmed by review' : 'Best-effort match · runs with no key'}
        </span>
      </div>

      <ul className="checklist">
        {items.map((it) => {
          const m = META[it.status] || META[STATUS.MISSING]
          const StatusIcon = m.icon
          const clickable = it.slideIndex != null
          return (
            <li
              key={it.id}
              className={`check-row ${it.status === STATUS.MISSING ? 'is-missing' : ''} ${clickable ? 'is-link' : ''}`}
              onClick={() => clickable && onSelectSlide(it.slideIndex)}
            >
              <span className={`check-status ${m.chip}`}><StatusIcon size={12} /></span>
              <span className="check-main">
                <span className="check-label">{it.label}</span>
                <span className="check-blurb muted">{it.note || it.blurb}</span>
              </span>
              <span className="check-ref">
                {it.slideIndex != null ? (
                  <span className="ref-pill mono">Slide {it.slideIndex}</span>
                ) : (
                  <span className="ref-pill ref-empty mono">—</span>
                )}
                {clickable && <I.ChevronRight size={14} />}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
