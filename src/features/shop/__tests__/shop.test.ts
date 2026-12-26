import type { Fish } from '@/features/pet/model';
import { SPECIES_ORDER } from '@/features/pet/model';
import type { Cell } from '@/features/tank/plan';
import { clearSquare, evaluateSale, evaluateSpeciesPurchase, evaluateThingPurchase, speciesPrice, thingCost } from '../shop';

const animal = (id: string, speciesId = 'coral-tetra', stage: Fish['stage'] = 'fry', health: Fish['health'] = 'healthy'): Fish => ({
  id,
  speciesId,
  stage,
  bornAt: 0,
  health,
});

describe('speciesPrice', () => {
  it('is ten times what a Fry is worth', () => {
    expect(SPECIES_ORDER.map(speciesPrice)).toEqual([10, 10, 10, 10, 10, 20, 20, 20, 30, 30, 40, 50, 70, 100, 120]);
  });
});

describe('evaluateSale', () => {
  it.each([
    ['coral-tetra', 'fry', 1],
    ['coral-tetra', 'elder', 9],
    ['reef-shark', 'fry', 10],
    ['reef-shark', 'juvenile', 30],
  ] as const)('pays for a %s %s: %i', (species, stage, value) => {
    const fish = Object.freeze([animal('a', species, stage), animal('b')]);
    expect(evaluateSale(fish, 7, 'a')).toEqual({ ok: true, sold: fish[0], value, fish: [fish[1]], points: 7 + value });
  });

  it('refuses an unwell animal', () => {
    expect(evaluateSale([animal('a', 'reef-shark', 'fry', 'sick')], 0, 'a')).toEqual({ ok: false, reason: 'unwell' });
  });

  it('refuses an animal that is not there', () => {
    expect(evaluateSale([animal('a')], 0, 'b')).toEqual({ ok: false, reason: 'not-found' });
  });
});

describe('evaluateSpeciesPurchase', () => {
  it('takes exactly the price, down to nothing', () => {
    expect(evaluateSpeciesPurchase(['coral-tetra'], 100, 'reef-shark')).toEqual({
      ok: true,
      points: 0,
      unlocked: ['coral-tetra', 'reef-shark'],
    });
  });

  it('says what is missing', () => {
    expect(evaluateSpeciesPurchase(['coral-tetra'], 93, 'reef-shark')).toEqual({ ok: false, reason: 'too-dear', missing: 7 });
  });

  it('never sells a kind twice', () => {
    expect(evaluateSpeciesPurchase(['coral-tetra'], 500, 'coral-tetra')).toEqual({ ok: false, reason: 'already-yours' });
  });
});

const cells: readonly Cell[] = [[0, 0], [1, 0]];
const floor = { cells, decor: {}, spare: {} };

describe('evaluateThingPurchase', () => {
  it('buys a thing and puts it down', () => {
    expect(evaluateThingPurchase(floor, 13, 'pot', [1, 0])).toEqual({
      ok: true,
      points: 1,
      decor: { '1,0': 'pot' },
      spare: {},
    });
  });

  it('refuses a square the tank does not have', () => {
    expect(evaluateThingPurchase(floor, 50, 'pot', [2, 0])).toEqual({ ok: false, reason: 'no-square' });
  });

  it('says what is missing', () => {
    expect(evaluateThingPurchase(floor, 9, 'pot', [0, 0])).toEqual({ ok: false, reason: 'too-dear', missing: 3 });
  });

  it('uses a spare one first, and keeps what stood there', () => {
    const full = { cells, decor: { '0,0': 'coral' as const }, spare: { pot: 2 } };
    expect(evaluateThingPurchase(full, 0, 'pot', [0, 0])).toEqual({
      ok: true,
      points: 0,
      decor: { '0,0': 'pot' },
      spare: { pot: 1, coral: 1 },
    });
    expect(full).toEqual({ cells, decor: { '0,0': 'coral' }, spare: { pot: 2 } });
  });

  it('costs nothing only while there is a spare', () => {
    expect(thingCost({ star: 1 }, 'star')).toBe(0);
    expect(thingCost({}, 'star')).toBe(3);
  });
});

describe('clearSquare', () => {
  it('gives back the thing that stood there', () => {
    const decor = { '0,0': 'star' as const, '1,0': 'weed' as const };
    expect(clearSquare({ decor, spare: { star: 1 } }, [0, 0])).toEqual({ decor: { '1,0': 'weed' }, spare: { star: 2 } });
  });

  it('changes nothing for an empty square', () => {
    const before = { decor: { '1,0': 'weed' as const }, spare: {} };
    expect(clearSquare(before, [0, 0])).toEqual(before);
  });
});
