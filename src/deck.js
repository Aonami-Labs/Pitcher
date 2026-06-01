// ---------------------------------------------------------------------------
// Deck ingestion. Turns a PDF or PPTX into a normalised Deck the rest of the
// app reads. Everything runs in the browser — the file never leaves the page.
//
//   Deck {
//     slides: [{ index, title, text, notes, thumbnail }],   // index is 1-based
//     meta:   { filename, slideCount, kind, hasThumbnails }
//   }
//
// PDF  → text + a rendered thumbnail per page (decks are visual).
// PPTX → text + title + notes per slide, read straight out of the OOXML zip.
//        Thumbnails are not rendered for PPTX in v0 (flagged via hasThumbnails).
// ---------------------------------------------------------------------------
import * as pdfjs from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import JSZip from 'jszip'

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

const THUMB_WIDTH = 460

export class DeckError extends Error {}

export function detectKind(file) {
  const name = (file?.name || '').toLowerCase()
  if (name.endsWith('.pdf')) return 'pdf'
  if (name.endsWith('.pptx')) return 'pptx'
  const type = file?.type || ''
  if (type === 'application/pdf') return 'pdf'
  if (type.includes('presentationml')) return 'pptx'
  return null
}

export async function parseDeck(file) {
  const kind = detectKind(file)
  if (!kind) throw new DeckError('Unsupported file. Upload a .pdf or .pptx deck.')
  const buf = await file.arrayBuffer()
  const deck = kind === 'pdf' ? await parsePdf(buf) : await parsePptx(buf)
  deck.meta.filename = file.name
  if (!deck.slides.length) throw new DeckError('No slides found in that file.')
  return deck
}

export async function parseDeckFromUrl(url, filename) {
  const res = await fetch(url)
  if (!res.ok) throw new DeckError(`Couldn't load ${filename}.`)
  const buf = await res.arrayBuffer()
  const lower = (filename || url).toLowerCase()
  const deck = lower.endsWith('.pptx') ? await parsePptx(buf) : await parsePdf(buf)
  deck.meta.filename = filename || url.split('/').pop()
  return deck
}

// ---- PDF -------------------------------------------------------------------
async function parsePdf(buf) {
  let doc
  try {
    doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise
  } catch (err) {
    throw new DeckError(`Couldn't read that PDF — it may be corrupt or password-protected.`)
  }

  const slides = []
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i)
    const { title, text } = await readPdfPageText(page)
    const thumbnail = await renderPdfThumb(page)
    slides.push({ index: i, title, text, notes: '', thumbnail })
  }

  return {
    slides,
    meta: { slideCount: slides.length, kind: 'pdf', hasThumbnails: true },
  }
}

async function readPdfPageText(page) {
  const content = await page.getTextContent()
  const items = content.items.filter((it) => it.str && it.str.trim())
  if (!items.length) return { title: '', text: '' }

  // Group into visual lines by rounded y; order top → bottom.
  const lines = []
  for (const it of items) {
    const y = Math.round(it.transform[5])
    const size = Math.hypot(it.transform[2], it.transform[3]) || it.height || 0
    let line = lines.find((l) => Math.abs(l.y - y) <= 3)
    if (!line) {
      line = { y, size: 0, parts: [] }
      lines.push(line)
    }
    line.parts.push(it.str)
    line.size = Math.max(line.size, size)
  }
  lines.sort((a, b) => b.y - a.y)
  const lineText = lines.map((l) => ({ text: l.parts.join(' ').replace(/\s+/g, ' ').trim(), size: l.size }))

  // Title = the largest-text line near the top (first third of the page lines).
  const head = lineText.slice(0, Math.max(3, Math.ceil(lineText.length / 3)))
  const maxSize = Math.max(...head.map((l) => l.size))
  const titleLine = head.find((l) => l.size >= maxSize - 0.5 && l.text.length > 1)
  const title = (titleLine?.text || lineText[0]?.text || '').slice(0, 160)

  const text = lineText.map((l) => l.text).join('\n')
  return { title, text }
}

async function renderPdfThumb(page) {
  try {
    const base = page.getViewport({ scale: 1 })
    const scale = THUMB_WIDTH / base.width
    const viewport = page.getViewport({ scale })
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)
    const ctx = canvas.getContext('2d')
    await page.render({ canvasContext: ctx, viewport }).promise
    return canvas.toDataURL('image/jpeg', 0.72)
  } catch {
    return null
  }
}

// ---- PPTX ------------------------------------------------------------------
const NS = {
  p: 'http://schemas.openxmlformats.org/presentationml/2006/main',
  a: 'http://schemas.openxmlformats.org/drawingml/2006/main',
  r: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
}

async function parsePptx(buf) {
  let zip
  try {
    zip = await JSZip.loadAsync(buf)
  } catch {
    throw new DeckError(`Couldn't open that PPTX — it may be corrupt.`)
  }

  const order = await resolveSlideOrder(zip)
  const slides = []
  for (let i = 0; i < order.length; i++) {
    const slidePath = order[i]
    const xml = await zip.file(slidePath)?.async('string')
    if (!xml) continue
    const { title, text } = readSlideXml(xml)
    const notes = await readNotes(zip, slidePath)
    slides.push({ index: i + 1, title, text, notes, thumbnail: null })
  }

  return {
    slides,
    meta: { slideCount: slides.length, kind: 'pptx', hasThumbnails: false },
  }
}

// True presentation order via presentation.xml + its rels; fall back to a
// numeric sort of the slide files if anything is missing.
async function resolveSlideOrder(zip) {
  const numericSort = () =>
    Object.keys(zip.files)
      .filter((p) => /^ppt\/slides\/slide\d+\.xml$/.test(p))
      .sort((a, b) => slideNum(a) - slideNum(b))

  try {
    const presXml = await zip.file('ppt/presentation.xml')?.async('string')
    const relsXml = await zip.file('ppt/_rels/presentation.xml.rels')?.async('string')
    if (!presXml || !relsXml) return numericSort()

    const rels = parseXml(relsXml)
    const idToTarget = {}
    for (const rel of Array.from(rels.getElementsByTagName('Relationship'))) {
      idToTarget[rel.getAttribute('Id')] = rel.getAttribute('Target')
    }

    const pres = parseXml(presXml)
    const sldIds = Array.from(pres.getElementsByTagNameNS(NS.p, 'sldId'))
    const ordered = []
    for (const sld of sldIds) {
      const rid = sld.getAttributeNS(NS.r, 'id') || sld.getAttribute('r:id')
      const target = idToTarget[rid]
      if (target) ordered.push('ppt/' + target.replace(/^\/?ppt\//, '').replace(/^\.\.\//, ''))
    }
    const valid = ordered.filter((p) => zip.file(p))
    return valid.length ? valid : numericSort()
  } catch {
    return numericSort()
  }
}

function slideNum(path) {
  const m = path.match(/slide(\d+)\.xml$/)
  return m ? Number(m[1]) : 0
}

function readSlideXml(xml) {
  const doc = parseXml(xml)
  const shapes = Array.from(doc.getElementsByTagNameNS(NS.p, 'sp'))

  let title = ''
  const bodyChunks = []
  for (const sp of shapes) {
    const ph = sp.getElementsByTagNameNS(NS.p, 'ph')[0]
    const phType = ph?.getAttribute('type') || ''
    const runs = Array.from(sp.getElementsByTagNameNS(NS.a, 't')).map((t) => t.textContent)
    const txt = runs.join(' ').replace(/\s+/g, ' ').trim()
    if (!txt) continue
    if (!title && (phType === 'title' || phType === 'ctrTitle')) {
      title = txt
    } else {
      bodyChunks.push(joinRunsAsLines(sp))
    }
  }

  // Anything outside <p:sp> (tables, group shapes) — sweep remaining a:t too.
  if (!bodyChunks.length && !title) {
    const all = Array.from(doc.getElementsByTagNameNS(NS.a, 't')).map((t) => t.textContent)
    const txt = all.join('\n').trim()
    return { title: (txt.split('\n')[0] || '').slice(0, 160), text: txt }
  }

  const text = [title, ...bodyChunks].filter(Boolean).join('\n').trim()
  return { title: title.slice(0, 160), text }
}

// Group a shape's text runs into lines using <a:p> paragraph boundaries.
function joinRunsAsLines(sp) {
  const paras = Array.from(sp.getElementsByTagNameNS(NS.a, 'p'))
  if (!paras.length) {
    return Array.from(sp.getElementsByTagNameNS(NS.a, 't'))
      .map((t) => t.textContent)
      .join(' ')
      .trim()
  }
  return paras
    .map((p) =>
      Array.from(p.getElementsByTagNameNS(NS.a, 't'))
        .map((t) => t.textContent)
        .join('')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(Boolean)
    .join('\n')
}

async function readNotes(zip, slidePath) {
  try {
    const slideFile = slidePath.split('/').pop()
    const relsPath = `ppt/slides/_rels/${slideFile}.rels`
    const relsXml = await zip.file(relsPath)?.async('string')
    if (!relsXml) return ''
    const rels = parseXml(relsXml)
    let notesTarget = null
    for (const rel of Array.from(rels.getElementsByTagName('Relationship'))) {
      if ((rel.getAttribute('Type') || '').endsWith('/notesSlide')) {
        notesTarget = rel.getAttribute('Target')
        break
      }
    }
    if (!notesTarget) return ''
    const notesPath = 'ppt/slides/' + notesTarget
    const normalized = notesPath.replace(/ppt\/slides\/\.\.\//, 'ppt/')
    const notesXml = await zip.file(normalized)?.async('string')
    if (!notesXml) return ''
    const doc = parseXml(notesXml)
    const text = Array.from(doc.getElementsByTagNameNS(NS.a, 't'))
      .map((t) => t.textContent)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
    // Drop a leading bare slide number that PowerPoint stamps into notes.
    return text.replace(/^\d+\s+/, '').trim()
  } catch {
    return ''
  }
}

function parseXml(str) {
  const doc = new DOMParser().parseFromString(str, 'application/xml')
  if (doc.getElementsByTagName('parsererror').length) {
    throw new DeckError('Malformed slide XML.')
  }
  return doc
}
