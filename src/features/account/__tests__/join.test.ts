import { useAppStore } from '@/store';
import type { Fish } from '@/features/pet/model';
import { EMPTY_TANK, fromAccount, isSame, joinTanks, toAccount, type AccountTank } from '../join';

const DAY = 86_400_000;
const NOW = new Date(2027, 0, 6, 12).getTime();
const fish = (id: string, more: Partial<Fish> = {}): Fish => ({ id, speciesId: 'coral-tetra', stage: 'fry', health: 'healthy', bornAt: NOW, ...more }) as Fish;
const tank = (more: Partial<AccountTank> = {}): AccountTank => ({ ...EMPTY_TANK, ...more });
/** In minutes. */
const days = (focus: Record<string, number>, more = {}) => ({
  ...EMPTY_TANK.stats,
  focusMsByDate: Object.fromEntries(Object.entries(focus).map(([day, minutes]) => [day, minutes * 60_000])),
  ...more,
});
const ids = (t: AccountTank) => t.fish.map((f) => f.id).sort();

it('knows what a new device has', () => {
  expect(toAccount(useAppStore.getState())).toEqual(EMPTY_TANK);
});

it('leaves the settings of the device alone', () => {
  const settings = { ...useAppStore.getState().settings, look: 'night' as const, hapticsEnabled: false, workMinutes: 25 };
  const back = fromAccount(tank({ settings: { ...EMPTY_TANK.settings, workMinutes: 50 } }), settings);
  expect(back.settings).toMatchObject({ look: 'night', hapticsEnabled: false, workMinutes: 50 });
});

describe('the first time you log in', () => {
  it('adds two tanks up', () => {
    const here = tank({ fish: [fish('a')], points: 5, earned: 1, stats: days({ '2027-01-05': 10, '2027-01-06': 20 }, { totalFocusMs: 30, completedSessions: 2, longestStreak: 2, currentStreak: 2 }) });
    const there = tank({ fish: [fish('b')], points: 7, earned: 3, stats: days({ '2027-01-04': 5, '2027-01-06': 1 }, { totalFocusMs: 6, completedSessions: 2, longestStreak: 1, currentStreak: 1 }) });
    const both = joinTanks(null, here, there);
    expect(ids(both)).toEqual(['a', 'b']);
    expect(both).toMatchObject({ points: 12, earned: 4 });
    expect(both.stats).toEqual(days({ '2027-01-04': 5, '2027-01-05': 10, '2027-01-06': 21 }, { totalFocusMs: 36, completedSessions: 4, longestStreak: 3, currentStreak: 3, lastCompletedLocalDate: '2027-01-06' }));
  });

  it('keeps the shape and the settings of the account, and everything both sides bought', () => {
    const cells = [[0, 0], [0, 1]] as const;
    const here = tank({ tank: { cells: [[4, 4], [4, 5]], decor: { '4,4': 'coral' }, spare: {} }, settings: { ...EMPTY_TANK.settings, workMinutes: 10 } });
    const there = tank({ tank: { cells: [...cells], decor: { '0,0': 'boot' }, spare: { coral: 1 } }, settings: { ...EMPTY_TANK.settings, workMinutes: 50 } });
    const both = joinTanks(null, here, there);
    expect(both.tank).toEqual({ cells, decor: { '0,0': 'boot' }, spare: { coral: 2 } });
    expect(both.settings.workMinutes).toBe(50);
  });

  it('gives back the points of a kind that both sides bought', () => {
    const own = { unlockedSpeciesIds: ['coral-tetra', 'clownfish'] as AccountTank['entitlements']['unlockedSpeciesIds'] };
    const both = joinTanks(null, tank({ entitlements: own, points: 1 }), tank({ entitlements: own }));
    expect(both.entitlements.unlockedSpeciesIds).toEqual(['coral-tetra', 'clownfish']);
    expect(both.points).toBeGreaterThan(1);
  });
});

describe('later', () => {
  const base = tank({ fish: [fish('a'), fish('b'), fish('c')], points: 10, earned: 3 });

  it('adds only what changed, not everything again', () => {
    expect(joinTanks(base, base, base)).toEqual(toAccount(base));
    expect(joinTanks(base, tank({ ...base, points: 15 }), tank({ ...base, points: 4 })).points).toBe(9);
  });

  it('knows a sold animal from a new one', () => {
    const here = tank({ ...base, fish: [fish('a'), fish('b')] }); // sold c
    const there = tank({ ...base, fish: [...base.fish, fish('d')] }); // hatched d
    expect(ids(joinTanks(base, here, there))).toEqual(['a', 'b', 'd']);
    expect(ids(joinTanks(base, there, here))).toEqual(['a', 'b', 'd']);
  });

  it('takes over an animal that fell ill or got better on one side', () => {
    const ill = tank({ ...base, fish: [fish('a', { health: 'sick' }), fish('b'), fish('c')] });
    expect(joinTanks(base, ill, base).fish[0]!.health).toBe('sick');
    expect(joinTanks(base, base, ill).fish[0]!.health).toBe('sick');
    expect(joinTanks(ill, ill, base).fish[0]!.health).toBe('healthy');
  });

  it('counts an egg that both sides opened once', () => {
    const egg = { id: 'e', speciesId: 'coral-tetra' as const, stage: 'fry' as const, laidAt: NOW };
    const before = tank({ ...base, eggs: [egg] });
    const opened = tank({ ...base, eggs: [], fish: [...base.fish, fish('e')], earned: 4 });
    const both = joinTanks(before, opened, opened);
    expect(ids(both)).toEqual(['a', 'b', 'c', 'e']);
    expect(both.eggs).toEqual([]);
    expect(both.earned).toBe(4);
  });

  it('never goes below zero when both sides spent the same points', () => {
    expect(joinTanks(base, tank({ ...base, points: 0 }), tank({ ...base, points: 0 })).points).toBe(0);
  });

  it('counts days in a row over both sides, also in the week the clocks change', () => {
    const b = tank({ stats: days({ '2027-03-12': 1 }, { longestStreak: 1, currentStreak: 1, lastCompletedLocalDate: '2027-03-12' }) });
    const here = tank({ stats: days({ '2027-03-12': 1, '2027-03-13': 1, '2027-03-15': 1 }, { longestStreak: 2, currentStreak: 1, lastCompletedLocalDate: '2027-03-15' }) });
    const there = tank({ stats: days({ '2027-03-12': 1, '2027-03-14': 1 }, { longestStreak: 1, currentStreak: 1, lastCompletedLocalDate: '2027-03-14' }) });
    expect(joinTanks(b, here, there).stats).toMatchObject({ currentStreak: 4, longestStreak: 4, lastCompletedLocalDate: '2027-03-15' });
  });

  it('starting all over empties the account too', () => {
    const full = tank({
      ...base,
      entitlements: { unlockedSpeciesIds: ['coral-tetra', 'clownfish'] },
      stats: days({ '2027-01-05': 10 }, { totalFocusMs: 10, completedSessions: 1, longestStreak: 1, currentStreak: 1, lastCompletedLocalDate: '2027-01-05' }),
      tank: { cells: [[0, 0], [0, 1]], decor: { '0,0': 'boot' }, spare: { coral: 1 } },
      onboardingCompletedAt: NOW - DAY,
    });
    expect(joinTanks(full, EMPTY_TANK, full)).toEqual(EMPTY_TANK);
    expect(joinTanks(full, full, EMPTY_TANK)).toEqual(EMPTY_TANK);
  });

  it('gives both sides the same tank', () => {
    const here = tank({ ...base, fish: [fish('a'), fish('x', { bornAt: NOW + 5 })], points: 12 });
    const there = tank({ ...base, fish: [fish('b'), fish('y', { bornAt: NOW + 5 })], points: 3 });
    expect(isSame(joinTanks(base, here, there), joinTanks(base, there, here))).toBe(true);
  });
});
