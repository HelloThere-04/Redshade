# Where things stand (30 December 2026)

## Done
- Dark and red engine with fallback, menu, test script 0.1.10. 92 WebKit tests and the extension tests pass.
- 72 real websites run on 27 December with 0.1.8, 63 of them comparable: no unreadable text; only an advert and a weather map stayed bright.
- Tested on a real iPad and iPhone through the Userscripts app: dark mode, menu, methods.
- App code, tip jar, thank-you, icons, workflow, setup guide.

## Not done, not tested
- **The Swift code has never been compiled.** Only its syntax was checked. Expect repairs in the first build.
- Nothing is signed, and no build has gone to TestFlight. No secrets are set.
- Only a device can show: white flash, Safari's toolbar colour, the real extension menu, battery, tips, the second icon after a new install.
- macOS version: not started.

## Next steps, in order
1. First test build: Actions, "iPhone and iPad", upload off. Needs no secrets. Start it only when the maintainer asks. Repair until it compiles.
2. Apple setup and the eight secrets: `docs/SETUP.md`.
3. TestFlight build, then a few days of normal use. Turn Userscripts off while testing.
4. The three tip products (CHF 2, 5, 10): `docs/SETUP.md`, part C.
5. Website: `docs/WEBSITE.md`, started on the branch `website`.
6. Before the App Store: privacy page, screenshots, PayPal link in the README, independent audit, rerun of the 72 websites.

## Open decisions
- **Name.** Redshade is the working name, Embershade the alternative. Still to do: trademark search on Swissreg and TMview. A Linux tool for night-time screen colours is also called Redshade (first release 23 December 2026). The bundle ID `app.kindlab.darkred` does not contain the name, so a change is cheap.
- App Store name, 30 characters at most: `Redshade: Dark Mode for Safari`, German `Redshade: Dunkelmodus Safari`. Subtitle: `Red Night Mode for Websites`.
- Should "Soft" text also soften coloured text? Today it changes white and grey text only.
