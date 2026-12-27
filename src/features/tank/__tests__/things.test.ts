import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { cellKey, getThing, THING_GROUPS, THINGS, withSpare } from '../things';

describe('THINGS', () => {
  it('lists the reef and then the things that sank, with their prices', () => {
    expect(THING_GROUPS.map((g) => [g.title, ...g.things.map((t) => `${t.id}: ${t.name}, ${t.price}`)])).toEqual([
      ['From the reef', 'coral: Staghorn coral, 5', 'amber: Brain coral, 5', 'tall: Kelp, 4', 'weed: Broad leaf, 3', 'star: Starfish, 3', 'pot: Sunken jar, 12'],
      ['Things that sank', 'cup: Teacup coral, 7', 'horn: Gramophone, 9', 'bottle: Kelp in a bottle, 6', 'boot: Plant in a boot, 5', 'record: Star on a record, 5', 'teapot: Teapot, 15'],
    ]);
    expect(THINGS).toHaveLength(12);
    expect(getThing('pot').name).toBe('Sunken jar');
  });

  it('has a shape in the 3D tank for each of them', () => {
    const shapes = readFileSync(resolve(__dirname, '../web/things.js'), 'utf8').match(/const MAKE = \{([\s\S]*?)\n\};/)![1]!;
    expect([...shapes.matchAll(/^ {2}(\w+)[:(]/gm)].map((m) => m[1]).sort()).toEqual(THINGS.map((t) => t.id).sort());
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
