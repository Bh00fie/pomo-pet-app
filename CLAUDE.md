# Project Context

## Status

The free-phase MVP is code-complete. On 2026-12-26 the user picked a new design and asked for the
app to be updated to it: one home screen with a 3D tank.

**None of this has run on an iPhone.** The most important next step is the on-device checklist in
`docs/PLAN.md`. Check heat and battery over a full 25-minute session first. Then turning the tank,
tapping animals, day and night, and that the timer and the penalty still behave.

## What this is

An iOS Pomodoro timer. Each completed focus session hatches an animal. Three alike merge into a
bigger one. They live in a 3D tank. Leaving a session early makes an animal unwell. Money comes from
buying species. "Pomo Pet" is a placeholder name.

## Where things are

`app/` holds Expo Router routes only. Real code is in `src/{config,features,store,anim,ui,theme}`.
Tunable numbers live in `src/config`.

Four tabs: **Tank**, Stats, Shop, Settings (`src/features/navigation/tabs.ts`). Tank is
`app/(tabs)/index.tsx` -> `src/features/tank/TankScreen.tsx`. There is no separate Focus or
Aquarium tab.

The home screen is the tank, full screen, with the clock on top and one or two buttons at the
bottom. There is no timer inside the tank, because the clock already shows it. You look at the tank
from outside and turn it 360 degrees. `TankScreen` holds no timing rules and no game rules.

CI (`.github/workflows/ci.yml`) runs `npm ci`, type-check and tests on pull requests and on pushes
to `main`. `expo-doctor` depends on Expo's servers, so run it by hand.

## The 3D tank

The tank is a small web page (three.js r160, about 570 KB, bundled, no internet) shown with
`react-native-webview`.

- `TankView.tsx` is the phone. `TankView.web.tsx` is an iframe for `npm run web`.
- The source is `src/features/tank/web/` (kit, shape, creatures, friends, tank, show, main,
  `page.html`).
- `npm run tank` packs it into `page.generated.ts`. Never edit that file. Run the command after any
  change in `web/`, to `pet/sizes.ts`, or to the room colours. `npm run tank -- --check` fails if it is
  out of date.
- `protocol.ts`: **the app always sends the whole wanted state, never steps.** A lost or repeated
  message does no harm. A restarted page gets everything back.
- `plan.ts` holds the tank shape rules. The web page reads it too. `words.ts` holds what the screen
  says. Both are plain TypeScript.
- The page draws 30 frames a second while animals only swim, and stops when nobody can see it.
- At most `MAX_ANIMALS_SHOWN` (40) are drawn: unwell ones first, then the newest.
- VoiceOver cannot see into the picture, so the page also lists every animal as a button.

**Why a web view, and not expo-gl or react-three-fiber:** it is in Expo Go for SDK 54. It draws with
Metal, not the deprecated OpenGL ES. It runs in its own process, so the clock never waits. It is the
exact page that was designed and tested in a browser.

This replaces the earlier "do not switch the MVP to 3D" decision. The user overruled it by picking
this design. The `explore/3d-aquarium` branch stays as history. The last commit with the 2D tank is
`1669127`. Skia is still used for icons and the shop's unlock burst.

## Animals, sizes, value

- Fifteen species in `src/features/pet/model.ts`. `coral-tetra` is the starter: always owned, never
  sold.
- **Sizes (`pet/sizes.ts`) follow real life.** The user pointed out that a clownfish cannot be bigger
  than a shark. Keep that order when adding one. Even a Fry shark is longer than any clownfish.
- A new species needs: a record in `model.ts`, a length in `sizes.ts`, a price in `config`, and its
  shape in `web/creatures.js` or `web/friends.js`. Then run `npm run tank` and `npm run pictures`.
  The second draws `assets/animals.webp` (needs Chrome), used by the shop and welcome screens.
- **No snakes.** The user does not want them. They are not a good symbol.
- Each animal has a value (`pet/value.ts`). The user's rule: a small fish is 1, a shark is 10. Each
  merge step is worth three times more, so merging never changes the total.
- The total decides how many floor squares the tank may have: 6 at the start, up to 20
  (`squaresAllowed`). The user can move squares into any joined shape.
- Points, selling animals and buying decorations are the user's idea. They are **not built**.

## Rules that must hold

### Timer

- `timer/machine.ts` is a pure transition function. No React, RN or Expo imports.
- Time is absolute. A running session is an `endsAt` timestamp. **Never add a decrementing
  counter.** JS intervals die in the background.
- `useTimerStore` is transient (not saved). It adds side effects such as the notification.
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
- Breaks are exempt. "Give up" is exempt from the penalty, but in a focus session it counts in
  `stats.abandonedSessions`.
- The penalty keys off `lastPenaltyToken`, not `status === 'abandoned'`, which give-up also sets.
- `useSessionReward`, `useLeaveEarlyPenalty` and `useStayAwake` are mounted once, in
  `app/_layout.tsx`. Mounting the first two again would reward or punish twice. `useTimer` is
  mounted twice (root and Tank screen), so `noteBackgrounded` and `resolveForeground` must stay
  idempotent.

### Penalty and cure

- `applyPenalty` makes the newest **healthy** animal sick. `cureOneSickFish` cures the newest
  **sick** one. One each. Ties on `bornAt` go to the later array entry. Nothing is ever deleted.
- **The cure stays in `applySessionReward`, never in `hatchFish`.** The debug panel uses `hatchFish`
  and must not give a recovery nobody earned.
- `selectNewestFish` has no health filter. Do not merge these three rules into one.

### Rewards

- Every completed focus session hatches exactly one new animal. Nothing gains XP.
- Under `REWARDS.longSessionThresholdMinutes` (50): a Fry of the active species. 50 or more: a
  Juvenile of a random owned species. 50 is on the 5-minute grid and splits the choices 9 and 9.
- `hatchFish` is the one place an animal is added by a hatch.
- Always resolve the active species through `selectSpawnSpeciesId` / `resolveSpawnSpeciesId`. The
  saved setting can name a species the user does not own. The random draw is filtered to ids still in
  the catalog.
- To say what hatched, read the animal itself, not the active species setting.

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

- Zustand + AsyncStorage. `SCHEMA_VERSION` is 6 (v6 added `settings.look` and `tank.cells`).
- Bump it when the saved shape **or the meaning of a default** changes, and add a migration and a
  test. `persist` lays saved state over the defaults, so old values survive otherwise.
- `Fish` is defined once, in `pet/model.ts`. `store/types.ts` re-exports it.
- Code the store uses imports `@/features/pet/...` submodules, not the barrel, to avoid a cycle.

### Dates

- Streaks and stats use a local `YYYY-MM-DD` key. Never a UTC timestamp or a `toISOString()` slice.
- Count days midnight to midnight and round, so 23h and 25h days still count as one.
- Build past days from calendar fields (`new Date(y, m, d - i)`), not by subtracting milliseconds.
- Do not parse a date key in a component. `new Date('2026-03-08')` is UTC midnight.
- `stats.ts`, `streak.ts` and `daylight.ts` take `now` as a parameter.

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
- Colours come from `useTheme()` / `makeStyles()`. There is no static `colors` export.
- Typeface: Gabarito, bundled, one family per weight. **Never set `fontWeight` with it.**
- No all-caps labels.

### Screens

- `ui/Screen` scrolls by itself and takes a `title`. Do not nest another full-screen `ScrollView`.
  The Tank screen does not use it.

### Shop and purchases

- `EntitlementProvider` is shaped like a real IAP SDK. It resolves with a typed reason, and it never
  writes to the store. The screen does the write.
- **Write first after success. No is-mounted guard**: the write must survive a tab switch.
- Keep the `try` around the provider call only, so an applied purchase is never shown as failed.
- A per-species `useRef` blocks a double tap. Against the mock a double call is invisible; with
  RevenueCat it is a double charge.
- The mock reads the app store, so it cannot disagree with it. A clean demo proves nothing about
  the real seam. "Restore purchases" is close to a no-op until then.
- **Nothing reconciles entitlements at launch.** Add a startup sync in M6b. Also then: saving can
  fail silently, and two different species can be bought at once.

### Debug panel

- Settings has debug buttons that hatch a Fry or a random Juvenile. They call the same `hatchFish`
  and species resolution as real sessions, and do not touch stats, streak or health. Keep it so.
- **It must be removed or gated (`__DEV__`) before any release build.** TODOs mark both places.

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
- Skia does not load under Jest. Stub it in tests that mount it.

## Open questions for the user

- **Locking the phone by hand** during a focus session puts the app in the background. After 8s that
  is a penalty, the same as switching apps. Is that wanted?
- "Give up" costs no sick animal, but walking away does. So the honest user is treated better.
- Force-quitting loses a finished session's reward, and also escapes the penalty. The fix is to save
  the running session.
- Leaving 3 seconds before the end and staying away is penalized in full. Accepted for now.
- One animal per session, a Juvenile for 50 minutes: is that too generous? Judge from real use.
- Only the same species can merge. Keep it that way?
- `settings.hapticsEnabled` has no user. Use `expo-haptics` or drop the field.
- `StatsScreen` reads `now` at render, so it can be stale after midnight.
- "Start all over" (reset) also shows onboarding again, and does not stop a running timer.

## Decided constraints

- iOS only for v1.
- React Native + Expo, EAS Build/Submit.
- No custom backend for the MVP. Game Center can cover leaderboards later.
- Local data only (Zustand + AsyncStorage, versioned from day one).
- **Free first.** The whole MVP is built and tried in App Store Expo Go. The $99 Apple Developer
  enrollment happens only after the user has used the free build and likes it. Do not suggest paying
  earlier.
- **Expo SDK pinned to ~54.x. Do not upgrade.** App Store Expo Go only supports 54.
- Animation in the app is Reanimated 4 + Skia. The tank is three.js in a web view. No Lottie or Rive
  (need a dev client). No Moti.
- IAP uses `MockEntitlementProvider` until M6b.
- Every completed session hatches one animal; merging is the only way up a stage.

### Commit convention

**Do not add AI/Claude co-author attribution to commits.** No `Co-Authored-By` trailers on this
project — the user has asked for this explicitly.

## Key docs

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
