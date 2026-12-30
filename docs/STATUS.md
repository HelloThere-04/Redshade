# Where things stand (30 December 2026)

## Done
- Dark and red engine with fallback, menu, test script 0.1.11. 92 WebKit tests and the extension tests pass.
- 72 real websites run on 27 December with 0.1.8, 63 of them comparable: no unreadable text; only an advert and a weather map stayed bright.
- Tested on a real iPad and iPhone through the Userscripts app: dark mode, menu, methods.
- The app and the extension compile with Xcode 27 (30 December). A file for sideloading comes out of every test build: `docs/SIDELOAD.md`.
- Website live at redshade.kindlab.app since 30 December, checked in Chromium at 390, 820 and 1280 px, not in real Safari.
- App code, tip jar, thank-you, icons, workflow, setup guide.
- Firefox build (`dist/firefox`) tested in Firefox 140 and 162 on Linux. Mozilla's checker finds no errors and no warnings. Listing text and package are ready: `docs/FIREFOX.md`.
- MIT License for our own code.

## Not done, not tested
- **Firefox for Android:** same engine, but nobody has tried it on a phone. Not submitted to addons.mozilla.org.
- Chrome and Edge: waiting until there is some demand (decided 30 December 2026).
- **The app has never run on a device.** It compiles, nothing more is known. Whether Safari shows the extension after sideloading is open.
- Nothing is signed, and no build has gone to TestFlight. No secrets are set.
- Only a device can show: white flash, Safari's toolbar colour, the real extension menu, battery, tips, the second icon after a new install.
- macOS version: not started.

## Next steps, in order
1. Sideload the test build and see whether the extension runs: `docs/SIDELOAD.md`.
2. Apple setup and the eight secrets: `docs/SETUP.md`.
3. TestFlight build, then a few days of normal use. Turn Userscripts off while testing.
4. The three tip products (CHF 2, 5, 10): `docs/SETUP.md`, part C.
5. Website: try the install by link on a device, look at it in real Safari (`docs/WEBSITE.md`).
6. Firefox: try it on an Android phone, then submit: `docs/FIREFOX.md`.
7. Before the App Store: privacy page, screenshots, PayPal link in the README, independent audit, rerun of the 72 websites.

## Open decisions
- **Name.** Redshade is the working name, Embershade the alternative. Still to do: trademark search on Swissreg and TMview. A Linux tool for night-time screen colours is also called Redshade (first release 23 December 2026). The bundle ID `app.kindlab.darkred` does not contain the name, so a change is cheap.
- App Store name, 30 characters at most: `Redshade: Dark Mode for Safari`, German `Redshade: Dunkelmodus Safari`. Subtitle: `Red Night Mode for Websites`.
- Should "Soft" text also soften coloured text? Today it changes white and grey text only.
