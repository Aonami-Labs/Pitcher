// ---------------------------------------------------------------------------
// Pitcher — product one-pager content. This is the ONLY file you edit to change
// the page. main.js renders every section from the object below.
// ---------------------------------------------------------------------------
export const ORG = 'Aonami-labs'

export const content = {
  slug: 'pitcher',
  name: 'Pitcher',
  status: 'live', // "live" | "in-progress" | "featured"
  tags: ['Pitch decks', 'Fundraising', 'BYOK', 'Local-first'],
  repo: 'Aonami-labs/pitcher',

  hero: {
    tagline: 'Get an investor’s read on your deck before they do.',
    subhead:
      'Upload a pitch deck and Pitcher checks it against what investors expect, scores it from a fixed rubric, and writes concrete, slide-by-slide feedback.',
  },

  // The ACCESS button. url:null => renders a disabled "Coming soon" button.
  primaryCta: { label: 'Launch Pitcher', url: 'https://pitcher.aonamitech.com' },

  // The GITHUB button. Defaults to https://github.com/{ORG}/{slug} if omitted.
  githubUrl: 'https://github.com/Aonami-labs/pitcher',

  problem:
    'Founders rewrite a deck a dozen times on instinct, then learn what was missing only after the meeting. The feedback that matters arrives too late.',

  how: [
    {
      step: 1,
      title: 'Upload your deck',
      text: 'Drop a PDF or PPTX. Pitcher reads the slides, titles, and notes locally in your browser — nothing is uploaded.',
    },
    {
      step: 2,
      title: 'Check the coverage',
      text: 'A deterministic checklist maps your deck against the eleven slides investors expect and flags what is missing or thin. This runs with no key.',
    },
    {
      step: 3,
      title: 'Score it and get fixes',
      text: 'With your own AI key, Pitcher rates each rubric category, computes a readiness score, and writes slide-cited feedback plus your top three fixes.',
    },
  ],

  features: [
    {
      title: 'Deterministic rubric',
      text: 'The checklist and score structure are fixed and auditable. The score is computed from the rubric — never a number the model invents.',
    },
    {
      title: 'Slide-cited feedback',
      text: 'Every point names the slide it refers to and says exactly what to add, cut, or change. No “make it more compelling.”',
    },
    {
      title: 'Investor-readiness score',
      text: 'A transparent 0–100 score with a per-category breakdown and a band, so you see precisely where the deck loses points.',
    },
    {
      title: 'PDF and PPTX',
      text: 'Reads both formats in the browser — text, titles, and speaker notes, plus rendered slide thumbnails for design-aware review.',
    },
    {
      title: 'Bring your own key',
      text: 'Anthropic, OpenAI, Google, or Groq. Your key stays in your browser and is sent only to that provider — never to Aonami.',
    },
    {
      title: 'Top three fixes',
      text: 'The highest-leverage changes, pulled to the top and copyable, so you know what to do before the next draft.',
    },
  ],

  audience:
    'For founders preparing to raise — and the operators, advisors, and accelerators who help them get the deck right.',

  trust: [
    'MIT licensed — fork it, read it, run it',
    'BYOK — your AI key never leaves your browser',
    'Runs fully local — the deck stays on your device until you click Review',
    'Guidance, not investment advice — it reviews a deck, it does not predict the raise',
  ],

  faqs: [
    {
      q: 'Does my deck get uploaded anywhere?',
      a: 'No. Pitcher parses the deck in your browser. Nothing is sent to a server until you click Review — and then only the slides go directly to your chosen AI provider, using your own key. There is no Aonami backend.',
    },
    {
      q: 'Do I need an API key?',
      a: 'Only to score the deck and get written feedback. The slide-coverage checklist runs with no key at all. For scoring, bring your own key from Anthropic, OpenAI, Google, or Groq.',
    },
    {
      q: 'How is the score calculated?',
      a: 'From a fixed rubric. The model rates each category within its weight; Pitcher sums those ratings into the score. The categories and weights never change between runs, so the score is consistent and explainable — not a number the model picks.',
    },
    {
      q: 'What files does it accept?',
      a: 'PDF and PPTX. Pitcher reads text, titles, and speaker notes from both, and renders slide thumbnails from PDFs for design-aware feedback.',
    },
    {
      q: 'Is this investment advice?',
      a: 'No. Pitcher checks a deck against what investors commonly expect and gives guidance to improve it. It is not investment advice and not a prediction of whether you will raise.',
    },
  ],

  image: null, // "hero.jpg" under /public, or null => on-brand gradient fallback
}
