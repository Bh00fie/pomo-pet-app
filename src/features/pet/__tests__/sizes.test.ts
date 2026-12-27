import { SPECIES_ORDER } from '../model';
import { AGE_LENGTH, FULL_LENGTH } from '../sizes';

describe('animal sizes', () => {
  it('has a length for every species and no others', () => {
    expect(Object.keys(FULL_LENGTH).sort()).toEqual([...SPECIES_ORDER].sort());
  });

  it('lists the species from shortest to longest', () => {
    const lengths = SPECIES_ORDER.map((id) => FULL_LENGTH[id]!);
    for (let i = 1; i < lengths.length; i += 1) {
      expect(lengths[i]).toBeGreaterThan(lengths[i - 1]!);
    }
  });

  it('grows from Fry to Juvenile to Elder', () => {
    expect(AGE_LENGTH).toEqual([0.55, 0.77, 1]);
  });

  it('keeps even a baby shark longer than a full grown clownfish', () => {
    expect(FULL_LENGTH['reef-shark']! * AGE_LENGTH[0]).toBeGreaterThan(FULL_LENGTH.clownfish!);
  });

  it('fits every animal inside one square of the tank', () => {
    for (const length of Object.values(FULL_LENGTH)) {
      expect(length).toBeGreaterThan(0);
      expect(length).toBeLessThanOrEqual(1.3);
    }
  });
});
