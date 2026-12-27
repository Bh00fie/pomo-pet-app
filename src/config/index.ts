/**
 * Single source of truth for tunable app constants.
 * Nothing in `features/` should hardcode a duration, threshold, or key.
 */

export const APP = {
  /** Placeholder product name — see docs/MVP.md, rename everywhere once decided. */
  name: 'Pomo Pet',
  storageKey: 'pomo-pet-store',
} as const;

/** Public pages. The App Store asks for both, and for a way to the first one inside the app. */
export const LINKS = {
  privacy: 'https://abhinandanthour.com/pomo-pet/privacy/',
  help: 'https://abhinandanthour.com/pomo-pet/',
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
    body: 'Nice work. Your egg is ready to open.',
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

/** Everything costs points, and you get points by selling animals. See `src/features/shop/shop.ts`. */
export const SHOP = {
  /** A new kind of animal costs this many times what a Fry of it is worth. */
  speciesPriceFactor: 10,
  thingPrice: {
    coral: 5, amber: 5, tall: 4, weed: 3, star: 3, pot: 12,
    cup: 7, horn: 9, bottle: 6, boot: 5, record: 5, teapot: 15,
  },
} as const;

export const STAGES = ['fry', 'juvenile', 'elder'] as const;
export type StageId = (typeof STAGES)[number];

/** The most animals the tank draws at once. More than this is hard to see on a phone, and hard work
 *  for it. The rest are safe, they are only out of sight. */
export const MAX_ANIMALS_SHOWN = 40;
