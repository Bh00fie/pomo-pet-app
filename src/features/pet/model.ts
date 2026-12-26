/**
 * The pet/zoo domain model (docs/PLAN.md M2). Pure TypeScript — no React/RN imports — so
 * every rule here (what a fresh fish looks like, which stage it hatches at) is unit-testable
 * without a renderer, same discipline as `src/features/timer/machine.ts`.
 *
 * `Fish` is the type persisted in `src/store` (`PersistedState.fish`); `store/types.ts`
 * re-exports it from here rather than defining a second copy. As of the post-M6a reward
 * rearchitecture (see CLAUDE.md), `Fish` no longer carries an `xp` field: a completed session
 * hatches a fish directly onto a stage (`src/features/pet/reward.ts`) instead of growing one
 * toward a stage cap, so there is nothing left for XP to represent. Only a merge
 * (`src/features/pet/merge.ts`) advances a fish's stage from here on.
 */
import { STAGES, type StageId } from '@/config';

export type SpeciesId = string;
export type FishHealth = 'healthy' | 'sick';
export type Stage = StageId;

export interface Fish {
  id: string;
  speciesId: SpeciesId;
  stage: StageId;
  bornAt: number;
  health: FishHealth;
}

/**
 * One kind of animal. What it looks like and how it moves lives with the 3D tank
 * (`src/features/tank/web/creatures.js` and `friends.js`), under the same id. How big it is lives in
 * `sizes.ts`. This record is what the rest of the app needs to know.
 */
export interface Species {
  id: SpeciesId;
  name: string;
  /** One short line about it, shown in the shop. */
  note: string;
  /** What a Fry of it is worth (see `value.ts`). A small fish is 1 and a shark is 10. */
  value: number;
}

/** The starter species — always unlocked, never sold (docs/PLAN.md M2, M6a). */
export const STARTER_SPECIES_ID: SpeciesId = 'coral-tetra';
export const GOLDEN_KOI_SPECIES_ID: SpeciesId = 'golden-koi';
export const INDIGO_BETTA_SPECIES_ID: SpeciesId = 'indigo-betta';
export const SHARK_SPECIES_ID: SpeciesId = 'reef-shark';
export const CLOWNFISH_SPECIES_ID: SpeciesId = 'clownfish';

/** The whole catalog, smallest first. The shop lists them in this order. */
const CATALOG: readonly Species[] = [
  { id: 'coral-tetra', name: 'Coral Tetra', note: 'Its stripe gets longer', value: 1 },
  { id: 'indigo-betta', name: 'Indigo Betta', note: 'Its tail becomes a huge fan', value: 1 },
  { id: 'clownfish', name: 'Clownfish', note: 'Gets one, two, then three bands', value: 1 },
  { id: 'seahorse', name: 'Lilac Seahorse', note: 'Swims standing up', value: 1 },
  { id: 'crab', name: 'Ruby Crab', note: 'Walks sideways on the sand', value: 1 },
  { id: 'axolotl', name: 'Blush Axolotl', note: 'Its frilly gills get longer', value: 2 },
  { id: 'puffer', name: 'Lemon Puffer', note: 'Puffs itself up now and then', value: 2 },
  { id: 'angler', name: 'Midnight Angler', note: 'Carries its own light', value: 2 },
  { id: 'jellyfish', name: 'Rose Jellyfish', note: 'Glows in the dark', value: 3 },
  { id: 'golden-koi', name: 'Golden Koi', note: 'Grows patches and whiskers', value: 3 },
  { id: 'octopus', name: 'Amber Octopus', note: 'Curls its eight arms', value: 4 },
  { id: 'turtle', name: 'Jade Turtle', note: 'Grows a plant on its shell', value: 5 },
  { id: 'stingray', name: 'Sky Stingray', note: 'Glides low over the sand', value: 7 },
  { id: 'reef-shark', name: 'Reef Shark', note: 'Its fin sticks out of the water', value: 10 },
  { id: 'whale', name: 'Ocean Whale', note: 'Comes up and blows water', value: 12 },
];

/** Display order for the shop and anywhere else the whole catalog is listed. */
export const SPECIES_ORDER: readonly SpeciesId[] = CATALOG.map((s) => s.id);

export const SPECIES: Readonly<Record<SpeciesId, Species>> = Object.fromEntries(CATALOG.map((s) => [s.id, s]));

/** Falls back to the starter species for an unknown id, rather than throwing — persisted fish
 *  data can outlive a species being removed from the catalog. */
export function getSpecies(id: SpeciesId): Species {
  return SPECIES[id] ?? CATALOG[0]!;
}

/** A freshly hatched fish at a specific stage, healthy, born now. Every hatch in the app — a
 *  completed session or a debug-panel action — goes through this or `createFish` below, or
 *  `merge.ts`'s own next-stage construction; never a second inline `{ id, speciesId, stage, ... }`
 *  literal (see `reward.ts`'s `hatchFish`, the one hatch primitive). */
export function createFishAtStage(speciesId: SpeciesId, stage: StageId, bornAt: number, id: string): Fish {
  return { id, speciesId, stage, bornAt, health: 'healthy' };
}

/** A freshly hatched Fry. Kept as a convenience wrapper over `createFishAtStage` for callers that
 *  specifically want the entry stage — since the post-M6a reward rearchitecture, *which* stage a
 *  session hatches is itself a decision (`reward.ts`'s short/long rule), so not every hatch wants
 *  a Fry. */
export function createFish(speciesId: SpeciesId, bornAt: number, id: string): Fish {
  return createFishAtStage(speciesId, STAGES[0], bornAt, id);
}

export function stageIndex(stage: StageId): number {
  return STAGES.indexOf(stage);
}

export function isMaxStage(stage: StageId): boolean {
  return stageIndex(stage) === STAGES.length - 1;
}

/** The next stage up, or `null` if already at the top — crossing it is a merge (M3), the only way
 *  left in the app for a fish to advance. */
export function nextStage(stage: StageId): StageId | null {
  const next = STAGES[stageIndex(stage) + 1];
  return next ?? null;
}
