import { lookByClock, msUntilChange, resolveLook, swapLook } from '../daylight';

const HOUR = 3_600_000;
/** A local time on an ordinary June day. */
const at = (hour: number, minute = 0) => new Date(2026, 5, 15, hour, minute);

describe('lookByClock', () => {
  it('is day from 07:00 up to 19:00', () => {
    expect(lookByClock(at(6, 59))).toBe('night');
    expect(lookByClock(at(7, 0))).toBe('day');
    expect(lookByClock(at(18, 59))).toBe('day');
    expect(lookByClock(at(19, 0))).toBe('night');
  });
});

describe('resolveLook', () => {
  it('follows the clock on auto', () => {
    expect(resolveLook('auto', at(12))).toBe('day');
    expect(resolveLook('auto', at(22))).toBe('night');
  });

  it('ignores the clock once chosen by hand', () => {
    expect(resolveLook('night', at(12))).toBe('night');
    expect(resolveLook('day', at(22))).toBe('day');
  });
});

describe('swapLook', () => {
  it('goes to night and back to auto at noon', () => {
    expect(swapLook('auto', at(12))).toBe('night');
    expect(swapLook('night', at(12))).toBe('auto');
  });

  it('goes to day and back to auto at night', () => {
    expect(swapLook('auto', at(22))).toBe('day');
    expect(swapLook('day', at(22))).toBe('auto');
  });

  it('swaps what is on screen when an old choice matches the clock', () => {
    // Night was picked earlier and it is now night anyway, so the button must show day.
    expect(swapLook('night', at(22))).toBe('day');
    expect(swapLook('day', at(12))).toBe('night');
  });
});

describe('msUntilChange', () => {
  it('counts to the next 07:00 or 19:00', () => {
    expect(msUntilChange(at(12))).toBe(7 * HOUR);
    expect(msUntilChange(at(6, 59))).toBe(60_000);
    expect(msUntilChange(at(7))).toBe(12 * HOUR);
    expect(msUntilChange(at(19))).toBe(12 * HOUR);
    expect(msUntilChange(at(23, 30))).toBe(7.5 * HOUR);
  });

  describe('when the clocks change in New York', () => {
    beforeAll(() => {
      // These cases only mean something in this zone (set in jest.config.js).
      expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe('America/New_York');
    });

    it.each([
      // An hour is skipped early on 8 March, so both waits are an hour shorter than they look.
      ['the evening before spring forward', new Date(2026, 2, 7, 20, 0), 10, 8],
      ['just after midnight, spring forward', new Date(2026, 2, 8, 0, 30), 5.5, 8],
      // An hour happens twice early on 1 November, so both waits are an hour longer.
      ['the evening before fall back', new Date(2026, 9, 31, 20, 0), 12, 1],
      ['just after midnight, fall back', new Date(2026, 10, 1, 0, 30), 7.5, 1],
    ])('%s', (_name, now, hours, day) => {
      const ms = msUntilChange(now);
      expect(ms).toBe(hours * HOUR);

      const then = new Date(now.getTime() + ms);
      expect([then.getDate(), then.getHours(), then.getMinutes()]).toEqual([day, 7, 0]);
    });
  });
});
