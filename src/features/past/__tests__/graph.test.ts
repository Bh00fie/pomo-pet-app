import { shortTime, smoothLine, ticksFor, type Point } from '../graph';

describe('the lines of the graph', () => {
  it.each([
    [0, [15, 30]],
    [25, [15, 30]],
    [31, [15, 30, 45]],
    [50, [30, 60]],
    [75, [30, 60, 90]],
    [125, [60, 120, 180]],
    [240, [120, 240]],
    [481, [240, 480, 720]],
    [1440, [480, 960, 1440]],
  ])('for a longest day of %i minutes are %j', (most, ticks) => {
    expect(ticksFor(most)).toEqual(ticks);
  });

  it('always reach the longest day', () => {
    for (let m = 0; m <= 1440; m++) expect(Math.max(...ticksFor(m))).toBeGreaterThanOrEqual(m);
  });
});

it.each([[0, '0 min'], [25, '25 min'], [60, '1 h'], [90, '1 h 30'], [125, '2 h 5'], [480, '8 h']])('writes %i minutes as %s', (minutes, text) => {
  expect(shortTime(minutes)).toBe(text);
});

/** Every y the curve passes, worked out from the path itself. */
function heights(path: string): number[] {
  const all = path.match(/-?[\d.]+/g)!.map(Number);
  const out: number[] = [];
  for (let at = 0; at + 7 < all.length; at += 6) {
    const [, a, , b, , c, , d] = all.slice(at, at + 8);
    for (let t = 0; t <= 1; t += 0.05) out.push((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d);
  }
  return out;
}

describe('the smooth line', () => {
  const days = (...ys: number[]): Point[] => ys.map((y, i) => ({ x: i * 10, y }));

  it('starts and ends on the first and the last day', () => {
    const d = smoothLine(days(0, 25, 50));
    expect(d.startsWith('M0 0C')).toBe(true);
    expect(d.endsWith(' 20 50')).toBe(true);
  });

  it('never goes under zero or over the highest day', () => {
    const at = heights(smoothLine(days(0, 0, 125, 0, 25, 100, 100, 0)));
    expect(Math.min(...at)).toBeGreaterThanOrEqual(-0.01);
    expect(Math.max(...at)).toBeLessThanOrEqual(125.01);
  });

  it('stays flat between equal days', () => {
    for (const y of heights(smoothLine(days(50, 50, 50)))) expect(y).toBeCloseTo(50);
  });

  it('copes with one day, and with none', () => {
    expect(smoothLine(days(25))).toBe('M0 25');
    expect(smoothLine([])).toBe('');
  });
});
