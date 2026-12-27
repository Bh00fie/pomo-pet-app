import { createFishAtStage } from '../model';
import { fullName, hatchHeadline, withArticle } from '../names';

describe('names', () => {
  it('uses "An" before a vowel', () => {
    expect(hatchHeadline(createFishAtStage('indigo-betta', 'fry', 0, 'a'))).toBe('An Indigo Betta Fry hatched.');
  });

  it('uses "A" before a consonant', () => {
    expect(hatchHeadline(createFishAtStage('golden-koi', 'juvenile', 0, 'a'))).toBe('A Golden Koi Juvenile hatched.');
  });

  it('joins species and age', () => {
    expect(fullName({ speciesId: 'whale', stage: 'elder' })).toBe('Ocean Whale Elder');
    expect(withArticle('Ocean Whale Elder')).toBe('an Ocean Whale Elder');
  });
});
