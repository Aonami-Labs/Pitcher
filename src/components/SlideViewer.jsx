import React from 'react'
import { I } from '../icons.jsx'

export function SlideViewer({ deck, selected, onSelect, feedbackBySlide }) {
  const slide = deck.slides.find((s) => s.index === selected) || deck.slides[0]
  const related = feedbackBySlide?.[slide.index] || []

  return (
    <section className="card slide-viewer" id="slide-viewer">
      <div className="section-head">
        <div className="ch-titles">
          <span className="eyebrow">Slides</span>
          <span className="h-card"><I.Slides size={15} /> Slide viewer</span>
        </div>
        <span className="section-note muted">{deck.meta.slideCount} slides</span>
      </div>

      <div className="sv-strip" role="tablist">
        {deck.slides.map((s) => (
          <button
            key={s.index}
            role="tab"
            aria-selected={s.index === slide.index}
            className={`sv-thumb ${s.index === slide.index ? 'active' : ''}`}
            onClick={() => onSelect(s.index)}
            title={s.title || `Slide ${s.index}`}
          >
            {s.thumbnail ? (
              <img src={s.thumbnail} alt={`Slide ${s.index}`} />
            ) : (
              <span className="sv-thumb-fallback mono">{s.index}</span>
            )}
            <span className="sv-thumb-num mono">{s.index}</span>
          </button>
        ))}
      </div>

      <div className="sv-detail">
        <div className="sv-slide">
          {slide.thumbnail && (
            <img className="sv-slide-img" src={slide.thumbnail} alt={`Slide ${slide.index}`} />
          )}
          <div className="sv-text">
            <div className="sv-text-head">
              <span className="ref-pill mono">Slide {slide.index}</span>
              {slide.title && <span className="sv-title">{slide.title}</span>}
            </div>
            <pre className="sv-extracted">{slide.text || '(no extractable text on this slide)'}</pre>
            {slide.notes && (
              <div className="sv-notes">
                <span className="fact-subhead">Speaker notes</span>
                <p className="muted">{slide.notes}</p>
              </div>
            )}
          </div>
        </div>

        <div className="sv-feedback">
          <span className="fact-subhead">Feedback on this slide</span>
          {related.length ? (
            <ul className="sv-fb-list">
              {related.map((r, i) => (
                <li className="sv-fb-item" key={i}>
                  <span className="sv-fb-cat eyebrow-muted">{r.category}</span>
                  <span className="sv-fb-point">{r.point}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="sv-fb-empty muted">No feedback tied to this slide.</p>
          )}
        </div>
      </div>
    </section>
  )
}
