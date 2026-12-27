import { layoutFor } from '@/theme';
import { roomFor } from '../room';

const PHONES = {
  'iPhone SE': { width: 375, height: 667, top: 20, bar: 102 },
  'iPhone 16': { width: 393, height: 852, top: 59, bar: 108 },
  'iPhone 16 Pro Max': { width: 440, height: 956, top: 62, bar: 108 },
  'iPad': { width: 820, height: 1180, top: 24, bar: 102 },
};
const COMPUTERS = {
  'small window': { width: 584, height: 546, top: 0, bar: 102 },
  'laptop': { width: 1440, height: 900, top: 0, bar: 102 },
  'big screen': { width: 1920, height: 960, top: 0, bar: 102 },
};

describe.each(Object.entries(PHONES))('the room for the tank on an %s', (_name, phone) => {
  const layout = layoutFor(phone.width, phone.height);

  it('lies between the clock and the buttons', () => {
    expect(layout.wide).toBe(false);
    const { top, bottom } = roomFor('timer', layout, phone);
    expect(top * phone.height).toBeGreaterThan(phone.top + 48 + phone.width * 0.18);
    expect(bottom * phone.height).toBeLessThanOrEqual(phone.height - phone.bar - 68); // a button is 56 high, with 12 under it
    expect((bottom - top) * phone.height).toBeGreaterThan(200);
  });

  it('starts under the words over the egg', () => {
    // 32 of space, a 48 high title, 4 between, and a 25 high line.
    expect(roomFor('egg', layout, phone).top * phone.height).toBeGreaterThan(phone.top + 109);
  });

  it('ends above the panel of My aquarium, which takes 40%, or a little more on a short phone', () => {
    const { top, bottom } = roomFor('aquarium', layout, phone);
    expect(bottom).toBeCloseTo(phone.height > 780 ? 0.59 : 0.522, 2);
    expect((bottom - top) * phone.height).toBeGreaterThan(250);
  });
});

describe.each(Object.entries(COMPUTERS))('the room for the tank in a %s', (_name, screen) => {
  const layout = layoutFor(screen.width, screen.height);

  it('is everything next to the column, more than half in a real window', () => {
    expect(layout.wide).toBe(true);
    const { left, right } = roomFor('timer', layout, screen);
    expect(left! * screen.width).toBe(layout.left + layout.column);
    expect(right).toBe(1);
    expect(1 - left!).toBeGreaterThan(0.48);
    expect(1 - left!).toBeLessThan(0.7);
  });

  it('is the same on every tab, so the tank stays where it is', () => {
    expect(roomFor('aquarium', layout, screen)).toEqual(roomFor('timer', layout, screen));
  });

  it('ends at the bar, and an egg may use the space where the bar was', () => {
    expect(roomFor('timer', layout, screen).bottom * screen.height).toBeCloseTo(screen.height - 102);
    expect(roomFor('egg', layout, screen).bottom).toBeGreaterThan(0.95);
  });
});
