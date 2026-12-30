# Redshade

Dark mode for every website in Safari on iPhone and iPad, plus a red mode that turns the whole page pure red on black for the night.

Free. No account, no ads, no tracking, no locked features. Leaving a tip in the app is optional and brings a second app icon, nothing else.

**Firefox:** a version for computers and Android is built and tested on a computer, but not in the store yet. See [docs/FIREFOX.md](docs/FIREFOX.md).

**Status:** in development. There is a test version for the Userscripts app, and a file for sideloading, but nothing on TestFlight or the App Store yet. See [docs/STATUS.md](docs/STATUS.md) and the [changelog](CHANGELOG.md).

## What it does

- **Dark mode on every site.** Pages that are already dark are recognised and left alone. You can switch each site on or off.
- **Two methods.** Dark Reader's engine recolours the page. If the result is unreadable, stays white or would freeze the page, a simpler method takes over by itself and is remembered for that site.
- **Red from 0 to 100 %.** At 100 % green and blue are exactly 0, for text, pictures and videos.
- **Softer text.** Soft grey or amber instead of near white, with large titles a step darker.
- **Your choice wins.** If you switch a website to light with its own button, it stays light.
- **Pictures stay as they are.** Dark logos are made visible. If you want, bright pictures are dimmed, each only as much as it needs.
- **Dark first paint**, to avoid the white flash.

## What it cannot do

- Safari decides when an extension may start. A short flash can still happen, above all right after Safari opens.
- Safari's own pages, its menus and the full-screen video player cannot be changed.
- Red on black has a contrast of 5.25:1 at most, so grey text looks faint in red mode.
- Like with any such extension, a website could notice that its colours were changed.
- Some sites need a fix of their own. Please open an issue with the address.

## Privacy

Everything stays on your device. The extension has no server. The only requests it makes re-read style sheets and pictures that the open page already uses, because it needs to know their colours. A test fails if anything else is requested.

## Build and test

    npm ci
    npx playwright install webkit chromium
    node scripts/get-fixtures.mjs
    npm test                    # WebKit stress tests
    node tests/extension.mjs    # the finished extension
    node tests/firefox.mjs      # the Firefox build in a real Firefox, 140 or later
    npm run firefox             # the files for addons.mozilla.org, see docs/FIREFOX.md
    node tests/live.mjs         # live websites, compared with other methods

The iPhone app is built by GitHub Actions, see `.github/workflows/ios.yml`. The name and bundle ID are in `config/app.json`.

<!-- Support section with the PayPal link goes here once the link exists. -->

## Credits and licences

The dark mode engine and the list of site fixes come from [Dark Reader](https://github.com/darkreader/darkreader), copyright Dark Reader Ltd., MIT License, see [vendor/darkreader/LICENSE](vendor/darkreader/LICENSE). This project is not made or endorsed by Dark Reader Ltd.

Everything else is under the [MIT License](LICENSE) too: use it, change it, share it.
