// Straight from the pure files, not the `@/features/pet` barrel, which also exports React hooks.
import { buildFishGeometry, type FinShape, type Point } from '@/features/pet/geometry';
import type { StageVisualParams } from '@/features/pet/model';

/**
 * The five tabs, in bar order, and the shape of each one's icon.
 *
 * Icons are data (SVG path strings on a 24x24 grid), not components, so this file has no React or
 * Skia in it and can be checked without a phone. `TabIcon.tsx` draws them. They are flat, filled
 * shapes in two strengths of one colour, because that is how the fish are drawn: a solid body with
 * a dimmer tail. The tab bar supplies the colour (coral when selected, muted when not).
 */
export type TabName = 'index' | 'aquarium' | 'stats' | 'shop' | 'settings';

export interface IconLayer {
  /** SVG path data, on a 24x24 grid. */
  d: string;
  /** Strength of the tint, 0..1. Omitted means full. */
  opacity?: number;
  /** Set for a stroked line with round ends; omitted means a filled shape. */
  strokeWidth?: number;
  /** Drawn in the tab bar's own background, so it reads as a hole (a fish's eye). */
  cutout?: boolean;
}

export interface TabDefinition {
  /** Route file name in `app/(tabs)`. */
  name: TabName;
  title: string;
  icon: IconLayer[];
}

export const ICON_GRID = 24;
const DIM = 0.5;

const n = (value: number) => Number(value.toFixed(2));

function ellipse(cx: number, cy: number, rx: number, ry: number): string {
  return `M${n(cx - rx)} ${n(cy)}a${n(rx)} ${n(ry)} 0 1 0 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-rx * 2)} 0Z`;
}

function roundedBar(x: number, top: number, width: number, bottom: number): string {
  const r = width / 2;
  return `M${x} ${n(top + r)}a${r} ${r} 0 0 1 ${width} 0V${n(bottom - r)}a${r} ${r} 0 0 1 ${-width} 0Z`;
}

/** An arc of a circle that starts at twelve o'clock and runs clockwise, like the timer ring. */
function arcFromTop(cx: number, cy: number, r: number, fraction: number): string {
  const angle = fraction * Math.PI * 2;
  const endX = cx + r * Math.sin(angle);
  const endY = cy - r * Math.cos(angle);
  return `M${cx} ${n(cy - r)}A${r} ${r} 0 ${fraction > 0.5 ? 1 : 0} 1 ${n(endX)} ${n(endY)}`;
}

/**
 * A fish from the same builder as every fish in the tank, so the icon cannot drift away from what
 * the app draws. `params` is a species record that is only used here: stubbier than any real
 * species, because a real one is about 2.5 times as wide as it is tall and would shrink to a sliver
 * at tab-bar size.
 */
function fish(params: StageVisualParams, cx: number, cy: number, scale: number): IconLayer[] {
  const g = buildFishGeometry(params);
  const at = (p: Point, hinge: Point) => `${n(cx + (hinge.x + p.x) * scale)} ${n(cy + (hinge.y + p.y) * scale)}`;
  const fin = (shape: FinShape, hinge: Point) =>
    `M${at({ x: 0, y: 0 }, hinge)}${shape.segments.map((s) => `Q${at(s.cp, hinge)} ${at(s.end, hinge)}`).join('')}Z`;

  return [
    { d: fin(g.tail, g.tailHinge) + fin(g.dorsal, g.dorsalHinge), opacity: DIM },
    { d: ellipse(cx, cy, g.bodyRadiusX * scale, g.bodyRadiusY * scale) },
    {
      d: ellipse(cx + g.eyeCenter.x * scale, cy + g.eyeCenter.y * scale, g.eyeRadius * scale, g.eyeRadius * scale),
      cutout: true,
    },
  ];
}

const ICON_FISH: StageVisualParams = {
  bodyLength: 40,
  bodyHeight: 32,
  tailSpan: 0.92,
  dorsalFinScale: 1.35,
  pectoralFinScale: 1,
};

export const TABS: readonly TabDefinition[] = [
  {
    // The timer ring from the Focus screen, partway through a session.
    name: 'index',
    title: 'Focus',
    icon: [
      { d: ellipse(12, 12, 8.75, 8.75), strokeWidth: 3.5, opacity: 0.35 },
      { d: arcFromTop(12, 12, 8.75, 0.64), strokeWidth: 3.5 },
    ],
  },
  { name: 'aquarium', title: 'Aquarium', icon: fish(ICON_FISH, 15, 13, 0.39) },
  {
    // The Stats screen's daily bars, with the latest day the tallest.
    name: 'stats',
    title: 'Stats',
    icon: [
      { d: roundedBar(3, 13, 4.5, 21), opacity: DIM },
      { d: roundedBar(9.75, 8.5, 4.5, 21), opacity: DIM },
      { d: roundedBar(16.5, 3, 4.5, 21) },
    ],
  },
  {
    // A fish in a tied bag of water: how you carry one home from the shop.
    name: 'shop',
    title: 'Shop',
    icon: [
      { d: 'M8 2.2Q12 4 16 2.2L13.6 6H10.4Z' },
      { d: 'M10.4 6H13.6C15 8 21 9.6 21 15.4C21 20 17.6 22 12 22C6.4 22 3 20 3 15.4C3 9.6 9 8 10.4 6Z', opacity: 0.35 },
      ...fish(ICON_FISH, 13.2, 15.4, 0.25),
    ],
  },
  {
    name: 'settings',
    title: 'Settings',
    icon: [
      { d: 'M3 7.5H21M3 16.5H21', strokeWidth: 2.6, opacity: DIM },
      { d: ellipse(15.5, 7.5, 3.6, 3.6) },
      { d: ellipse(8.5, 16.5, 3.6, 3.6) },
    ],
  },
];
