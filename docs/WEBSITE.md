# Website plan

A small, compact landing page at **redshade.kindlab.app**. English. Status: live since 30 December 2026. **Every merge to `main` publishes it within a minute or two.**

## What it must do
- Lead with red: "Red mode for every website, with a full dark mode built in." Safari has had its own dark mode for websites since iOS 27.3, so dark alone is not special.
- Sell it: strengths and the evidence for them go first. Points without evidence are left out, not argued about, and every claim keeps its source. Limits stay where people need them before installing.
- Show in one scroll what the extension does.
- Make very clear that it is **free forever**: 0 cost, 0 ads, 0 trackers, 0 accounts. An optional tip in the app is the only money.
- Explain how to install the preview before the App Store version exists.

## Idea: the page is the demonstration
1. **The blind.** The page opens white and glaring: "The web at midnight / is too bright." While scrolling, a black blind with a pull ring comes down over it as far as the picture ("is dark now."; dark mode leaves pictures alone, and a ring sliding over an unchanged picture looked like a bug), then a red one ("is red."). Technically three identical layers of the first screen, cut with `clip-path` along the moving edge. The red layer uses the real filter from `src/core/redfilter.js`. The ring can be dragged.
2. **The zero.** A bright sun; a black disc slides in front of it until only a ring is left: a 0. Beside it the words change while scrolling: 0 cost, 0 ads, 0 trackers, 0 accounts. At the end the zero closes to a red moon, with the heading "Free forever." in red (a zero beside it read like "0 free forever").
3. **Try it.** A small sample page with the real controls: dark mode, red slider, soft or amber text, dim bright pictures. The newspaper is made up, but its article is true: every fact links to its source.
4. **Yours in three moves** (installing the preview, below). One big black picture per move: an app with an arrow, a switch that flips on while it scrolls into view, and `</>`. The round button sits at the bottom right, where it sits on every website.
5. **Good to know**: three short, honest limits, then links to GitHub and privacy.

Colours: pure white, pure black, pure red `#ff0000`, nothing between. Typeface: Atkinson Hyperlegible Next (made for legibility, SIL Open Font License, self-hosted).

## Install steps for the preview
1. Install the free app Userscripts from the App Store, open it once and choose a folder.
2. Settings, Apps, Safari, Extensions, Userscripts: switch on, and allow all websites.
3. Open the script in Safari (its path must end in `.user.js`). It is a page of code; its first lines explain what to tap (`HELLO` in `scripts/build.mjs`). Tap `</>` next to the address, or Userscripts in the page menu, then the install prompt.
4. Reload any website. The round button is at the bottom right.

Help: a greyed-out switch means Screen Time or an app blocker is locking it.

## How it is published
- `npm run build` writes `site/redshade.user.js` (the test script, named "Redshade (preview)", with update addresses) and `site/redfilter.js`. Both are ignored by git, so Cloudflare Pages (project `redshade`) runs the build: Node 22, build command `npm run build`, output folder `site`.
- On Cloudflare the build also adds `?v=<hash>` to every link to the site's own style sheets and scripts, so returning visitors never see new text with old styles. Changed pictures need a new file name.
- Still to do: try the install by link once on a device.
- Whoever still has "Dark and red mode (test)" in Userscripts must remove it, or both run.
- `site/img/share-red.png` is a screenshot of the opening at 1200 x 630.

## Pages for search engines and AI assistants
Static HTML in `site/`, styled by `pages.css`: `facts/`, `red-mode/`, `safari-dark-mode/`, `dark-mode-or-red-mode/`, `noir-alternative/`, `dark-reader-alternative/`.
- **`facts/` is the reference.** Whatever changes there also changes in the other pages and in the structured data (`application/ld+json` in every page and in `index.html`).
- **Keep it a handful of useful pages.** Google treats many near-identical pages as spam. No `llms.txt`: Google does not use it.
- Every claim about another product has a source and a date. Check prices again before changing the date. No ratings in the structured data until real ones exist. No health claims.
- A new page needs a line in `sitemap.xml` (with a true `lastmod`), one in `_headers` (`no-transform`, otherwise Cloudflare hides the contact address from bots) and a footer link on every page.
- After publishing: `node scripts/indexnow.mjs --send` tells Bing and others.

**Moving parts** are in `site/extras.js`, on the five guide pages only; `facts/` stays plain. The blind comes down over the pictures. Each page has one thing to play with and one Easter egg: stars that hide a coffee cup (red mode), a lamp cord that breaks at the sixth pull (Safari dark mode), an evening on a slider that ends at three o'clock (dark, warm or red), the word "Noir" in the heading, and a café that closes at the seventh tap (Dark Reader). They are decoration: every fact is in the HTML and readable without JavaScript. Under Reduce Motion nothing moves by itself.

What to change when:
| Event | Change |
|---|---|
| Firefox version in the store | `facts/` (runs on, Chrome and Android answer), `dark-reader-alternative/`, `operatingSystem` in the structured data |
| App Store release | status, buttons and "Not yet, preview only" on all pages, `downloadUrl` in the structured data |
| New name | everything, plus redirects |

## House rules of KindLab sites
- Static files, everything from `'self'` (Content-Security-Policy in `_headers`), no inline styles or scripts, no cookies, no trackers, no third-party requests.
- All motion stops under Reduce Motion. The text is readable without JavaScript. Check at 390 and 1280 px.
- "Designed by KindLab" with the mark (`brand/kindlab-mark-small.svg` in the Kindlab repository) in the footer, linked to kindlab.app.
- A privacy page. If nothing is counted, say so, and do not claim that nobody sees an IP address: the host does.
- Hosting: Cloudflare Pages, connected to this repository.
- Afterwards, in the Kindlab repository: a project card, a log entry, the site list in `AGENTS.md`, the sitemap index.
