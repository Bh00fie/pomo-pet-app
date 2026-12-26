import { roomFor } from '../room';

const PHONES = {
  'iPhone SE': { width: 375, height: 667, top: 20, bar: 92 },
  'iPhone 16': { width: 393, height: 852, top: 59, bar: 98 },
  'iPhone 16 Pro Max': { width: 440, height: 956, top: 62, bar: 98 },
  'iPad': { width: 820, height: 1180, top: 24, bar: 92 },
};

describe.each(Object.entries(PHONES))('the room for the tank on an %s', (_name, phone) => {
  it('lies between the clock and the buttons', () => {
    const { top, bottom } = roomFor('timer', phone);
    expect(top * phone.height).toBeGreaterThan(phone.top + 48 + phone.width * 0.18);
    expect(bottom * phone.height).toBeLessThanOrEqual(phone.height - phone.bar - 68); // a button is 56 high, with 12 under it
    expect((bottom - top) * phone.height).toBeGreaterThan(200);
  });

  it('starts under the words over the egg', () => {
    // 32 of space, a 48 high title, 4 between, and a 25 high line.
    expect(roomFor('egg', phone).top * phone.height).toBeGreaterThan(phone.top + 109);
  });

  it('ends above the panel of My aquarium', () => {
    const { top, bottom } = roomFor('aquarium', phone);
    expect(bottom).toBeLessThan(0.47);
    expect((bottom - top) * phone.height).toBeGreaterThan(200);
  });
});
