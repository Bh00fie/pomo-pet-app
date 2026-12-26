import { SHOP, STAGES } from '@/config';
import {
  createFish,
  createFishAtStage,
  getSpecies,
  GOLDEN_KOI_SPECIES_ID,
  INDIGO_BETTA_SPECIES_ID,
  SHARK_SPECIES_ID,
  CLOWNFISH_SPECIES_ID,
  isMaxStage,
  nextStage,
  SPECIES,
  SPECIES_ORDER,
  stageIndex,
  STARTER_SPECIES_ID,
  type Fish,
} from '../model';

describe('createFish', () => {
  it('hatches at the first stage, healthy', () => {
    const fish = createFish(STARTER_SPECIES_ID, 1000, 'fish-1');
    expect(fish).toEqual<Fish>({
      id: 'fish-1',
      speciesId: STARTER_SPECIES_ID,
      stage: STAGES[0],
      bornAt: 1000,
      health: 'healthy',
    });
  });
});

describe('createFishAtStage', () => {
  it('hatches at the given stage, healthy — the primitive every hatch path goes through', () => {
    const fish = createFishAtStage(STARTER_SPECIES_ID, 'juvenile', 1000, 'fish-1');
    expect(fish).toEqual<Fish>({
      id: 'fish-1',
      speciesId: STARTER_SPECIES_ID,
      stage: 'juvenile',
      bornAt: 1000,
      health: 'healthy',
    });
  });

  it('createFish is exactly createFishAtStage pinned to the first stage', () => {
    expect(createFish(STARTER_SPECIES_ID, 5, 'x')).toEqual(
      createFishAtStage(STARTER_SPECIES_ID, STAGES[0], 5, 'x'),
    );
  });
});

describe('getSpecies', () => {
  it('resolves the starter species', () => {
    expect(getSpecies(STARTER_SPECIES_ID)).toBe(SPECIES[STARTER_SPECIES_ID]);
  });

  it('falls back to the starter species for an unknown id rather than throwing', () => {
    expect(getSpecies('does-not-exist')).toBe(SPECIES[STARTER_SPECIES_ID]);
  });
});

describe('SPECIES catalog', () => {
  it('has fifteen species, listed smallest first', () => {
    expect(SPECIES_ORDER).toEqual([
      'coral-tetra',
      'indigo-betta',
      'clownfish',
      'seahorse',
      'crab',
      'axolotl',
      'puffer',
      'angler',
      'jellyfish',
      'golden-koi',
      'octopus',
      'turtle',
      'stingray',
      'reef-shark',
      'whale',
    ]);
    expect(Object.keys(SPECIES).sort()).toEqual([...SPECIES_ORDER].sort());
  });

  it('keeps the ids that saved animals already use', () => {
    expect(STARTER_SPECIES_ID).toBe('coral-tetra');
    expect(GOLDEN_KOI_SPECIES_ID).toBe('golden-koi');
    expect(INDIGO_BETTA_SPECIES_ID).toBe('indigo-betta');
    expect(SHARK_SPECIES_ID).toBe('reef-shark');
    expect(CLOWNFISH_SPECIES_ID).toBe('clownfish');
  });

  it('gives every species its own name, a note and a whole value above zero', () => {
    for (const id of SPECIES_ORDER) {
      const species = getSpecies(id);
      expect(species.id).toBe(id);
      expect(species.name.length).toBeGreaterThan(0);
      expect(species.note.length).toBeGreaterThan(0);
      expect(Number.isInteger(species.value)).toBe(true);
      expect(species.value).toBeGreaterThan(0);
    }
    expect(new Set(SPECIES_ORDER.map((id) => getSpecies(id).name)).size).toBe(15);
  });

  it('every non-starter species has a shop price, and the starter has none', () => {
    for (const id of SPECIES_ORDER) {
      if (id === STARTER_SPECIES_ID) {
        expect(SHOP.speciesPriceUsd[id]).toBeUndefined();
      } else {
        expect(SHOP.speciesPriceUsd[id]).toBeGreaterThan(0);
      }
    }
  });
});

describe('stage helpers', () => {
  it('orders stages fry < juvenile < elder', () => {
    expect(stageIndex('fry')).toBe(0);
    expect(stageIndex('juvenile')).toBe(1);
    expect(stageIndex('elder')).toBe(2);
  });

  it('isMaxStage is only true at elder', () => {
    expect(isMaxStage('fry')).toBe(false);
    expect(isMaxStage('juvenile')).toBe(false);
    expect(isMaxStage('elder')).toBe(true);
  });

  it('nextStage walks fry->juvenile->elder->null', () => {
    expect(nextStage('fry')).toBe('juvenile');
    expect(nextStage('juvenile')).toBe('elder');
    expect(nextStage('elder')).toBeNull();
  });
});
