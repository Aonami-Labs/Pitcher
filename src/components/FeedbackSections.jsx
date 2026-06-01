import React, { useState } from 'react'
import { I } from '../icons.jsx'
import { CATEGORIES } from '../rubric.js'

const LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]))

// Renders a "Slide 4:" prefix as a clickable ref when the point names a slide.
function FeedbackPoint({ fb, onSelectSlide }) {
  return (
    <li className="fb-point">
      <span className="fb-bullet" />
      <span className="fb-text">
        {fb.slide != null && (
          <button className="fb-ref mono" onClick={() => onSelectSlide(fb.slide)}>Slide {fb.slide}</button>
        )}
        {fb.point}
      </span>
    </li>
  )
}

export function FeedbackSections({ categories, breakdown, onSelectSlide }) {
  const byId = Object.fromEntries((breakdown || []).map((b) => [b.id, b]))
  const ordered = CATEGORIES.map((c) => categories.find((x) => x.id === c.id)).filter(Boolean)
  const [open, setOpen] = useState(() => new Set(ordered.map((c) => c.id)))

  const toggle = (id) =>
    setOpen((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })

  return (
    <section className="card card-flat feedback-card">
      <div className="section-head fb-head">
        <div className="ch-titles">
          <span className="eyebrow">Feedback</span>
          <span className="h-card"><I.List size={15} /> By category</span>
        </div>
        <span className="section-note muted">Every point cites a slide</span>
      </div>

      <div className="fb-sections">
        {ordered.map((cat) => {
          const meta = LABEL[cat.id] || { label: cat.id, weight: 0 }
          const b = byId[cat.id]
          const isOpen = open.has(cat.id)
          const weak = b && b.earned / meta.weight < 0.5
          return (
            <div className={`fb-section ${isOpen ? 'open' : ''}`} key={cat.id}>
              <button className="fb-section-head" onClick={() => toggle(cat.id)} aria-expanded={isOpen}>
                <span className="fb-sh-left">
                  <I.ChevronRight size={15} className={`fb-chevron ${isOpen ? 'open' : ''}`} />
                  <span className="fb-sh-label">{meta.label}</span>
                  {weak && <span className="chip chip-warning">weak</span>}
                </span>
                {b && (
                  <span className="fb-sh-score mono">
                    {b.earned}<span className="muted"> / {meta.weight}</span>
                  </span>
                )}
              </button>
              {isOpen && (
                <div className="fb-body">
                  {b?.justification && <p className="fb-just muted">{b.justification}</p>}
                  <ul className="fb-points">
                    {cat.feedback.length ? (
                      cat.feedback.map((fb, i) => (
                        <FeedbackPoint key={i} fb={fb} onSelectSlide={onSelectSlide} />
                      ))
                    ) : (
                      <li className="fb-point muted">No specific feedback for this category.</li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
