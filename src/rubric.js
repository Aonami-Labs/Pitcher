// ---------------------------------------------------------------------------
// The rubric — fixed and auditable. Two things live here and never change at
// runtime: the eleven slides investors expect, and the six scoring categories
// with their weights. The AI rates each category; this file owns the structure
// and the maths. The score is COMPUTED from the ratings, never emitted by the
// model — so the same deck scores the same way every time and the number is
// traceable to its parts.
// ---------------------------------------------------------------------------

// ---- Expected-slide checklist ----------------------------------------------
// Each item carries strong keywords (a title match = present) and weak keywords
// (a body-only match = likely present but unconfirmed). Presence detection is
// deterministic; the AI later confirms anything ambiguous.
export const EXPECTED_SLIDES = [
  {
    id: 'problem',
    label: 'Problem',
    blurb: 'The pain, made concrete',
    strong: ['problem', 'the problem', 'pain', 'why now', 'status quo'],
    weak: ['frustrat', 'broken', 'today', 'struggle', 'waste', 'inefficien'],
  },
  {
    id: 'solution',
    label: 'Solution',
    blurb: 'What you do about it',
    strong: ['solution', 'our solution', 'introducing', 'how it works', 'the fix'],
    weak: ['we built', 'enables', 'lets you', 'platform that', 'we help'],
  },
  {
    id: 'product',
    label: 'Product / Demo',
    blurb: 'The thing itself',
    strong: ['product', 'demo', 'how it works', 'features', 'screens', 'walkthrough'],
    weak: ['dashboard', 'app', 'api', 'workflow', 'sdk', 'interface'],
  },
  {
    id: 'market',
    label: 'Market (TAM/SAM/SOM)',
    blurb: 'How big the prize is',
    strong: ['market', 'tam', 'sam', 'som', 'market size', 'opportunity'],
    weak: ['billion', 'addressable', 'segment', 'growing', '$b', 'cagr'],
  },
  {
    id: 'businessModel',
    label: 'Business model',
    blurb: 'How you make money',
    strong: ['business model', 'revenue model', 'pricing', 'how we make money', 'monetization', 'unit economics'],
    weak: ['subscription', 'take rate', 'per user', 'margin', 'arpu', 'fee', 'saas'],
  },
  {
    id: 'traction',
    label: 'Traction',
    blurb: 'Proof, not promises',
    strong: ['traction', 'growth', 'milestones', 'metrics', 'results'],
    weak: ['mrr', 'arr', 'revenue', 'users', 'customers', 'retention', 'month over month', 'mom', 'yoy'],
  },
  {
    id: 'competition',
    label: 'Competition',
    blurb: 'Why you win',
    strong: ['competition', 'competitive', 'competitors', 'landscape', 'alternatives', 'vs'],
    weak: ['moat', 'differentiat', 'unlike', 'incumbent', 'compared to', 'matrix'],
  },
  {
    id: 'gtm',
    label: 'Go-to-market',
    blurb: 'How you reach buyers',
    strong: ['go-to-market', 'go to market', 'gtm', 'distribution', 'acquisition', 'sales strategy'],
    weak: ['channel', 'cac', 'funnel', 'partnership', 'inbound', 'outbound', 'self-serve'],
  },
  {
    id: 'team',
    label: 'Team',
    blurb: 'Why this team',
    strong: ['team', 'our team', 'founders', 'leadership', 'who we are'],
    weak: ['ceo', 'cto', 'co-founder', 'cofounder', 'previously', 'ex-', 'years at', 'phd'],
  },
  {
    id: 'financials',
    label: 'Financials / Projections',
    blurb: 'Sane numbers ahead',
    strong: ['financials', 'projections', 'forecast', 'p&l', 'model', 'burn', 'runway'],
    weak: ['ebitda', 'gross margin', 'break-even', 'breakeven', 'default-alive', 'profitab'],
  },
  {
    id: 'ask',
    label: 'The Ask',
    blurb: 'Raise + use of funds',
    strong: ['the ask', 'raising', 'we are raising', 'investment', 'round', 'use of funds'],
    weak: ['seed', 'series a', 'pre-seed', 'closing', 'allocate', 'runway', 'milestone'],
  },
]

export const STATUS = { PRESENT: 'present', WEAK: 'weak', MISSING: 'missing' }

// Deterministic presence detection. Runs with no API key.
//   - a strong keyword in a slide TITLE   → present
//   - a strong keyword in the body        → present (lower confidence)
//   - only weak keywords anywhere         → weak
//   - nothing                             → missing
export function detectChecklist(deck) {
  const slides = deck.slides.map((s) => ({
    index: s.index,
    title: (s.title || '').toLowerCase(),
    body: `${s.title || ''}\n${s.text || ''}\n${s.notes || ''}`.toLowerCase(),
  }))

  return EXPECTED_SLIDES.map((spec) => {
    let best = { status: STATUS.MISSING, slideIndex: null, rank: 0 }

    for (const s of slides) {
      const strongInTitle = spec.strong.some((k) => s.title.includes(k))
      const strongInBody = spec.strong.some((k) => s.body.includes(k))
      const weakHit = spec.weak.some((k) => s.body.includes(k))

      let rank = 0
      let status = STATUS.MISSING
      if (strongInTitle) {
        rank = 3
        status = STATUS.PRESENT
      } else if (strongInBody) {
        rank = 2
        status = STATUS.PRESENT
      } else if (weakHit) {
        rank = 1
        status = STATUS.WEAK
      }
      if (rank > best.rank) best = { status, slideIndex: s.index, rank }
    }

    return {
      id: spec.id,
      label: spec.label,
      blurb: spec.blurb,
      status: best.status,
      slideIndex: best.slideIndex,
    }
  })
}

export function checklistTotals(checklist) {
  return checklist.reduce(
    (acc, c) => {
      acc[c.status] = (acc[c.status] || 0) + 1
      return acc
    },
    { present: 0, weak: 0, missing: 0 },
  )
}

// ---- Scoring categories (weights sum to 100) -------------------------------
export const CATEGORIES = [
  { id: 'story', label: 'Story & clarity', weight: 20, measures: 'Is the narrative clear and ordered?' },
  { id: 'problemMarket', label: 'Problem & market', weight: 20, measures: 'Real problem, credible market sizing' },
  { id: 'traction', label: 'Traction & evidence', weight: 20, measures: 'Proof, not promises' },
  { id: 'model', label: 'Business model', weight: 15, measures: 'How it makes money, unit economics' },
  { id: 'team', label: 'Team', weight: 10, measures: 'Why this team' },
  { id: 'ask', label: 'The ask & financials', weight: 15, measures: 'Clear raise, sane projections' },
]

export const TOTAL_WEIGHT = CATEGORIES.reduce((s, c) => s + c.weight, 0) // 100

export const BANDS = [
  { id: 'ready', label: 'Investor-ready', min: 80, tone: 'success' },
  { id: 'nearly', label: 'Nearly there', min: 60, tone: 'blue' },
  { id: 'needswork', label: 'Needs work', min: 40, tone: 'warning' },
  { id: 'early', label: 'Early', min: 0, tone: 'error' },
]

export function bandFor(score) {
  return BANDS.find((b) => score >= b.min) || BANDS[BANDS.length - 1]
}

// The score is the sum of per-category earned points. The model supplies a
// rating per category (clamped to its weight); the engine does the addition.
export function computeScore(ratings) {
  const byId = Object.fromEntries((ratings || []).map((r) => [r.id, r]))
  const breakdown = CATEGORIES.map((cat) => {
    const raw = Number(byId[cat.id]?.rating)
    const earned = Number.isFinite(raw) ? Math.max(0, Math.min(cat.weight, Math.round(raw))) : 0
    return {
      id: cat.id,
      label: cat.label,
      measures: cat.measures,
      weight: cat.weight,
      earned,
      justification: byId[cat.id]?.justification || '',
    }
  })
  const score = breakdown.reduce((s, b) => s + b.earned, 0)
  return { score, band: bandFor(score), breakdown }
}
