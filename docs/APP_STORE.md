# Getting Pomo Pet into the App Store

Prepared on 27 December 2026. Everything that can be done without an Apple account is done. Apple's rules change, so
check anything here that Apple's own pages contradict.

## What is ready

| What | Where |
| --- | --- |
| Icon for light, dark and tinted Home Screens, and the start screen | `assets/icon*.png`, drawn by `npm run pictures` |
| Version 1.0.0, the app's id `com.bh00fie.pomopet`, the encryption answer (none), the privacy manifest | `app.json` |
| No request for push messages. The app only plans its own notifications | `scripts/no-push.js` |
| The tank is part of the phone's backup, so it survives a new phone | `RCTAsyncStorageExcludeFromBackup` in `app.json` |
| The test buttons are gone in a store build. They stay in Expo Go and in the browser copy | `src/features/settings/testing.ts` |
| Privacy policy and Help in Settings, and Start all over for everybody | `SettingsSheet.tsx` |
| The help page and the privacy policy | the `mainportfolio` repo, `public/pomo-pet/` |
| Name, subtitle, description, keywords, category and age rating | `store.config.json` |
| Pictures for the store page: six for iPhone, four for iPad | `docs/store/` |
| Build and upload settings | `eas.json` |

Checked here: the tests, the types, the iPhone project that Expo makes from these settings, and Expo's own check of the
store text. **Not checked: the app on a real iPhone.** No store build has been made yet.

## Before you start

1. Join the [Apple Developer Program](https://developer.apple.com/programs/enroll/) ($99 a year). Apple checks who you are,
   which can take a few days.
2. Node 22.13 or newer on your computer: `winget install OpenJS.NodeJS.LTS`.
3. The help page and the privacy policy have to be online. Apple opens both.
4. Decide on the name. "Pomo Pet" is also the name of a Pomodoro web app and of a small program for Mac and Windows. Apple
   only checks that no other app in the store has exactly your name, and only says so when you make the app there. The id
   `com.bh00fie.pomopet` can never change after the first upload, but nobody sees it.

## Build it and try it

Expo builds it on their computers, so a Windows computer is fine.

```bash
git pull && npm ci
npx eas-cli@latest login        # the same account as in Expo Go
npx eas-cli@latest init         # adds the project's id to app.json, commit that
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest submit --platform ios
```

The build asks you to sign in to Apple and makes the certificates by itself. The upload makes the app in App Store
Connect. After about a quarter of an hour it is in TestFlight, Apple's app for trying things before release.

**Go through the checklist in `PLAN.md` in the TestFlight version**, not in Expo Go. The most important ones are heat and
battery over a full session, warming the egg, the notification at the end, and leaving for more than 8 seconds.

## Fill in the store page

```bash
npx eas-cli@latest metadata:push
```

That sends `store.config.json`. The rest is by hand in [App Store Connect](https://appstoreconnect.apple.com):

- **Pictures:** drag in `docs/store/iphone` and `docs/store/ipad`, in order. They are one long beach, so the order matters.
- **App privacy:** "Data not collected".
- **Age rating:** answer no or none to everything, also to the newer questions that the file cannot send yet, such as
  social media and shared location. That should give 4+.
- **Price:** free.
- **European Union:** say whether you are a trader. It decides if your address and phone number are shown on the store page
  there. Read Apple's explanation first, this file is not legal advice.
- **Contact for the reviewer:** your name, phone number and email address. Only Apple sees them. Do not put them in this repo,
  it is public.
- **Notes for the reviewer:**

  > No account is needed. To see the main loop quickly, slide the ruler on the Timer tab to 5 minutes and press Start. When
  > the time is over an egg appears. Hold a finger on it until it hatches. Leaving the app for more than 8 seconds during a
  > session ends it on purpose, and one animal falls ill until the next finished session. Everything in the shop is paid
  > with points earned in the app. There are no purchases.

Then pick the build and press Add for Review. After Apple says yes, you release it yourself, because
`automaticRelease` is off.

## Still open

- **Locking the phone counts as leaving** after 8 seconds. The app keeps the screen on, so it only happens when someone
  presses the side button. New users may find that unfair. Telling the two apart needs a small piece of iPhone code that
  Expo Go cannot run, so it can only be built and tried once TestFlight works.
- Closing the app completely during a session and staying away loses that session, but no animal falls ill.

## Making the pictures again

`docs/store` was made from the app's real screens, run in a browser with sample data. After a visible change they have to
be made again, because Apple wants pictures of the app as it is. The browser has a full screen button that the app does not
have, so set `document.fullscreenEnabled` to false first.
