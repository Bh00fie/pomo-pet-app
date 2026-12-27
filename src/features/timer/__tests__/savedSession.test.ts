import { createTimerState, transition, type TimerState } from '../machine';
import { isElsewhere, mayGoOn, parseSession, type SavedSession } from '../savedSession';

const MINUTE = 60_000;
const NOW = 1_800_000_000_000;
const run = (mode: 'focus' | 'break' = 'focus') => transition(createTimerState(mode, 25 * MINUTE), { type: 'START', now: NOW });
const saved = (timer: TimerState, more: Partial<SavedSession> = {}): SavedSession => ({ timer, notificationId: null, seenAt: NOW, tab: 'a', ...more });

describe('parseSession', () => {
  it('gives back a running and a paused session exactly as they were', () => {
    const running = saved(run(), { notificationId: 'n1' });
    expect(parseSession(JSON.stringify(running))).toEqual(running);
    const paused = saved(transition(run(), { type: 'PAUSE', now: NOW + 5 * MINUTE }));
    expect(parseSession(JSON.stringify(paused))).toEqual(paused);
    expect(paused.timer.pausedRemainingMs).toBe(20 * MINUTE);
  });

  it.each([
    ['nothing', null],
    ['no JSON', '{oops'],
    ['something else', '"hello"'],
    ['null', 'null'],
    ['a session that is over', JSON.stringify(saved({ ...run(), status: 'completed' }))],
    ['no end', JSON.stringify(saved({ ...run(), endsAt: null }))],
    ['no length', JSON.stringify(saved({ ...run(), durationMs: 0 }))],
    ['more left than it was long', JSON.stringify(saved({ ...run(), status: 'paused', endsAt: null, pausedRemainingMs: 26 * MINUTE }))],
    ['an unknown kind', JSON.stringify(saved({ ...run(), mode: 'nap' as never }))],
  ])('is null for %s', (_, text) => {
    expect(parseSession(text)).toBeNull();
  });
});

describe('mayGoOn', () => {
  it('is always yes on a computer', () => {
    expect(mayGoOn(saved(run()), NOW + 24 * 60 * MINUTE, false)).toBe(true);
  });

  it('is yes on a phone only for as long as you may be away', () => {
    // 8 seconds, and 2 more because that is how often it notes that it is still there.
    expect(mayGoOn(saved(run()), NOW + 10_000, true)).toBe(true);
    expect(mayGoOn(saved(run()), NOW + 10_001, true)).toBe(false);
  });

  it('is yes on a phone for a break and for a paused session, however long it was', () => {
    expect(mayGoOn(saved(run('break')), NOW + 60 * MINUTE, true)).toBe(true);
    expect(mayGoOn(saved(transition(run(), { type: 'PAUSE', now: NOW + MINUTE })), NOW + 60 * MINUTE, true)).toBe(true);
  });
});

describe('isElsewhere', () => {
  it('knows its own tab after a refresh, and leaves another tab alone until it is gone', () => {
    expect(isElsewhere(saved(run()), NOW + 500, 'a')).toBe(false);
    expect(isElsewhere(saved(run()), NOW + 500, 'b')).toBe(true);
    expect(isElsewhere(saved(run()), NOW + 6000, 'b')).toBe(false);
  });
});
