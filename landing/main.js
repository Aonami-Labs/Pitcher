// ---------------------------------------------------------------------------
// Generic renderer. Every section is built from the `content` object in
// content.js, so the same template + a different content block produces each
// Aonami Labs product page. Edit content.js, not this file.
// ---------------------------------------------------------------------------
import { ORG, content as c } from './content.js'

const LABS_HOME = 'https://labs.aonamitech.com'
const ORG_URL = `https://github.com/${ORG}`
const githubUrl = c.githubUrl || `https://github.com/${ORG}/${c.slug}`

// ---- Inline SVG icons ------------------------------------------------------
const icons = {
  github:
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5A11.5 11.5 0 0 0 .5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.34-1.3-1.7-1.3-1.7-1.06-.72.08-.7.08-.7 1.17.08 1.79 1.2 1.79 1.2 1.04 1.79 2.73 1.27 3.4.97.1-.76.4-1.27.74-1.56-2.56-.29-5.26-1.28-5.26-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.7 5.4-5.28 5.69.42.36.79 1.07.79 2.16v3.2c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5Z"/></svg>',
  arrow:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  arrowLeft:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  star:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.9 6.26L21.5 9l-5 4.6 1.3 6.9L12 17.1 6.2 20.5l1.3-6.9-5-4.6 6.6-.74Z"/></svg>',
  check:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
  chevron:
    '<svg class="faq-chevron" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
}

// ---- Small helpers ---------------------------------------------------------
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]))

function statusPill() {
  if (c.status === 'live')
    return `<span class="status-pill"><span class="status-dot live"></span>Live</span>`
  if (c.status === 'in-progress')
    return `<span class="status-pill"><span class="status-dot progress"></span>In progress</span>`
  if (c.status === 'featured')
    return `<span class="status-pill">${icons.star} Featured release</span>`
  return ''
}

// The two-button action — reused in the hero and the closing band.
function accessButton(hero) {
  const cta = c.primaryCta || {}
  if (!cta.url) {
    return `<span class="btn btn-disabled" role="button" aria-disabled="true">Coming soon</span>`
  }
  return `<a class="btn btn-access" href="${esc(cta.url)}" target="_blank" rel="noopener">${esc(
    cta.label || 'Access',
  )} ${icons.arrow}</a>`
}
function githubButton(hero) {
  const label = hero ? `Star on GitHub ${icons.star}` : 'GitHub'
  return `<a class="btn btn-github" href="${esc(githubUrl)}" target="_blank" rel="noopener">${icons.github}<span>${label}</span></a>`
}
function buttonRow(hero) {
  return `<div class="btn-row">${accessButton(hero)}${githubButton(hero)}</div>`
}

// ---- Sections --------------------------------------------------------------
function topbar() {
  return `
  <header class="topbar">
    <div class="container topbar-inner">
      <a class="brand" href="${LABS_HOME}">
        <span class="brand-mark">A</span>
        <span class="brand-name">Aonami Labs</span>
      </a>
      <nav class="topbar-links" aria-label="Primary">
        <a class="hide-sm" href="${LABS_HOME}">${icons.arrowLeft} All products</a>
        <a href="${esc(githubUrl)}" target="_blank" rel="noopener">${icons.github} GitHub</a>
      </nav>
    </div>
  </header>`
}

function hero() {
  const bg = c.image
    ? `<div class="hero-bg" style="background-image:url('${esc(c.image)}')"></div>`
    : `<div class="hero-fallback"><span>${esc((c.name || 'A')[0])}</span></div>`
  const tags = (c.tags || []).map((t) => `<span class="hero-tag">${esc(t)}</span>`).join('')
  return `
  <section class="hero-wrap">
    <div class="container">
      <div class="hero">
        ${bg}
        <div class="hero-scrim"></div>
        <div class="hero-inner">
          ${statusPill()}
          <h1 class="hero-title">${esc(c.hero.tagline)}</h1>
          <div class="hero-repo">${esc(c.repo)}</div>
          <p class="hero-sub">${esc(c.hero.subhead)}</p>
          ${buttonRow(true)}
          <div class="hero-tags">${tags}</div>
        </div>
      </div>
    </div>
  </section>`
}

function problem() {
  return `
  <section class="section">
    <div class="container">
      <span class="eyebrow">Why</span>
      <p class="problem-text">${esc(c.problem)}</p>
    </div>
  </section>`
}

function how() {
  const cards = (c.how || [])
    .map(
      (s) => `
      <article class="how-card">
        <div class="how-num">${esc(String(s.step).padStart(2, '0'))}</div>
        <h3>${esc(s.title)}</h3>
        <p>${esc(s.text)}</p>
      </article>`,
    )
    .join('')
  return `
  <section class="section" style="padding-top:0">
    <div class="container">
      <div class="section-head">
        <span class="eyebrow">How it works</span>
        <h2 class="section-title">Three steps, no guesswork.</h2>
      </div>
      <div class="how-grid">${cards}</div>
    </div>
  </section>`
}

function features() {
  const cards = (c.features || [])
    .map(
      (f) => `
      <article class="feat-card">
        <div class="feat-check">${icons.check}</div>
        <h3>${esc(f.title)}</h3>
        <p>${esc(f.text)}</p>
      </article>`,
    )
    .join('')
  return `
  <section class="section" style="padding-top:0">
    <div class="container">
      <div class="section-head">
        <span class="eyebrow">Features</span>
        <h2 class="section-title">What you get.</h2>
      </div>
      <div class="feat-grid">${cards}</div>
    </div>
  </section>`
}

function audience() {
  return `
  <section class="section--tight">
    <div class="container">
      <div class="audience"><p>${esc(c.audience)}</p></div>
    </div>
  </section>`
}

function trust() {
  const rows = (c.trust || [])
    .map((t) => `<div class="trust-row"><span class="ic">${icons.check}</span><span>${esc(t)}</span></div>`)
    .join('')
  return `
  <section class="section" style="padding-top:40px">
    <div class="container">
      <div class="section-head">
        <span class="eyebrow">Open &amp; honest</span>
        <h2 class="section-title">No black box.</h2>
      </div>
      <div class="trust-grid">${rows}</div>
    </div>
  </section>`
}

function ctaBand() {
  return `
  <section class="section--tight">
    <div class="container">
      <div class="cta-band">
        <div>
          <h2>Try it on your deck.</h2>
          <p>The checklist runs free with no key. Bring your own key to score it.</p>
        </div>
        ${buttonRow(false)}
      </div>
    </div>
  </section>`
}

function faq() {
  const items = (c.faqs || [])
    .map(
      (f, i) => `
      <div class="faq-item${i === 0 ? ' open' : ''}" data-faq>
        <button class="faq-q" aria-expanded="${i === 0 ? 'true' : 'false'}">
          <span>${esc(f.q)}</span>${icons.chevron}
        </button>
        <div class="faq-a"><div class="faq-a-inner">${esc(f.a)}</div></div>
      </div>`,
    )
    .join('')
  return `
  <section class="section">
    <div class="container">
      <div class="section-head">
        <span class="eyebrow">FAQ</span>
        <h2 class="section-title">Questions, answered.</h2>
      </div>
      <div class="faq-list">${items}</div>
    </div>
  </section>`
}

function footer() {
  return `
  <footer class="footer">
    <div class="container footer-inner">
      <div class="footer-tag">
        <strong>Aonami Labs</strong> — small, honest tools, built in the open.
        ${esc(c.name)} is one of them.
      </div>
      <nav class="footer-links" aria-label="Footer">
        <a href="${LABS_HOME}">Aonami Labs</a>
        <a href="${ORG_URL}" target="_blank" rel="noopener">GitHub org</a>
        <a href="https://aonamitech.com" target="_blank" rel="noopener">aonamitech.com</a>
        <a href="${esc(githubUrl)}/blob/main/LICENSE" target="_blank" rel="noopener">MIT license</a>
      </nav>
    </div>
  </footer>`
}

// ---- Mount -----------------------------------------------------------------
document.title = `${c.name} — by Aonami Labs`
document.getElementById('root').innerHTML = [
  topbar(),
  hero(),
  problem(),
  how(),
  features(),
  audience(),
  trust(),
  ctaBand(),
  faq(),
  footer(),
].join('\n')

// ---- FAQ accordion (keyboard-operable: native <button>) --------------------
document.querySelectorAll('[data-faq]').forEach((item) => {
  const btn = item.querySelector('.faq-q')
  const panel = item.querySelector('.faq-a')
  const sync = () => {
    const open = item.classList.contains('open')
    btn.setAttribute('aria-expanded', open ? 'true' : 'false')
    panel.style.maxHeight = open ? `${panel.scrollHeight}px` : '0px'
  }
  // Set initial height for the first (open) item.
  requestAnimationFrame(sync)
  btn.addEventListener('click', () => {
    item.classList.toggle('open')
    sync()
  })
})
