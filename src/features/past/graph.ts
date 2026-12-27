/** The numbers behind the line graph. Pure, so the shape of the line can be tested. */

export interface Point {
  x: number;
  y: number;
}

/** Minutes between two lines of the graph, from small to large. */
const STEPS = [15, 30, 60, 120, 240, 480];

/** The lines to draw for a month whose longest day had `most` minutes: two or three, as low as fits. */
export function ticksFor(most: number): number[] {
  let best = [1440, 2 * 1440];
  for (const count of [2, 3]) {
    const step = STEPS.find((s) => s * count >= most);
    if (step && step * count < best[best.length - 1]) best = Array.from({ length: count }, (_, i) => step * (i + 1));
  }
  return best;
}

/** 25 is "25 min", 60 is "1 h", 90 is "1 h 30". */
export function shortTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m}` : `${h} h`;
}

const n = (v: number) => Number(v.toFixed(2));

/**
 * A smooth line through every point that never swings past one. An ordinary smooth curve dips under
 * zero next to a high day, and this one stays flat where the days are equal (Fritsch and Carlson).
 */
export function smoothLine(points: readonly Point[]): string {
  if (points.length === 0) return '';
  const slope = points.slice(1).map((p, i) => (p.y - points[i].y) / (p.x - points[i].x));
  const lean = points.map((_, i) => {
    const before = slope[i - 1];
    const after = slope[i];
    if (before === undefined) return after ?? 0;
    if (after === undefined) return before;
    if (before * after <= 0) return 0;
    return (2 * before * after) / (before + after);
  });
  let d = `M${n(points[0].x)} ${n(points[0].y)}`;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const third = (b.x - a.x) / 3;
    d += `C${n(a.x + third)} ${n(a.y + lean[i - 1] * third)} ${n(b.x - third)} ${n(b.y - lean[i] * third)} ${n(b.x)} ${n(b.y)}`;
  }
  return d;
}
