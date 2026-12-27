import { APP } from '@/config';
import { formatClock, isActive, remainingMs, type TimerState } from './machine';

/** What the browser's tab says. `egg`: one is waiting to be opened. */
export function tabTitle(timer: TimerState, now: number, egg: boolean): string {
  if (isActive(timer)) {
    const word = timer.status === 'paused' ? 'Paused' : timer.mode === 'break' ? 'Break' : APP.name;
    return `${formatClock(remainingMs(timer, now))} ${word}`;
  }
  if (egg) return 'Your egg is ready';
  if (timer.status === 'completed' && timer.mode === 'break') return 'Break over';
  return APP.name;
}
