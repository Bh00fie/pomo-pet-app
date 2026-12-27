import { createFishAtStage } from '../model';
import { fishValue, totalValue } from '../value';

const fry = (id: string) => createFishAtStage('clownfish', 'fry', 0, id);

describe('animal value', () => {
  it('counts a small fish as 1 and a shark as 10', () => {
    expect(fishValue({ speciesId: 'clownfish', stage: 'fry' })).toBe(1);
    expect(fishValue({ speciesId: 'reef-shark', stage: 'fry' })).toBe(10);
  });

  it('triples at each age', () => {
    expect(fishValue({ speciesId: 'reef-shark', stage: 'juvenile' })).toBe(30);
    expect(fishValue({ speciesId: 'reef-shark', stage: 'elder' })).toBe(90);
    expect(fishValue({ speciesId: 'clownfish', stage: 'elder' })).toBe(9);
  });

  it('keeps the total the same through a merge', () => {
    expect(totalValue([fry('a'), fry('b'), fry('c')])).toBe(3);
    expect(totalValue([createFishAtStage('clownfish', 'juvenile', 0, 'd')])).toBe(3);
  });

  it('adds up a mixed tank', () => {
    expect(totalValue([])).toBe(0);
    expect(totalValue([fry('a'), createFishAtStage('whale', 'juvenile', 0, 'w')])).toBe(37);
  });
});
