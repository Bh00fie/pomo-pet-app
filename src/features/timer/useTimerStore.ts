/**
 * The running timer. Separate from `src/store`, which owns the animals and everything else that lasts.
 * `useSavedSession.ts` saves the session that is going on, under a key of its own, and gives it back
 * through `restore` after a refresh or a restart. The state itself is produced only by `machine.transition` — this
 * layer adds nothing but side effects (scheduling/cancelling the end-of-session notification)
 * and resolution of session lengths from user settings.
 */
import { create } from 'zustand';

import { ACCOUNTABILITY, TIMER } from '@/config';
import { useAppStore } from '@/store';
import { minutesToMs } from './durations';
import { leavingCounts } from './leaving';
import {
  createTimerState,
  isActive,
  transition,
  type TimerEvent,
  type TimerMode,
  type TimerState,
} from './machine';
import { cancelSessionEndNotification, scheduleSessionEndNotification } from './notifications';

interface TimerStore {
  timer: TimerState;
  /** Identifier of the notification currently scheduled for `timer.endsAt`, if any. */
  notificationId: string | null;
  /**
   * Wall-clock ms at which the app last transitioned to `background` while a session was
   * `running` (docs/PLAN.md M4). An absolute timestamp, exactly like `endsAt` — never a
   * `setTimeout` trusted to fire while backgrounded, that's the exact M1 lesson this reuses.
   * `null` whenever there is no open background excursion to resolve.
   */
  backgroundedAt: number | null;
  /**
   * Bumped exactly once each time `resolveForeground` auto-abandons a still-running session for
   * having stayed backgrounded past `ACCOUNTABILITY.backgroundGraceMs` — never for a manual
   * "Give up", and never for an excursion that stayed *within* the grace period. A session whose
   * `endsAt` passed while away is **not** exempt: sustained backgrounding penalizes regardless.
   * `useLeaveEarlyPenalty` watches this (not `timer.status === 'abandoned'`, which both paths
   * produce) to know specifically when to sicken a fish.
   */
  lastPenaltyToken: number;
  /**
   * True while the screen shows a session that ended because the user stayed away too long, as
   * opposed to one they gave up on. Both are `abandoned`, but only this one made an animal unwell,
   * so the tank screen has to say something different.
   */
  leftEarly: boolean;

  dispatch: (event: TimerEvent) => void;
  /** Goes on with a session from before a refresh or a restart. It may turn out to have ended by now. */
  restore: (timer: TimerState, notificationId: string | null, now?: number) => void;
  /** Another tab of the browser has this session. Back to the start here, with no egg and no penalty. */
  letGo: () => void;
  start: (options?: { mode?: TimerMode; durationMs?: number }) => void;
  pause: () => void;
  resume: () => void;
  reset: (options?: { mode?: TimerMode }) => void;
  abandon: () => void;
  /**
   * Fold the clock in; completes the session if `endsAt` has passed. Suppressed entirely while a
   * background excursion is open — `resolveForeground` owns that decision, see below.
   */
  tick: (now?: number) => void;
  /** While idle, keep the shown length in step with the user's configured work/break minutes. */
  syncFromSettings: () => void;
  /** Call on an `AppState` transition to `'background'` while `running` (docs/PLAN.md M4).
   *  Records the absolute timestamp; a no-op if not running or an excursion is already open. */
  noteBackgrounded: (now?: number) => void;
  /**
   * Call on an `AppState` transition to `'active'` (docs/PLAN.md M4). Checks the excursion
   * length *first*: if the app was backgrounded past `ACCOUNTABILITY.backgroundGraceMs`, the
   * session is always auto-abandoned and `lastPenaltyToken` bumped — regardless of whether
   * `endsAt` also passed while away. Sustained backgrounding is what's punished; a timer that
   * also finished in the meantime is not an escape hatch. Only when the excursion was *within*
   * the grace period does it fold the wall clock in and let the session complete naturally if
   * `endsAt` passed during that short window.
   */
  resolveForeground: (now?: number) => void;
}

/** Session length for a mode, straight from user settings. */
export function durationMsForMode(mode: TimerMode): number {
  const { settings } = useAppStore.getState();
  const minutes = mode === 'focus' ? settings.workMinutes : settings.shortBreakMinutes;
  return minutesToMs(minutes);
}

/**
 * Guards against an out-of-order schedule winning: each notification sync claims a token, and a
 * late-resolving schedule whose token has been superseded cancels itself instead of being kept.
 */
let syncToken = 0;

export const useTimerStore = create<TimerStore>()((set, get) => {
  async function syncNotification(next: TimerState): Promise<void> {
    const token = ++syncToken;

    const previousId = get().notificationId;
    if (previousId) {
      set({ notificationId: null });
      await cancelSessionEndNotification(previousId);
    }

    if (next.status !== 'running' || next.endsAt === null) return;
    if (!useAppStore.getState().settings.notificationsEnabled) return;

    const id = await scheduleSessionEndNotification({ mode: next.mode, endsAt: next.endsAt });
    if (token !== syncToken || get().timer.endsAt !== next.endsAt) {
      // Superseded while we were awaiting — the newer sync owns the schedule now.
      await cancelSessionEndNotification(id);
      return;
    }
    set({ notificationId: id });
  }

  return {
    timer: createTimerState('focus', minutesToMs(TIMER.defaultWorkMinutes)),
    notificationId: null,
    backgroundedAt: null,
    lastPenaltyToken: 0,
    leftEarly: false,

    dispatch: (event) => {
      const before = get().timer;
      const next = transition(before, event);
      // `transition` returns the same reference for no-op events; skip the render and the effect.
      if (next === before) return;

      set(next.status === 'abandoned' ? { timer: next } : { timer: next, leftEarly: false });

      const scheduleChanged = next.endsAt !== before.endsAt || next.status !== before.status;
      if (scheduleChanged) void syncNotification(next);
    },

    restore: (timer, notificationId, now = Date.now()) => {
      // Never over a session you started in the meantime.
      if (isActive(get().timer)) return;
      set({ timer, notificationId, backgroundedAt: null, leftEarly: false });
      get().dispatch({ type: 'TICK', now });
      // The phone still has the planned notification. Only plan one if there was none yet.
      if (get().timer.status === 'running' && notificationId === null) void syncNotification(timer);
    },

    letGo: () =>
      set({
        timer: createTimerState('focus', durationMsForMode('focus')),
        notificationId: null,
        backgroundedAt: null,
        leftEarly: false,
      }),

    start: (options) => {
      const mode = options?.mode ?? get().timer.mode;
      const durationMs = options?.durationMs ?? durationMsForMode(mode);
      get().dispatch({ type: 'START', now: Date.now(), mode, durationMs });
    },

    pause: () => get().dispatch({ type: 'PAUSE', now: Date.now() }),
    resume: () => get().dispatch({ type: 'RESUME', now: Date.now() }),
    abandon: () => {
      // Only a running or paused session can actually be abandoned — `isActive` is the machine's
      // *own* predicate for exactly the states its ABANDON guard accepts, reused here rather than
      // re-spelled, so the two can never drift apart. Checked before dispatching so a stray call
      // from an already-idle/terminal state (the UI never offers "Give up" then), or a same-tick
      // double tap (zustand's `set` is synchronous, so the second read already sees `abandoned`),
      // can't double-count. This is the manual-only path: the auto-abandon path
      // (`resolveForeground`) dispatches ABANDON directly, not through here, and counts itself
      // via `penalizeAbandonedSession` — so the two can never double-increment one abandonment.
      //
      // Focus only, matching every other side of the break exemption (M4): `noteBackgrounded`
      // refuses to open an excursion during a break, and `useSessionReward` awards nothing for
      // one. Giving up on a *break* is not an abandoned focus session and must not land on the
      // Stats screen's "LEFT EARLY" tile, which sits alongside focus-only counters.
      const before = get().timer;
      const countable = isActive(before) && before.mode === 'focus';
      get().dispatch({ type: 'ABANDON', now: Date.now() });
      if (countable) useAppStore.getState().recordManualAbandon();
    },

    tick: (now) => {
      // While a background excursion is open, `resolveForeground` is the *only* thing allowed to
      // resolve the session — past the grace period it must abandon, not complete. `useTimer`'s
      // interval is a second, independent path to `completed`, and iOS can deliver an overdue
      // timer callback *before* the `AppState` `'active'` listener on resume; letting it through
      // would silently reinstate the escape hatch (session already `completed`, so
      // `resolveForeground` finds nothing running to penalize). This also matches what M1 always
      // assumed anyway: a backgrounded session is reconciled on return, not by a JS interval that
      // the OS has suspended. Deliberately here and not in `dispatch` — `resolveForeground`'s own
      // within-grace TICK is dispatched *after* it clears `backgroundedAt`, so it is unaffected.
      if (get().backgroundedAt !== null) return;
      get().dispatch({ type: 'TICK', now: now ?? Date.now() });
    },

    reset: (options) => {
      const mode = options?.mode ?? get().timer.mode;
      get().dispatch({ type: 'RESET', mode, durationMs: durationMsForMode(mode) });
    },

    syncFromSettings: () => {
      const { timer } = get();
      // Only idle. A finished session keeps its own length on screen until the user moves on,
      // and an in-flight one must never be re-lengthed under the user's feet.
      if (timer.status !== 'idle') return;
      const durationMs = durationMsForMode(timer.mode);
      if (durationMs === timer.durationMs) return;
      get().dispatch({ type: 'RESET', mode: timer.mode, durationMs });
    },

    noteBackgrounded: (now = Date.now()) => {
      const { timer, backgroundedAt } = get();
      // Only a running session can be left early; an already-open excursion is not overwritten
      // (a background->inactive->background blip inside one excursion should not reset the
      // clock the grace period is measured from). Focus only — stepping away during a break is
      // the whole point of a break, never a penalty.
      if (timer.status !== 'running' || timer.mode !== 'focus' || backgroundedAt !== null) return;
      // On a computer no excursion is ever opened, so the session just carries on and `tick` can
      // finish it, also in a tab nobody is looking at.
      if (!leavingCounts()) return;
      set({ backgroundedAt: now });
    },

    resolveForeground: (now = Date.now()) => {
      const { backgroundedAt } = get();

      if (backgroundedAt === null) {
        // No open excursion for this foreground event — just the ordinary foreground tick (e.g.
        // completing a session whose `endsAt` passed without an interval firing to notice).
        get().dispatch({ type: 'TICK', now });
        return;
      }

      set({ backgroundedAt: null });
      const elapsed = now - backgroundedAt;

      if (elapsed > ACCOUNTABILITY.backgroundGraceMs) {
        // Sustained backgrounding is what's punished, and that takes priority over whether
        // `endsAt` also passed while away — a session backgrounded for its entire duration (or
        // longer) must still abandon+penalize, not complete+reward. Only a session still
        // `running` at this point can be abandoned.
        if (get().timer.status === 'running') {
          get().dispatch({ type: 'ABANDON', now });
          set((s) => ({ lastPenaltyToken: s.lastPenaltyToken + 1, leftEarly: true }));
        }
        return;
      }

      // Within the grace period: fold the wall clock in, same as an ordinary foreground tick —
      // this is what completes a session whose `endsAt` passed during that short window (the M1
      // "you can lock your phone briefly" flow).
      get().dispatch({ type: 'TICK', now });
    },
  };
});
