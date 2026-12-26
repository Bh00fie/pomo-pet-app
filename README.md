# Pomo Pet

An iPhone focus timer with an aquarium in it. Finish a focus session and a fish hatches. Merge three small fish into one bigger fish. Walk away in the middle of a session and one of your fish gets sick, until your next finished session makes it better.

It is built with React Native, Expo and Skia. There is no account and no server: everything stays on the phone.

It is not on the App Store yet. The free version is feature-complete, and the name may still change.

<p>
  <img src="docs/images/focus.png" width="24%" alt="Focus screen: a coral ring around the time left, 15:42, with the streak above it and three fish below">
  <img src="docs/images/session-complete.png" width="24%" alt="Session complete screen: 25 minutes focused, a Coral Tetra Fry hatched">
  <img src="docs/images/merge.gif" width="24%" alt="Aquarium: three small Coral Tetras are selected, pulled together and replaced by one bigger fish">
  <img src="docs/images/shop.png" width="24%" alt="Shop screen: five species with prices from 1.99 to 4.49 dollars">
</p>

*These are the app's real screens, run in a web browser with sample data. On an iPhone the text uses Apple's own fonts.*

## How it works

1. **Pick a length**, from 5 to 90 minutes. The screen shows what you will hatch before you start.
2. **Finish the session** and one fish hatches straight away. There are no points and no progress bar to fill.

   | Session | You get |
   | --- | --- |
   | Under 50 minutes | A Fry of the species you have chosen |
   | 50 minutes or more | A Juvenile, already one size up, of a random species you own |

3. **Merge** three fish of the same species and size to get one of the next size: Fry, then Juvenile, then Elder.
4. **Leave for more than 8 seconds** and the session ends with no fish, and your newest healthy fish turns grey and slow. The next session you finish cures it. Opening Control Center, stepping away during a break and pressing "Give up" never make a fish sick.

<img src="docs/images/sick.svg" width="480" alt="The same Coral Tetra twice: coral when healthy, grey when sick">

Finishing at least one session a day builds a streak, and the Stats screen shows your last seven days.

![Five species, each drawn as a Fry, a Juvenile and an Elder](docs/images/species.svg)

Coral Tetra is free. The other four are in the shop, which is a working demo: no real money moves.

## What makes it different

Fish and focus timers are a common pair. This is how Pomo Pet compares with [Forest](https://www.forestapp.cc) and with five fish timers on the App Store: [Pondoro](https://apps.apple.com/us/app/id6782290304), [Focus Aquarium](https://apps.apple.com/us/app/id6760512225), [Pondlet](https://apps.apple.com/us/app/id6843314570), [Pomofish](https://apps.apple.com/us/app/id6758751129) and [FocusFishing](https://apps.apple.com/us/app/id6754167200). It goes by what their own pages said in late 2026.

| | Pomo Pet | The five fish timers | Forest |
| --- | --- | --- | --- |
| If you leave early | A fish gets sick, and your next session cures it | None mentions a fish getting sick. Two say there is no punishment | The tree dies |
| Getting a bigger fish | Merge three into one | None mentions merging | Not applicable |

- **The penalty can be undone.** Losing something for good is harsh, and no penalty is easy to ignore. Here one early exit costs one fish its health, and one finished session gives it back.
- **You know the reward before you start.** Session length decides the size of the fish, and the Focus screen shows it as you change the time. In FocusFishing, a longer session improves your chances of a rare fish instead.
- **Fish are drawn by code.** No species uses an image file. Each one is a short list of numbers, such as body length, fin size, tail shape and colour, so a new species takes a few dozen lines.

**Where they are ahead:** they are finished products on the App Store. Between them they offer app blocking, widgets, a timer on the Lock Screen, sounds, iCloud backup and many more species. Pomo Pet has none of those.

## Architecture

```mermaid
flowchart TB
  screen["Focus screen"] --> timer["Timer<br/>one end time, no countdown"]
  ios["iOS: app left or reopened"] --> timer
  tank["Aquarium: merge pressed"] --> merge["merge.ts<br/>three fish become one"]
  timer -->|"session finished"| reward["reward.ts<br/>hatch one fish, cure one"]
  timer -->|"away over 8 s"| penalty["penalty.ts<br/>one fish gets sick"]
  reward --> store["Store<br/>saved on the phone"]
  penalty --> store
  merge --> store
  store --> draw["Screens<br/>one canvas, one clock"]
```

The rules of the game are plain TypeScript functions with no React, React Native or Expo in them. They take the current fish and return the new ones, so they can be tested without a phone. The store applies the result and saves it, and the screens only draw what the store holds.

### Design decisions

| Decision | Why | What it costs |
| --- | --- | --- |
| **Store the time a session ends**, and never count down | iOS pauses an app's timers in the background. The time left is always worked out from the clock, so it cannot drift. | Pausing has to save the time left and set a new end time. |
| **Decide the penalty from two timestamps** | A timer would not run while the app is in the background. On return, the app compares when you left with now. | Nothing happens until you come back. |
| **One place decides what happened while you were away** | A late timer tick could reach a session before the "you were away" check and reward someone who left. Ticks now do nothing until that check has run. | One more rule to remember when changing the timer. |
| **Save first, animate second** | A merge is stored before its animation starts, so closing the app halfway loses nothing. | The new fish is hidden until the animation reveals it. |
| **One clock for the whole tank** | Fish positions change outside React, so more fish does not mean more re-rendering. | The movement code needs a phone to test properly. |
| **2D fish, not 3D** | A 3D version works, on the [`explore/3d-aquarium`](https://github.com/Bh00fie/pomo-pet-app/tree/explore/3d-aquarium) branch. It made the JavaScript 44% bigger, and each new species would take days instead of hours. | The tank has less depth. |
| **The shop sits behind an interface** | The screens ask for a purchase and get back a result or a reason. Moving to real payments replaces one file. | The demo shop cannot show every way a real one fails. |
| **Saved data has a version number** | Older saves are upgraded step by step when the app opens. It is on version 5. | Every change to the saved data needs an upgrade step and a test. |

## Status

| | |
| --- | --- |
| Built | Timer, aquarium, merging, sick fish, streaks, stats, shop, settings and first-launch guide |
| Tested | 401 automated tests in 25 files and a type check, run by GitHub on every change |
| Not done | The [ten-step check on a real iPhone](docs/PLAN.md#consolidated-on-device-checklist--everything-to-test-on-your-phone-all-six-milestones) |
| After that | Decide whether to join the Apple Developer Program, then add real payments and release |

Known limits:

- Closing the app completely in the middle of a session loses that session. It also avoids the penalty.
- Fish of different species cannot merge, and the app does not explain why.
- "Restore purchases" changes nothing yet, because the demo shop reads the same saved data it would restore.
- Settings has a debug panel that hatches fish instantly. It must be removed before any release.
- A fish for every session may be too generous. Only real use will tell.

## Run it

You need Node.js, and an iPhone with [Expo Go](https://apps.apple.com/app/expo-go/id982107779) from the App Store.

```sh
npm install
npx expo start      # then scan the QR code with the iPhone camera
```

Expo stays on **SDK 54** on purpose. It is the newest version the App Store's Expo Go can open, which keeps the app free to run on a phone.

To check a change:

```sh
npm test            # rules, saved-data upgrades and screens
npm run typecheck
npm run doctor      # Expo's own health check
```

The tests run in New York time, because the streak and stats tests cover the days when the clocks change.

## Folders

```
app/             Routes only. Each file points to a screen in src/
src/config/      Every number you might tune: lengths, limits, prices
src/features/    One folder each: timer, pet, aquarium, streak, stats, shop, settings, onboarding, navigation
src/store/       Saved state, its version number and its upgrades
src/anim/        The tank's clock, motion settings and shared effects
src/ui/          Screen, Text, Button and Card
src/theme/       Colours, spacing and type
docs/            Plans, and the pictures on this page
```

Built with Expo Router, Reanimated 4, Skia, Zustand and AsyncStorage. iPhone only for now.

## More detail

- [What version 1 includes](docs/MVP.md)
- [The build plan, review notes and iPhone checklist](docs/PLAN.md)
- [Ideas for later](docs/FUTURE_FEATURES.md)
- [The 3D aquarium report](https://github.com/Bh00fie/pomo-pet-app/blob/explore/3d-aquarium/docs/3D_AQUARIUM_REPORT.md)
- [Working notes for developers and coding assistants](CLAUDE.md)
