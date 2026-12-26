import type { Fish, Stage } from '../model';
import { pickAlike } from '../trio';

const animal = (id: string, speciesId = 'clownfish', stage: Stage = 'fry', health: Fish['health'] = 'healthy'): Fish => ({
  id,
  speciesId,
  stage,
  bornAt: 0,
  health,
});

describe('pickAlike', () => {
  it('picks the tapped one and two more like it, never more', () => {
    const pick = pickAlike([animal('a'), animal('b'), animal('c'), animal('d')], 'b');

    expect(pick).toEqual({ fish: animal('b'), ids: ['b', 'a', 'c'], ready: true, grown: false });
  });

  it('skips other species and other ages', () => {
    const fish = [animal('koi', 'golden-koi'), animal('old', 'clownfish', 'juvenile'), animal('a'), animal('b')];

    expect(pickAlike(fish, 'a')).toMatchObject({ ids: ['a', 'b'], ready: false, grown: false });
  });

  it('takes healthy ones before unwell ones', () => {
    const fish = [animal('tap'), animal('ill', 'clownfish', 'fry', 'sick'), animal('a'), animal('b')];

    expect(pickAlike(fish, 'tap')!.ids).toEqual(['tap', 'a', 'b']);
  });

  it('uses an unwell one when it has to', () => {
    const fish = [animal('tap'), animal('ill', 'clownfish', 'fry', 'sick'), animal('a')];

    expect(pickAlike(fish, 'tap')).toMatchObject({ ids: ['tap', 'a', 'ill'], ready: true });
  });

  it('keeps the tapped one even when it is the unwell one', () => {
    const fish = [animal('a'), animal('b'), animal('c'), animal('ill', 'clownfish', 'fry', 'sick')];

    expect(pickAlike(fish, 'ill')!.ids).toEqual(['ill', 'a', 'b']);
  });

  it('says an Elder is grown and picks only that one', () => {
    const fish = [animal('a', 'clownfish', 'elder'), animal('b', 'clownfish', 'elder'), animal('c', 'clownfish', 'elder')];

    expect(pickAlike(fish, 'a')).toMatchObject({ ids: ['a'], ready: false, grown: true });
  });

  it('returns null for an id that is not there', () => {
    expect(pickAlike([animal('a')], 'nobody')).toBeNull();
    expect(pickAlike([], 'a')).toBeNull();
  });
});
