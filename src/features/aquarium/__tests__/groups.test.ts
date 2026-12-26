import type { Fish, Stage } from '@/features/pet/model';
import { groupAnimals } from '../groups';

const animal = (id: string, speciesId: string, stage: Stage = 'fry', health: Fish['health'] = 'healthy'): Fish => ({ id, speciesId, stage, bornAt: 1, health });

it('groups by kind and size, in shop order and then small first', () => {
  const groups = groupAnimals([
    animal('a', 'whale'),
    animal('b', 'clownfish', 'elder'),
    animal('c', 'clownfish', 'fry', 'sick'),
    animal('d', 'coral-tetra', 'juvenile'),
    animal('e', 'clownfish'),
    animal('f', 'gone-from-the-catalog'),
  ]);
  expect(groups.map((g) => [g.key, g.ids, g.unwell])).toEqual([
    ['coral-tetra|juvenile', ['d'], 0],
    ['clownfish|fry', ['c', 'e'], 1],
    ['clownfish|elder', ['b'], 0],
    ['whale|fry', ['a'], 0],
    ['gone-from-the-catalog|fry', ['f'], 0],
  ]);
});
