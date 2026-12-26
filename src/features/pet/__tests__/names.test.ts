import { fullName, withArticle } from '../names';

describe('names', () => {
  it('joins species and age', () => {
    expect(fullName({ speciesId: 'whale', stage: 'elder' })).toBe('Ocean Whale Elder');
    expect(withArticle('Ocean Whale Elder')).toBe('an Ocean Whale Elder');
    expect(withArticle('Fry')).toBe('a Fry');
  });
});
