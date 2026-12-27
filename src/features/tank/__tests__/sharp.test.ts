import { gear, pace, SHARP, SLOW } from '../web/sharp';

/** Turns the tank for `pictures` pictures. `cost` is the work for one picture in milliseconds, from the share of all dots. */
function turn(cost: (dots: number, i: number) => number, { pictures = 500, hz = 60, most = 3 } = {}) {
  const g = gear(most);
  const steps: number[] = [];
  for (let i = 0; i < pictures; i += 1) {
    const work = cost(SHARP[g.step]! ** 2, i);
    pace(g, Math.max(1, Math.ceil((work * hz) / 1000)) * (1000 / hz), SLOW);
    steps.push(g.step);
  }
  return { end: g.step, lowest: Math.max(...steps) };
}

describe('sharpness of the tank', () => {
  it('never changes on a phone that keeps up, not even with a hitch now and then', () => {
    expect(turn(() => 8).lowest).toBe(0);
    expect(turn(() => 6, { hz: 120 }).lowest).toBe(0);
    expect(turn((_, i) => (i % 10 ? 8 : 70)).lowest).toBe(0);
  });

  it('gets less sharp when that makes it faster', () => {
    expect(turn((dots) => 3 + 22 * dots).end).toBeGreaterThan(0);
    // 40 ms at full sharpness. The first two steps still miss every second picture, the third does not.
    expect(turn((dots) => 5 + 35 * dots).end).toBe(3);
  });

  it('goes back to full sharpness when that was not the reason', () => {
    expect(turn(() => 10, { hz: 30 }).end).toBe(0);
    expect(turn(() => 110).end).toBe(0);
  });

  it('recovers when the phone was only busy for a moment', () => {
    const { end, lowest } = turn((_, i) => (i < 7 ? 80 : 6));

    expect(lowest).toBeGreaterThan(0);
    expect(end).toBe(0);
  });

  it('stops at the lowest step it may use', () => {
    expect(turn((dots) => 60 * dots, { most: 1 }).lowest).toBe(1);
  });
});
