import { bestWeekday, daysInRow, firstMonthOffset, longestRow, monthOf } from '../past';

const MIN = 60_000;
const focus = (...keys: string[]) => Object.fromEntries(keys.map((k) => [k, 25 * MIN]));
const DEC_26 = new Date(2026, 11, 26, 12);

beforeAll(() => {
  // The clock change tests mean nothing in a zone without one.
  expect(new Date(2026, 2, 8, 12).getTimezoneOffset()).not.toBe(new Date(2026, 2, 7, 12).getTimezoneOffset());
});

describe('monthOf', () => {
  it('starts the week on Monday, for months that start on Monday and on Sunday', () => {
    expect(monthOf({}, new Date(2026, 5, 10), 0).lead).toBe(0);
    expect(monthOf({}, new Date(2026, 2, 10), 0).lead).toBe(6);
    expect(monthOf({}, DEC_26, 0).lead).toBe(1);
  });

  it('counts the days passed this month, and all of an earlier one', () => {
    const data = focus('2026-11-30', '2026-12-01');
    expect(monthOf(data, DEC_26, 0)).toMatchObject({ title: 'December', countedDays: 26, focusedDays: 1 });
    expect(monthOf(data, DEC_26, -1)).toMatchObject({ title: 'November', countedDays: 30, focusedDays: 1 });
  });

  it('adds the year only when it is another one', () => {
    expect(monthOf({}, new Date(2027, 0, 5), -1).title).toBe('December 2026');
  });

  it('marks today and later days, and ignores anything saved for later', () => {
    const month = monthOf(focus('2026-12-27'), DEC_26, 0);
    expect(month.days[25]).toMatchObject({ isToday: true, isLater: false });
    expect(month.days[26]).toMatchObject({ isLater: true, minutes: 0, layers: 0 });
    expect(month.runs).toEqual([]);
  });

  it('gives a layer of sand per 25 minutes, at least one and at most five', () => {
    const data = { '2026-12-01': 10 * MIN, '2026-12-02': 50 * MIN, '2026-12-03': 300 * MIN };
    const days = monthOf(data, DEC_26, 0).days.slice(0, 4);
    expect(days.map((d) => d.layers)).toEqual([1, 2, 5, 0]);
  });

  it('splits a run at the edge of a week and says it carries on', () => {
    const month = monthOf(focus('2026-12-05', '2026-12-06', '2026-12-07'), DEC_26, 0);
    expect(month.runs).toEqual([
      { row: 0, from: 5, to: 6, continuesFrom: false, continuesTo: true },
      { row: 1, from: 0, to: 0, continuesFrom: true, continuesTo: false },
    ]);
  });

  it('is open at a month edge only when that is also a week edge', () => {
    // 1 June 2026 is a Monday; 1 December 2026 is a Tuesday.
    const june = focus('2026-05-31', '2026-06-01');
    expect(monthOf(june, new Date(2026, 5, 10), 0).runs[0].continuesFrom).toBe(true);
    expect(monthOf(june, new Date(2026, 5, 10), -1).runs[0].continuesTo).toBe(true);
    expect(monthOf(focus('2026-11-30', '2026-12-01'), DEC_26, 0).runs[0]).toMatchObject({ from: 1, continuesFrom: false });
  });

  it('has every day once around the clock changes', () => {
    for (const [m, count] of [[2, 31], [10, 30]]) {
      const keys = monthOf({}, new Date(2026, m, 1, 0, 30), 0).days.map((d) => d.dateKey);
      expect(new Set(keys).size).toBe(count);
    }
  });
});

describe('daysInRow', () => {
  it('ends today, or yesterday while today has nothing yet', () => {
    expect(daysInRow(focus('2026-12-25', '2026-12-26'), DEC_26)).toBe(2);
    expect(daysInRow(focus('2026-12-24', '2026-12-25'), DEC_26)).toBe(2);
    expect(daysInRow(focus('2026-12-24'), DEC_26)).toBe(0);
    expect(daysInRow({}, DEC_26)).toBe(0);
  });

  it('does not skip the short day just after the clocks go forward', () => {
    expect(daysInRow(focus('2026-03-07', '2026-03-08', '2026-03-09'), new Date(2026, 2, 9, 0, 30))).toBe(3);
  });

  it('does not count the long day twice when the clocks go back', () => {
    expect(daysInRow(focus('2026-10-31', '2026-11-01'), new Date(2026, 10, 1, 23, 30))).toBe(2);
  });
});

describe('longestRow', () => {
  it('crosses months, years and both clock changes', () => {
    expect(longestRow(focus('2026-12-31', '2027-01-01', '2027-01-03'))).toBe(2);
    expect(longestRow(focus('2026-03-09', '2026-03-07', '2026-03-08'))).toBe(3);
    expect(longestRow(focus('2026-10-31', '2026-11-01', '2026-11-02'))).toBe(3);
    expect(longestRow({})).toBe(0);
  });
});

describe('firstMonthOffset and bestWeekday', () => {
  it('goes back to the month of the oldest entry', () => {
    expect(firstMonthOffset(focus('2026-12-01', '2025-11-30'), DEC_26)).toBe(-13);
    expect(firstMonthOffset({}, DEC_26)).toBe(0);
  });

  it('adds up minutes per weekday, reading keys as local days', () => {
    // 8 March 2026 is a Sunday; read as UTC it would be Saturday in New York.
    expect(bestWeekday({ '2026-03-08': 60 * MIN, '2026-03-09': 25 * MIN, '2026-03-16': 25 * MIN })).toBe('Sunday');
    expect(bestWeekday({})).toBeNull();
  });
});
