import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { I } from './icons.jsx'
import { parseDeck, parseDeckFromUrl, DeckError } from './deck.js'
import { detectChecklist, checklistTotals, computeScore } from './rubric.js'
import { reviewDeck, DEFAULT_MODEL, DEFAULT_PROVIDER, getProvider } from './review.js'
import { UploadView } from './components/UploadView.jsx'
import { ReportView } from './components/ReportView.jsx'
import { ByokModal } from './components/ByokModal.jsx'
import { ToastStack } from './components/Toast.jsx'

const STORE_KEY = 'pitcher.byok'
const SAMPLE = { url: '/sample-deck.pdf', name: 'sample-deck.pdf' }

function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
}

function loadStored() {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export default function App() {
  const [view, setView] = useState('upload') // 'upload' | 'report'
  const [deck, setDeck] = useState(null)
  const [parsing, setParsing] = useState(false)
  const [review, setReview] = useState(null)
  const [reviewing, setReviewing] = useState(false)
  const [selected, setSelected] = useState(1)
  const [toasts, setToasts] = useState([])

  // BYOK — in memory by default; persisted only if the user opts in.
  const stored = useMemo(loadStored, [])
  const [byokOpen, setByokOpen] = useState(false)
  const [provider, setProvider] = useState(stored?.provider || DEFAULT_PROVIDER)
  const [apiKey, setApiKey] = useState(stored?.remember ? stored.key || '' : '')
  const [model, setModel] = useState(stored?.model || DEFAULT_MODEL)
  const [remember, setRemember] = useState(Boolean(stored?.remember))

  const clock = useClock()
  const toastSeq = useRef(0)
  const abortRef = useRef(null)

  const pushToast = useCallback((t) => {
    const id = ++toastSeq.current
    setToasts((prev) => [...prev, { id, ...t }])
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 5200)
  }, [])

  // Deterministic checklist, overlaid with the model's refinements once reviewed.
  const checklist = useMemo(() => {
    if (!deck) return []
    const base = detectChecklist(deck)
    if (!review) return base
    const byId = Object.fromEntries(review.checklist.map((c) => [c.id, c]))
    return base.map((b) => {
      const r = byId[b.id]
      if (!r) return b
      return { ...b, status: r.status, slideIndex: r.slide ?? b.slideIndex, note: r.note || '' }
    })
  }, [deck, review])

  const scoreResult = useMemo(() => (review ? computeScore(review.categories) : null), [review])

  const resetDeckState = () => {
    abortRef.current?.abort()
    setReview(null)
    setReviewing(false)
    setSelected(1)
  }

  const ingest = useCallback(
    async (loader, label) => {
      setParsing(true)
      resetDeckState()
      try {
        const parsed = await loader()
        setDeck(parsed)
        pushToast({ kind: 'info', msg: `Loaded ${parsed.meta.filename} · ${parsed.meta.slideCount} slides` })
      } catch (err) {
        const msg = err instanceof DeckError ? err.message : `Couldn't read ${label}: ${err.message}`
        pushToast({ kind: 'error', msg })
        setDeck(null)
      } finally {
        setParsing(false)
      }
    },
    [pushToast],
  )

  const onFile = (file) => ingest(() => parseDeck(file), file?.name || 'that file')
  const onLoadSample = () => ingest(() => parseDeckFromUrl(SAMPLE.url, SAMPLE.name), SAMPLE.name)

  const clearDeck = () => {
    resetDeckState()
    setDeck(null)
    setView('upload')
  }

  const startReview = useCallback(
    async (key = apiKey, mdl = model, prov = provider) => {
      if (!deck) return
      if (!key) {
        setByokOpen(true)
        return
      }
      const det = detectChecklist(deck)
      const controller = new AbortController()
      abortRef.current = controller
      setReviewing(true)
      try {
        const result = await reviewDeck({
          provider: prov,
          apiKey: key,
          model: mdl,
          deck,
          checklist: det,
          useVision: true,
          signal: controller.signal,
        })
        setReview(result)
        const score = computeScore(result.categories)
        const byId = Object.fromEntries(result.checklist.map((c) => [c.id, c]))
        const merged = det.map((b) => (byId[b.id] ? { ...b, status: byId[b.id].status } : b))
        const missing = checklistTotals(merged).missing
        pushToast({
          kind: 'success',
          msg: `Reviewed · ${score.score}/100 (${score.band.label})${missing ? ` · ${missing} slide${missing === 1 ? '' : 's'} missing` : ''}`,
        })
      } catch (err) {
        if (err.name === 'AbortError') return
        pushToast({ kind: 'error', msg: err.message })
      } finally {
        setReviewing(false)
      }
    },
    [apiKey, model, provider, deck, pushToast],
  )

  // From upload: open the report, and run the review if a key is already set.
  const reviewFromUpload = () => {
    setView('report')
    if (apiKey) startReview()
  }

  const selectSlide = (index) => {
    setSelected(index)
    if (view === 'report') {
      setTimeout(() => document.getElementById('slide-viewer')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0)
    }
  }

  const saveKey = ({ provider: prov, apiKey: k, model: m, remember: rem }) => {
    setProvider(prov)
    setApiKey(k)
    setModel(m)
    setRemember(rem)
    setByokOpen(false)
    try {
      if (rem) localStorage.setItem(STORE_KEY, JSON.stringify({ provider: prov, key: k, model: m, remember: true }))
      else localStorage.removeItem(STORE_KEY)
    } catch {
      /* storage may be unavailable */
    }
    pushToast({ kind: 'success', msg: `${getProvider(prov).label} key connected` })
    // If we're staring at an unscored report, get going.
    if (view === 'report' && deck && !review && !reviewing) startReview(k, m, prov)
  }

  const clearKey = () => {
    setApiKey('')
    setRemember(false)
    try {
      localStorage.removeItem(STORE_KEY)
    } catch {
      /* ignore */
    }
    pushToast({ kind: 'info', msg: 'Key forgotten' })
  }

  const stepState = (n) => {
    if (n === 1) return deck ? 'done' : 'active'
    if (n === 2) return view === 'report' ? (review ? 'done' : 'active') : deck ? 'active' : ''
    if (n === 3) return review ? 'done' : view === 'report' && deck ? 'active' : ''
    return ''
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand-lockup">
          <span className="brand-mark"><I.Pitch size={20} /></span>
          <span className="brand-text">
            <span className="brand-name">Pitcher</span>
            <span className="brand-sub">By Aonami Labs</span>
          </span>
        </div>

        <div>
          <div className="side-section-label">How it works</div>
          <ol className="steps">
            <li className={stepState(1)}>
              <span className="step-num">1</span>
              <span className="step-text">Upload a deck (PDF / PPTX)</span>
            </li>
            <li className={stepState(2)}>
              <span className="step-num">2</span>
              <span className="step-text">Check the expected slides</span>
            </li>
            <li className={stepState(3)}>
              <span className="step-num">3</span>
              <span className="step-text">Score it &amp; get fixes</span>
            </li>
          </ol>
        </div>

        {deck && (
          <button className="btn btn-outline btn-newdecode" onClick={clearDeck}>
            <I.Refresh size={14} /> New deck
          </button>
        )}

        <div className="side-foot">
          Pitcher checks a deck against what investors expect and scores it from a fixed rubric.<br />
          Feedback is guidance, not investment advice. MIT licensed · runs fully local.
        </div>
      </aside>

      <div>
        <header className="topbar">
          <div className="topbar-title">
            <span className="t-eyebrow">Investor-readiness review</span>
            <span className="t-main">{view === 'report' && deck ? deck.meta.filename : 'Upload a pitch deck'}</span>
          </div>
          <div className="topbar-actions">
            <span className="clock-chip"><I.Lock size={13} /> {clock} · local</span>
            <button
              className={`btn btn-outline btn-icon ${apiKey ? 'has-key' : ''}`}
              title={apiKey ? `${getProvider(provider).label} key connected` : 'Connect an API key to score decks'}
              aria-label="AI review settings"
              onClick={() => setByokOpen(true)}
            >
              <I.Key size={16} />
            </button>
          </div>
        </header>

        <main className="content">
          {view === 'upload' ? (
            <UploadView
              deck={deck}
              parsing={parsing}
              hasKey={Boolean(apiKey)}
              onFile={onFile}
              onLoadSample={onLoadSample}
              onReview={reviewFromUpload}
              onClear={clearDeck}
              onNeedKey={() => setByokOpen(true)}
            />
          ) : (
            <ReportView
              deck={deck}
              checklist={checklist}
              review={review}
              scoreResult={scoreResult}
              reviewing={reviewing}
              hasKey={Boolean(apiKey)}
              selected={selected}
              onSelectSlide={selectSlide}
              onReview={() => startReview()}
              onNeedKey={() => setByokOpen(true)}
              onToast={pushToast}
            />
          )}

          <p className="disclaimer">
            Pitcher reviews a deck against a fixed rubric and is not investment advice. The deck stays
            in your browser; on Review, slides are sent only to {getProvider(provider).endpoint} with
            your own key. No backend, no key sent anywhere else.
          </p>
        </main>
      </div>

      <ByokModal
        open={byokOpen}
        provider={provider}
        apiKey={apiKey}
        model={model}
        remember={remember}
        onSave={saveKey}
        onClear={clearKey}
        onClose={() => setByokOpen(false)}
      />

      <ToastStack toasts={toasts} />
    </div>
  )
}
