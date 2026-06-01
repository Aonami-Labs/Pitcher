import React from 'react'
import { I } from '../icons.jsx'
import { ScoreCard } from './ScoreCard.jsx'
import { SlideChecklist } from './SlideChecklist.jsx'
import { FeedbackSections } from './FeedbackSections.jsx'
import { SlideViewer } from './SlideViewer.jsx'
import { CATEGORIES, TOTAL_WEIGHT } from '../rubric.js'

const CAT_LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]))

const BAND_CHIP = { success: 'chip-success', blue: 'chip-blue', warning: 'chip-warning', error: 'chip-error' }

export function ReportView({
  deck,
  checklist,
  review,
  scoreResult,
  reviewing,
  hasKey,
  selected,
  onSelectSlide,
  onReview,
  onNeedKey,
  onToast,
}) {
  const scored = Boolean(review && scoreResult)

  // Map every feedback point to the slide it cites, for the slide viewer.
  const feedbackBySlide = {}
  if (review) {
    for (const cat of review.categories) {
      for (const fb of cat.feedback) {
        if (fb.slide != null) {
          ;(feedbackBySlide[fb.slide] ||= []).push({ category: CAT_LABEL[cat.id] || cat.id, point: fb.point })
        }
      }
    }
  }

  const copyTopFixes = async () => {
    const fixes = review?.topFixes || []
    if (!fixes.length) return
    const text = fixes.map((f, i) => `${i + 1}. ${f}`).join('\n')
    try {
      await navigator.clipboard.writeText(text)
      onToast({ kind: 'success', msg: 'Top 3 fixes copied' })
    } catch {
      onToast({ kind: 'error', msg: "Couldn't copy to clipboard" })
    }
  }

  const downloadMarkdown = () => {
    const md = buildMarkdown(deck, checklist, review, scoreResult)
    const blob = new Blob([md], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${deck.meta.filename.replace(/\.[^.]+$/, '')}-review.md`
    a.click()
    URL.revokeObjectURL(url)
    onToast({ kind: 'success', msg: 'Report downloaded' })
  }

  return (
    <div className="report">
      <header className="report-head card">
        <div className="rh-left">
          <span className="rh-icon"><I.Slides size={20} /></span>
          <div className="rh-titles">
            <span className="rh-name">{deck.meta.filename}</span>
            <span className="rh-meta mono">{deck.meta.slideCount} slides · {deck.meta.kind.toUpperCase()}</span>
          </div>
        </div>
        <div className="rh-right">
          {scored ? (
            <div className="rh-score">
              <span className="rh-score-num mono">{scoreResult.score}<span className="rh-score-denom">/{TOTAL_WEIGHT}</span></span>
              <span className={`chip ${BAND_CHIP[scoreResult.band.tone]} band-chip`}>{scoreResult.band.label}</span>
            </div>
          ) : (
            <button
              className="btn btn-blue"
              disabled={reviewing}
              onClick={hasKey ? onReview : onNeedKey}
            >
              {reviewing ? <><I.Refresh size={15} /> Reviewing…</> : <><I.Sparkle size={15} /> {hasKey ? 'Review deck' : 'Add key to score'} <I.ArrowRight size={14} /></>}
            </button>
          )}
        </div>
      </header>

      {scored && (
        <div className="report-grid">
          <ScoreCard result={scoreResult} />
          <div className="report-rail">
            <TopFixes fixes={review.topFixes} reviewing={reviewing} />
            <div className="export-card card">
              <span className="fact-subhead">Export</span>
              <div className="export-row">
                <button className="btn btn-outline btn-sm" onClick={downloadMarkdown}><I.Download size={13} /> Download report</button>
                <button className="btn btn-outline btn-sm" onClick={copyTopFixes}><I.Copy size={13} /> Copy top 3</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {!scored && (
        <div className="score-pending card">
          <span className="sp-icon"><I.Gauge size={20} /></span>
          <div className="sp-body">
            <span className="sp-title">{reviewing ? 'Scoring your deck…' : 'Not yet scored'}</span>
            <span className="sp-sub muted">
              {reviewing
                ? 'Rating each category against the rubric and writing slide-by-slide feedback.'
                : hasKey
                  ? 'Run the review to score this deck and get concrete feedback.'
                  : 'The slide checklist below works with no key. Add an API key to score the deck.'}
            </span>
          </div>
          {!reviewing && (
            <button className="btn btn-blue" onClick={hasKey ? onReview : onNeedKey}>
              <I.Sparkle size={15} /> {hasKey ? 'Review deck' : 'Add key'}
            </button>
          )}
        </div>
      )}

      <SlideChecklist items={checklist} scored={scored} onSelectSlide={onSelectSlide} />

      {scored && (
        <FeedbackSections categories={review.categories} breakdown={scoreResult.breakdown} onSelectSlide={onSelectSlide} />
      )}

      <SlideViewer deck={deck} selected={selected} onSelect={onSelectSlide} feedbackBySlide={feedbackBySlide} />
    </div>
  )
}

function TopFixes({ fixes, reviewing }) {
  return (
    <section className="card topfix-card">
      <div className="section-head">
        <div className="ch-titles">
          <span className="eyebrow">Do these first</span>
          <span className="h-card"><I.Target size={15} /> Top 3 fixes</span>
        </div>
      </div>
      {fixes?.length ? (
        <ol className="topfix-list">
          {fixes.map((f, i) => (
            <li className="topfix-item" key={i}>
              <span className="topfix-num mono">{i + 1}</span>
              <span className="topfix-text">{f}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="muted">{reviewing ? 'Working on it…' : 'No fixes returned.'}</p>
      )}
    </section>
  )
}

// ---- Markdown export -------------------------------------------------------
function buildMarkdown(deck, checklist, review, scoreResult) {
  const lines = []
  lines.push(`# Pitch review — ${deck.meta.filename}`)
  lines.push('')
  lines.push(`${deck.meta.slideCount} slides · ${deck.meta.kind.toUpperCase()}`)
  lines.push('')

  if (review && scoreResult) {
    lines.push(`## Readiness score: ${scoreResult.score}/${TOTAL_WEIGHT} — ${scoreResult.band.label}`)
    lines.push('')
    lines.push('| Category | Score | Why |')
    lines.push('|---|---|---|')
    for (const b of scoreResult.breakdown) {
      lines.push(`| ${b.label} | ${b.earned}/${b.weight} | ${b.justification.replace(/\|/g, '/')} |`)
    }
    lines.push('')
    if (review.topFixes?.length) {
      lines.push('## Top 3 fixes')
      review.topFixes.forEach((f, i) => lines.push(`${i + 1}. ${f}`))
      lines.push('')
    }
  }

  lines.push('## Slide coverage')
  lines.push('')
  lines.push('| Expected slide | Status | Where |')
  lines.push('|---|---|---|')
  for (const it of checklist) {
    lines.push(`| ${it.label} | ${it.status} | ${it.slideIndex != null ? `Slide ${it.slideIndex}` : '—'} |`)
  }
  lines.push('')

  if (review) {
    lines.push('## Feedback by category')
    lines.push('')
    for (const cat of review.categories) {
      const label = CAT_LABEL[cat.id] || cat.id
      lines.push(`### ${label}`)
      if (cat.justification) lines.push(`_${cat.justification}_`)
      lines.push('')
      for (const fb of cat.feedback) {
        lines.push(`- ${fb.slide != null ? `**Slide ${fb.slide}:** ` : ''}${fb.point}`)
      }
      lines.push('')
    }
  }

  lines.push('---')
  lines.push('Feedback is guidance, not investment advice. Generated locally by Pitch Reviewer — an Aonami Labs tool.')
  return lines.join('\n')
}
