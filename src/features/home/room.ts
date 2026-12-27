/**
 * How much of the screen is free for the tank. The tank is drawn by a web page behind everything, so
 * it cannot see the clock and the buttons in front of it, and has to be told.
 */
import { panelTop } from '@/features/aquarium/panelTop';
import type { TankWant } from '@/features/tank/protocol';
import type { Layout } from '@/theme';

interface Edges {
  /** The safe area at the top. */
  top: number;
  /** The height of the bar with the tabs. */
  bar: number;
}

/** The row with the day and night button, the ruler and the line under it. */
const ABOVE_CLOCK = 48;
export const UNDER_CLOCK = 106;
/** The words over the egg: a title, a line, and a little air. */
const EGG_WORDS = 122;
/** The buttons and the space round them. */
const BUTTONS = 80;
/** Over the tank on a wide screen. */
const WIDE_AIR = 18;

export function roomFor(place: 'timer' | 'aquarium' | 'egg', { width, height, wide, left, column, clock }: Layout, { top, bar }: Edges): TankWant['room'] {
  if (wide) {
    // The same place on every tab, so the tank never moves. An egg has no bar under it.
    const air = (top + WIDE_AIR) / height;
    return { top: air, bottom: place === 'egg' ? 1 - air : (height - bar) / height, left: (left + column) / width, right: 1 };
  }
  if (place === 'egg') return { top: (top + EGG_WORDS) / height, bottom: 1 };
  if (place === 'aquarium') return { top: (top + ABOVE_CLOCK) / height, bottom: panelTop(height) - 0.01 };
  return { top: (top + ABOVE_CLOCK + clock + UNDER_CLOCK) / height, bottom: (height - bar - BUTTONS) / height };
}
