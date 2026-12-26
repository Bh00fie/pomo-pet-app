/**
 * Picking animals to merge. Tapping one picks the others for you: chasing three small moving fish
 * with a finger is no fun, and which three of the same kind you pick makes no difference.
 */
import { GROWTH } from '@/config';
import { isMaxStage, type Fish } from './model';

export interface Pick {
  /** The one that was tapped. */
  fish: Fish;
  /** It and others like it, never more than a merge needs. */
  ids: string[];
  /** True when there are enough of them to merge. */
  ready: boolean;
  /** True when it is already an Elder, so there is nothing left to merge into. */
  grown: boolean;
}

/** Healthy ones first, so an unwell one is only used when it has to be. */
export function pickAlike(fish: readonly Fish[], id: string): Pick | null {
  const tapped = fish.find((f) => f.id === id);
  if (!tapped) return null;
  if (isMaxStage(tapped.stage)) return { fish: tapped, ids: [id], ready: false, grown: true };

  const others = fish
    .filter((f) => f.id !== id && f.speciesId === tapped.speciesId && f.stage === tapped.stage)
    .sort((a, b) => Number(a.health === 'sick') - Number(b.health === 'sick'));
  const ids = [id, ...others.slice(0, GROWTH.fishPerMerge - 1).map((f) => f.id)];
  return { fish: tapped, ids, ready: ids.length === GROWTH.fishPerMerge, grown: false };
}
