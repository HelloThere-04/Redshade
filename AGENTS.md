# Redshade: guide for AI agents

One guide for every coding agent. `CLAUDE.md` only points here. Keep it short and true, and fix it in the same change when you change something it describes.
Where things stand and what comes next: `docs/STATUS.md`. The website: `docs/WEBSITE.md`. Test app without TestFlight: `docs/SIDELOAD.md`. Firefox on computers and Android: `docs/FIREFOX.md`.

Redshade is a free Safari Web Extension for iPhone and iPad with a small SwiftUI app around it: dark mode for every website, and a red mode that turns pages pure red on black.
**This repository is public.** Nothing private goes in: no names, addresses, keys, chat links or device details.

## Rules that must not break
- **Secrets** (certificates, profiles, API keys) live only in GitHub Secrets. Never in files, commits, issues or chats.
- **Never start a Mac build or a TestFlight upload unless the maintainer asks for it.** The Mac workflow runs by hand or on a `testflight-*` tag only, never on push or pull request.
- **Free means free:** no locked features, ads, accounts, analytics or server. A tip brings a few sparks and a second app icon, the same for every amount. Nothing else may ever depend on a tip.
- **No tips, prices or marketing inside the extension** (App Review 4.4). The app never links to the README, GitHub or PayPal, because the README asks for donations.
- **MIT License** for our own code (`LICENSE`), decided on 30 December 2026. Dark Reader's MIT notice must stay in the app, the extension and the test script.
- **The visitor's own choice wins.** If somebody switches a website to light with its own button, the site stays light.
- **Pictures stay as they are** unless "Dim bright pictures" is on. Never invert a photo.
- **Our own menu is always black, or red in red mode.** No method may ever invert it.
- **At 100 % red every pixel has green and blue at exactly 0.** The tests check it.
- **True black:** the page background is `#000000` (OLED).
- Privacy wording must match what the code does. Do not write "no network requests": the extension re-reads the page's own style sheets and pictures.
- Say honestly what was only tested here and what still needs a real device.

## How it works
Order of methods for a page (`src/core/controller.js`):
1. The site is already dark: leave it alone. Wikipedia and its sister sites: switch on their own dark theme (`sitetheme.js`).
2. Dark Reader's engine recolours the page (`engines.js`, `dynamic`).
3. If the result is unreadable, stays bright or would freeze the page: invert the page with a CSS filter (`filter`) and remember that for 30 days.

| Where | What |
|---|---|
| `src/core/settings.js` | all settings, `clean`, `effective` (what applies while everything is paused), `wantsDark` |
| `src/core/measure.js` | is the page dark, light, readable? |
| `src/core/red.js`, `redfilter.js` | red mode as a CSS filter chain, faint edge lines for Safari's toolbar colour, `onTop` |
| `src/core/images.js` | dimming by glare, dark logos, white canvases, background pictures |
| `src/core/guard.js` | dark first paint against the white flash, black cover while a page starts (500 ms at most) |
| `src/ui/panel.js` | the menu, English and German, used by the popup and the test script |
| `src/extension/` | background, content script, popup, the same source for Safari and Firefox |
| `src/userscript/main.js` | test version for the Userscripts app: round button, drag, hide at the edge |
| `App/` | SwiftUI app, tip jar, thank-you, extension handler |
| `scripts/` | build, Xcode project (XcodeGen), signing, German texts, icons |
| `vendor/darkreader/` | site fixes and helpers from Dark Reader, with licence and commit |
| `site/` | the website, static. `redshade.user.js` and `redfilter.js` in it come from the build |
| `config/app.json` | name, bundle ID, privacy address, minimum iOS |

## Commands
    npm ci && npx playwright install webkit chromium && node scripts/get-fixtures.mjs
    npm test                    # builds, then about 90 tests in WebKit (6 to 8 minutes)
    node tests/extension.mjs    # the finished extension in Chromium
    node tests/firefox.mjs 1/2  # the Firefox build in a real Firefox, first half (then 2/2). FIREFOX=/path
    npm run firefox             # package and source archive for addons.mozilla.org
    node tests/live.mjs 0 1 out # real websites from tests/sites.txt, then: node tests/live-report.mjs out
    node scripts/project.mjs    # writes project.yml for XcodeGen

The tests must not depend on installed fonts: GitHub has others than a local machine.
Every fixed bug gets a test. Look at the screenshots in `tests/out/` too: several bugs passed the tests and were only visible there.
Every visible change gets a line in `CHANGELOG.md` and a new version in `package.json`.

## Lessons learned (each one happened once)
- **Blend layers over the page** looked right in WebKit on Linux and painted a solid red cover on iPadOS. Red is a filter on `html`.
- **An opaque `body` colour hides pictures on a layer behind the page** (`z-index: -1`). Black goes on `html`, `body` is transparent.
- **Dark Reader's library replaces `chrome.runtime.sendMessage`** and broke saving settings. The build gives it its own `chrome` object and fails if Dark Reader changes that code.
- **Dark Reader freezes on pages with very many inline colours** (40 seconds). `tooHeavy` switches to the filter first.
- **Dimming in filter mode must keep the picture's own counter-filter**, or white pictures turn black.
- **Do not judge a page only by what is visible:** a consent window hid a page that had stayed light. `lightArea` looks behind it.
- **CSS variable names collide with websites.** Everything of ours starts with `--emb-` or `data-emb-`.
- **Several tabs share one store.** Write only what changed, on top of what is stored now, and re-read when a tab becomes visible.
- **Safari 26 and later ignore `theme-color`.** The toolbar follows real background colours and fixed elements at the edges.
- **Sideloading tools rename bundle IDs and the app group.** `Shared.swift` looks for the names that are really there.
- **Firefox keeps extension scripts and the page apart.** The page's `adoptedStyleSheets` takes only sheets made in the page's world, and an array of the page must not call a function of ours: copy it first. Dark Reader's library got this wrong, the build repairs it.
- **Firefox draws the page's scroll bar outside the page's filters**, so red mode sets `scrollbar-color`.
- **`100vh` is taller than the visible page on iPad.** Use `100dvh`.
- **Red and dimming must not wait for the first look at the page.** On slow pages that came up to a second late. A picture starts at the darkest level until it is judged (`hold` in `images.js`). Our sheets are then there before Dark Reader, which would recolour them: `dynamic.start` takes them out while it starts.
- **Greyed-out extension switch in iOS Settings:** Screen Time or an app blocker is locking it.
