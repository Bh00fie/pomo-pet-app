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
