import { getSpecies, type Fish, type Stage } from './model';

/** Stage names as a user reads them. */
export const STAGE_LABELS: Record<Stage, string> = { fry: 'Fry', juvenile: 'Juvenile', elder: 'Elder' };

/** "Golden Koi Juvenile" */
export function fullName(fish: Pick<Fish, 'speciesId' | 'stage'>): string {
  return `${getSpecies(fish.speciesId).name} ${STAGE_LABELS[fish.stage]}`;
}

/** "a Golden Koi Juvenile", "an Ocean Whale Fry" */
export function withArticle(name: string): string {
  return `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`;
}

/** "An Indigo Betta Fry hatched." Reads the species off the animal itself, not off the active
 *  species setting, because a long session draws its species at random and the two disagree. */
export function hatchHeadline(fish: Fish): string {
  const name = withArticle(fullName(fish));
  return `${name[0]!.toUpperCase()}${name.slice(1)} hatched.`;
}
