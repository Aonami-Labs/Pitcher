// One-off generator for public/sample-deck.pdf — a realistic seed-stage deck.
// Zero dependencies: writes a minimal multi-page PDF by hand (Helvetica text),
// so pdf.js extracts clean text per slide. Intentionally omits a Competition
// slide and keeps financials thin so the checklist + review have things to flag.
// Run: node scripts/gen-sample.cjs
const fs = require('fs')
const path = require('path')

const W = 720
const H = 540

const slides = [
  {
    eyebrow: 'SEED ROUND - 2026',
    title: 'Relay',
    titleSize: 60,
    lines: ['Instant payouts for gig platforms.', 'Pay your workers the second the job is done.'],
  },
  {
    eyebrow: 'PROBLEM',
    title: 'Gig workers wait days to get paid',
    lines: [
      'On most platforms, workers wait 3-7 days for payouts to clear.',
      'Delayed pay is the #1 cited reason gig workers churn off a platform.',
      'Platforms lose 18% of active workers each month to faster-paying rivals.',
      'Existing rails (ACH, bank transfer) were built for payroll, not on-demand work.',
    ],
  },
  {
    eyebrow: 'SOLUTION',
    title: 'Payouts in under two seconds',
    lines: [
      'Relay is a single API that pushes money to a worker the instant a job is done.',
      'One integration replaces ACH, card rails, and wallet top-ups.',
      'Workers get paid to a card, bank, or wallet in under 2 seconds, 24/7.',
      'Platforms turn payout speed into a retention and recruiting advantage.',
    ],
  },
  {
    eyebrow: 'PRODUCT',
    title: 'How Relay works',
    lines: [
      '1. Platform calls POST /payouts when a job completes.',
      '2. Relay routes to the fastest rail for that worker and destination.',
      '3. Funds land in seconds; the worker gets a push notification.',
      'Dashboard shows every payout, fee, and failure in real time.',
      'SDKs for Node, Python, and Ruby. Live in a day, not a quarter.',
    ],
  },
  {
    eyebrow: 'MARKET',
    title: 'A large, fast-growing wedge',
    lines: [
      'TAM: $42B in annual gig-economy payout volume across North America and Europe.',
      'SAM: $11B in instant-payout-eligible volume on platforms with 1k+ workers.',
      'SOM: $640M of payout volume we can serve in the first three target verticals.',
      'The gig workforce is growing 17% year over year.',
    ],
  },
  {
    eyebrow: 'BUSINESS MODEL',
    title: 'We earn on every payout',
    lines: [
      'Transaction fee: 0.9% per instant payout, paid by the platform.',
      'Platform subscription: $499 to $2,500 per month for dashboard and SLAs.',
      'Blended take rate of 1.1% on processed volume.',
      'Gross margin of 62% after rail and processing costs.',
    ],
  },
  {
    eyebrow: 'TRACTION',
    title: 'Live and growing',
    lines: [
      '$84k MRR, up from $19k six months ago - 28% month over month.',
      '14 platforms live, including two with 50k+ active workers.',
      '$96M in payout volume processed in the last 90 days.',
      'Net revenue retention of 134%.',
      'Logos: ShiftGrid, HaulNow, CareCircle, Dispatchly.',
    ],
  },
  {
    eyebrow: 'GO-TO-MARKET',
    title: 'Developer-led, partnership-fed',
    lines: [
      'Self-serve API with a free sandbox; developers integrate before sales is involved.',
      'Co-marketing with payroll and workforce-management platforms.',
      'Revenue-share referral deals with two gig-platform infrastructure vendors.',
      'CAC of $1,900; payback in under 4 months.',
    ],
  },
  {
    eyebrow: 'TEAM',
    title: 'Built by payments operators',
    lines: [
      'Maya Okonkwo, CEO - early payments PM at Stripe; shipped payouts to 40 countries.',
      'Daniel Reyes, CTO - staff engineer at Marqeta; built card-issuing infrastructure.',
      'Priya Nair, Head of Risk - 9 years in fraud and compliance at Adyen.',
      '11 people total; 6 engineers.',
    ],
  },
  {
    eyebrow: 'THE ASK',
    title: 'Raising $6M seed',
    lines: [
      'Raising $6M to reach $1M MRR and expand into two new verticals.',
      'Use of funds: 55% engineering, 25% go-to-market, 20% risk and compliance.',
      'Projected to reach default-alive within 24 months.',
    ],
  },
]

// ---- minimal PDF writer -----------------------------------------------------
const esc = (s) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')

function wrap(text, max) {
  const words = text.split(' ')
  const out = []
  let line = ''
  for (const w of words) {
    if ((line + ' ' + w).trim().length > max) {
      if (line) out.push(line)
      line = w
    } else {
      line = (line + ' ' + w).trim()
    }
  }
  if (line) out.push(line)
  return out
}

function contentFor(s, idx) {
  const parts = []
  // accent bar
  parts.push('0.055 0.196 0.910 rg 0 0 8 ' + H + ' re f')
  // eyebrow (bold blue)
  parts.push('BT /F2 12 Tf 0.055 0.196 0.910 rg 64 ' + (H - 64) + ' Td (' + esc(s.eyebrow) + ') Tj ET')
  // title (bold ink)
  const tSize = s.titleSize || 34
  parts.push('BT /F2 ' + tSize + ' Tf 0.067 0.071 0.090 rg 64 ' + (H - 64 - 40) + ' Td (' + esc(s.title) + ') Tj ET')
  // body lines (regular)
  let y = H - 64 - 40 - (tSize > 40 ? 70 : 44)
  parts.push('BT /F1 15 Tf 0.13 0.13 0.15 rg 20 TL 64 ' + y + ' Td')
  let first = true
  for (const ln of s.lines) {
    for (const seg of wrap(ln, 78)) {
      if (first) {
        parts.push('(' + esc(seg) + ') Tj')
        first = false
      } else {
        parts.push('T* (' + esc(seg) + ') Tj')
      }
    }
    // blank line between bullets
    parts.push('T*')
  }
  parts.push('ET')
  // footer
  parts.push('BT /F1 9 Tf 0.42 0.45 0.50 rg 64 36 Td (Relay - Confidential - Slide ' + (idx + 1) + ') Tj ET')
  return parts.join('\n')
}

// Build objects
const objects = []
function add(body) {
  objects.push(body)
  return objects.length // 1-based object number
}

// Reserve: 1 Catalog, 2 Pages, then per page: page obj + content obj, then 2 fonts
const fontReg = { n: 0 }
const fontBold = { n: 0 }

// We'll assign numbers as we go. Pre-plan structure.
// Object order: Catalog(1), Pages(2), [Page, Content]*N, Font F1, Font F2
const N = slides.length
const pageObjNums = []
const contentObjNums = []
for (let i = 0; i < N; i++) {
  pageObjNums.push(3 + i * 2)
  contentObjNums.push(4 + i * 2)
}
const f1Num = 3 + N * 2
const f2Num = f1Num + 1

const objStrings = []
objStrings[1] = '<< /Type /Catalog /Pages 2 0 R >>'
objStrings[2] =
  '<< /Type /Pages /Kids [' +
  pageObjNums.map((n) => n + ' 0 R').join(' ') +
  '] /Count ' +
  N +
  ' >>'

for (let i = 0; i < N; i++) {
  const content = contentFor(slides[i], i)
  objStrings[pageObjNums[i]] =
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' +
    W +
    ' ' +
    H +
    '] /Resources << /Font << /F1 ' +
    f1Num +
    ' 0 R /F2 ' +
    f2Num +
    ' 0 R >> >> /Contents ' +
    contentObjNums[i] +
    ' 0 R >>'
  objStrings[contentObjNums[i]] =
    '<< /Length ' + Buffer.byteLength(content, 'latin1') + ' >>\nstream\n' + content + '\nendstream'
}
objStrings[f1Num] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
objStrings[f2Num] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'

// Serialize with xref
let pdf = '%PDF-1.4\n%\xFF\xFF\xFF\xFF\n'
const offsets = []
const total = f2Num
for (let n = 1; n <= total; n++) {
  offsets[n] = Buffer.byteLength(pdf, 'latin1')
  pdf += n + ' 0 obj\n' + objStrings[n] + '\nendobj\n'
}
const xrefStart = Buffer.byteLength(pdf, 'latin1')
pdf += 'xref\n0 ' + (total + 1) + '\n'
pdf += '0000000000 65535 f \n'
for (let n = 1; n <= total; n++) {
  pdf += String(offsets[n]).padStart(10, '0') + ' 00000 n \n'
}
pdf += 'trailer\n<< /Size ' + (total + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefStart + '\n%%EOF'

const out = path.join(__dirname, '..', 'public', 'sample-deck.pdf')
fs.writeFileSync(out, Buffer.from(pdf, 'latin1'))
console.log('Wrote', out, '(' + N + ' slides,', Buffer.byteLength(pdf, 'latin1'), 'bytes)')
