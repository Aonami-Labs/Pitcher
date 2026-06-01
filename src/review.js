// ---------------------------------------------------------------------------
// The review call — BYOK, multi-provider, direct from the browser. The engine
// owns the rubric and the score maths (see rubric.js). The model's job is
// judgement: confirm which expected slides are really there, rate each scoring
// category 0..weight with a one-line reason, and give concrete, slide-cited
// feedback.
//
// Hard constraints baked into the prompt:
//   - cite the slide every feedback point refers to ("Slide 4: …")
//   - say a specific thing to change — never "make it more compelling"
//   - invent nothing that isn't in the deck
//   - rate each category within its weight; the engine sums the ratings
//
// BYOK: the key lives in memory only and is sent to exactly one place — the
// selected provider's own API. Never to Aonami, never to any backend.
//
// Providers differ in three ways only: how they authenticate, how they want the
// slide text + images shaped, and how they return text. Everything else — the
// prompt, the rubric, the JSON contract — is identical across all of them.
// ---------------------------------------------------------------------------
import { EXPECTED_SLIDES, CATEGORIES, STATUS } from './rubric.js'

const MAX_IMAGES = 24
const MAX_TOKENS = 4096
const TEMPERATURE = 0.2

// ---- Prompt ----------------------------------------------------------------
function rubricSpec() {
  const slides = EXPECTED_SLIDES.map((s) => `- ${s.id}: "${s.label}" — ${s.blurb}`).join('\n')
  const cats = CATEGORIES.map(
    (c) => `- ${c.id}: "${c.label}" (0–${c.weight} points) — ${c.measures}`,
  ).join('\n')
  return { slides, cats }
}

const SYSTEM_PROMPT = `You are the review engine inside "Pitch Reviewer", a tool that gives founders structured, investor-grade feedback on a pitch deck. A deterministic rubric owns the checklist and the score maths. Your job is judgement, not arithmetic.

You will receive the deck slide by slide (extracted text, and where available an image of each slide). You return ONE JSON object and nothing else.

Hard rules — follow exactly:
- Cite the specific slide for every feedback point and every checklist verdict. Use the slide's index number.
- Be concrete. Say the exact thing to add, cut, or change. Never write vague advice like "make it more compelling", "tell a better story", or "add more detail" without saying which detail and where.
- Invent nothing. Only reference facts, numbers, and claims that actually appear in the deck. If a number is missing, say it is missing — do not supply one.
- Rate each scoring category as an integer between 0 and its maximum weight. Base the rating on what the deck actually shows. A category with no supporting slide should score low, not zero-by-default if adjacent evidence exists.
- Tone: direct, constructive, calm. You are a sharp partner who wants this deck to win — never harsh, never flattering. No hype words ("AI-powered", "seamless", "compelling", "synergy").

Return strictly this JSON shape (no markdown, no prose outside the object):
{
  "checklist": [ { "id": "<expected-slide id>", "status": "present" | "weak" | "missing", "slide": <index or null>, "note": "<short reason, cite slide>" } ],
  "categories": [ { "id": "<category id>", "rating": <int 0..weight>, "justification": "<one line, why this score>", "feedback": [ { "slide": <index or null>, "point": "<specific, actionable fix>" } ] } ],
  "topFixes": [ "<the single highest-leverage fix, cite a slide>", "<second>", "<third>" ]
}

Give 2–4 feedback points per category. Cover every expected-slide id in "checklist" and every category id in "categories".`

function buildUserText(deck, checklist) {
  const { slides, cats } = rubricSpec()
  const det = checklist
    .map((c) => `- ${c.id}: engine guess = ${c.status}${c.slideIndex ? ` (slide ${c.slideIndex})` : ''}`)
    .join('\n')

  return `DECK: "${deck.meta.filename}" — ${deck.meta.slideCount} slides (${deck.meta.kind.toUpperCase()}).

Expected slides investors look for (id: label — what it is):
${slides}

Scoring categories (id: label (point range) — what it measures):
${cats}

The deterministic engine's first-pass checklist guess (refine it — confirm, downgrade, or correct each, and set the right slide index):
${det}

The slides follow in order. Review the deck against the rubric and return the JSON object.`
}

// Normalised, provider-agnostic segments: a lead text block, then per slide a
// text block and (when vision is on) an image. Each provider maps these into
// its own request shape below.
function buildSegments(deck, checklist, useVision) {
  const segments = [{ kind: 'text', text: buildUserText(deck, checklist) }]
  let imagesSent = 0
  for (const s of deck.slides) {
    const header = `\n=== Slide ${s.index}${s.title ? ` — ${s.title}` : ''} ===`
    const notes = s.notes ? `\n[speaker notes] ${s.notes}` : ''
    segments.push({ kind: 'text', text: `${header}\n${s.text || '(no extractable text)'}${notes}` })
    if (useVision && s.thumbnail && imagesSent < MAX_IMAGES) {
      const data = s.thumbnail.split(',')[1]
      if (data) {
        segments.push({ kind: 'image', mediaType: 'image/jpeg', data })
        imagesSent++
      }
    }
  }
  return segments
}

// ---------------------------------------------------------------------------
// Providers. Each maps the shared prompt + segments into its own request, and
// reads text back out of its own response. The grounded prompt and JSON
// contract are identical for all — only the transport differs.
// ---------------------------------------------------------------------------
function extractOpenAiChat(data) {
  return (data?.choices?.[0]?.message?.content || '').trim()
}

// OpenAI / Groq share the Chat Completions shape (text + image_url blocks).
function chatContent(segments) {
  return segments.map((seg) =>
    seg.kind === 'text'
      ? { type: 'text', text: seg.text }
      : { type: 'image_url', image_url: { url: `data:${seg.mediaType};base64,${seg.data}` } },
  )
}

export const PROVIDERS = {
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic (Claude)',
    endpoint: 'api.anthropic.com',
    keyPrefix: 'sk-ant-',
    placeholder: 'sk-ant-…',
    keyHint: 'Anthropic keys usually start with “sk-ant-”.',
    models: [
      { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6 — balanced, vision (recommended)', vision: true },
      { id: 'claude-opus-4-8', label: 'Claude Opus 4.7 — deepest read, vision', vision: true },
    ],
    build({ apiKey, model, segments }) {
      const content = segments.map((seg) =>
        seg.kind === 'text'
          ? { type: 'text', text: seg.text }
          : { type: 'image', source: { type: 'base64', media_type: seg.mediaType, data: seg.data } },
      )
      return {
        url: 'https://api.anthropic.com/v1/messages',
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: {
          model,
          max_tokens: MAX_TOKENS,
          temperature: TEMPERATURE,
          system: SYSTEM_PROMPT,
          messages: [{ role: 'user', content }],
        },
      }
    },
    extract(data) {
      if (!data || !Array.isArray(data.content)) return ''
      return data.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim()
    },
  },

  openai: {
    id: 'openai',
    label: 'OpenAI',
    endpoint: 'api.openai.com',
    keyPrefix: 'sk-',
    placeholder: 'sk-… or sk-proj-…',
    keyHint: 'OpenAI keys usually start with “sk-”.',
    models: [
      { id: 'gpt-4o', label: 'GPT-4o — balanced, vision (recommended)', vision: true },
      { id: 'gpt-4.1', label: 'GPT-4.1 — highest quality, vision', vision: true },
      { id: 'gpt-4o-mini', label: 'GPT-4o mini — fastest, vision', vision: true },
    ],
    build({ apiKey, model, segments }) {
      return {
        url: 'https://api.openai.com/v1/chat/completions',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
        body: {
          model,
          max_tokens: MAX_TOKENS,
          temperature: TEMPERATURE,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: chatContent(segments) },
          ],
        },
      }
    },
    extract: extractOpenAiChat,
  },

  google: {
    id: 'google',
    label: 'Google (Gemini)',
    endpoint: 'generativelanguage.googleapis.com',
    keyPrefix: 'AIza',
    placeholder: 'AIza…',
    keyHint: 'Google AI Studio keys usually start with “AIza”.',
    models: [
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash — balanced, vision (recommended)', vision: true },
      { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro — highest quality, vision', vision: true },
      { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash — fastest, vision', vision: true },
    ],
    build({ apiKey, model, segments }) {
      const parts = segments.map((seg) =>
        seg.kind === 'text'
          ? { text: seg.text }
          : { inline_data: { mime_type: seg.mediaType, data: seg.data } },
      )
      return {
        url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
        body: {
          system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: TEMPERATURE,
            maxOutputTokens: 8192,
            responseMimeType: 'application/json',
          },
        },
      }
    },
    extract(data) {
      const parts = data?.candidates?.[0]?.content?.parts
      if (!Array.isArray(parts)) return ''
      return parts.map((p) => p.text || '').join('\n').trim()
    },
  },

  groq: {
    id: 'groq',
    label: 'Groq',
    endpoint: 'api.groq.com',
    keyPrefix: 'gsk_',
    placeholder: 'gsk_…',
    keyHint: 'Groq keys usually start with “gsk_”. Groq reads slide text only — no images.',
    models: [
      { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B — balanced, text-only (recommended)', vision: false },
      { id: 'openai/gpt-oss-120b', label: 'GPT-OSS 120B — highest quality, text-only', vision: false },
      { id: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B — fastest, text-only', vision: false },
    ],
    build({ apiKey, model, segments }) {
      return {
        url: 'https://api.groq.com/openai/v1/chat/completions',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
        body: {
          model,
          max_tokens: MAX_TOKENS,
          temperature: TEMPERATURE,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: chatContent(segments) },
          ],
        },
      }
    },
    extract: extractOpenAiChat,
  },
}

export const PROVIDER_LIST = Object.values(PROVIDERS)
export const DEFAULT_PROVIDER = 'anthropic'
export const DEFAULT_MODEL = PROVIDERS[DEFAULT_PROVIDER].models[0].id

export function getProvider(id) {
  return PROVIDERS[id] || PROVIDERS[DEFAULT_PROVIDER]
}

export function defaultModelFor(providerId) {
  return getProvider(providerId).models[0].id
}

export function getModelLabel(providerId, modelId) {
  const p = getProvider(providerId)
  return (p.models.find((m) => m.id === modelId) || {}).label || modelId
}

// Whether a given provider+model can read slide images. Falls back gracefully
// for an unknown model id on a known provider.
export function modelSupportsVision(providerId, modelId) {
  const p = getProvider(providerId)
  const m = p.models.find((x) => x.id === modelId)
  return Boolean(m && m.vision)
}

export function anyVisionFor(providerId) {
  return getProvider(providerId).models.some((m) => m.vision)
}

// ---- Robust parse ----------------------------------------------------------
function extractJson(text) {
  if (!text) throw new Error('Empty response from the model.')
  let raw = text.trim()
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (fence) raw = fence[1].trim()
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('The model did not return JSON. Try again.')
  }
  try {
    return JSON.parse(raw.slice(start, end + 1))
  } catch {
    throw new Error('Could not parse the model response as JSON. Try again.')
  }
}

const VALID_STATUS = new Set([STATUS.PRESENT, STATUS.WEAK, STATUS.MISSING])

function normalize(parsed) {
  const checklist = Array.isArray(parsed.checklist) ? parsed.checklist : []
  const categories = Array.isArray(parsed.categories) ? parsed.categories : []
  const topFixes = Array.isArray(parsed.topFixes) ? parsed.topFixes.filter(Boolean).slice(0, 3) : []

  const cleanChecklist = checklist
    .filter((c) => c && c.id)
    .map((c) => ({
      id: String(c.id),
      status: VALID_STATUS.has(c.status) ? c.status : STATUS.MISSING,
      slide: Number.isFinite(Number(c.slide)) ? Number(c.slide) : null,
      note: typeof c.note === 'string' ? c.note : '',
    }))

  const cleanCategories = categories
    .filter((c) => c && c.id)
    .map((c) => ({
      id: String(c.id),
      rating: Number(c.rating),
      justification: typeof c.justification === 'string' ? c.justification : '',
      feedback: Array.isArray(c.feedback)
        ? c.feedback
            .filter((f) => f && f.point)
            .map((f) => ({
              slide: Number.isFinite(Number(f.slide)) ? Number(f.slide) : null,
              point: String(f.point),
            }))
        : [],
    }))

  return { checklist: cleanChecklist, categories: cleanCategories, topFixes }
}

// ---- The call --------------------------------------------------------------
function friendlyError(status, body, p) {
  const apiMsg = body?.error?.message || body?.error?.[0]?.message || body?.message
  if (status === 401) return `${p.label} rejected the API key (401). Check the key and try again.`
  if (status === 403) return `${p.label} denied access (403). This key may lack permission for this model.`
  if (status === 404) return `Model not found at ${p.label} (404). Pick a different model.`
  if (status === 413 || (status === 400 && /too (large|long)|max.*token|context length/i.test(apiMsg || '')))
    return 'This deck is too large to send with images. Turn off slide images and retry.'
  if (status === 429) return `Rate limited by ${p.label} (429). Wait a moment and retry.`
  if (status >= 500) return `${p.label} had a server error (${status}). Try again shortly.`
  if (status === 400 && /api[\s_-]?key/i.test(apiMsg || ''))
    return `${p.label} rejected the API key. Check the key and try again.`
  return apiMsg ? `Request to ${p.label} failed (${status}): ${apiMsg}` : `Request to ${p.label} failed (${status}).`
}

export async function reviewDeck({ provider, apiKey, model, deck, checklist, useVision, signal }) {
  const p = getProvider(provider)
  const mdl = model || p.models[0].id
  const visionOn = Boolean(useVision) && modelSupportsVision(p.id, mdl) && deck.meta.hasThumbnails
  const segments = buildSegments(deck, checklist, visionOn)
  const { url, headers, body } = p.build({ apiKey, model: mdl, segments })

  let res
  try {
    res = await fetch(url, { method: 'POST', signal, headers, body: JSON.stringify(body) })
  } catch (err) {
    if (err.name === 'AbortError') throw err
    throw new Error(`Could not reach ${p.endpoint} — check your connection.`)
  }

  if (!res.ok) {
    let errBody = null
    try {
      errBody = await res.json()
    } catch {
      /* non-JSON error body */
    }
    throw new Error(friendlyError(res.status, errBody, p))
  }

  const data = await res.json()
  const text = p.extract(data)
  if (!text) throw new Error(`${p.label} returned an empty response. Try again.`)
  return { ...normalize(extractJson(text)), visionUsed: visionOn }
}
