import { createTimerState, transition } from '../machine';
import { tabTitle } from '../tabTitle';

const MINUTE = 60_000;
const NOW = 1_700_000_000_000;
const start = (mode: 'focus' | 'break', minutes: number) => transition(createTimerState(mode, minutes * MINUTE), { type: 'START', now: NOW, mode, durationMs: minutes * MINUTE });

describe('the title of the browser tab', () => {
  it('is the name while nothing runs', () => {
    expect(tabTitle(createTimerState('focus', 25 * MINUTE), NOW, false)).toBe('Pomo Pet');
  });

  it('shows the time left, first, so a narrow tab still shows it', () => {
    expect(tabTitle(start('focus', 25), NOW + 12.5 * MINUTE, false)).toBe('12:30 Pomo Pet');
    expect(tabTitle(start('break', 5), NOW + MINUTE, false)).toBe('04:00 Break');
  });

  it('stands still while paused', () => {
    const paused = transition(start('focus', 25), { type: 'PAUSE', now: NOW + 5 * MINUTE });
    expect(tabTitle(paused, NOW + 60 * MINUTE, false)).toBe('20:00 Paused');
  });

  it('says when it is over', () => {
    const over = (mode: 'focus' | 'break') => transition(start(mode, 5), { type: 'TICK', now: NOW + 5 * MINUTE });
    expect(tabTitle(over('focus'), NOW + 6 * MINUTE, true)).toBe('Your egg is ready');
    expect(tabTitle(over('break'), NOW + 6 * MINUTE, false)).toBe('Break over');
  });

  it('does not talk about a waiting egg while the clock runs', () => {
    expect(tabTitle(start('break', 5), NOW, true)).toBe('05:00 Break');
  });
});
