# Project Context

## Status

The free-phase MVP is code-complete. On 2026-12-26 the user picked a design from a plan with 18
versions, and it was built: three tabs, an egg you warm to hatch, past data, points and a shop. The
app moved from Expo 54 to 58 on the same day.

**The user has it on his phone since 2026-12-27** and sends what he notices. The on-device checklist
has not been done yet. The most important next step is that checklist in `docs/PLAN.md`. Check heat and battery over a full 25-minute session
first. Then warming the egg with a finger, turning the tank, and that the timer and the penalty
still behave.

**The user asked to get it ready for the App Store on 2026-12-27.** `docs/APP_STORE.md` says what is done and
what only he can do. No store build has been made yet, because that needs his Apple account. The app's Settings
link to a help page and a privacy policy in the `mainportfolio` repo (`public/pomo-pet/`). **The policy says
what an account keeps. Anything that changes what is kept or sent has to change the policy, the privacy manifest in `app.json`
and Apple's privacy form too.**

## What this is

An iOS Pomodoro timer. Each completed focus session gives an egg. You warm it with a finger and an
animal hatches. Three alike merge into a bigger one. They live in a 3D tank. Leaving a session early
makes an animal unwell. You sell animals for points, and points buy new kinds and things for the
tank. "Pomo Pet" is a placeholder name.

## Where things are

`app/` holds Expo Router routes only, and there is one: `app/index.tsx` ->
`src/features/home/HomeScreen.tsx`. Real code is in `src/{config,features,store,anim,ui,theme}`.
Tunable numbers live in `src/config`.

**The three tabs (Timer, Past, My aquarium) are state in `HomeScreen`, not routes.** They share one
tank behind everything. As routes, each would start its own web view, which is slow and takes a lot
of memory. `HomeScreen` holds no timing rules and no game rules.

- Timer: `home/TimerScreen.tsx`, with `timer/LengthPicker.tsx` (a ruler plus minus and plus, the
  user wanted both).
- Past: `src/features/past` (`past.ts` has all date rules, `graph.ts` the line graph the user asked for).
  In the graph and in the calendar one colour of sand is 25 minutes. The sand is cut to the shape of the
  glass, and the glass is drawn over it.
- My aquarium: `src/features/aquarium` (Animals, Shop, Shape). Settings is a sheet inside it.
- The bar: `navigation/SandBar.tsx`. The clock is the only timer on the screen, there is none in the
  tank. You look at the tank from outside and turn it 360 degrees.

**One app, two layouts (`theme/layout.ts`).** The phone and the web version are the same code in this
one repo. `useLayout()` says which shape to use, from the size of the window and nothing else. On a
phone everything is stacked. From 560 wide, and about as wide as high, what you do stands in a column
on the left and the tank gets the rest, about 60%. The tabs stay in the middle of the bar. There the tank stays in the same place on every
tab, and it keeps swimming next to Past. Never ask for the platform to choose a layout, an iPad on its
side gets the wide one too. On a phone the panel of My aquarium takes 40% and the tank 60%
(`aquarium/panelTop.ts`), which the user asked for on 2026-12-26.

**To open the app on the iPhone without a computer:** `npm run expo-go -- <https address> <folder>` packs
it as plain JavaScript with a manifest. Expo Go opens that from any https host with `exps://`, and
without an Expo account, as long as the host sends `expo-protocol-version: 0` with `manifest.json`.
Since 2026-12-26 it is on the preview of pull request 14 in the `mainportfolio` repo
(`public/pomo-go/`). Pack it again and push there after a change. The browser copy is at
abhinandanthour.com/pomo, behind the `/welcome` password. `npm run web:pack -- /pomo
../mainportfolio/previews/pomo` makes that whole folder, the page around it (`scripts/web-page.html`)
included. `app.config.js` only adds the folder's name for it.

CI (`.github/workflows/ci.yml`) runs `npm ci`, type-check and tests on pull requests and on pushes
to `main`. `expo-doctor` depends on Expo's servers, so run it by hand.

## The 3D tank

The tank is a small web page (three.js r160, about 570 KB, bundled, no internet) shown with
`react-native-webview`.

- `TankView.tsx` is the phone. `TankView.web.tsx` is an iframe for `npm run web`.
- The source is `src/features/tank/web/` (kit, shape, creatures, friends, egg, tank, show, main,
  `page.html`).
- `npm run tank` packs it into `page.generated.ts`. Never edit that file. Run the command after any
  change in `web/`, to `pet/sizes.ts`, or to the room colours. `npm run tank -- --check` fails if it is
  out of date.
- `protocol.ts`: **the app always sends the whole wanted state, never steps.** A lost or repeated
  message does no harm. A restarted page gets everything back.
- `want.room` says which part of the screen is free (`home/room.ts`). The page cannot see the clock
  and the buttons in front of it. Change `room.ts` when you change the height of something there.
- `want.hatch` shows the egg instead of the tank, on the same canvas. The page feels the finger and
  says `warm` and `hatched`. The store decides what is in the egg.
- `web/things.js` holds the twelve things on the sand, six from the reef and six that sank. The user picked
  this mix of two designs on 2026-12-27, because the earlier coral (tubes with balls on the ends) looked
  AI-made to him. `web/sculpt.js` is the kit: parts melt into each other, and the colours are painted on
  the corners, so everything with the same material is one drawing command. Walls thinner than two and a
  half steps of the grid get pinholes. All five designs are on the branch `design/objects`.
- A thing stands as far from the middle of its square as fits (`ASIDE`), because the animals swim through
  the middle. What stands there before you put something down is `found` in `tank.js`.
- `plan.ts` holds the tank shape rules. The web page reads it too. `words.ts` holds what the screen
  says. Both are plain TypeScript.
- The page draws 30 frames a second while animals only swim, and stops when nobody can see it.
- **Keep it quick (the user felt it lag on 2026-12-26).** `K.fuse` makes one shape of everything that
  stands still and looks alike. Shadows are drawn again 20 times a second, not in every picture. A
  see-through part is two meshes, back and front: three.js `transparent` with `DoubleSide` prepares the
  material again in every picture. `sharp.js` lowers the sharpness, only when turning is too slow.
  A full tank is 59 draw calls (it was 219). Never measured on a real phone.
- When it first appears it drifts a good quarter turn in ten seconds. It was a full circle in seven, and
  the user asked for calm on 2026-12-27.
- It starts at zoom 1.15, because the user found the animals too small. Zoom goes from .8 to 2.4.
- **While you put a thing down or change the shape, the tank is as big as fits** (`snug` in `tank.js`), because the user could not
  hit the squares on 2026-12-27. It used to step back there, and pinching did nothing. Placing also turns it to the side that
  shows the squares biggest (`best`), and the marks lie on the sand, where the thing goes. Two fingers come closer and move
  it (`near` and `over`). Afterwards it stands as before.
- `want.room.left` and `right` put the tank beside the column on a wide screen.
- At most `MAX_ANIMALS_SHOWN` (40) are drawn: unwell ones first, then the newest.
- VoiceOver cannot see into the picture, so the page also lists every animal as a button, and has a
  button that opens the egg. If the page cannot draw at all, `EggScreen` shows that button.

**Why a web view, and not expo-gl or react-three-fiber:** Expo Go has it built in. It draws with
Metal, not the deprecated OpenGL ES. It runs in its own process, so the clock never waits. It is the
exact page that was designed and tested in a browser.

This replaces the earlier "do not switch the MVP to 3D" decision. The user overruled it by picking
this design. The `explore/3d-aquarium` branch stays as history. The last commit with the 2D tank is
`1669127`. Skia is gone since 2026-12-26: it was only used for six icons.

## Accounts

The user asked for them on 2026-12-27, first for the phone. They are optional: Apple wants an app like this to work without a
login, and somebody without an account must never contact Google.

- **Never ask for an account before somebody has used the app** (the user, 2026-12-27: it has to be as easy as possible to see what
  the app does). On the phone the welcome screen does not mention accounts. They are in Settings only.
- `src/features/account`: `join.ts` (how two tanks become one, pure), `sync.ts` (one exchange, and how it survives a lost
  answer, pure), `engine.ts` (when, and the state for the screen), `firebase.ts` (the only file that talks to Firebase),
  `AccountPanel.tsx`.
- Firebase project `pomo-pet-fcc85`, in the user's Google account, free plan. Login is in the US, Firestore in London. The keys in
  `config/firebase.ts` are public by design. **`firestore.rules` is what protects the tanks.** It is published by hand in the
  console (Firestore, Rules), so paste it there after a change.
- **Never copy one tank over another.** Always `joinTanks(base, here, there)`. A new field in `PersistedState` needs a rule there, or
  it is lost, and `EMPTY_TANK` needs its value.
- `synced` in the store and `agreed` in the memory belong together: `synced` says which exchange is already in the tank. They are
  two writes, so the order in `sync.ts` matters. Clear the memory last when somebody logs out.
- Do not import `firebase`, `./firebase` or `./login` at the top of any other file. On the phone that starts Firebase with the
  app. A test checks it.
- An account that was deleted on another device is `gone`: log out here, keep the tank, and never save it there again.
- **On the phone there is only email and password.** Google needs a real build, and then Apple's own login has to be next to it
  (rule 4.8). `googleWorks` in `cloud.ts`.
- To test without the real Firebase: set `globalThis.pomoPetTest` to the address of the Auth emulator and a port with Firestore.

## Animals, sizes, value

- Fifteen species in `src/features/pet/model.ts`. `coral-tetra` is the starter: always owned, never
  sold.
- **Sizes (`pet/sizes.ts`) follow real life.** The user pointed out that a clownfish cannot be bigger
  than a shark. Keep that order when adding one. Even a Fry shark is longer than any clownfish.
- A new species needs: a record in `model.ts`, a length in `sizes.ts`, a price in `config`, and its
  shape in `web/creatures.js` or `web/friends.js`. Then run `npm run tank` and `npm run pictures`.
  The second draws `assets/animals.webp`, `assets/things.webp`, the icons, the browser tab's egg and
  the pictures of the bar (needs Chrome). They are pictures. `react-native-svg` (in Expo Go) is only for the graph.
- **No snakes.** The user does not want them. They are not a good symbol.
- Each animal has a value (`pet/value.ts`). The user's rule: a small fish is 1, a shark is 10. Each
  merge step is worth three times more, so merging never changes the total.
- **`earned` decides how many floor squares the tank may have**, not the animals you have now: 6 at
  the start, up to 20 (`squaresAllowed`). It counts everything ever hatched, so selling never makes
  the tank smaller. The user can move squares into any joined shape.

## Rules that must hold

### Timer

- `timer/machine.ts` is a pure transition function. No React, RN or Expo imports.
- Time is absolute. A running session is an `endsAt` timestamp. **Never add a decrementing
  counter.** JS intervals die in the background.
- **The ruler (`LengthPicker`) must not fight the finger.** iOS jumps to every new `contentOffset`, so
  that prop never changes, and a late `minutes` never moves the ruler back. While it moves, only
  `TimerScreen` knows the value (`onSlide`). It is saved when it rests, or when you press Start.
  Before 2026-12-27 a very fast flick stuck on one time for seconds.
- `useTimerStore` holds the running timer and adds side effects such as the notification.
- **The session that is going on is saved** (`useSavedSession.ts`, rules in `savedSession.ts`), under its own key
  `pomo-pet-session`, so a refresh or a restart does not end it. The user lost his by refreshing on 2026-12-27.
  - A session that ended while the browser was closed gives its egg when you open it again, on the day it ended. The
    saved copy is thrown away **before** the egg is given. The other way round, every refresh gave another egg.
  - On a phone a focus session only goes on within the time you may be away. After that it is forgotten: no egg, and no
    unwell animal, because nobody can tell whether you closed the app or it stopped by itself.
  - It is only read back after the animals are (`hydrated`), or the egg would be written over them.
  - A session belongs to one tab (`tabId.web.ts`). Another tab leaves it alone until that one is gone.
  - `useOtherTabs.web.ts` reads the animals again when another tab saved something. Else the oldest tab wins.
- `useStayAwake` keeps the screen on during a focus session. Without it the phone locks after 30
  seconds and the leave-early rule would punish someone who never left. Expo Go hides this while
  developing.

### Accountability

- The penalty is decided from timestamps: `now - backgroundedAt` against
  `ACCOUNTABILITY.backgroundGraceMs` (8s, inclusive: exactly 8s is forgiven).
  **No `setTimeout` on this path.**
- Only `'background'` and `'active'` are handled. `'inactive'` is ignored (Control Center, calls).
- An open excursion is never overwritten.
- **`resolveForeground` checks the excursion length first**, before the clock. Past the grace time
  the session is abandoned even if `endsAt` also passed. This was the user's call. Do not revert it
  without asking.
- **`tick` is a no-op while `backgroundedAt` is set.** Otherwise an overdue interval can complete the
  session before `resolveForeground` runs. Never add another way to complete a session while an
  excursion is open. When you change the priority of a decision, find every writer that can get
  there first.
- **On a computer leaving is never punished** (`timer/leaving.ts`), because you work in other tabs
  there. The user decided this on 2026-12-27. `noteBackgrounded` then opens no excursion, so `tick`
  finishes the session, also in a hidden tab. A phone's browser and an iPad keep the rule.
- **No browser notifications, and never ask for them** (`canNotify`). The user finds them annoying. In a
  browser the time left is in the tab's title (`useTabTitle.web.ts`), and a worker keeps it going,
  because a hidden tab may use its own timers only once a minute.
- Breaks are exempt. "Give up" is exempt from the penalty, but in a focus session it counts in
  `stats.abandonedSessions`.
- The penalty keys off `lastPenaltyToken`, not `status === 'abandoned'`, which give-up also sets.
- `useSessionReward`, `useLeaveEarlyPenalty`, `useStayAwake` and `useSavedSession` are mounted once, in
  `app/_layout.tsx`. Mounting the first two again would reward or punish twice. `useTimer` is
  mounted twice (root and Tank screen), so `noteBackgrounded` and `resolveForeground` must stay
  idempotent.

### Penalty and cure

- `applyPenalty` makes the newest **healthy** animal sick. `cureOneSickFish` cures the newest
  **sick** one. One each. Ties on `bornAt` go to the later array entry. Nothing is ever deleted.
- **The cure stays in `applySessionReward`, never in `hatchFish` or `openEgg`.** The session earns it,
  not the egg. The debug panel uses `hatchFish` and must not give a recovery nobody earned.

### Rewards

- **The first egg is free** (`completeOnboarding`). The user agreed it on 2026-12-27, so people see in seconds what the app is about. It
  is a Fry of the starter, and it is no session: no streak, no minutes. Starting all over gives it again.
- Every completed focus session lays exactly one egg, and what is in it is decided right then
  (`applySessionReward`). Nothing gains XP.
- **An egg that is not opened yet is saved** (`eggs`). `openEgg` moves its animal to `fish`. That
  write happens the moment the egg breaks, before any words appear, so closing the app loses nothing.
- Under `REWARDS.longSessionThresholdMinutes` (50): a Fry of the active species. 50 or more: a
  Juvenile of a random owned species. 50 is on the 5-minute grid and splits the choices 9 and 9.
- `hatchFish` is the one place an animal is added by a hatch.
- Always resolve the active species through `selectSpawnSpeciesId` / `resolveSpawnSpeciesId`. The
  saved setting can name a species the user does not own. The random draw is filtered to ids still in
  the catalog.
- An egg comes before everything else, on whichever tab you are. It never covers a running clock.

### Merging

- `evaluateMerge` is pure and never throws. It takes three of the same stage and species. Elders
  cannot merge. It returns the whole next collection, so the store writes once or not at all.
- Tapping an animal picks it and two others like it (`pickAlike`, healthy ones first). One tap, one
  button. The screen says why three cannot merge yet.
- The store writes before any animation. `lastMerge` is set in the same `set`, so the tank sees the
  merge and the removal together.
- **React state is not a lock.** Anything that guards a mutation or money needs a ref, or a fresh
  read of the store.

### Store and migrations

- Zustand + AsyncStorage. `SCHEMA_VERSION` is 8 (v7 added `eggs`, `points`, `earned`, `tank.decor` and
  `tank.spare`, v8 `synced`).
- Bump it when the saved shape **or the meaning of a default** changes, and add a migration and a
  test. `persist` lays saved state over the defaults, so old values survive otherwise.
- `Fish` is defined once, in `pet/model.ts`. `store/types.ts` re-exports it.
- Code the store uses imports `@/features/pet/...` submodules, not the barrel, to avoid a cycle.

### Dates

- Streaks and stats use a local `YYYY-MM-DD` key. Never a UTC timestamp or a `toISOString()` slice.
- Count days midnight to midnight and round, so 23h and 25h days still count as one.
- Build past days from calendar fields (`new Date(y, m, d - i)`), not by subtracting milliseconds.
- Do not parse a date key in a component. `new Date('2026-03-08')` is UTC midnight.
- `past.ts`, `streak.ts` and `daylight.ts` take `now` as a parameter.
- "In a row now" comes from `daysInRow` in `past.ts`. `stats.currentStreak` only changes when a session
  ends, so it still says 6 after a missed week.

### Motion

- `useReduceMotion` returns a **multiplier (number), not a boolean**. Never write
  `if (useReduceMotion())`: 0.35 is truthy. Compare with 1.
- `settings.reduceMotion` is `'system' | 'on' | 'off'`. `'off'` forces full motion even when iOS asks
  for less. Only this hook reads the setting. The tank gets the number in its state.
- Durations and springs come from `src/anim/motion.ts`.

### Look

- A button at the top right swaps day and night. Until the user chooses, it follows the clock (day
  7:00 to 19:00, `theme/daylight.ts`). Swapping back to what the clock says returns to automatic.
  Settings has all three choices.
- Next to it, only in a browser that can do it, is the button for the full screen (`home/useFullScreen.web.ts`). Safari on an
  iPhone cannot, and an app has no need. Take it out of pictures of the phone.
- Colours come from `useTheme()` / `makeStyles()`. There is no static `colors` export.
- Typeface: Gabarito, bundled, one family per weight. **Never set `fontWeight` with it.**
- No all-caps labels.

### Points and the shop

The user agreed these rules on 2026-12-26. They are pure functions in `src/features/shop/shop.ts`.

- An animal sells for its value. A new kind costs ten times what its Fry is worth. The things cost 3 to 15.
  The user agreed coral 5 and cave 12. The prices of the six that sank are Claude's.
- **An unwell animal cannot be sold**, or selling would dodge the penalty for leaving early.
- Everything costs points. The dollar prices, the mock purchase provider and its lessons are in commit
  `5812686` (`src/features/shop`) and in `docs/PLAN.md` M6a. Read them before adding real payments.
- Each sale and purchase reads the store afresh and writes once, so a double tap is refused the second
  time. A sale can be undone (`lastSale`) until its points are spent.
- A thing stands on one square. Replace it, or take its square away, and it goes to `tank.spare`.

### Debug panel

- Settings has test buttons: hatch a Fry or a random Juvenile, lay an egg, add 50 points. They use the
  same functions and species resolution as real sessions, and do not touch stats, streak or health.
  Keep it so.
- `settings/testing.ts` decides who sees them: while developing, in Expo Go and in the browser copy. **Never in a
  TestFlight or App Store build.** If the browser copy ever becomes public, take it out there too.

## Testing

- `npm test` (jest-expo), `npm run typecheck`. Keep both green.
- `jest.config.js` pins `TZ` to `America/New_York`. Setting `process.env.TZ` inside a test does
  nothing.
- **Tests have passed here while testing nothing.** A DST test must use inputs a wrong version gets
  wrong: the transition day itself, or a `now` within an hour of midnight after it. Assert the
  environment you depend on. Mutation-test edge-case tests.
- An equivalence test whose two sides come from the same source proves nothing. Pin one side to a
  literal.
- When a rewrite deletes a function, check what else it was doing. A rewrite once dropped the cure.
- `@testing-library/react-native` v14 is async: await `render`, `renderHook`, `fireEvent`. Awaiting
  `press` on an async handler waits for the whole handler; to see the middle, press inside `act` and
  drop the promise.
- Reanimated has no native code under Jest. `jest.config.js` uses its own resolver for that.

## Open questions for the user

- **Locking the phone by hand** during a focus session puts the app in the background. After 8s that
  is a penalty, the same as switching apps. Is that wanted?
- "Give up" costs no sick animal, but walking away does. So the honest user is treated better.
- Closing the app completely during a session loses the session, but no animal falls ill. Should one?
- Leaving 3 seconds before the end and staying away is penalized in full. Accepted for now.
- One animal per session, a Juvenile for 50 minutes: is that too generous? Judge from real use.
- Only the same species can merge. Keep it that way?
- Merging three animals of which one is unwell gives a healthy one. That can then be sold, so it goes
  round the rule above. Should the new one stay unwell?
- "Start all over" also shows onboarding again. Is that wanted?

## Decided constraints

- iOS only for v1.
- React Native + Expo, EAS Build/Submit.
- No server of our own. Accounts are Firebase. Game Center can cover leaderboards later.
- Everything is on the device first (Zustand + AsyncStorage, versioned from day one). An account only copies it.
- **Free first.** The whole MVP is built and tried in App Store Expo Go. The $99 Apple Developer
  enrollment happens only after the user has used the free build and likes it. Do not suggest paying
  earlier.
- **Expo SDK 58, the version App Store Expo Go opens.** That app only ever opens one version, so check
  which one before you upgrade, and do not go ahead of it. It was 54 until September 2026. The user
  agreed to move on 2026-12-26. Expo Go on iPhone also needs the same Expo account as
  `npx expo login`. Node 22.13 or newer.
- Animation in the app is Reanimated 4. The tank is three.js in a web view. No Lottie or Rive
  (need a dev client). No Moti.
- No real money until the paid phase (M6b). Everything costs points.
- Every completed session gives one egg with one animal, and the first egg is free; merging is the only way up a stage.

### Commit convention

**Do not add AI/Claude co-author attribution to commits.** No `Co-Authored-By` trailers on this
project — the user has asked for this explicitly.

## Key docs

- `docs/APP_STORE.md`: what is ready for the App Store, and the steps that are left
- `docs/MVP.md`: what is in scope for v1, and the definition of done
- `docs/PLAN.md`: build sequence and the on-device checklist
- `docs/FUTURE_FEATURES.md`: parked ideas
- `docs/3D_AQUARIUM_REPORT.md`: on the `explore/3d-aquarium` branch only; history

## Tooling reference

https://github.com/rohitg00/awesome-claude-code-toolkit — a list of plugins, agents and skills. The
marketplace is registered locally (`claude plugin marketplace add
rohitg00/awesome-claude-code-toolkit`, id `claude-code-toolkit`). As of 2026-08-02 its plugins could
not be installed, because their `plugin.json` files fail the current schema. The command files can
still be read under
`~/.claude/plugins/marketplaces/claude-code-toolkit/plugins/{react-native-dev,ios-developer}/commands/`.

https://github.com/nextlevelbuilder/ui-ux-pro-max-skill is installed and works
(`ui-ux-pro-max@ui-ux-pro-max-skill`), for design-system work.
