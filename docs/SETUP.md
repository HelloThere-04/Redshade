# Setup without a Mac

Never paste keys or passwords into a chat, a file or an issue. They go only into GitHub Secrets.

## A. Repository
1. github.com/new, name it, choose **Public**, add no README, no .gitignore and no licence.
2. Settings, Actions, General: "Require approval for all external contributors", and Workflow permissions "Read repository contents".
3. Settings, Advanced Security: secret scanning and push protection on.

## B. Apple Developer (developer.apple.com, Certificates, Identifiers & Profiles)
Replace `<id>` with the bundle ID from `config/app.json`.
1. Identifiers, App Groups: `group.<id>`
2. Identifiers, App IDs: `<id>` with App Groups, assign the group. In-App Purchase is already on.
3. Identifiers, App IDs: `<id>.extension` with App Groups, assign the same group.
4. Profiles, App Store Connect: one for `<id>`, one for `<id>.extension`, both with your existing Apple Distribution certificate. Download both.

## C. App Store Connect
1. Apps, +, New App: iOS, your name, bundle ID `<id>`.
2. Business: the Paid Apps agreement with bank and tax details must be active, otherwise tips do not load.
3. In-App Purchases, Consumable, three times: `<id>.tip2` CHF 2, `<id>.tip5` CHF 5, `<id>.tip10` CHF 10. Base country Switzerland. Each needs a name, a description and a screenshot for the review.

## D. GitHub Secrets (Settings, Secrets and variables, Actions)
| Secret | What |
|---|---|
| APPLE_TEAM_ID | 10 characters, from the Apple membership page |
| APPLE_CERT_BASE64 | your .p12 distribution certificate |
| APPLE_CERT_PASSWORD | its password |
| APPLE_PROFILE_APP_BASE64 | profile for `<id>` |
| APPLE_PROFILE_EXTENSION_BASE64 | profile for `<id>.extension` |
| ASC_KEY_ID, ASC_ISSUER_ID | from the App Store Connect API key page |
| ASC_PRIVATE_KEY_BASE64 | the .p8 key |

File to base64 in PowerShell, result goes to the clipboard:

    [Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\full\path\file")) | Set-Clipboard

GitHub cannot show a secret again. Secrets of another repository have to be entered anew from the original files.

## E. Build
1. Actions, "iPhone and iPad", Run workflow, upload off: checks that everything compiles and packs a file for sideloading (`docs/SIDELOAD.md`). Needs no secrets.
2. The same with upload on, or a tag `testflight-0.1.11-a`: sends the build to TestFlight.
