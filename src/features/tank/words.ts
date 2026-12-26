/**
 * What the screens say about the tank. Kept away from the components so the rules for who is unwell
 * and what the next square costs can be tested without drawing anything.
 */
import { MAX_ANIMALS_SHOWN } from '@/config';
import { getSpecies, type Fish, type SpeciesId } from '@/features/pet/model';
import { fullName, withArticle } from '@/features/pet/names';
import { classifySessionLength } from '@/features/pet/reward';
import type { SquareProblem } from './plan';
import type { TankAnimal } from './protocol';

/** What the session about to start will hatch. A long one draws its species when it ends, so this
 *  never names it. */
export function hatchPreview(workMinutes: number, speciesId: SpeciesId): string {
  return classifySessionLength(workMinutes) === 'long'
    ? 'Hatches a Juvenile, any kind you own'
    : `Hatches ${withArticle(`${getSpecies(speciesId).name} Fry`)}`;
}

/** Who is unwell, and how to fix it. */
export function unwellMessage(fish: readonly Fish[]): string {
  const sick = fish.filter((f) => f.health === 'sick');
  if (sick.length === 0) return 'No egg this time.';
  const who = sick.length === 1 ? `Your ${getSpecies(sick[0]!.speciesId).name} is unwell.` : `${sick.length} of your animals are unwell.`;
  return `${who} Finish a session and ${sick.length === 1 ? 'it' : 'one of them'} gets better.`;
}

export function squareMessage(spare: number, toNext: number | null): string {
  if (spare > 0) return `You have ${spare} ${spare === 1 ? 'square' : 'squares'} to add. Tap a dashed one. Tap your tank to take one back.`;
  if (toNext === null) return 'Your tank is as big as it gets. Tap a square to take it back and put it somewhere else.';
  return `Worth ${toNext} more and you get another square. Tap one to take it back and put it somewhere else.`;
}

export function squareProblem(reason: SquareProblem): string {
  switch (reason) {
    case 'none-left':
      return 'No squares left. Take one back first, or finish more sessions.';
    case 'would-split':
      return 'Taking that one out would split the tank in two.';
    case 'too-small':
      return 'A tank needs at least two squares.';
    default:
      return 'A new square has to touch the tank along one side.';
  }
}

/** The animals the tank draws. A very full tank shows the unwell ones and the newest, because those
 *  are the ones you would look for. */
export function animalsToShow(fish: readonly Fish[]): TankAnimal[] {
  const shown =
    fish.length <= MAX_ANIMALS_SHOWN
      ? fish
      : [...fish]
          .sort((a, b) => Number(b.health === 'sick') - Number(a.health === 'sick') || b.bornAt - a.bornAt)
          .slice(0, MAX_ANIMALS_SHOWN)
          .sort((a, b) => a.bornAt - b.bornAt);
  return shown.map((f) => ({ id: f.id, kind: f.speciesId, age: f.stage, name: fullName(f), sick: f.health === 'sick' }));
}
