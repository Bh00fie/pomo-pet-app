/**
 * Day or night. Pure, with the time passed in, so it can be tested at any hour.
 *
 * `'auto'` follows the phone's clock and is what everyone starts with. Choosing `'day'` or
 * `'night'` holds until the user changes it.
 */
export type LookPreference = 'auto' | 'day' | 'night';
export type Look = 'day' | 'night';

/** Automatic is day from 7 in the morning to 7 in the evening, local time. */
export const DAY_STARTS = 7;
export const NIGHT_STARTS = 19;

export function lookByClock(now: Date): Look {
  const hour = now.getHours();
  return hour >= DAY_STARTS && hour < NIGHT_STARTS ? 'day' : 'night';
}

export function resolveLook(preference: LookPreference, now: Date): Look {
  return preference === 'auto' ? lookByClock(now) : preference;
}

/**
 * What the button at the top right does: swap day and night. If that lands on what the clock says
 * anyway, it goes back to automatic, so nobody gets stuck on night the next morning by accident.
 */
export function swapLook(preference: LookPreference, now: Date): LookPreference {
  const next: Look = resolveLook(preference, now) === 'day' ? 'night' : 'day';
  return next === lookByClock(now) ? 'auto' : next;
}

/** Milliseconds until automatic changes over. Built from calendar fields, so a day when the clocks
 *  change is handled by `Date` rather than by adding up hours. */
export function msUntilChange(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (now.getHours() >= NIGHT_STARTS) next.setDate(next.getDate() + 1);
  next.setHours(lookByClock(now) === 'day' ? NIGHT_STARTS : DAY_STARTS);
  return next.getTime() - now.getTime();
}
