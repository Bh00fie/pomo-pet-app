/**
 * How much of the screen is free for the tank. The tank is drawn by a web page behind everything, so
 * it cannot see the clock and the buttons in front of it, and has to be told.
 */
import { clockSize } from '@/features/tank/clockSize';
import { PANEL_TOP } from '@/features/aquarium/panelTop';

interface Phone {
  width: number;
  height: number;
  /** The safe area at the top. */
  top: number;
  /** The height of the bar with the tabs. */
  bar: number;
}

/** The row with the day and night button, the ruler and the line under it. */
const ABOVE_CLOCK = 48;
const UNDER_CLOCK = 106;
/** The buttons and the space round them. */
const BUTTONS = 80;

export function roomFor(tab: 'timer' | 'aquarium', { width, height, top, bar }: Phone): { top: number; bottom: number } {
  if (tab === 'aquarium') return { top: (top + ABOVE_CLOCK) / height, bottom: PANEL_TOP - 0.01 };
  return { top: (top + ABOVE_CLOCK + clockSize(width) + UNDER_CLOCK) / height, bottom: (height - bar - BUTTONS) / height };
}
