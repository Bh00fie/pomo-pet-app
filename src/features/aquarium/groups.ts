/** The animals as the Animals list shows them: one entry for each kind and size. */
import { SPECIES_ORDER, stageIndex, type Fish, type SpeciesId, type Stage } from '@/features/pet/model';

export interface AnimalGroup {
  /** `${speciesId}|${stage}` */
  key: string;
  speciesId: SpeciesId;
  stage: Stage;
  ids: string[];
  unwell: number;
}

export const groupKey = (fish: Pick<Fish, 'speciesId' | 'stage'>): string => `${fish.speciesId}|${fish.stage}`;

/** A kind that left the catalog goes last, not first. */
function place(id: SpeciesId): number {
  const at = SPECIES_ORDER.indexOf(id);
  return at < 0 ? SPECIES_ORDER.length : at;
}

/** In shop order, small ones first. */
export function groupAnimals(fish: readonly Fish[]): AnimalGroup[] {
  const groups = new Map<string, AnimalGroup>();
  for (const f of fish) {
    const key = groupKey(f);
    let group = groups.get(key);
    if (!group) groups.set(key, (group = { key, speciesId: f.speciesId, stage: f.stage, ids: [], unwell: 0 }));
    group.ids.push(f.id);
    if (f.health === 'sick') group.unwell += 1;
  }
  return [...groups.values()].sort((a, b) => place(a.speciesId) - place(b.speciesId) || stageIndex(a.stage) - stageIndex(b.stage));
}
