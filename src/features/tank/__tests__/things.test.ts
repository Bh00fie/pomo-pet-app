import { cellKey, getThing, THINGS, withSpare } from '../things';

describe('THINGS', () => {
  it('lists six things in shop order with their prices', () => {
    expect(THINGS.map((t) => [t.id, t.name, t.price])).toEqual([
      ['coral', 'Red coral', 5],
      ['amber', 'Amber coral', 5],
      ['tall', 'Tall plant', 4],
      ['weed', 'Short plant', 3],
      ['star', 'Starfish', 3],
      ['pot', 'Clay cave', 12],
    ]);
    expect(getThing('pot').name).toBe('Clay cave');
  });
});

describe('cellKey', () => {
  it('tells apart squares on either side of zero', () => {
    expect(cellKey([-2, 5])).toBe('-2,5');
    expect(cellKey([1, 0])).not.toBe(cellKey([0, 1]));
  });
});

describe('withSpare', () => {
  it('counts up and down without changing what it was given', () => {
    const spare = Object.freeze({ pot: 1 });
    expect(withSpare(spare, 'pot', 1)).toEqual({ pot: 2 });
    expect(withSpare(spare, 'star', 1)).toEqual({ pot: 1, star: 1 });
    expect(spare).toEqual({ pot: 1 });
  });

  it('drops a thing when the last one is used', () => {
    expect(withSpare({ pot: 1, star: 2 }, 'pot', -1)).toStrictEqual({ star: 2 });
  });
});
