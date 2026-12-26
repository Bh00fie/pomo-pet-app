/**
 * Two palettes with the same names: the room by day and the room by night. By day it is a blush
 * wall with plum ink. By night the wall goes dark plum and the tank is the lamp.
 *
 * `room` is also painted behind the 3D tank, which reads it from this file (scripts/build-tank.mjs).
 */
const day = {
  room: '#F7B7A3',
  /** Panels and controls that sit on the wall. */
  panel: '#FCD3C5',
  panelRaised: '#FFE9DF',

  ink: '#2B182B',
  inkSoft: '#5E3B4C',
  /** Text on a solid `ink` or `danger` button. */
  onInk: '#FFE9DF',

  sea: '#0F6E72',
  seaSoft: '#A5DCD3',
  sun: '#FFD166',
  danger: '#A3202F',
  line: 'rgba(43,24,43,0.18)',
};

export type Palette = Record<keyof typeof day, string>;
export type ColorToken = keyof Palette;

const night: Palette = {
  room: '#2A1D45',
  panel: '#3A2A5C',
  panelRaised: '#4C3975',

  ink: '#FFE3D3',
  inkSoft: '#C9B3D6',
  onInk: '#2A1D45',

  sea: '#6FE3D6',
  seaSoft: '#2C6275',
  sun: '#FFD166',
  danger: '#FF8C8C',
  line: 'rgba(255,227,211,0.18)',
};

export const palettes = { day, night } as const;

/** The five colours of the sand, from the bottom up. The Stats bars use them too. */
export const SAND_LAYERS = ['#74508C', '#E9573F', '#F2AE2E', '#2E9C92', '#FFF0D2'] as const;
