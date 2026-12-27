/**
 * The date math behind the Past screen. Pure, with `now` passed in, so month edges and clock
 * changes can be tested. Days are always built from calendar fields, never from milliseconds.
 */
import { toLocalDateString } from '@/features/streak';

export type FocusByDate = Record<string, number>;

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** As many layers of sand as fit under the number. */
export const MAX_LAYERS = 5;
export const LAYER_MINUTES = 25;

export interface PastDay {
  day: number;
  dateKey: string;
  minutes: number;
  /** One for every 25 minutes, and at least one for a day with any focus. */
  layers: number;
  isToday: boolean;
  isLater: boolean;
}

/** One week's piece of a run of days. Columns are 0 (Monday) to 6, and `to` is included. */
export interface RunPiece {
  row: number;
  from: number;
  to: number;
  continuesFrom: boolean;
  continuesTo: boolean;
}

export interface PastMonth {
  title: string;
  name: string;
  lead: number;
  days: PastDay[];
  focusedDays: number;
  countedDays: number;
  runs: RunPiece[];
}

const minutesOn = (focus: FocusByDate, key: string) => Math.round((focus[key] ?? 0) / 60_000);
/** 0 is Monday. */
export const weekdayOf = (date: Date) => (date.getDay() + 6) % 7;
const fromKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const focusedKeys = (focus: FocusByDate) => Object.keys(focus).filter((k) => minutesOn(focus, k) > 0).sort();

export function monthOf(focus: FocusByDate, now: Date, offset: number): PastMonth {
  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const year = first.getFullYear();
  const month = first.getMonth();
  const count = new Date(year, month + 1, 0).getDate();
  const lead = weekdayOf(first);
  const todayKey = toLocalDateString(now);
  // `d` may be 0 or one past the end: a run can carry on into the neighbouring month.
  const keyOf = (d: number) => toLocalDateString(new Date(year, month, d));
  const minutesAt = (d: number) => (keyOf(d) > todayKey ? 0 : minutesOn(focus, keyOf(d)));

  const days: PastDay[] = [];
  const runs: RunPiece[] = [];
  for (let d = 1; d <= count; d++) {
    const dateKey = keyOf(d);
    const minutes = minutesAt(d);
    const layers = minutes > 0 ? Math.min(MAX_LAYERS, Math.max(1, Math.floor(minutes / LAYER_MINUTES))) : 0;
    days.push({ day: d, dateKey, minutes, layers, isToday: dateKey === todayKey, isLater: dateKey > todayKey });
    if (!minutes) continue;
    const column = (lead + d - 1) % 7;
    if (d > 1 && column > 0 && minutesAt(d - 1)) runs[runs.length - 1].to = column;
    else runs.push({ row: Math.floor((lead + d - 1) / 7), from: column, to: column, continuesFrom: column === 0 && minutesAt(d - 1) > 0, continuesTo: false });
    if ((lead + d) % 7 === 0) runs[runs.length - 1].continuesTo = minutesAt(d + 1) > 0;
  }

  const name = MONTHS[month];
  return {
    title: year === now.getFullYear() ? name : `${name} ${year}`,
    name,
    lead,
    days,
    focusedDays: days.filter((d) => d.minutes > 0).length,
    countedDays: offset === 0 ? now.getDate() : count,
    runs,
  };
}

/** The offset of the month with the oldest entry: 0 or less. */
export function firstMonthOffset(focus: FocusByDate, now: Date): number {
  const [oldest] = focusedKeys(focus);
  if (!oldest) return 0;
  const date = fromKey(oldest);
  return Math.min(0, (date.getFullYear() - now.getFullYear()) * 12 + date.getMonth() - now.getMonth());
}

/** A day with nothing yet does not break the row until it is over. */
export function daysInRow(focus: FocusByDate, now: Date): number {
  const on = (back: number) => minutesOn(focus, toLocalDateString(new Date(now.getFullYear(), now.getMonth(), now.getDate() - back))) > 0;
  const start = on(0) ? 0 : 1;
  let n = 0;
  while (on(start + n)) n++;
  return n;
}

export function longestRow(focus: FocusByDate): number {
  let best = 0;
  let run = 0;
  let expected = '';
  for (const key of focusedKeys(focus)) {
    run = key === expected ? run + 1 : 1;
    best = Math.max(best, run);
    const d = fromKey(key);
    expected = toLocalDateString(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1));
  }
  return best;
}

/** The weekday with the most minutes, or null without data. A tie goes to the earlier in the week. */
export function bestWeekday(focus: FocusByDate): string | null {
  const totals = Array<number>(7).fill(0);
  for (const key of focusedKeys(focus)) totals[weekdayOf(fromKey(key))] += focus[key];
  const top = Math.max(...totals);
  return top > 0 ? WEEKDAYS[totals.indexOf(top)] : null;
}
