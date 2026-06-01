# Pitcher

**Upload a deck, get structured AI feedback and an investor-readiness score.**
An open-source tool by [Aonami Labs](https://aonamitech.com).

A founder uploads a pitch deck (PDF or PPTX) and Pitcher reads it locally, then
returns three things: a **slide-coverage checklist** (does the deck have the
slides investors expect?), **section-by-section feedback** that cites the slide
it refers to, and an **investor-readiness score** with a transparent breakdown.

The checklist works with no key. Add your own API key — **Anthropic, OpenAI,
Google, or Groq** — to score the deck and get concrete, slide-by-slide feedback.

---

## The principle: the rubric scores, the AI judges

- The slide checklist and the score **structure** — the categories and their
  weights — are a **fixed, auditable rubric** (`src/rubric.js`). They never
  change between runs.
- The AI rates each rubric category (0…weight) and writes the qualitative
  feedback. The **score is computed from those ratings by the engine**
  (`computeScore`) — it is *not* a number the model picks. Same ratings, same
  score, every time.
- Feedback must **cite the slide** it refers to and say concretely what to
  change. No "make it more compelling."

## Guidance, not investment advice

Pitcher checks a deck against what investors commonly expect and scores it from
a fixed rubric. **It is guidance to improve a deck — not investment advice, and
not a prediction of whether you will raise.**

---

## Run it

```bash
npm install
npm run dev      # http://localhost:5176
```

Pure client-side. **No backend, no shipped key, fully local.** The deterministic
checklist works with zero API key. Click **Load sample deck** to see the full
flow on a bundled seed-stage deck (one slide intentionally missing).

## What it accepts

| Input | What Pitcher reads |
|-------|--------------------|
| `.pdf` | Per-slide text and titles, plus a rendered thumbnail of each slide |
| `.pptx` | Slide order, titles, body text, and speaker notes (OOXML, parsed in-browser) |

Everything is parsed in the browser. PDF thumbnails are rendered locally with
`pdfjs-dist`; PPTX is unzipped and read with `jszip`.

## BYOK review and score

The score and written feedback use a **bring-your-own-key** call. Pick your
provider — **Anthropic, OpenAI, Google, or Groq**.

| Provider | Endpoint | Models | Slide images |
|----------|----------|--------|--------------|
| Anthropic (Claude) | `api.anthropic.com` | Claude Sonnet 4.6 (default), Opus 4.7 | Yes |
| OpenAI | `api.openai.com` | GPT-4o (default), GPT-4.1, GPT-4o mini | Yes |
| Google (Gemini) | `generativelanguage.googleapis.com` | Gemini 2.5 Flash (default), 2.5 Pro, 2.0 Flash | Yes |
| Groq | `api.groq.com` | Llama 3.3 70B (default), GPT-OSS 120B, Llama 3.1 8B | Text only |

- Your key is held in memory for the tab only. You may optionally **remember it
  in this browser** (stored in `localStorage`, in plaintext) — a checkbox makes
  this explicit, and **Forget key** clears it.
- On **Review**, the deck's slides are sent to exactly one place — **the
  selected provider's own API** — using your key. Never to Aonami, never to any
  backend. (The Anthropic call adds the
  `anthropic-dangerous-direct-browser-access` header so it runs from the
  browser.)
- Vision-capable models additionally see slide thumbnails for design-aware
  feedback. Groq reads the extracted slide **text only**.
- The rubric, the prompt, and the JSON contract are identical across providers —
  only the transport differs. The **score is still computed from the rubric**,
  whichever model you choose.

The deck never leaves your browser until you click **Review**.

## What you get back

- **Slide coverage** — each expected slide marked present / weak / missing, with
  the slide it maps to. Confirmed by the review when a key is used; best-effort
  match otherwise.
- **Score** — out of 100, with a band (Investor-ready / Nearly there / Needs
  work / Too early) and a per-category breakdown showing earned vs. available
  points.
- **Feedback** — grouped by category, every point citing the slide it refers to.
- **Top 3 fixes** — the highest-leverage changes, copyable.
- **Slide viewer** — click any checklist item or feedback point to jump to that
  slide and see its extracted text alongside the feedback tied to it.
- **Export** — download the full review as Markdown.

---

## Context

Built under Aonami Labs as an open-source tool for founders.

**Companion tools:** **Forge** generates synthetic AA `deposit` data · **Lens**
analyses it · **Lucid** explains AA consent · **Pitcher** reviews pitch decks.

## License

MIT — see [LICENSE](LICENSE).

> Pitcher reviews a deck against a fixed rubric. Its feedback is guidance, not
> investment advice.
