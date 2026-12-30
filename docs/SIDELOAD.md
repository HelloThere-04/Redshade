# Sideloading the test app from Windows

Puts the real app with its Safari extension on an iPhone or iPad, without TestFlight and without the eight secrets. As of 30 December 2026. **Not tried on a device yet.** If the extension does not show up in Safari, that is worth knowing: please write down what you see.

## What you need
- iPhone or iPad with iOS 26 or later, and a cable.
- `Redshade.ipa`: Actions, "iPhone and iPad", newest green run, artifact `Redshade-sideload` (sign in to GitHub, then unzip it once).
- An Apple Account. A spare one is safer: the tool below is not from Apple, and you type your password into it.

## Once: prepare the computer
1. Install iTunes from [Apple's website](https://www.apple.com/itunes/download/win64), not from the Microsoft Store. It brings the driver for the cable.
2. Install **iloader** for Windows, version **2.4.8 or newer**, only from [iloader.app](https://iloader.app). It is free and open source. Older versions fail at sign-in with the errors -20970 or -29004.

## Install the app
1. Connect the iPhone, unlock it, tap Trust and enter the passcode.
2. Open iloader and sign in with the Apple Account. Enter the code that appears on your device.
3. Choose the iPhone, then **Import IPA**, and pick `Redshade.ipa`. If it asks about app extensions, keep them: the extension is the whole point.
4. On the iPhone: Settings, General, VPN & Device Management, tap the Apple Account, Trust.
5. On the iPhone: Settings, Privacy & Security, Developer Mode, on. It restarts and asks once more. The switch only appears after step 3.
6. Open Redshade once.

## Switch the extension on
1. If you use the test script: switch Userscripts off first (Settings, Apps, Safari, Extensions). Otherwise both change the same page.
2. Settings, Apps, Safari, Extensions, Redshade: Allow Extension, and All Websites on Allow.
3. Open any website. The menu is in Safari's page menu next to the address.

## Good to know
- With a free Apple Account the app stops after **7 days**. Connect the iPhone and import the same file again; do not delete the app, then the settings stay. Three sideloaded apps at a time are the limit.
- Tips do not work in this version. "The tip jar is not available right now" is expected.
- If the counter in the app stays at 0, the tool left out the shared storage between app and extension. Dark and red mode work anyway.

## If something fails
| What you see | Try |
|---|---|
| -20970 or -29004 at sign-in | Update iloader, use "Reset Anisette State" once, sign in again. Stop after a few tries, or Apple locks the account. |
| The app does not open | Steps 4 and 5 above. |
| Redshade is missing under Extensions | Restart the iPhone. Then switch off "use main profile" in iloader's settings and import again. |
| "No longer available" in Safari | A signing problem. iOS 26.0 had a bug like this, fixed in 26.1. Update iOS, import again. |
| The switch is greyed out | Screen Time or an app blocker is locking it. |
| iloader does not work at all | [Sideloadly](https://sideloadly.io) does the same. It also needs iCloud from Apple's website. |
