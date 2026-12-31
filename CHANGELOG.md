# Changelog

All versions so far are test versions for the Userscripts app. Nothing has been released on TestFlight or the App Store yet.

## 0.1.13 (31 December 2026)
- Pictures no longer flash bright while a page loads. The page stays black until everything is in place, for half a second at most and shorter on fast pages.
- Red mode and "Dim bright pictures" apply from the start on slow pages too. Before, they could come up to a second late.
- With "Dim bright pictures" on, a picture that arrives late starts dimmed instead of bright.

## 0.1.12 (30 December 2026)
- First Firefox version, for computers and Android: `docs/FIREFOX.md`. Not in the store yet, and not tried on an Android phone.
- Our own code is open source now, under the MIT License.

## 0.1.11 (30 December 2026)
- The iPhone and iPad app compiles for the first time, and there is a file for sideloading it: `docs/SIDELOAD.md`.
- The app finds its extension and the shared storage when a sideloading tool has renamed them.
- Website: redshade.kindlab.app.

## 0.1.10 (30 December 2026)
- The round button can be pushed out of sight. A slim bar at the edge brings it back.
- "All off" reaches other open tabs, and an old tab can no longer switch everything back on.
- Tips of CHF 2, 5 and 10. The thank-you: rising sparks and a second app icon, Ember.
- Working name: Redshade.

## 0.1.8 (27 December 2026)
- Main switch at the top: everything off, all settings kept.

## 0.1.7 (23 December 2026)
- The round button can be dragged to either edge and stays there on every website.

## 0.1.6
- Fixed: pictures on a layer behind the page turned black.
- Simpler menu: one switch for all websites, one for this website.

## 0.1.5
- True black background.
- Wikipedia uses its own dark theme.
- Fixed: pages that stayed light behind a consent window.
- White product photos are dimmed more reliably.

## 0.1.4
- Small menu, everything else under "More".
- Bright pictures are dimmed by how much they glare.
- Amber text is clearly different from soft text.
- Fixed: dimmed white pictures were inverted on inverted pages.

## 0.1.3
- The menu stays black or red with every method.
- Safari's toolbar follows inverted and red pages.

## 0.1.2
- Red mode is a filter on the page. Before, it covered the page on iPad.

## 0.1.1
- A light theme chosen on the website itself is respected.
- Softer text: grey or amber.
- Fixed: settings were lost in the Userscripts app.

## 0.1.0 (23 December 2026)
- First test version: dark mode, red from 0 to 100 %, fallback method.
