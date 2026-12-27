# Pomo Pet

An iPhone focus timer with a 3D tank full of animals that you earn. Finish a focus session and you get an egg to warm until it hatches. Merge three small animals into one bigger one. Walk away in the middle of a session and one of them falls ill, until your next finished session makes it better.

It is made for the iPhone, and the same code also runs in a browser on a computer, with a layout of its own. It is built with React Native, Expo and three.js. It works without an account, and then everything stays on your phone or in your browser. With one, your tank is on all your devices.

**This is the new version.** Its code is on the branch [`app/three-tabs`](https://github.com/Bh00fie/pomo-pet-app/tree/app/three-tabs). The code on `main` is still the first version, with a flat tank.

It is not on the App Store yet. The [store build is prepared](https://github.com/Bh00fie/pomo-pet-app/blob/app/three-tabs/docs/APP_STORE.md), and [this is what is left](#before-the-app-store). The name may still change.

<p>
  <img src="docs/images/timer-day.webp" width="24%" alt="The Timer tab by day: a clock that says 25:00, a ruler for the length, and a glass tank with layers of coloured sand and swimming animals">
  <img src="docs/images/timer-night.webp" width="24%" alt="The same tab at night, with an S-shaped tank that lights up a dark room">
  <img src="docs/images/egg.webp" width="24%" alt="A white egg with coloured dots, glowing and cracking, with the shape of a fish showing through">
  <img src="docs/images/past.webp" width="24%" alt="The Past tab: a month of days, each focused day a small tank with layers of sand, and days in a row joined into one long tank">
  <img src="docs/images/aquarium.webp" width="24%" alt="The My aquarium tab: points at the top, the tank, and a tile for each kind of animal you have">
  <img src="docs/images/merge.gif" width="24%" alt="Opening the three small clownfish and pressing Merge three, which makes one bigger clownfish">
  <img src="docs/images/shop.webp" width="24%" alt="The shop: coral, plants, a starfish and an old jar from the reef, each with a price in points">
</p>

On a computer, what you do stands on the left and the tank gets the rest of the window:

<p>
  <img src="docs/images/web-night.webp" width="49%" alt="The Timer tab in a computer window at night: the clock, the ruler and the buttons on the left, and a big glowing tank on the right">
  <img src="docs/images/web-day.webp" width="49%" alt="The shop in a computer window by day: a column with everything you can buy on the left, and the tank on the right">
</p>

*These are the app's real screens, run in a web browser with sample data.*

## How it works

The app is one screen with one tank and three tabs: **Timer**, **Past** and **My aquarium**.

1. **Pick a length**, from 5 to 90 minutes, on a ruler or with minus and plus. The screen says what will hatch before you start.
2. **Finish the session** and you get an egg. The first one is free, so you can hatch an animal seconds after you open the app. Hold a finger on it to warm it. It glows, the shape of the animal shows through, and it breaks open. An egg you have not opened waits for you, also after you close the app.

   | Session | In the egg |
   | --- | --- |
   | Under 50 minutes | A Fry of the species you have chosen |
   | 50 minutes or more | A Juvenile, already one size up, of a random species you own |

3. **Merge** three animals of the same kind and size to get one of the next size: Fry, then Juvenile, then Elder. It is done in My aquarium.
4. **Sell and buy.** An animal sells for what it is worth: a small fish 1 point, a shark 10, and three times more for each merge. Points buy new kinds of animals and twelve things for the sand: six from the reef, such as coral and kelp, and six from a living room that sank, such as a teapot to swim into. A sale can be undone for a few seconds, and an unwell animal cannot be sold.
5. **Grow the tank.** The more everything you have ever hatched is worth, the more floor squares you can add, up to 20. Selling never takes one away. Put them where you like: an L, an S, a ring.
6. **Leave for more than 8 seconds** and the session ends with no egg, the water turns cloudy, and your newest healthy animal goes grey and sinks to the sand. The next session you finish cures it. Opening Control Center, stepping away during a break and pressing "Give up" never make an animal ill. On a computer this rule is off, because there you work in other tabs while the clock runs. The browser's tab shows the time left, and says when your egg is ready. You can refresh the page or close it, and the session goes on.

**An account is optional.** Log in with your email, or with Google in the browser, and go on with the same tank on another device. What you did on both sides is added up, also without internet: nothing is lost, and nothing counts twice.

The button at the top right of the Timer tab changes day to night. Until you press it, it follows the clock: day from 7 in the morning, night from 7 in the evening. Turn the tank all the way round with a finger or the mouse. Pinch to look closer or see all of it, or use the wheel on a computer. In a browser, the button next to it fills the whole screen.

![Fifteen animals drawn to one scale, from a small Coral Tetra to an Ocean Whale](docs/images/animals.webp)

The sizes follow real life, squeezed to fit a phone: even a baby shark is longer than a full-grown clownfish. Coral Tetra is free. The other fourteen are bought with points, at ten times what a small one is worth. No real money is involved.

The Past tab shows each month. Every focused day is a small tank with a layer of sand for every 25 minutes, and days in a row join into one long tank. Under it are the days in a row now, your longest run and your best day of the week, and a line graph of the month with the same colours of sand.

## What makes it different

Fish and focus timers are a common pair. This is how Pomo Pet compares with [Forest](https://www.forestapp.cc) and with five fish timers on the App Store: [Pondoro](https://apps.apple.com/us/app/id6782290304), [Focus Aquarium](https://apps.apple.com/us/app/id6760512225), [Pondlet](https://apps.apple.com/us/app/id6843314570), [Pomofish](https://apps.apple.com/us/app/id6758751129) and [FocusFishing](https://apps.apple.com/us/app/id6754167200). It goes by what their own pages said in late 2026.

| | Pomo Pet | The five fish timers | Forest |
| --- | --- | --- | --- |
| If you leave early | An animal gets sick, and your next session cures it | None mentions a fish getting sick. Two say there is no punishment | The tree dies |
| Getting a bigger one | Merge three into one | None mentions merging | Not applicable |

- **The penalty can be undone.** Losing something for good is harsh, and no penalty is easy to ignore. Here one early exit costs one animal its health, and one finished session gives it back.
- **You know the reward before you start.** Session length decides the size of the animal, and the screen says so as you change the time. In FocusFishing, a longer session improves your chances of a rare fish instead.
- **You build the tank.** It grows one square at a time, in any shape you like, and you choose what stands on the floor.
- **Everything is made by code.** There are no 3D model files. Each animal is a short recipe of soft shapes and numbers, so all fifteen, the tank and the 3D engine fit in one page of under 600 KB.

**Where they are ahead:** they are finished products on the App Store. Between them they offer app blocking, widgets, a timer on the Lock Screen, sounds, iCloud backup and many more species. Pomo Pet has none of those.

## Architecture

```mermaid
flowchart TB
  screen["One screen<br/>Timer, Past, My aquarium"] --> timer["Timer<br/>one end time, no countdown"]
  ios["iOS: app left or reopened"] --> timer
  screen --> rules["merge, shop, plan<br/>merging, points, tank shape"]
  timer -->|"session finished"| reward["reward.ts<br/>lay one egg, cure one"]
  timer -->|"away over 8 s"| penalty["penalty.ts<br/>one falls ill"]
  reward --> store["Store<br/>saved on the phone"]
  penalty --> store
  rules --> store
  store -->|"everything the tank should show"| tank["3D tank and egg<br/>three.js in a web view"]
  tank -->|"what was touched"| screen
```

The rules of the game are plain TypeScript functions with no React, React Native or Expo in them. They take the current animals and return the new ones, so they can be tested without a phone. The store applies the result and saves it, and the screens only draw what the store holds.

### Design decisions

| Decision | Why | What it costs |
| --- | --- | --- |
| **Store the time a session ends**, and never count down | iOS pauses an app's timers in the background. The time left is always worked out from the clock, so it cannot drift. | Pausing has to save the time left and set a new end time. |
| **Decide the penalty from two timestamps** | A timer would not run while the app is in the background. On return, the app compares when you left with now. | Nothing happens until you come back. |
| **One place decides what happened while you were away** | A late timer tick could reach a session before the "you were away" check and reward someone who left. Ticks now do nothing until that check has run. | One more rule to remember when changing the timer. |
| **Save first, animate second** | A merge or an opened egg is stored at once, so closing the app halfway loses nothing. | The tank has to be told what merged, or it could not show it. |
| **One screen with one tank**, and no route per tab | A tank is a web page that takes a moment and a lot of memory to start, so there is only one. The egg uses the same one. | The screen has to say what the tank shows on each tab. |
| **The 3D tank is a web page inside the app** | Expo Go can run it for free. It draws with Metal, Apple's current graphics system, and runs beside the app, so the clock never waits for it. It is packed into the app and needs no internet. | The app and the tank can only talk in messages. |
| **The app sends the whole picture, never a step** | "Show these animals in this tank", not "add a fish". A lost message does no harm, and if iOS stops the page to save memory, one message brings everything back. | A little more text for each change. |
| **30 pictures a second while nothing happens** | A focus session is long, and a warm phone is no fun. It runs at full speed only while you touch it or something happens, and stops when you cannot see it. | Movement is slightly less smooth when you are not touching it. |
| **Give the phone less to draw** | Everything that stands still and looks alike is one shape, so a full tank takes 59 drawing commands instead of 219. If a phone still cannot keep up while you turn the tank, the picture gets a little less sharp until you let go. | Building the tank is a little more work, once. |
| **One app with two layouts** | The size of the window decides, not the device. The rules, the saved data and the tank are the same code, so a fix on the phone is also a fix on the web. | Every new screen has to be looked at in both shapes. |
| **Points, not money, for now** | Selling and buying are plain functions that return a result or a reason. Every purchase reads the store again, so a double tap cannot pay twice. | Real payments have to be added back later. |
| **Two devices are joined, never copied over each other** | Each device remembers the tank both sides last agreed on, so it can add only what changed. Every save has an id, so one whose answer got lost is recognised and not done again. | More to store and to test. A test with three devices does 400 things while the internet drops. |
| **An account is a small record, not a server** | Firebase keeps the login and one record per person, and its rules let you reach only your own. There is no server to run. | Nobody checks the points, so there can be no fair leaderboard yet. |
| **Saved data has a version number** | Older saves are upgraded step by step when the app opens. It is on version 8. | Every change to the saved data needs an upgrade step and a test. |

## Status

| | |
| --- | --- |
| Built | Timer, 3D tank, eggs, fifteen animals, merging, sick animals, points, selling, a shop, a tank that grows, day and night, the Past calendar, a layout for computers, optional accounts, settings and first-launch guide |
| Tested | 886 automated tests in 49 files and a type check, run by GitHub on every change. The screens were also clicked through in a browser |
| Not checked | Anything on a real iPhone yet, and accounts with real people. Everything so far ran in a browser and in tests |

### Before the App Store

- [ ] A full 25-minute session on a real iPhone: heat, battery, and the message at the end. The [checklist](https://github.com/Bh00fie/pomo-pet-app/blob/app/three-tabs/docs/PLAN.md#consolidated-on-device-checklist--everything-to-test-on-your-phone-all-six-milestones) has the rest
- [ ] One account on two devices, with the real Firebase
- [ ] The final name
- [ ] The help page and the privacy policy online
- [ ] The first real build in TestFlight, which needs the Apple Developer Program
- [ ] Decide whether locking the phone should count as leaving. Changing it needs a real build too
- [ ] The store page filled in and sent to Apple

The first version is free, with nothing to buy for money. Apple and Google login on the iPhone come together, in the first version or soon after. The commands for every step are in [docs/APP_STORE.md](https://github.com/Bh00fie/pomo-pet-app/blob/app/three-tabs/docs/APP_STORE.md).

Known limits:

- On a phone, closing the app completely in the middle of a session loses that session, but no animal falls ill.
- Locking the phone by hand for more than 8 seconds counts as leaving.
- Only animals of the same kind can merge.
- On the phone you log in with an email and a password. Google works in the browser version only.
- If you sell the same animal on two devices without internet, you get its points twice.
- Nothing can be bought with real money. The last commit with the demo payment code is `5812686`.
- Settings has a testing panel that hatches animals and gives points. It shows in Expo Go and in the browser copy, and never in a store build.
- An animal for every session may be too generous. Only real use will tell.

## Run it

You need Node.js 22.13 or newer, and an iPhone with [Expo Go](https://apps.apple.com/app/expo-go/id982107779) from the App Store.

```sh
git switch app/three-tabs   # the new version
npm install
npx expo login      # a free Expo account
npx expo start      # then scan the QR code with the iPhone camera
```

On an iPhone, Expo Go also asks you to sign in. Use the same account.

To run it in a browser, use `npm run web`. To put the web version on a website, say which folder it will be in, and where to write it:

```sh
npm run web:pack -- /pomo ./somewhere/pomo
```

To open it on an iPhone without a computer, pack it into a folder and put that folder on any website that can send one extra header. The command says which one, and prints the address for the QR code:

```sh
npm run expo-go -- https://example.com/pomo ./somewhere/pomo
```

The app uses **Expo SDK 58**, because Expo Go on the App Store only opens that version now.

To check a change:

```sh
npm test            # rules, saved-data upgrades and screens
npm run typecheck
npm run doctor      # Expo's own health check
```

The tank and the egg live in `src/features/tank/web`. After changing them, or the size of an animal:

```sh
npm run tank        # packs them into one page
npm run pictures    # draws the animals, shop things and icons again (needs Chrome)
```

The tests run in New York time, because the streak and calendar tests cover the days when the clocks change.

## Folders

```
app/             Routes only. There is one screen
src/config/      Every number you might tune: lengths, limits, prices
src/features/    home (the screen), navigation (the bar), timer, pet, tank, aquarium,
                 shop, past, streak, settings, onboarding
                 tank/web/ is the 3D tank and the egg
src/store/       Saved state, its version number and its upgrades
src/anim/        Motion settings
src/ui/          Screen parts: text, buttons, cards and icons
src/theme/       Colours for day and night, spacing, type, and the two layouts
scripts/         Pack the tank, draw the pictures, pack the app for Expo Go or a website
docs/            Plans, and the pictures on this page
```

Built with Expo Router, React Native 0.88, React 19, three.js, Reanimated 4, Zustand and AsyncStorage, with Firebase for the optional accounts. The typeface is [Gabarito](https://fonts.google.com/specimen/Gabarito). For the iPhone first. Android has not been tried.

## More detail

- [Getting it into the App Store](https://github.com/Bh00fie/pomo-pet-app/blob/app/three-tabs/docs/APP_STORE.md)
- [What version 1 includes](https://github.com/Bh00fie/pomo-pet-app/blob/app/three-tabs/docs/MVP.md)
- [The build plan, review notes and iPhone checklist](https://github.com/Bh00fie/pomo-pet-app/blob/app/three-tabs/docs/PLAN.md)
- [Ideas for later](https://github.com/Bh00fie/pomo-pet-app/blob/app/three-tabs/docs/FUTURE_FEATURES.md)
- [An early report on 3D](https://github.com/Bh00fie/pomo-pet-app/blob/explore/3d-aquarium/docs/3D_AQUARIUM_REPORT.md)
- [Working notes for developers and coding assistants](https://github.com/Bh00fie/pomo-pet-app/blob/app/three-tabs/CLAUDE.md)
