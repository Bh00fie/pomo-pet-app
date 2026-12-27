/**
 * What the tank screen says. Kept away from the component so the rules for who is unwell, what you
 * can merge and what the next square costs can be tested without drawing anything.
 */
import { GROWTH, MAX_ANIMALS_SHOWN } from '@/config';
import { getSpecies, nextStage, type Fish, type SpeciesId } from '@/features/pet/model';
import { fullName, STAGE_LABELS, withArticle } from '@/features/pet/names';
import { classifySessionLength } from '@/features/pet/reward';
import type { Pick } from '@/features/pet/trio';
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
  if (sick.length === 0) return 'Nothing hatched this time.';
  const who = sick.length === 1 ? `Your ${getSpecies(sick[0]!.speciesId).name} is unwell.` : `${sick.length} of your animals are unwell.`;
  return `${who} Finish a session and ${sick.length === 1 ? 'it' : 'one of them'} gets better.`;
}

/** The two lines shown after tapping an animal. */
export function pickMessage(pick: Pick): { title: string; body: string } {
  const title = fullName(pick.fish);
  if (pick.grown) return { title, body: 'Full grown.' };
  const next = STAGE_LABELS[nextStage(pick.fish.stage)!];
  if (pick.ready) return { title, body: `You have ${GROWTH.fishPerMerge}. Merge them into one ${next}.` };
  const more = GROWTH.fishPerMerge - pick.ids.length;
  return { title, body: `${more} more like this and they can merge into one ${next}.` };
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
