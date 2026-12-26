// `Fish` is the pet/zoo domain type (docs/PLAN.md M2) — defined once in `src/features/pet/model`
// and re-exported here so the persisted shape and the domain model can never drift apart.
import type { Fish, SpeciesId } from '@/features/pet/model';
import type { Cell } from '@/features/tank/plan';
import type { LookPreference } from '@/theme/daylight';
export type { Fish, FishHealth, SpeciesId } from '@/features/pet/model';

/**
 * User override of the OS "Reduce Motion" accessibility setting (M5). `'system'` defers to
 * `AccessibilityInfo.isReduceMotionEnabled`; `'on'` forces reduced motion even when the OS
 * setting is off; `'off'` forces full motion even when the OS setting is on. See
 * `src/anim/useReduceMotion.ts`, the only place that reads this.
 */
export type ReduceMotionPreference = 'system' | 'on' | 'off';

export interface Settings {
  workMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  hapticsEnabled: boolean;
  notificationsEnabled: boolean;
  reduceMotion: ReduceMotionPreference;
  /** Day, night, or `'auto'` to follow the clock. See `src/theme/daylight.ts`. */
  look: LookPreference;
  /**
   * Species a *short* session's Fry hatches as, once the user owns more than the starter
   * (docs/PLAN.md M6a). A long session ignores this and draws at random from the whole owned
   * catalog instead — see `src/features/pet/reward.ts`. Set via a selector in the Shop screen;
   * the store falls back to `STARTER_SPECIES_ID` if this ever points at a species the user
   * doesn't (or no longer) own — see `useAppStore.awardSessionCompletion`.
   */
  activeSpeciesId: SpeciesId;
}

export interface Stats {
  totalFocusMs: number;
  completedSessions: number;
  abandonedSessions: number;
  currentStreak: number;
  longestStreak: number;
  /** Local calendar date (YYYY-MM-DD) of the last completed session. */
  lastCompletedLocalDate: string | null;
  /** Focus ms keyed by local calendar date, used by the weekly bars on the stats screen. */
  focusMsByDate: Record<string, number>;
}

export interface Entitlements {
  /** Species unlocked via IAP. The starter species is always present. */
  unlockedSpeciesIds: SpeciesId[];
  /** Tank/container shapes unlocked via IAP — see docs/3D_AQUARIUM_REPORT.md. */
  unlockedTankIds: string[];
}

/**
 * The slice of state that is written to AsyncStorage. Transient things (the running timer's
 * tick, animation values) are deliberately excluded — the timer rehydrates from `endsAt`.
 */
export interface PersistedState {
  fish: Fish[];
  settings: Settings;
  stats: Stats;
  entitlements: Entitlements;
  /** The shape of the tank: its floor squares, in the order they were added. */
  tank: { cells: Cell[] };
  onboardingCompletedAt: number | null;
}
