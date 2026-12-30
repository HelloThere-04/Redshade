# Firefox, on computers and Android

The same source gives two builds: `dist/extension` for Safari and `dist/firefox` for Firefox. One Firefox package covers Windows, Mac, Linux and Android. It is not in the store yet.

| | |
|---|---|
| Needs | Firefox 140 on computers, 142 on Android. Older versions lack Firefox's own notice about data collection. |
| Extension ID | `firefoxId` in `config/app.json`. **It can never change after the first submission.** It leaves out the name on purpose, so the name can still change. |
| Tested | Firefox 140 and 162 on Linux with `tests/firefox.mjs`, and a handful of real websites in 162. |
| Not tested | A real Android phone: menu, touch, speed, battery. |

Differences from Safari: no app, no tips and no page counter. The PDF switch is hidden, because extensions cannot reach Firefox's own PDF viewer.

## Try it on a computer
1. `npm ci && npm run build`
2. Open `about:debugging#/runtime/this-firefox` in Firefox, choose "Load Temporary Add-on" and pick `dist/firefox/manifest.json`. It disappears when Firefox closes.

Normal Firefox on Android only installs extensions that Mozilla has signed. For a phone test before the public listing, submit the package once as "On your own": Mozilla signs it, and the signed file can be installed.

## Submit to addons.mozilla.org
The maintainer does this, because it needs a Mozilla account and accepting Mozilla's agreement.
1. From a clean commit: `npm ci && npm run firefox`. It checks the package with Mozilla's own tool and writes two files into `dist/`: `redshade-firefox-<version>.zip` and `redshade-source-<version>.zip`.
2. [Developer Hub](https://addons.mozilla.org/developers/), "Submit a New Add-on", "On this site".
3. Upload `redshade-firefox-<version>.zip`. Tick Firefox **and** Firefox for Android.
4. Source code: "Yes", because the files are bundled and minified. Upload `redshade-source-<version>.zip`.
5. Fill in the listing with the texts below. Every new version needs a higher number in `package.json` and its own source file.

## Listing
- **Name:** Redshade
- **Address:** `redshade-dark-red-mode`. Plain `redshade` belongs to a colour theme from 2019 with the same name.
- **Summary** (250 characters at most): Dark mode for every website, and a red mode that turns pages pure red on black for the night. Free and open source, without ads, accounts or tracking.
- **Category:** Appearance
- **Licence:** MIT. **Support email:** hello@kindlab.app. **Support website:** the issues page of this repository.
- **Experimental:** yes until it has been tried on a phone. **Payment required:** no. **Privacy policy:** not needed, because nothing is collected. The text is in `docs/PRIVACY.md` if you want to add it.

Description:

> Redshade makes every website dark. For the night it can go further and turn the whole page pure red on black: at 100 % there is no green and no blue left, in text, pictures and videos.
>
> • Dark mode on every site. Pages that are already dark are left alone.
> • Red from 0 to 100 %.
> • Softer text in grey or amber, and an option to dim bright pictures.
> • On or off for each website. If you switch a site to light with its own button, it stays light.
> • Works on computers and on Android.
>
> Free, with every feature included. No ads, no account, no tracking. The code is open source under the MIT License.
>
> What it can't do: Firefox's own pages, its PDF viewer and Mozilla's add-on store can't be changed by extensions. Some sites need a fix of their own. Tell us which.
>
> The dark mode engine and the site fixes come from Dark Reader (MIT License). Redshade is not made or endorsed by Dark Reader Ltd.

Notes for reviewers:

> Built with Node 22 or 24 on Linux. In the source archive: `npm ci && npm run build`. The result is `dist/firefox` and must be identical to the uploaded package. `package-lock.json` pins every dependency, and esbuild is the only build tool.
>
> Access to all websites is needed because the extension recolours every page. It has no server and loads no remote code. Its only requests re-read style sheets and pictures that the open page already uses, without cookies, to learn their colours (`src/extension/background.js`, `read`). Settings stay in `storage.local`.
>
> Third-party code: the release `darkreader` from npm, plus the list of site fixes in `vendor/darkreader`. `scripts/build.mjs` makes two small, commented changes to that library.
