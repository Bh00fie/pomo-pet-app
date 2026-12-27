# MVP Definition

> App name is a placeholder ("Pomo Pet") until a real name is picked. Update everywhere once decided.

## Concept

A Pomodoro timer where completed focus sessions hatch "fish" that can be merged into bigger fish,
building a personal zoo/aquarium over time. The app is one screen with a 3D glass tank and three tabs.
Leaving the app mid-session harms
the pet (Forest-style accountability), which is the core retention hook.

## Platform & Stack

- iOS only for MVP. Mac already available; **Apple Developer account enrollment is deliberately
  deferred** — the whole MVP is built and demoed for free via Expo Go, and the $99/yr enrollment
  only happens after the free build is used and liked (see the decision gate in `PLAN.md`, M6a)
- React Native + Expo **SDK 58** (React Native 0.88, React 19.3; the version the App Store's Expo Go
  opens, and Expo Go on an iPhone needs a free Expo sign-in), Node 22.13 or newer. EAS Build/Submit
  once paid
- The tank and the egg are 3D (three.js in a web view, bundled, works offline and in Expo Go)
- One screen, three tabs: Timer, Past, My aquarium
- Other animation: Reanimated 4. Skia was removed, icons are pictures
- No custom backend. All state stored locally on-device (Zustand + AsyncStorage)

## MVP Feature Set (in scope)

1. **Pomodoro timer** — start/pause/reset, customizable work and break lengths
2. **One starter pet species** with 3 growth stages (Fry/Juvenile/Elder). There are now 15 species:
   the starter and 14 to buy
3. **Session → reward loop**: every completed session lays one egg, and the first one is free. The user holds it to warm it
   until it hatches. An unopened egg is saved. Below `REWARDS.longSessionThresholdMinutes` it holds a
   Fry of the active species, at or above it a Juvenile of a random owned species
4. **Merge mechanic** — merging N same-stage fish is the only way to *cross* a stage boundary
   (resolves the growth-vs-merge ambiguity: sessions hatch, merging advances)
5. **Leave-early penalty** — sustained backgrounding (not brief `inactive` states like Control
   Center or a phone call) forfeits the session's reward and marks a fish `sick` — the most
   recently hatched one — desaturated, recovering on the next completed session (which cures
   exactly one sick fish, the mirror of the penalty). The fish itself is never deleted
6. **Streaks**: consecutive days with at least one completed session
7. **Past**: a month calendar of focused days, days in a row, longest run, best day
8. **Points**: sell animals, buy new species, and things for the tank from the reef or from a living room that sank. The tank can
   be reshaped, up to 20 squares
9. **Monetization**: none for now. Dollar prices and the mock purchase provider were removed; they are
   in commit `5812686`. Real payments are to be added back after Apple Developer enrollment

## Explicitly Out of Scope for MVP

Everything else discussed lives in `FUTURE_FEATURES.md` — Game Center leaderboards, task tagging,
Apple Watch app, widgets, custom backend/regional leaderboards, Health integration, ambient sound,
social sharing, Android port.

## Definition of Done — free phase (M0–M6a, no money spent)

- App runs on a physical device via App Store Expo Go (SDK 58). Not checked yet
- A user can complete the full loop: start timer → finish session → warm the egg → merge fish → sell and buy → see the calendar update
- Leaving early visibly penalizes the pet, and recovery on the next session is visible
- The points shop works: selling, undo, buying and placing
- **This is the checkpoint to decide whether the app is worth paying to publish**

## Definition of Done — paid phase (M6b–M7, only after the gate above)

- Real IAP added back and tested in App Store Connect sandbox
- App Store Connect listing is complete (screenshots, description, privacy policy, age rating)
- App passes Apple review and is live on the App Store
