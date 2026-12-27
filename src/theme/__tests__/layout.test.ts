import { layoutFor } from '../layout';

describe('the layout', () => {
  it.each([
    [390, 844, false], // a phone
    [844, 390, true], // on its side
    [820, 1180, false], // an iPad
    [1180, 820, true],
    [584, 546, true], // the small window the user showed
    [960, 940, true], // half of a computer screen
    [540, 540, false], // too narrow for two parts
  ])('%i by %i: wide is %s', (width, height, wide) => {
    expect(layoutFor(width, height).wide).toBe(wide);
  });

  it('gives a phone the whole width', () => {
    expect(layoutFor(390, 844)).toMatchObject({ left: 0, column: 390 });
    expect(layoutFor(390, 844).clock).toBeCloseTo(98.28);
  });

  it.each([[560, 500], [584, 546], [1024, 768], [1440, 900], [2560, 1300]])('keeps the clock inside the column at %i by %i', (width, height) => {
    const { column, clock, left } = layoutFor(width, height);
    expect(clock * (4 * 0.585 + 0.3)).toBeLessThanOrEqual(column);
    expect(left + column).toBeLessThan(width * 0.55);
  });
});
