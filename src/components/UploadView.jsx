import React, { useRef, useState } from 'react'
import { I } from '../icons.jsx'
import { detectChecklist, checklistTotals } from '../rubric.js'

export function UploadView({ deck, parsing, hasKey, onFile, onLoadSample, onReview, onClear, onNeedKey }) {
  const [dragOver, setDragOver] = useState(false)
  const fileRef = useRef(null)

  const onDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) onFile(file)
  }

  if (deck) return <DeckLoaded deck={deck} hasKey={hasKey} onReview={onReview} onClear={onClear} onNeedKey={onNeedKey} />

  return (
    <div className="ingest">
      <div className="card ingest-card">
        <div className="ingest-head">
          <span className="eyebrow">Upload</span>
          <h1 className="h-page">Upload a pitch deck</h1>
          <p className="ingest-sub muted">
            Drop a <span className="mono">.pdf</span> or <span className="mono">.pptx</span>. Pitcher
            reads it locally, checks it against the slides investors expect, and — with your own key —
            scores it and writes concrete, slide-by-slide feedback.
          </p>
        </div>

        <div
          className={`drop-zone ${dragOver ? 'drag' : ''} ${parsing ? 'busy' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => !parsing && fileRef.current?.click()}
          role="button"
          tabIndex={0}
        >
          <span className="drop-icon">{parsing ? <I.Refresh size={22} /> : <I.Upload size={22} />}</span>
          <span className="drop-text">
            {parsing ? 'Reading your deck…' : <>Drop a <span className="mono">.pdf</span> or <span className="mono">.pptx</span>, or click to browse</>}
          </span>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation"
            style={{ display: 'none' }}
            onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
          />
        </div>

        <div className="ingest-actions">
          <button className="btn btn-outline" disabled={parsing} onClick={onLoadSample}>
            <I.Doc size={14} /> Load sample deck
          </button>
          <span className="ingest-hint muted">Sample: a seed-stage deck with one slide missing.</span>
        </div>
      </div>
    </div>
  )
}

function DeckLoaded({ deck, hasKey, onReview, onClear, onNeedKey }) {
  const checklist = detectChecklist(deck)
  const totals = checklistTotals(checklist)

  return (
    <div className="ingest">
      <div className="card ingest-card">
        <div className="card-head">
          <div className="ch-titles">
            <span className="eyebrow">Deck loaded</span>
            <span className="loaded-name">{deck.meta.filename}</span>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClear}>
            <I.X size={13} /> Replace
          </button>
        </div>

        <div className="loaded-meta">
          <span className="chip chip-grey"><I.Slides size={12} /> {deck.meta.slideCount} slides</span>
          <span className="chip chip-grey">{deck.meta.kind.toUpperCase()}</span>
          <span className="chip chip-success">{totals.present} present</span>
          {totals.weak > 0 && <span className="chip chip-warning">{totals.weak} weak</span>}
          {totals.missing > 0 && <span className="chip chip-error">{totals.missing} missing</span>}
          {!deck.meta.hasThumbnails && (
            <span className="chip chip-grey" title="PPTX previews aren't rendered in this version"><I.Image size={12} /> no previews</span>
          )}
        </div>

        <div className="thumb-strip" role="list">
          {deck.slides.map((s) => (
            <div className="thumb" role="listitem" key={s.index} title={s.title || `Slide ${s.index}`}>
              {s.thumbnail ? (
                <img src={s.thumbnail} alt={`Slide ${s.index}`} />
              ) : (
                <div className="thumb-fallback">
                  <span className="thumb-fallback-title">{s.title || `Slide ${s.index}`}</span>
                </div>
              )}
              <span className="thumb-num mono">{s.index}</span>
            </div>
          ))}
        </div>

        <div className="ingest-actions loaded-actions">
          <button className="btn btn-blue" onClick={onReview}>
            <I.Sparkle size={15} /> Review deck <I.ArrowRight size={14} />
          </button>
          {!hasKey && (
            <span className="ingest-hint muted">
              The checklist is ready now. <button className="link-btn" onClick={onNeedKey}>Add an API key</button> to score the deck and get feedback.
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
