/**
 * Every icon in the app, as SVG path strings on a 24 by 24 grid. Data and not components, so this
 * file can be checked without a phone. `Icon.tsx` draws them, in one colour and two strengths.
 */
export interface IconLayer {
  d: string;
  /** Strength of the tint, 0..1. Left out means full. */
  opacity?: number;
  /** Set for a stroked line with round ends; left out means a filled shape. */
  strokeWidth?: number;
}

export const ICON_GRID = 24;
const DIM = 0.45;

const n = (value: number) => Number(value.toFixed(2));

export function ellipse(cx: number, cy: number, rx: number, ry: number = rx): string {
  return `M${n(cx - rx)} ${n(cy)}a${n(rx)} ${n(ry)} 0 1 0 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-rx * 2)} 0Z`;
}

function roundedBar(x: number, top: number, width: number, bottom: number): string {
  const r = width / 2;
  return `M${x} ${n(top + r)}a${r} ${r} 0 0 1 ${width} 0V${n(bottom - r)}a${r} ${r} 0 0 1 ${-width} 0Z`;
}

/** A chubby fish facing right, with a hole where its eye is. */
const fish = (cx: number, cy: number, s: number) =>
  `M${n(cx + 6 * s)} ${n(cy)}C${n(cx + 5 * s)} ${n(cy - 3.4 * s)} ${n(cx + 1.6 * s)} ${n(cy - 4.6 * s)} ${n(cx - 1.4 * s)} ${n(cy - 3 * s)}L${n(cx - 5.6 * s)} ${n(cy - 4 * s)}C${n(cx - 4.4 * s)} ${n(cy - 1.4 * s)} ${n(cx - 4.4 * s)} ${n(cy + 1.4 * s)} ${n(cx - 5.6 * s)} ${n(cy + 4 * s)}L${n(cx - 1.4 * s)} ${n(cy + 3 * s)}C${n(cx + 1.6 * s)} ${n(cy + 4.6 * s)} ${n(cx + 5 * s)} ${n(cy + 3.4 * s)} ${n(cx + 6 * s)} ${n(cy)}Z` +
  `M${n(cx + 2.2 * s)} ${n(cy - 0.9 * s)}a${n(0.9 * s)} ${n(0.9 * s)} 0 1 1 ${n(1.8 * s)} 0a${n(0.9 * s)} ${n(0.9 * s)} 0 1 1 ${n(-1.8 * s)} 0Z`;

const rays = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4;
  return `M${n(12 + Math.cos(a) * 7.9)} ${n(12 + Math.sin(a) * 7.9)}L${n(12 + Math.cos(a) * 10)} ${n(12 + Math.sin(a) * 10)}`;
}).join('');

export const ICONS = {
  /** A tank seen from the corner, with a fish in it. */
  tank: [
    { d: 'M3 6.5L12 2.5L21 6.5V17.5L12 21.5L3 17.5Z', opacity: 0.3 },
    { d: fish(12.2, 12.6, 1.05) },
  ],
  /** Three daily bars, the latest the tallest. */
  stats: [
    { d: roundedBar(3, 13, 4.5, 21), opacity: DIM },
    { d: roundedBar(9.75, 8.5, 4.5, 21), opacity: DIM },
    { d: roundedBar(16.5, 3, 4.5, 21) },
  ],
  /** A fish in a tied bag of water: how you carry one home from the shop. */
  shop: [
    { d: 'M8 2.2Q12 4 16 2.2L13.6 6H10.4Z' },
    { d: 'M10.4 6H13.6C15 8 21 9.6 21 15.4C21 20 17.6 22 12 22C6.4 22 3 20 3 15.4C3 9.6 9 8 10.4 6Z', opacity: 0.3 },
    { d: fish(12.2, 15.2, 0.86) },
  ],
  settings: [
    { d: 'M3 7.5H21M3 16.5H21', strokeWidth: 2.6, opacity: DIM },
    { d: ellipse(15.5, 7.5, 3.6) },
    { d: ellipse(8.5, 16.5, 3.6) },
  ],
  sun: [{ d: ellipse(12, 12, 4.9) }, { d: rays, strokeWidth: 2.4 }],
  moon: [{ d: 'M20.6 14.6A9 9 0 0 1 9.4 3.4A9 9 0 1 0 20.6 14.6Z' }],
  /** A floor square with room for another. */
  squares: [
    { d: 'M5.5 3H11V11H3V5.5A2.5 2.5 0 0 1 5.5 3Z' },
    { d: 'M3 13H11V21H5.5A2.5 2.5 0 0 1 3 18.5Z' },
    { d: 'M13 13H21V18.5A2.5 2.5 0 0 1 18.5 21H13Z' },
    { d: 'M17 3.4V10.6M13.4 7H20.6', strokeWidth: 2.4 },
  ],
  close: [{ d: 'M6 6L18 18M18 6L6 18', strokeWidth: 3 }],
  minus: [{ d: 'M5 12H19', strokeWidth: 3.2 }],
  plus: [{ d: 'M5 12H19M12 5V19', strokeWidth: 3.2 }],
} satisfies Record<string, IconLayer[]>;

export type IconName = keyof typeof ICONS;
