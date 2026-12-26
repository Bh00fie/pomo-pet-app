# Pomo Pet

An iPhone focus timer with a 3D tank full of animals that you earn. Finish a focus session and an egg hatches. Merge three small animals into one bigger one. Walk away in the middle of a session and one of them falls ill, until your next finished session makes it better.

It is built with React Native, Expo and three.js. There is no account and no server: everything stays on the phone.

It is not on the App Store yet, and it has not been tested on a real iPhone yet. The name may still change.

<p>
  <img src="docs/images/tank-day.webp" width="24%" alt="The tank by day: a glass box with layers of coloured sand, plants and swimming animals, under a clock that says 25:00">
  <img src="docs/images/tank-night.webp" width="24%" alt="The same screen at night, with an S-shaped tank that lights up a dark room">
  <img src="docs/images/merge.gif" width="24%" alt="Tapping a small clownfish picks two more like it, and the three become one bigger clownfish">
  <img src="docs/images/shop.webp" width="24%" alt="The shop: a tile for each animal, drawn at its own size">
</p>

*These are the app's real screens, run in a web browser with sample data.*

## How it works

1. **Pick a length**, from 5 to 90 minutes. The screen says what will hatch before you start.
2. **Finish the session** and one animal hatches straight away. The clock is the only thing that counts down. The tank is just there to look at, and you can turn it all the way round with a finger.

   | Session | You get |
   | --- | --- |
   | Under 50 minutes | A Fry of the species you have chosen |
   | 50 minutes or more | A Juvenile, already one size up, of a random species you own |

3. **Merge** three animals of the same kind and size to get one of the next size: Fry, then Juvenile, then Elder. Tap one, and the app finds two more like it.
4. **Grow the tank.** Every animal has a value: a small fish is 1, a shark is 10. The more they are worth together, the more floor squares you can add, up to 20. Put them where you like: an L, an S, a ring.
5. **Leave for more than 8 seconds** and the session ends with nothing hatched, the water turns cloudy, and your newest healthy animal goes grey and sinks to the sand. The next session you finish cures it. Opening Control Center, stepping away during a break and pressing "Give up" never make an animal ill.

The button at the top right changes day to night. Until you press it, it follows the clock: day from 7 in the morning, night from 7 in the evening.

![Fifteen animals drawn to one scale, from a small Coral Tetra to an Ocean Whale](docs/images/animals.webp)

The sizes follow real life, squeezed to fit a phone: even a baby shark is longer than a full-grown clownfish. Coral Tetra is free. The other fourteen are in the shop, which is a working demo: no real money moves.

Finishing at least one session a day builds a streak, and the Stats screen shows your last seven days as jars of sand.

## What makes it different

Fish and focus timers are a common pair. This is how Pomo Pet compares with [Forest](https://www.forestapp.cc) and with five fish timers on the App Store: [Pondoro](https://apps.apple.com/us/app/id6782290304), [Focus Aquarium](https://apps.apple.com/us/app/id6760512225), [Pondlet](https://apps.apple.com/us/app/id6843314570), [Pomofish](https://apps.apple.com/us/app/id6758751129) and [FocusFishing](https://apps.apple.com/us/app/id6754167200). It goes by what their own pages said in late 2026.

| | Pomo Pet | The five fish timers | Forest |
| --- | --- | --- | --- |
| If you leave early | An animal gets sick, and your next session cures it | None mentions a fish getting sick. Two say there is no punishment | The tree dies |
| Getting a bigger one | Merge three into one | None mentions merging | Not applicable |

- **The penalty can be undone.** Losing something for good is harsh, and no penalty is easy to ignore. Here one early exit costs one animal its health, and one finished session gives it back.
- **You know the reward before you start.** Session length decides the size of the animal, and the screen says so as you change the time. In FocusFishing, a longer session improves your chances of a rare fish instead.
- **You build the tank.** It grows as your animals do, one square at a time, in any shape you like.
- **Everything is made by code.** There are no 3D model files. Each animal is a short recipe of soft shapes and numbers, so all fifteen, the tank and the 3D engine fit in one 570 KB page.

**Where they are ahead:** they are finished products on the App Store. Between them they offer app blocking, widgets, a timer on the Lock Screen, sounds, iCloud backup and many more species. Pomo Pet has none of those.

## Architecture

```mermaid
flowchart TB
  screen["Tank screen<br/>clock and buttons"] --> timer["Timer<br/>one end time, no countdown"]
  ios["iOS: app left or reopened"] --> timer
  screen --> merge["merge.ts<br/>three become one"]
  screen --> plan["plan.ts<br/>the shape of the tank"]
  timer -->|"session finished"| reward["reward.ts<br/>hatch one, cure one"]
  timer -->|"away over 8 s"| penalty["penalty.ts<br/>one falls ill"]
  reward --> store["Store<br/>saved on the phone"]
  penalty --> store
  merge --> store
  plan --> store
  store -->|"everything the tank should show"| tank["3D tank<br/>three.js in a web view"]
  tank -->|"what was tapped"| screen
```

The rules of the game are plain TypeScript functions with no React, React Native or Expo in them. They take the current animals and return the new ones, so they can be tested without a phone. The store applies the result and saves it, and the screens only draw what the store holds.

### Design decisions

| Decision | Why | What it costs |
| --- | --- | --- |
| **Store the time a session ends**, and never count down | iOS pauses an app's timers in the background. The time left is always worked out from the clock, so it cannot drift. | Pausing has to save the time left and set a new end time. |
| **Decide the penalty from two timestamps** | A timer would not run while the app is in the background. On return, the app compares when you left with now. | Nothing happens until you come back. |
| **One place decides what happened while you were away** | A late timer tick could reach a session before the "you were away" check and reward someone who left. Ticks now do nothing until that check has run. | One more rule to remember when changing the timer. |
| **Save first, animate second** | A merge is stored before its animation starts, so closing the app halfway loses nothing. | The tank has to be told what merged, or it could not show it. |
| **The 3D tank is a web page inside the app** | Expo Go can run it for free. It draws with Metal, Apple's current graphics system, and runs beside the app, so the clock never waits for it. It is packed into the app and needs no internet. | The app and the tank can only talk in messages. |
| **The app sends the whole picture, never a step** | "Show these animals in this tank", not "add a fish". A lost message does no harm, and if iOS stops the page to save memory, one message brings everything back. | A little more text for each change. |
| **30 pictures a second while nothing happens** | A focus session is long, and a warm phone is no fun. It runs at full speed only while you touch it or something hatches. | Movement is slightly less smooth when you are not touching it. |
| **The shop sits behind an interface** | The screens ask for a purchase and get back a result or a reason. Moving to real payments replaces one file. | The demo shop cannot show every way a real one fails. |
| **Saved data has a version number** | Older saves are upgraded step by step when the app opens. It is on version 6. | Every change to the saved data needs an upgrade step and a test. |

## Status

| | |
| --- | --- |
| Built | Timer, 3D tank, fifteen animals, merging, sick animals, a tank that grows, day and night, streaks, stats, shop, settings and first-launch guide |
| Tested | 670 automated tests in 30 files and a type check, run by GitHub on every change. The screens were also clicked through in a browser |
| Not done | The [check on a real iPhone](docs/PLAN.md#consolidated-on-device-checklist--everything-to-test-on-your-phone-all-six-milestones), starting with heat and battery over a full session |
| After that | Decide whether to join the Apple Developer Program, then add real payments and release |

Known limits:

- Closing the app completely in the middle of a session loses that session. It also avoids the penalty.
- Only animals of the same kind can merge.
- Animals cannot be sold yet, and there is no coral or cave to buy. That is the next idea.
- "Restore purchases" changes nothing yet, because the demo shop reads the same saved data it would restore.
- Settings has a testing panel that hatches animals instantly. It must be removed before any release.
- An animal for every session may be too generous. Only real use will tell.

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

The tank lives in `src/features/tank/web`. After changing it, or the size of an animal:

```sh
npm run tank        # packs it into one page
npm run pictures    # draws the animals again for the shop (needs Chrome)
```

The tests run in New York time, because the streak and stats tests cover the days when the clocks change.

## Folders

```
app/             Routes only. Each file points to a screen in src/
src/config/      Every number you might tune: lengths, limits, prices
src/features/    One folder each: timer, pet, tank, streak, stats, shop, settings, onboarding, navigation
                 tank/web/ is the 3D tank itself
src/store/       Saved state, its version number and its upgrades
src/anim/        Motion settings and the burst in the shop
src/ui/          Screen, Text, Button, Card and icons
src/theme/       Colours for day and night, spacing and type
scripts/         Pack the tank, draw the pictures
docs/            Plans, and the pictures on this page
```

Built with Expo Router, three.js, Reanimated 4, Skia, Zustand and AsyncStorage. The typeface is [Gabarito](https://fonts.google.com/specimen/Gabarito). iPhone only for now.

## More detail

- [What version 1 includes](docs/MVP.md)
- [The build plan, review notes and iPhone checklist](docs/PLAN.md)
- [Ideas for later](docs/FUTURE_FEATURES.md)
- [An early report on 3D](https://github.com/Bh00fie/pomo-pet-app/blob/explore/3d-aquarium/docs/3D_AQUARIUM_REPORT.md)
- [Working notes for developers and coding assistants](CLAUDE.md)
