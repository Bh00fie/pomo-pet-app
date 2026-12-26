/**
 * What an animal is worth. A small fish is 1 and a shark is 10 (the user's own rule), and three of
 * one size make one of the next, so an animal is worth three times as much each time it merges.
 * That means merging never changes the total, only finishing sessions does.
 *
 * The total decides how big the tank can be (`src/features/tank/plan.ts`).
 */
import { GROWTH } from '@/config';
import { getSpecies, stageIndex, type Fish } from './model';

export function fishValue(fish: Pick<Fish, 'speciesId' | 'stage'>): number {
  return getSpecies(fish.speciesId).value * GROWTH.fishPerMerge ** stageIndex(fish.stage);
}

export function totalValue(fish: readonly Fish[]): number {
  return fish.reduce((sum, f) => sum + fishValue(f), 0);
}
