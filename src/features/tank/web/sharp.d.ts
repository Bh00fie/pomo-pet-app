/** For the test. The page itself is plain JavaScript. */
export interface Gear {
  step: number;
}
export const SHARP: readonly number[];
export const SLOW: number;
export function gear(most: number): Gear;
export function pace(gear: Gear, milliseconds: number, limit: number): void;
