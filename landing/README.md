# Pitcher — product one-pager

The standalone marketing page for **Pitcher**, an [Aonami Labs](https://labs.aonamitech.com)
tool. Static, zero-dependency, no build step. Everything on the page is rendered
from a single `content` object.

## Edit the page

Open **`content.js`** and edit the `content` object — that is the only file you
need to touch. Fields:

| Field | What it controls |
|-------|------------------|
| `name`, `slug`, `repo`, `tags` | Identity, repo path (`Aonami-labs/pitcher`), hero tags |
| `status` | `"live"` (green pulse) · `"in-progress"` (amber + disables Access) · `"featured"` (star) |
| `hero.tagline`, `hero.subhead` | Serif headline + the line under it |
| `primaryCta` | The **Access** button. `{ label, url }`. Set `url: null` to render a disabled "Coming soon" button |
| `githubUrl` | The **GitHub** button. Defaults to `https://github.com/{ORG}/{slug}` |
| `problem` | One–two sentences under the WHY eyebrow |
| `how` | Exactly 3 numbered steps `{ step, title, text }` |
| `features` | 3–6 cards `{ title, text }` |
| `audience` | One-line band |
| `trust` | Short honesty bullets (MIT, BYOK, local, "not investment advice") |
| `faqs` | 3–5 `{ q, a }` accordion items (first is open by default) |
| `image` | `"hero.jpg"` next to `index.html`, or `null` for the on-brand gradient fallback |

`main.js` and `styles.css` are generic — the same template plus a different
`content.js` produces any Aonami Labs product page. You should not need to edit
them.

## Run locally

No build step. Open `index.html` directly, or serve the folder:

```bash
npx serve .
```

## Deploy

It is a plain static folder — deploy to Vercel, Netlify, or GitHub Pages as-is.
Point the product subdomain (e.g. `pitcher.aonamitech.com`) at this directory.

## License

MIT — see [LICENSE](LICENSE).
