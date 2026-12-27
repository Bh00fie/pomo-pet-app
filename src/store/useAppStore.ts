import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { APP, TIMER } from '@/config';
// Submodule imports (not the `@/features/pet` barrel) — the barrel re-exports `useSessionReward`,
// which imports this store, and going through it here would create a module-load cycle.
import { generateFishId } from '@/features/pet/id';
import { evaluateMerge, type MergeResult } from '@/features/pet/merge';
import { SPECIES_ORDER, STARTER_SPECIES_ID, type SpeciesId } from '@/features/pet/model';
import { applyPenalty } from '@/features/pet/penalty';
import { applySessionReward, hatchFish, pickRandomSpeciesId } from '@/features/pet/reward';
import { fishValue } from '@/features/pet/value';
import {
  clearSquare,
  evaluateSale,
  evaluateSpeciesPurchase,
  evaluateThingPurchase,
  type PurchaseProblem,
  type SaleResult,
} from '@/features/shop/shop';
import { applyCompletedSessionToStreak, toLocalDateString } from '@/features/streak';
import { squaresAllowed, STARTER_CELLS, toggleSquare, type Cell, type SquareResult } from '@/features/tank/plan';
import type { ThingId } from '@/features/tank/things';
import { SCHEMA_VERSION, migrate } from './migrations';
import { asyncStorageJSON } from './storage';
import type { Fish, PersistedState, Settings } from './types';

/**
 * The species a short session's Fry hatches as (docs/PLAN.md M6a): the user's chosen
 * `activeSpeciesId`, re-validated against `entitlements.unlockedSpeciesIds` on every call rather
 * than trusted as stored, falling back to the starter. Factored out of `awardSessionCompletion` so
 * the debug panel's "Hatch a Fry" action reuses this exact resolution instead of a second copy of
 * it. A long session's Juvenile does not use this at all — see `pickRandomSpeciesId` in
 * `reward.ts`, which draws from the *whole* owned pool instead.
 */
function resolveSpawnSpeciesId(s: Pick<AppStore, 'settings' | 'entitlements'>): SpeciesId {
  return s.entitlements.unlockedSpeciesIds.includes(s.settings.activeSpeciesId)
    ? s.settings.activeSpeciesId
    : STARTER_SPECIES_ID;
}

/**
 * The pool a long session's (or the debug panel's) Juvenile is drawn from: `unlockedSpeciesIds`
 * filtered down to ids that still exist in `SPECIES_ORDER`, same re-validation spirit as
 * `resolveSpawnSpeciesId` above — a persisted id is never trusted as still valid on its own.
 * Falls back to the starter species if that filter ever empties the pool.
 */
function resolveOwnedCatalogSpeciesIds(s: Pick<AppStore, 'entitlements'>): SpeciesId[] {
  const owned = s.entitlements.unlockedSpeciesIds.filter((id) => SPECIES_ORDER.includes(id));
  return owned.length > 0 ? owned : [STARTER_SPECIES_ID];
}

interface AppActions {
  setSettings: (patch: Partial<Settings>) => void;
  /**
   * Closes the welcome screen and lays a free first egg. The user wants people to see within seconds what
   * the app is about, not after their first session (2026-12-27). It is no session: it counts nowhere.
   */
  completeOnboarding: () => void;
  /**
   * One finished focus session: lays exactly one egg (see `pet/reward.ts` for what is in it), makes
   * one unwell animal better, and counts the session. Called by `useSessionReward` on the timer
   * engine's `completed` transition.
   */
  awardSessionCompletion: (focusMs: number, now: number) => void;
  /** Opens the oldest egg. Its animal joins the others, and counts towards the size of the tank.
   *  Returns the animal, or `null` when there is no egg (a second tap in the same moment). */
  openEgg: (now: number) => Fish | null;
  /**
   * Applies the M4 leave-early penalty (docs/PLAN.md M4): marks a fish `sick` (see `penalty.ts`
   * for which one, updated post-reward-rearchitecture) and counts the session as abandoned in
   * stats. Called from `useLeaveEarlyPenalty` exactly when the timer engine auto-abandons a running
   * session for staying backgrounded past `ACCOUNTABILITY.backgroundGraceMs` — never for a
   * manual "Give up", which has its own counter-only action below.
   */
  penalizeAbandonedSession: (now: number) => void;
  /**
   * Counts a manual "Give up" as an abandoned session — the M5-review fix for a counter literally
   * named `abandonedSessions` that used to under-report by not counting every way a session gets
   * abandoned. Deliberately does **not** touch `fish` health: the decision that give-up stays
   * exempt from sickening a fish (the reward is already withheld, which is its own consequence)
   * is unchanged. Called from `useTimerStore.abandon`, the manual-only path — the auto-abandon
   * path already counts the session via `penalizeAbandonedSession` above.
   */
  recordManualAbandon: () => void;
  /**
   * Evaluates and, if legal, atomically applies a merge (docs/PLAN.md M3): combining
   * `GROWTH.fishPerMerge` same-stage, same-species fish into one fish of the next stage. Always
   * returns the full result — including a rejection reason on failure — so the caller (the
   * Aquarium screen) can react, e.g. only playing the merge animation when `ok` is true and
   * showing feedback otherwise. State only ever changes when the merge is legal; a rejected
   * merge leaves the fish collection completely untouched, never partially edited.
   */
  mergeFish: (selectedIds: string[], now: number) => MergeResult;
  /**
   * Adds a floor square to the tank, or takes it away if the tank already has it. How many it may
   * have comes from everything you ever hatched (`earned`), so selling never makes it smaller. A
   * thing that stood on a square you take away goes to the spares.
   */
  toggleTankSquare: (cell: Cell) => SquareResult;
  /** Sells one animal for points. `lastSale` remembers it, so it can be undone. */
  sellFish: (id: string) => SaleResult;
  /** Puts back the animal that was sold last. Does nothing once its points have been spent. */
  undoSale: () => boolean;
  /** Buys a kind of animal with points. It is the one that hatches next. */
  buySpecies: (speciesId: SpeciesId) => { ok: true } | PurchaseProblem;
  /** Buys a thing and puts it on a square of the tank. A spare one costs nothing. */
  placeThing: (thing: ThingId, cell: Cell) => { ok: true } | PurchaseProblem;
  /**
   * Sets which species a fresh Fry hatches as (docs/PLAN.md M6a — see `Settings.activeSpeciesId`
   * and `awardSessionCompletion` above). A no-op if the species isn't in
   * `entitlements.unlockedSpeciesIds` — the shop only ever offers this for owned species,
   * but the guard lives here too so it can never be bypassed by a stray call.
   */
  setActiveSpecies: (speciesId: SpeciesId) => void;
  /**
   * Wipes everything back to the defaults. Stop the timer first (`SettingsSheet`). With an account it is a
   * change like any other, so the account becomes empty too. That is why it keeps `synced`.
   */
  resetAll: () => void;

  // --- Debug-only actions (added post-M6a review; updated for the reward rearchitecture) -------
  // Only shown while testing (`settings/testing.ts`). These exist only so the debug affordance
  // that makes merge and species variety reachable during on-device testing survives the XP
  // model's removal. Each one calls straight into the same hatch primitive (`hatchFish` from
  // `reward.ts`) the real session-completion path uses — never a parallel simulation of it.
  /**
   * Hatches one Fry of the resolved active species (`resolveSpawnSpeciesId`) — the same
   * stage+species a real short focus session produces. Press it `GROWTH.fishPerMerge` times to
   * assemble a mergeable trio without waiting on real sessions.
   */
  debugHatchFry: (now: number) => void;
  /**
   * Hatches one Juvenile of a species drawn uniformly at random from every species the user owns
   * — the same stage+species-selection rule a real long focus session produces
   * (`applySessionReward`'s long branch), via the same `pickRandomSpeciesId` + `hatchFish`
   * primitives.
   */
  debugHatchJuvenile: (now: number) => void;
  /** Lays the egg a 25 minute session would, so opening one can be tried without the 25 minutes.
   *  Unlike a real session it cures nobody and counts nowhere. */
  debugLayEgg: (now: number) => void;
  debugAddPoints: (points: number) => void;
}

export type AppStore = PersistedState & {
  /** False until AsyncStorage has been read back, so UI can avoid flashing default state. */
  hydrated: boolean;
  /**
   * The last merge since the app opened, not saved. It is written in the same `set` as the animals,
   * so the tank learns *that three animals merged* at the same moment as it learns that they are
   * gone. Two separate updates could reach it one frame apart, and it would miss the animation.
   */
  lastMerge: { id: string; from: string[] } | null;
  /** The animal that was sold last, for as long as that can be undone. Not saved. */
  lastSale: { fish: Fish; value: number } | null;
} & AppActions;

const initialPersisted: PersistedState = {
  fish: [],
  eggs: [],
  points: 0,
  earned: 0,
  tank: { cells: [...STARTER_CELLS], decor: {}, spare: {} },
  settings: {
    workMinutes: TIMER.defaultWorkMinutes,
    shortBreakMinutes: TIMER.defaultShortBreakMinutes,
    longBreakMinutes: TIMER.defaultLongBreakMinutes,
    hapticsEnabled: true,
    notificationsEnabled: true,
    reduceMotion: 'system',
    look: 'auto',
    activeSpeciesId: STARTER_SPECIES_ID,
  },
  stats: {
    totalFocusMs: 0,
    completedSessions: 0,
    abandonedSessions: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastCompletedLocalDate: null,
    focusMsByDate: {},
  },
  entitlements: {
    unlockedSpeciesIds: [STARTER_SPECIES_ID],
  },
  onboardingCompletedAt: null,
  synced: null,
};

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      ...initialPersisted,
      hydrated: false,
      lastMerge: null,
      lastSale: null,

      setSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      completeOnboarding: () => {
        if (get().onboardingCompletedAt !== null) return; // a double tap is no second egg
        const now = Date.now();
        const egg = { id: generateFishId(now), speciesId: STARTER_SPECIES_ID, stage: 'fry' as const, laidAt: now };
        set((s) => ({ onboardingCompletedAt: now, eggs: [...s.eggs, egg] }));
      },

      awardSessionCompletion: (focusMs, now) =>
        set((s) => {
          // The species a fresh Fry hatches as (docs/PLAN.md M6a). Re-validated against
          // ownership on every call, not just when it's set (`setActiveSpecies` already guards
          // its own write) — a species could stop being owned by some future path this store
          // doesn't have yet (e.g. a refund), and a stale unowned id must never reach `reward.ts`.
          const activeSpeciesId = resolveSpawnSpeciesId(s);

          const result = applySessionReward({
            fish: s.fish,
            focusMs,
            now,
            idFactory: () => generateFishId(now),
            activeSpeciesId,
            ownedSpeciesIds: resolveOwnedCatalogSpeciesIds(s),
          });

          // Streak + basic stats update alongside the fish reward, in the same `set` — one
          // completed session, one write, so the two can never drift out of sync from two
          // separately-tested code paths (docs/PLAN.md M4).
          const streak = applyCompletedSessionToStreak({
            lastCompletedLocalDate: s.stats.lastCompletedLocalDate,
            currentStreak: s.stats.currentStreak,
            longestStreak: s.stats.longestStreak,
            now: new Date(now),
          });
          const dateKey = toLocalDateString(new Date(now));

          return {
            fish: result.fish,
            eggs: [...s.eggs, result.egg],
            stats: {
              ...s.stats,
              totalFocusMs: s.stats.totalFocusMs + focusMs,
              completedSessions: s.stats.completedSessions + 1,
              focusMsByDate: {
                ...s.stats.focusMsByDate,
                [dateKey]: (s.stats.focusMsByDate[dateKey] ?? 0) + focusMs,
              },
              currentStreak: streak.currentStreak,
              longestStreak: streak.longestStreak,
              lastCompletedLocalDate: streak.lastCompletedLocalDate,
            },
          };
        }),

      openEgg: (now) => {
        const { eggs, fish, earned } = get();
        const egg = eggs[0];
        if (!egg) return null;
        const { fish: next, hatched } = hatchFish(fish, egg.stage, egg.speciesId, now, () => egg.id);
        set({ eggs: eggs.slice(1), fish: next, earned: earned + fishValue(hatched) });
        return hatched;
      },

      penalizeAbandonedSession: (_now) =>
        set((s) => {
          const result = applyPenalty({ fish: s.fish });
          return {
            fish: result.fish,
            stats: { ...s.stats, abandonedSessions: s.stats.abandonedSessions + 1 },
          };
        }),

      recordManualAbandon: () =>
        set((s) => ({ stats: { ...s.stats, abandonedSessions: s.stats.abandonedSessions + 1 } })),

      mergeFish: (selectedIds, now) => {
        // Evaluated against a single read of current state, then applied in one `set` — the
        // merge either lands as a whole (removed fish gone, new fish present) or `set` is never
        // called at all, so a rejected merge can never leave the collection half-edited.
        const result = evaluateMerge({
          fish: get().fish,
          selectedIds,
          now,
          idFactory: () => generateFishId(now),
        });
        if (result.ok) set({ fish: result.fish, lastMerge: { id: result.newFish.id, from: result.removedIds } });
        return result;
      },

      toggleTankSquare: (cell) => {
        const { earned, tank } = get();
        const result = toggleSquare(tank.cells, cell, squaresAllowed(earned));
        if (!result.ok) return result;
        const taken = result.cells.length < tank.cells.length;
        set({ tank: { cells: result.cells, ...(taken ? clearSquare(tank, cell) : { decor: tank.decor, spare: tank.spare }) } });
        return result;
      },

      sellFish: (id) => {
        const { fish, points } = get();
        const result = evaluateSale(fish, points, id);
        if (result.ok) set({ fish: result.fish, points: result.points, lastSale: { fish: result.sold, value: result.value } });
        return result;
      },

      undoSale: () => {
        const { lastSale, points, fish } = get();
        if (!lastSale || points < lastSale.value) return false;
        // Back in order of birth: the newest animal is found by `bornAt`, with ties to the later one.
        const back = [...fish, lastSale.fish].sort((a, b) => a.bornAt - b.bornAt);
        set({ fish: back, points: points - lastSale.value, lastSale: null });
        return true;
      },

      // Each purchase reads the store afresh and writes once, so a double tap is refused the second
      // time instead of paying twice.
      buySpecies: (speciesId) => {
        const { entitlements, points, settings } = get();
        if (!SPECIES_ORDER.includes(speciesId)) return { ok: false, reason: 'already-yours' };
        const result = evaluateSpeciesPurchase(entitlements.unlockedSpeciesIds, points, speciesId);
        if (!result.ok) return result;
        set({
          points: result.points,
          entitlements: { ...entitlements, unlockedSpeciesIds: result.unlocked },
          settings: { ...settings, activeSpeciesId: speciesId },
          lastSale: null,
        });
        return { ok: true };
      },

      placeThing: (thing, cell) => {
        const { tank, points } = get();
        const result = evaluateThingPurchase(tank, points, thing, cell);
        if (!result.ok) return result;
        set({ points: result.points, tank: { cells: tank.cells, decor: result.decor, spare: result.spare }, lastSale: null });
        return { ok: true };
      },

      setActiveSpecies: (speciesId) => {
        if (!get().entitlements.unlockedSpeciesIds.includes(speciesId)) return;
        set((s) => ({ settings: { ...s.settings, activeSpeciesId: speciesId } }));
      },

      resetAll: () => set((s) => ({ ...initialPersisted, synced: s.synced, lastMerge: null, lastSale: null })),

      // --- Debug-only actions (added post-M6a review; updated for the reward rearchitecture) ---
      debugHatchFry: (now) =>
        set((s) => {
          const activeSpeciesId = resolveSpawnSpeciesId(s);
          const result = hatchFish(s.fish, 'fry', activeSpeciesId, now, () => generateFishId(now));
          return { fish: result.fish, earned: s.earned + fishValue(result.hatched) };
        }),

      debugHatchJuvenile: (now) =>
        set((s) => {
          const speciesId = pickRandomSpeciesId(resolveOwnedCatalogSpeciesIds(s));
          const result = hatchFish(s.fish, 'juvenile', speciesId, now, () => generateFishId(now));
          return { fish: result.fish, earned: s.earned + fishValue(result.hatched) };
        }),

      debugLayEgg: (now) =>
        set((s) => ({ eggs: [...s.eggs, { id: generateFishId(now), speciesId: resolveSpawnSpeciesId(s), stage: 'fry' as const, laidAt: now }] })),

      debugAddPoints: (points) => set((s) => ({ points: s.points + points })),
    }),
    {
      name: APP.storageKey,
      storage: asyncStorageJSON,
      version: SCHEMA_VERSION,
      migrate: (persisted, version) => migrate(persisted, version),
      // Only the persisted slice is written; `hydrated` and actions are recreated on boot.
      partialize: (s): PersistedState => ({
        fish: s.fish,
        eggs: s.eggs,
        points: s.points,
        earned: s.earned,
        settings: s.settings,
        stats: s.stats,
        entitlements: s.entitlements,
        tank: s.tank,
        onboardingCompletedAt: s.onboardingCompletedAt,
        synced: s.synced,
      }),
      onRehydrateStorage: () => (_state, error) => {
        if (error && __DEV__) console.warn('[store] rehydrate failed', error);
        // Not again when another tab saved something: this also saves, and the tabs would keep waking each other.
        if (!useAppStore.getState().hydrated) useAppStore.setState({ hydrated: true });
      },
    },
  ),
);

/** Selectors — keep components subscribing to the narrowest slice they need. */
export const selectSettings = (s: AppStore) => s.settings;
export const selectStats = (s: AppStore) => s.stats;
export const selectFish = (s: AppStore) => s.fish;
export const selectHydrated = (s: AppStore) => s.hydrated;
/**
 * The species a short session's Fry would hatch as right now — the same entitlement-validated
 * resolution `awardSessionCompletion`/`debugHatchFry` use, exposed so UI that *names* that species
 * can never disagree with what the action actually hatches. (Reading `settings.activeSpeciesId`
 * directly would: it is the one settings field that can name a species the user does not own.)
 */
export const selectSpawnSpeciesId = (s: AppStore) => resolveSpawnSpeciesId(s);
/** The egg to open next, or `null`. */
export const selectEgg = (s: AppStore) => s.eggs[0] ?? null;
export const selectPoints = (s: AppStore) => s.points;
