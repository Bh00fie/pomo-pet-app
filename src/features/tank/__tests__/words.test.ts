import type { Fish, Stage } from '@/features/pet/model';
import type { Pick } from '@/features/pet/trio';
import { animalsToShow, hatchPreview, pickMessage, squareMessage, squareProblem, unwellMessage } from '../words';

const animal = (id: string, health: Fish['health'] = 'healthy', bornAt = 0, stage: Stage = 'fry'): Fish => ({
  id,
  speciesId: 'clownfish',
  stage,
  bornAt,
  health,
});

describe('hatchPreview', () => {
  it('names the chosen species for a short session', () => {
    expect(hatchPreview(49, 'clownfish')).toBe('Hatches a Clownfish Fry');
    expect(hatchPreview(5, 'indigo-betta')).toBe('Hatches an Indigo Betta Fry');
  });

  it('never names a species from 50 minutes up', () => {
    expect(hatchPreview(50, 'clownfish')).toBe('Hatches a Juvenile, any kind you own');
    expect(hatchPreview(90, 'indigo-betta')).toBe('Hatches a Juvenile, any kind you own');
  });
});

describe('unwellMessage', () => {
  it('says nothing hatched when nobody is unwell', () => {
    expect(unwellMessage([animal('a')])).toBe('Nothing hatched this time.');
  });

  it('names the one that is unwell', () => {
    expect(unwellMessage([animal('a', 'sick'), animal('b')])).toBe(
      'Your Clownfish is unwell. Finish a session and it gets better.',
    );
  });

  it('counts them when there are more', () => {
    expect(unwellMessage([animal('a', 'sick'), animal('b', 'sick')])).toBe(
      '2 of your animals are unwell. Finish a session and one of them gets better.',
    );
  });
});

describe('pickMessage', () => {
  const pick = (stage: Stage, count: number, more: Partial<Pick> = {}): Pick => ({
    fish: animal('a', 'healthy', 0, stage),
    ids: ['a', 'b', 'c'].slice(0, count),
    ready: false,
    grown: false,
    ...more,
  });

  it('offers a merge when there are three', () => {
    expect(pickMessage(pick('fry', 3, { ready: true }))).toEqual({
      title: 'Clownfish Fry',
      body: 'You have 3. Merge them into one Juvenile.',
    });
  });

  it('says how many more are needed', () => {
    expect(pickMessage(pick('fry', 1)).body).toBe('2 more like this and they can merge into one Juvenile.');
    expect(pickMessage(pick('juvenile', 2)).body).toBe('1 more like this and they can merge into one Elder.');
  });

  it('says an Elder is full grown', () => {
    expect(pickMessage(pick('elder', 1, { grown: true }))).toEqual({ title: 'Clownfish Elder', body: 'Full grown.' });
  });
});

describe('squareMessage', () => {
  it('says one square or several squares', () => {
    expect(squareMessage(1, 3)).toBe('You have 1 square to add. Tap a dashed one. Tap your tank to take one back.');
    expect(squareMessage(2, 3)).toBe('You have 2 squares to add. Tap a dashed one. Tap your tank to take one back.');
  });

  it('says what the next square costs', () => {
    expect(squareMessage(0, 3)).toBe(
      'Worth 3 more and you get another square. Tap one to take it back and put it somewhere else.',
    );
  });

  it('says when the tank is as big as it gets', () => {
    expect(squareMessage(0, null)).toBe(
      'Your tank is as big as it gets. Tap a square to take it back and put it somewhere else.',
    );
  });

  it('explains each refusal', () => {
    expect(squareProblem('none-left')).toBe('No squares left. Take one back first, or finish more sessions.');
    expect(squareProblem('would-split')).toBe('Taking that one out would split the tank in two.');
    expect(squareProblem('too-small')).toBe('A tank needs at least two squares.');
    expect(squareProblem('not-touching')).toBe('A new square has to touch the tank along one side.');
  });
});

describe('animalsToShow', () => {
  it('describes each animal for the tank', () => {
    expect(animalsToShow([animal('a', 'sick')])).toEqual([
      { id: 'a', kind: 'clownfish', age: 'fry', name: 'Clownfish Fry', sick: true },
    ]);
  });

  it('shows everyone up to 40', () => {
    const fish = Array.from({ length: 40 }, (_, i) => animal(`f${i}`, 'healthy', i));
    expect(animalsToShow(fish)).toHaveLength(40);
  });

  it('keeps the unwell ones and the newest when there are too many, oldest first', () => {
    // 45 animals. The two unwell ones are old, so only their health can keep them in.
    const fish = Array.from({ length: 45 }, (_, i) => animal(`f${i}`, i === 0 || i === 3 ? 'sick' : 'healthy', i));

    const ids = animalsToShow([...fish].reverse()).map((a) => a.id);

    expect(ids).toEqual(['f0', 'f3', ...Array.from({ length: 38 }, (_, i) => `f${i + 7}`)]);
  });
});
