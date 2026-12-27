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
| Accounts with email and password, and Delete my account in the app, which Apple asks for | `src/features/account` |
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
3. The help page and the privacy policy have to be online. Apple opens both. **The policy still needs a way to reach you
   privately**, such as an email address: people may ask what is kept about them, and the help page only links to GitHub, where
   everyone can read along.
4. An account means that you keep personal data. In the United Kingdom most people who do that for an app pay the ICO a fee
   of about £52 a year. The [ICO's own questions](https://ico.org.uk/for-organisations/data-protection-fee/data-protection-fee-self-assessment/)
   tell you whether you have to.
5. Decide on the name. "Pomo Pet" is also the name of a Pomodoro web app and of a small program for Mac and Windows. Apple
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
- **App privacy:** since accounts came in, not "Data not collected" any more. Choose **Email Address**, **User ID** and
  **Gameplay Content**. For each: used for App Functionality, linked to the person, not used for tracking. Nothing else. First
  compare it with [Firebase's own list](https://firebase.google.com/docs/ios/app-store-data-collection), which changes.
- **Age rating:** answer no or none to everything, also to the newer questions that the file cannot send yet, such as
  social media and shared location. That should give 4+.
- **Price:** free.
- **European Union:** say whether you are a trader. It decides if your address and phone number are shown on the store page
  there. Read Apple's explanation first, this file is not legal advice.
- **Contact for the reviewer:** your name, phone number and email address. Only Apple sees them. Do not put them in this repo,
  it is public.
- **Notes for the reviewer:**

  > Press Fill my tank and hold a finger on the free first egg until it hatches. For a whole session, slide the ruler on the
  > Timer tab to 5 minutes and press Start. When the time is over there is another egg. Leaving the app for more than 8 seconds
  > during a session ends it on purpose, and one animal falls ill until the next finished session. Everything in the shop is
  > paid with points earned in the app. There are no purchases. No account is needed: it is optional, and only for using the
  > same tank on another device. A test account is in the sign-in fields. You can delete an account in My aquarium >
  > Settings > Your account.

Make that test account in the app first, and fill it in under Sign-In Information. Do not put its password in this repo.

Then pick the build and press Add for Review. After Apple says yes, you release it yourself, because
`automaticRelease` is off.

## Google and Apple login on the phone

The browser version has Google. The phone has only email and password, for two reasons. Both logins need a real build, so
they cannot be tried in Expo Go. And an app with Google login also has to offer one like Sign in with Apple
(rule 4.8), so they come together. With only email and password that rule does not apply. To add them: Sign in with Apple in the Apple
Developer account, `expo-apple-authentication` and a Google sign-in package, both providers in Firebase, and `googleWorks` in `cloud.ts`.

## Still open

- **Locking the phone counts as leaving** after 8 seconds. The app keeps the screen on, so it only happens when someone
  presses the side button. New users may find that unfair. Telling the two apart needs a small piece of iPhone code that
  Expo Go cannot run, so it can only be built and tried once TestFlight works.
- Closing the app completely during a session and staying away loses that session, but no animal falls ill.

## Making the pictures again

`docs/store` was made from the app's real screens, run in a browser with sample data. After a visible change they have to
be made again, because Apple wants pictures of the app as it is. The browser has a full screen button that the app does not
have, so set `document.fullscreenEnabled` to false first.
