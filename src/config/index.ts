/**
 * Single source of truth for tunable app constants.
 * Nothing in `features/` should hardcode a duration, threshold, or key.
 */

export const APP = {
  /** Placeholder product name — see docs/MVP.md, rename everywhere once decided. */
  name: 'Pomo Pet',
  storageKey: 'pomo-pet-store',
} as const;

export const TIMER = {
  defaultWorkMinutes: 25,
  defaultShortBreakMinutes: 5,
  defaultLongBreakMinutes: 15,
  sessionsBeforeLongBreak: 4,
  minMinutes: 5,
  maxMinutes: 90,
  /** Increment used by the +/- length controls on the Focus screen. */
  stepMinutes: 5,
  /**
   * UI refresh cadence while running. The clock is *derived* from `endsAt` on every tick, so
   * this only controls smoothness — never accuracy. Sub-second so the seconds digit never
   * visibly lags by a full beat.
   */
  tickIntervalMs: 250,
} as const;

export const NOTIFICATIONS = {
  /** Attached to scheduled notifications so ours can be told apart from anything else's. */
  sessionEndCategory: 'session-end',
  focus: {
    title: 'Focus session complete',
    body: 'Nice work. A new animal hatched. Time for a break.',
  },
  break: {
    title: 'Break over',
    body: 'Ready for another session?',
  },
} as const;

export const ACCOUNTABILITY = {
  /**
   * Sustained `background` time before a session is penalised. Never penalise on `inactive`
   * (Control Center, notification shade, incoming call) — see docs/PLAN.md M4.
   */
  backgroundGraceMs: 8_000,
} as const;

export const GROWTH = {
  /** How many same-stage fish must be merged to cross a stage boundary. */
  fishPerMerge: 3,
} as const;

export const REWARDS = {
  /**
   * Minute threshold at/above which a completed focus session hatches a Juvenile instead of a
   * Fry (post-XP reward rearchitecture — see CLAUDE.md, `src/features/pet/reward.ts`). Every
   * completed session hatches exactly one new fish now — never grows an existing one — so
   * duration alone decides the stage: below this, a Fry of the active species; at/above it, a
   * Juvenile of a species drawn at random from everything the user owns.
   *
   * `TIMER.minMinutes`/`maxMinutes` are 5/90, so the true midpoint is 47.5 — not a value a user
   * can actually select on the `stepMinutes` (5) grid. 50 is the nearest grid value, and it also
   * happens to split the 18 selectable durations (5,10,…,90) exactly evenly: 9 short (5–45),
   * 9 long (50–90). 45 would split them 8/10.
   */
  longSessionThresholdMinutes: 50,
} as const;

export const SHOP = {
  /**
   * USD prices for species sold in the shop (docs/PLAN.md M6a), keyed by species id
   * (`src/features/pet/model.ts`). Kept here rather than on the `Species` record itself, per
   * this file's "no magic numbers in components" rule and to sit alongside every other tunable.
   * The starter species is always unlocked and deliberately has no entry — `model.test.ts` pins
   * that every *other* id in `SPECIES` has one here, so a species can never ship unsellable by
   * omission.
   */
  speciesPriceUsd: {
    'golden-koi': 1.99,
    'indigo-betta': 2.99,
    'reef-shark': 4.49,
    clownfish: 3.99,
    seahorse: 1.99,
    crab: 1.99,
    axolotl: 2.99,
    puffer: 2.99,
    angler: 2.99,
    jellyfish: 2.99,
    octopus: 3.99,
    turtle: 3.99,
    stingray: 3.99,
    whale: 4.99,
  } as Record<string, number>,
  /** Chance (0..1) a mock purchase fails on its own, so the shop UI has to render a real failure
   *  path rather than only ever observing success — see `MockEntitlementProvider`. */
  mockPurchaseFailureRate: 0.1,
  /** Simulated store round-trip, ms, for a mock purchase — long enough that a genuine loading
   *  state is observable rather than reading as instant. */
  mockPurchaseDelayMs: 900,
  /** Simulated round-trip for restore, ms — shorter than a purchase since there is nothing to
   *  charge, only to re-fetch. */
  mockRestoreDelayMs: 300,
} as const;

export const STAGES = ['fry', 'juvenile', 'elder'] as const;
export type StageId = (typeof STAGES)[number];

/** The most animals the tank draws at once. More than this is hard to see on a phone, and hard work
 *  for it. The rest are safe, they are only out of sight. */
export const MAX_ANIMALS_SHOWN = 40;
