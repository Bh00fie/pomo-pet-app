/**
 * The session that is going on, saved next to everything else, so a refresh in the browser or a restart
 * of the app does not end it. (Before 2026-12-27 it lived in memory only, and the user lost his session
 * when he refreshed the page.)
 *
 * Plain rules, no React and no storage. `useSavedSession.ts` reads and writes.
 */
import { ACCOUNTABILITY } from '@/config';
import type { TimerState } from './machine';

export const SESSION_KEY = 'pomo-pet-session';
/** How often a running session notes that it is still there. */
export const BEAT_MS = 2000;
/** A tab that has said nothing for this long is gone. */
export const GONE_MS = 3 * BEAT_MS;

export interface SavedSession {
  timer: TimerState;
  /** The notification that was planned for the end, so a restart can still cancel it. */
  notificationId: string | null;
  /** When the app was last open with this session. */
  seenAt: number;
  /** The tab of the browser that runs it. */
  tab: string;
}

const isTime = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

/** Reads what was saved. Anything that is not a session in progress is `null`, never an error. */
export function parseSession(text: string | null): SavedSession | null {
  if (!text) return null;
  try {
    const { timer, notificationId, seenAt, tab } = JSON.parse(text) as SavedSession;
    if (!isTime(seenAt) || typeof tab !== 'string') return null;
    if ((timer.mode !== 'focus' && timer.mode !== 'break') || !isTime(timer.durationMs) || timer.durationMs <= 0) return null;
    const { status, mode, durationMs, endsAt, pausedRemainingMs } = timer;
    const id = typeof notificationId === 'string' ? notificationId : null;
    if (status === 'running' && isTime(endsAt)) {
      return { timer: { status, mode, durationMs, endsAt, pausedRemainingMs: null }, notificationId: id, seenAt, tab };
    }
    if (status === 'paused' && isTime(pausedRemainingMs) && pausedRemainingMs > 0 && pausedRemainingMs <= durationMs) {
      return { timer: { status, mode, durationMs, endsAt: null, pausedRemainingMs }, notificationId: id, seenAt, tab };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Whether you may go on with it. A break and a paused session always. A focus session on a computer
 * too, because leaving is never punished there, and then it may even have finished in the meantime.
 *
 * On a phone only within the time you may be away. After that it is forgotten, as it always was: no egg,
 * or closing the app would be a way to use your phone and still get one. No animal falls ill either,
 * because nobody can tell whether you closed the app or it stopped by itself.
 */
export function mayGoOn(saved: SavedSession, now: number, leavingCounts: boolean): boolean {
  if (saved.timer.status !== 'running' || saved.timer.mode !== 'focus' || !leavingCounts) return true;
  return now - saved.seenAt <= ACCOUNTABILITY.backgroundGraceMs + BEAT_MS;
}

/** True while another tab is running this session. Then this one leaves it alone, or both would get the egg. */
export function isElsewhere(saved: SavedSession, now: number, tab: string): boolean {
  return saved.tab !== tab && now - saved.seenAt < GONE_MS;
}
