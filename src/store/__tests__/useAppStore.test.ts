import { REWARDS } from '@/config';
import {
  createFish,
  GOLDEN_KOI_SPECIES_ID,
  INDIGO_BETTA_SPECIES_ID,
  STARTER_SPECIES_ID,
  type Fish,
} from '@/features/pet/model';
import { useAppStore } from '../useAppStore';

const MINUTE = 60_000;
const SHORT_SESSION_MS = (REWARDS.longSessionThresholdMinutes - 5) * MINUTE;
const LONG_SESSION_MS = REWARDS.longSessionThresholdMinutes * MINUTE;

beforeEach(() => {
  useAppStore.getState().resetAll();
});

/** A finished session, with its egg opened at once. */
function finish(focusMs: number, now: number) {
  useAppStore.getState().awardSessionCompletion(focusMs, now);
  return useAppStore.getState().openEgg(now);
}

/** Owns these kinds as well as the starter, without paying for them. */
const own = (...ids: string[]) =>
  useAppStore.setState({ entitlements: { unlockedSpeciesIds: [STARTER_SPECIES_ID, ...ids] } });

describe('awardSessionCompletion — short session hatches a Fry', () => {
  it('hatches a starter Fry on the first completed short session', () => {
    finish(SHORT_SESSION_MS, 1_700_000_000_000);

    const { fish } = useAppStore.getState();
    expect(fish).toHaveLength(1);
    expect(fish[0]).toMatchObject({ speciesId: STARTER_SPECIES_ID, stage: 'fry', health: 'healthy' });
    expect(typeof fish[0].id).toBe('string');
    expect(fish[0].id.length).toBeGreaterThan(0);
  });

  it('hatches a second, separate Fry on a later short session rather than growing the first', () => {
    finish(SHORT_SESSION_MS, 1_700_000_000_000);
    const firstId = useAppStore.getState().fish[0].id;

    finish(SHORT_SESSION_MS, 1_700_000_100_000);

    const { fish } = useAppStore.getState();
    expect(fish).toHaveLength(2);
    expect(fish.find((f) => f.id === firstId)).toBeTruthy();
    expect(fish.every((f) => f.stage === 'fry')).toBe(true);
  });

  it('assigns distinct ids to fish hatched in separate sessions', () => {
    finish(SHORT_SESSION_MS, 1);
    const firstId = useAppStore.getState().fish[0].id;
    useAppStore.setState({ fish: [] });
    finish(SHORT_SESSION_MS, 2);
    const secondId = useAppStore.getState().fish[0].id;

    expect(firstId).not.toBe(secondId);
  });

  it('hatches the user’s chosen active species once it is unlocked and selected', () => {
    own(GOLDEN_KOI_SPECIES_ID);
    useAppStore.getState().setActiveSpecies(GOLDEN_KOI_SPECIES_ID);

    finish(SHORT_SESSION_MS, 1_700_000_000_000);

    expect(useAppStore.getState().fish[0].speciesId).toBe(GOLDEN_KOI_SPECIES_ID);
  });

  it('falls back to the starter species if activeSpeciesId somehow names a species no longer owned', () => {
    // Defensive path: force a corrupt/stale state directly (setActiveSpecies itself would have
    // refused this) and confirm the reward path still never hatches an unowned species.
    useAppStore.setState((s) => ({ settings: { ...s.settings, activeSpeciesId: GOLDEN_KOI_SPECIES_ID } }));
    expect(useAppStore.getState().entitlements.unlockedSpeciesIds).not.toContain(GOLDEN_KOI_SPECIES_ID);

    finish(SHORT_SESSION_MS, 1_700_000_000_000);

    expect(useAppStore.getState().fish[0].speciesId).toBe(STARTER_SPECIES_ID);
  });
});

describe('awardSessionCompletion — long session hatches a Juvenile from the owned pool', () => {
  it('hatches a Juvenile at exactly the threshold', () => {
    finish(LONG_SESSION_MS, 1_700_000_000_000);

    const { fish } = useAppStore.getState();
    expect(fish).toHaveLength(1);
    expect(fish[0].stage).toBe('juvenile');
  });

  it('draws the species from every owned species, not just the active one', () => {
    own(GOLDEN_KOI_SPECIES_ID, INDIGO_BETTA_SPECIES_ID);
    // Active species stays the starter — the long-session draw must not be limited to it.
    const owned = useAppStore.getState().entitlements.unlockedSpeciesIds;

    for (let i = 0; i < 30; i += 1) {
      useAppStore.setState({ fish: [] });
      finish(LONG_SESSION_MS, 1_700_000_000_000 + i);
      expect(owned).toContain(useAppStore.getState().fish[0].speciesId);
    }
  });

  it('never touches an existing fish — it always appends', () => {
    useAppStore.setState({ fish: [createFish(STARTER_SPECIES_ID, 0, 'existing')] });

    finish(LONG_SESSION_MS, 1_700_000_000_000);

    const { fish } = useAppStore.getState();
    expect(fish).toHaveLength(2);
    expect(fish.find((f) => f.id === 'existing')).toMatchObject({ stage: 'fry' });
  });
});

describe('awardSessionCompletion — stats and streak (docs/PLAN.md M4)', () => {
  it('updates totalFocusMs, completedSessions, and focusMsByDate alongside the fish reward', () => {
    const now = new Date(2026, 0, 5, 9, 0, 0).getTime();
    useAppStore.getState().awardSessionCompletion(SHORT_SESSION_MS, now);

    const { stats } = useAppStore.getState();
    expect(stats.totalFocusMs).toBe(SHORT_SESSION_MS);
    expect(stats.completedSessions).toBe(1);
    expect(stats.focusMsByDate['2026-01-05']).toBe(SHORT_SESSION_MS);
  });

  it('accumulates focusMsByDate across two sessions on the same local day', () => {
    const morning = new Date(2026, 0, 5, 9, 0, 0).getTime();
    const evening = new Date(2026, 0, 5, 20, 0, 0).getTime();

    useAppStore.getState().awardSessionCompletion(SHORT_SESSION_MS, morning);
    useAppStore.getState().awardSessionCompletion(10 * MINUTE, evening);

    const { stats } = useAppStore.getState();
    expect(stats.focusMsByDate['2026-01-05']).toBe(SHORT_SESSION_MS + 10 * MINUTE);
    expect(stats.completedSessions).toBe(2);
    expect(stats.currentStreak).toBe(1); // same calendar day — streak doesn't double-count
  });

  it('starts a streak of 1 on the first completed session ever', () => {
    useAppStore.getState().awardSessionCompletion(SHORT_SESSION_MS, new Date(2026, 0, 5, 9, 0, 0).getTime());
    expect(useAppStore.getState().stats.currentStreak).toBe(1);
    expect(useAppStore.getState().stats.lastCompletedLocalDate).toBe('2026-01-05');
  });

  it('extends the streak on consecutive local days and resets after a gap', () => {
    useAppStore.getState().awardSessionCompletion(SHORT_SESSION_MS, new Date(2026, 0, 5, 9, 0, 0).getTime());
    useAppStore.getState().awardSessionCompletion(SHORT_SESSION_MS, new Date(2026, 0, 6, 9, 0, 0).getTime());
    expect(useAppStore.getState().stats.currentStreak).toBe(2);

    // Skip a day entirely.
    useAppStore.getState().awardSessionCompletion(SHORT_SESSION_MS, new Date(2026, 0, 8, 9, 0, 0).getTime());
    expect(useAppStore.getState().stats.currentStreak).toBe(1);
    expect(useAppStore.getState().stats.longestStreak).toBe(2); // the earlier record stands
  });
});

describe('penalizeAbandonedSession (docs/PLAN.md M4, updated for the reward rearchitecture)', () => {
  it('is a no-op that still counts the abandonment when the user has no fish', () => {
    useAppStore.getState().penalizeAbandonedSession(1_700_000_000_000);

    expect(useAppStore.getState().fish).toEqual([]);
    expect(useAppStore.getState().stats.abandonedSessions).toBe(1);
  });

  it('sickens the most recently hatched fish', () => {
    finish(SHORT_SESSION_MS, 1_700_000_000_000);
    const fishId = useAppStore.getState().fish[0].id;

    useAppStore.getState().penalizeAbandonedSession(1_700_000_100_000);

    expect(useAppStore.getState().fish.find((f) => f.id === fishId)?.health).toBe('sick');
    expect(useAppStore.getState().stats.abandonedSessions).toBe(1);
  });

  it('never touches the streak or focus-time stats — only the reward path does that', () => {
    useAppStore.getState().awardSessionCompletion(SHORT_SESSION_MS, 1_700_000_000_000);
    const before = useAppStore.getState().stats;

    useAppStore.getState().penalizeAbandonedSession(1_700_000_100_000);

    const after = useAppStore.getState().stats;
    expect(after.currentStreak).toBe(before.currentStreak);
    expect(after.totalFocusMs).toBe(before.totalFocusMs);
    expect(after.completedSessions).toBe(before.completedSessions);
  });
});

describe('sick-fish recovery through the store (docs/MVP.md feature 5)', () => {
  it('a completed session heals the fish the previous abandon sickened, and hatches a new one', () => {
    finish(SHORT_SESSION_MS, 1_700_000_000_000);
    const sickenedId = useAppStore.getState().fish[0].id;
    useAppStore.getState().penalizeAbandonedSession(1_700_000_100_000);
    expect(useAppStore.getState().fish.find((f) => f.id === sickenedId)?.health).toBe('sick');

    finish(SHORT_SESSION_MS, 1_700_000_200_000);

    const { fish } = useAppStore.getState();
    expect(fish).toHaveLength(2);
    expect(fish.find((f) => f.id === sickenedId)?.health).toBe('healthy');
  });

  it('heals one sick fish per completed session, not all of them at once', () => {
    useAppStore.setState({
      fish: [
        { id: 'old-sick', speciesId: STARTER_SPECIES_ID, stage: 'fry', bornAt: 1000, health: 'sick' },
        { id: 'new-sick', speciesId: STARTER_SPECIES_ID, stage: 'fry', bornAt: 2000, health: 'sick' },
      ],
    });

    finish(SHORT_SESSION_MS, 1_700_000_000_000);

    const { fish } = useAppStore.getState();
    expect(fish.find((f) => f.id === 'new-sick')?.health).toBe('healthy');
    expect(fish.find((f) => f.id === 'old-sick')?.health).toBe('sick');
  });

  it('the debug hatch actions cure nothing — recovery stays exclusive to a real completed session', () => {
    useAppStore.setState({
      fish: [{ id: 'sick', speciesId: STARTER_SPECIES_ID, stage: 'fry', bornAt: 1000, health: 'sick' }],
    });

    useAppStore.getState().debugHatchFry(1_700_000_000_000);
    useAppStore.getState().debugHatchJuvenile(1_700_000_100_000);

    expect(useAppStore.getState().fish.find((f) => f.id === 'sick')?.health).toBe('sick');
  });
});

describe('recordManualAbandon (M5-review fix)', () => {
  it('increments abandonedSessions without touching fish health, unlike the auto-abandon path', () => {
    finish(SHORT_SESSION_MS, 1_700_000_000_000);
    const fishId = useAppStore.getState().fish[0].id;

    useAppStore.getState().recordManualAbandon();

    expect(useAppStore.getState().stats.abandonedSessions).toBe(1);
    expect(useAppStore.getState().fish.find((f) => f.id === fishId)?.health).toBe('healthy');
  });

  it('touches no other stat', () => {
    finish(SHORT_SESSION_MS, 1_700_000_000_000);
    const before = useAppStore.getState().stats;

    useAppStore.getState().recordManualAbandon();

    const after = useAppStore.getState().stats;
    expect(after.currentStreak).toBe(before.currentStreak);
    expect(after.totalFocusMs).toBe(before.totalFocusMs);
    expect(after.completedSessions).toBe(before.completedSessions);
  });
});

describe('setActiveSpecies (docs/PLAN.md M6a)', () => {
  it('switches the species new fry hatch as, once the species is owned', () => {
    own(GOLDEN_KOI_SPECIES_ID);
    useAppStore.getState().setActiveSpecies(GOLDEN_KOI_SPECIES_ID);

    expect(useAppStore.getState().settings.activeSpeciesId).toBe(GOLDEN_KOI_SPECIES_ID);
  });

  it('refuses to select a species the user does not own', () => {
    useAppStore.getState().setActiveSpecies(GOLDEN_KOI_SPECIES_ID); // never bought

    expect(useAppStore.getState().settings.activeSpeciesId).toBe(STARTER_SPECIES_ID);
  });
});

describe('mergeFish', () => {
  function seedFry(id: string): Fish {
    return createFish(STARTER_SPECIES_ID, 0, id);
  }

  it('merges three same-stage fish into one of the next stage, atomically', () => {
    useAppStore.setState({ fish: [seedFry('a'), seedFry('b'), seedFry('c')] });

    const result = useAppStore.getState().mergeFish(['a', 'b', 'c'], 1_700_000_000_000);

    expect(result.ok).toBe(true);
    const { fish } = useAppStore.getState();
    expect(fish).toHaveLength(1);
    expect(fish[0].stage).toBe('juvenile');
  });

  it('leaves the collection completely untouched on a rejected merge', () => {
    const seed = [seedFry('a'), seedFry('b')];
    useAppStore.setState({ fish: seed });

    const result = useAppStore.getState().mergeFish(['a', 'b'], 1_700_000_000_000);

    expect(result.ok).toBe(false);
    expect(useAppStore.getState().fish).toEqual(seed);
  });

  it('rejects merging three Elder fish and leaves them in place', () => {
    const elders = [
      { ...seedFry('a'), stage: 'elder' as const },
      { ...seedFry('b'), stage: 'elder' as const },
      { ...seedFry('c'), stage: 'elder' as const },
    ];
    useAppStore.setState({ fish: elders });

    const result = useAppStore.getState().mergeFish(['a', 'b', 'c'], 1_700_000_000_000);

    expect(result).toMatchObject({ ok: false, reason: 'top-stage' });
    expect(useAppStore.getState().fish).toHaveLength(3);
  });

  it('rejects a mixed-stage selection', () => {
    useAppStore.setState({
      fish: [seedFry('a'), seedFry('b'), { ...seedFry('c'), stage: 'juvenile' }],
    });

    const result = useAppStore.getState().mergeFish(['a', 'b', 'c'], 1_700_000_000_000);

    expect(result).toMatchObject({ ok: false, reason: 'mixed-stages' });
    expect(useAppStore.getState().fish).toHaveLength(3);
  });
});

describe('debug actions (post-M6a review, updated for the reward rearchitecture)', () => {
  describe('debugHatchFry', () => {
    it('hatches exactly one Fry of the resolved active species', () => {
      useAppStore.getState().debugHatchFry(1_700_000_000_000);

      const { fish } = useAppStore.getState();
      expect(fish).toHaveLength(1);
      expect(fish[0]).toMatchObject({
        speciesId: STARTER_SPECIES_ID,
        stage: 'fry',
        bornAt: 1_700_000_000_000,
        health: 'healthy',
      });
    });

    it('hatches the resolved active species once it is unlocked and selected', () => {
      own(GOLDEN_KOI_SPECIES_ID);
      useAppStore.getState().setActiveSpecies(GOLDEN_KOI_SPECIES_ID);

      useAppStore.getState().debugHatchFry(1_700_000_000_000);

      expect(useAppStore.getState().fish[0].speciesId).toBe(GOLDEN_KOI_SPECIES_ID);
    });

    it('falls back to the starter species if activeSpeciesId names a species no longer owned', () => {
      useAppStore.setState((s) => ({ settings: { ...s.settings, activeSpeciesId: GOLDEN_KOI_SPECIES_ID } }));

      useAppStore.getState().debugHatchFry(1_700_000_000_000);

      expect(useAppStore.getState().fish[0].speciesId).toBe(STARTER_SPECIES_ID);
    });

    it('always appends, even when an existing fish is present — unconditional, unlike a real session it just resembles', () => {
      useAppStore.setState({ fish: [createFish(STARTER_SPECIES_ID, 0, 'existing')] });

      useAppStore.getState().debugHatchFry(1_700_000_100_000);

      expect(useAppStore.getState().fish).toHaveLength(2);
    });

    it('assigns each hatched fish a distinct id, so pressing it three times gives a mergeable trio', () => {
      useAppStore.getState().debugHatchFry(1_700_000_000_000);
      useAppStore.getState().debugHatchFry(1_700_000_000_001);
      useAppStore.getState().debugHatchFry(1_700_000_000_002);

      const { fish } = useAppStore.getState();
      const ids = new Set(fish.map((f) => f.id));
      expect(ids.size).toBe(3);

      const merge = useAppStore.getState().mergeFish([...ids], 1_700_000_000_003);
      expect(merge.ok).toBe(true);
    });

    it('does not touch stats, the streak, or any fish health', () => {
      useAppStore.setState({
        fish: [{ id: 'sick', speciesId: STARTER_SPECIES_ID, stage: 'fry', bornAt: 0, health: 'sick' }],
      });
      const before = useAppStore.getState().stats;

      useAppStore.getState().debugHatchFry(1_700_000_000_000);

      expect(useAppStore.getState().stats).toEqual(before);
      expect(useAppStore.getState().fish.find((f) => f.id === 'sick')?.health).toBe('sick');
    });
  });

  describe('debugHatchJuvenile', () => {
    it('hatches exactly one Juvenile', () => {
      useAppStore.getState().debugHatchJuvenile(1_700_000_000_000);

      const { fish } = useAppStore.getState();
      expect(fish).toHaveLength(1);
      expect(fish[0].stage).toBe('juvenile');
    });

    it('draws from every owned species, not just the active one', () => {
      own(GOLDEN_KOI_SPECIES_ID, INDIGO_BETTA_SPECIES_ID);
      // Active species stays the starter throughout.
      const owned = useAppStore.getState().entitlements.unlockedSpeciesIds;

      for (let i = 0; i < 30; i += 1) {
        useAppStore.setState({ fish: [] });
        useAppStore.getState().debugHatchJuvenile(1_700_000_000_000 + i);
        expect(owned).toContain(useAppStore.getState().fish[0].speciesId);
      }
    });

    it('always appends, even when an existing fish is present', () => {
      useAppStore.setState({ fish: [createFish(STARTER_SPECIES_ID, 0, 'existing')] });

      useAppStore.getState().debugHatchJuvenile(1_700_000_100_000);

      expect(useAppStore.getState().fish).toHaveLength(2);
    });

    it('does not touch stats, the streak, or any fish health', () => {
      useAppStore.setState({
        fish: [{ id: 'sick', speciesId: STARTER_SPECIES_ID, stage: 'fry', bornAt: 0, health: 'sick' }],
      });
      const before = useAppStore.getState().stats;

      useAppStore.getState().debugHatchJuvenile(1_700_000_000_000);

      expect(useAppStore.getState().stats).toEqual(before);
      expect(useAppStore.getState().fish.find((f) => f.id === 'sick')?.health).toBe('sick');
    });
  });
});

describe('the tank', () => {
  const START = [
    [0, 0], [1, 0], [2, 0],
    [0, 1], [1, 1], [2, 1],
  ];
  const fry = (id: string) => createFish(STARTER_SPECIES_ID, 0, id);

  it('starts three squares by two', () => {
    expect(useAppStore.getState().tank.cells).toEqual(START);
  });

  it('refuses a new square when none are left', () => {
    const result = useAppStore.getState().toggleTankSquare([3, 0]);

    expect(result).toEqual({ ok: false, reason: 'none-left' });
    expect(useAppStore.getState().tank.cells).toEqual(START);
  });

  it('allows one more square once two have been earned', () => {
    useAppStore.setState({ earned: 2 });

    expect(useAppStore.getState().toggleTankSquare([3, 0]).ok).toBe(true);
    expect(useAppStore.getState().tank.cells).toEqual([...START, [3, 0]]);
    expect(useAppStore.getState().toggleTankSquare([3, 1])).toEqual({ ok: false, reason: 'none-left' });
  });

  it('tells subscribers about a merge in the same update that removes the three animals', () => {
    useAppStore.setState({ fish: [fry('a'), fry('b'), fry('c')] });
    const seen: { count: number; from: string[] | undefined }[] = [];
    const stop = useAppStore.subscribe((s) => seen.push({ count: s.fish.length, from: s.lastMerge?.from }));

    useAppStore.getState().mergeFish(['a', 'b', 'c'], 1_700_000_000_000);
    stop();

    expect(seen).toEqual([{ count: 1, from: ['a', 'b', 'c'] }]);
    expect(useAppStore.getState().lastMerge?.id).toBe(useAppStore.getState().fish[0].id);
  });

  it('leaves lastMerge empty after a refused merge', () => {
    useAppStore.setState({ fish: [fry('a'), fry('b')] });

    useAppStore.getState().mergeFish(['a', 'b'], 1_700_000_000_000);

    expect(useAppStore.getState().lastMerge).toBeNull();
  });

  it('saves eggs, points and earned, but not the last merge or sale', () => {
    useAppStore.setState({ fish: [fry('a'), fry('b'), fry('c'), fry('d')] });
    useAppStore.getState().sellFish('d');
    useAppStore.getState().mergeFish(['a', 'b', 'c'], 1_700_000_000_000);

    const saved = useAppStore.persist.getOptions().partialize!(useAppStore.getState()) as object;

    expect(Object.keys(saved).sort()).toEqual(
      ['earned', 'eggs', 'entitlements', 'fish', 'onboardingCompletedAt', 'points', 'settings', 'stats', 'synced', 'tank'],
    );
  });

  it('goes back to the starting tank on reset', () => {
    useAppStore.setState({ fish: [fry('a'), fry('b'), fry('c')] });
    useAppStore.getState().toggleTankSquare([3, 0]);
    useAppStore.getState().mergeFish(['a', 'b', 'c'], 1_700_000_000_000);

    useAppStore.getState().resetAll();

    expect(useAppStore.getState().tank.cells).toEqual(START);
    expect(useAppStore.getState().lastMerge).toBeNull();
  });
});

const animal = (id: string, bornAt = 0, more: Partial<Fish> = {}): Fish => ({
  ...createFish(STARTER_SPECIES_ID, bornAt, id),
  ...more,
});
const ids = () => useAppStore.getState().fish.map((f) => f.id);

describe('eggs', () => {
  it('a finished session lays an egg and adds no animal and nothing earned', () => {
    useAppStore.getState().awardSessionCompletion(SHORT_SESSION_MS, 1000);

    const { fish, eggs, earned } = useAppStore.getState();
    expect(fish).toEqual([]);
    expect(eggs).toEqual([{ id: expect.any(String), speciesId: 'coral-tetra', stage: 'fry', laidAt: 1000 }]);
    expect(earned).toBe(0);
  });

  it('opens the oldest egg first, with the egg id and born at the moment of opening', () => {
    useAppStore.setState({
      eggs: [
        { id: 'first', speciesId: 'reef-shark', stage: 'juvenile', laidAt: 1 },
        { id: 'second', speciesId: STARTER_SPECIES_ID, stage: 'fry', laidAt: 2 },
      ],
      earned: 5,
    });

    const hatched = useAppStore.getState().openEgg(9000);

    const born = { id: 'first', speciesId: 'reef-shark', stage: 'juvenile', bornAt: 9000, health: 'healthy' };
    expect(hatched).toEqual(born);
    expect(useAppStore.getState().fish).toEqual([born]);
    expect(useAppStore.getState().eggs.map((e) => e.id)).toEqual(['second']);
    expect(useAppStore.getState().earned).toBe(35); // 5 and a shark Juvenile, 30
  });

  it('does nothing the second time when there was one egg', () => {
    useAppStore.getState().awardSessionCompletion(SHORT_SESSION_MS, 1000);
    useAppStore.getState().openEgg(2000);
    const before = useAppStore.getState();

    expect(useAppStore.getState().openEgg(2000)).toBeNull();
    expect(useAppStore.getState()).toBe(before);
    expect(before.fish).toHaveLength(1);
    expect(before.earned).toBe(1);
  });

  it('cures when the session ends, before any egg is opened', () => {
    useAppStore.setState({ fish: [animal('ill', 0, { health: 'sick' })] });

    useAppStore.getState().awardSessionCompletion(SHORT_SESSION_MS, 1000);

    expect(useAppStore.getState().fish).toEqual([animal('ill')]);
  });

  it('does not cure when an egg is opened', () => {
    useAppStore.setState({
      fish: [animal('ill', 0, { health: 'sick' })],
      eggs: [{ id: 'egg', speciesId: STARTER_SPECIES_ID, stage: 'fry', laidAt: 1 }],
    });

    useAppStore.getState().openEgg(1000);

    expect(useAppStore.getState().fish.find((f) => f.id === 'ill')?.health).toBe('sick');
  });

  it('a debug egg cures nobody and counts in no stats, but what comes out is earned', () => {
    useAppStore.setState({ fish: [animal('ill', 0, { health: 'sick' })] });
    const stats = useAppStore.getState().stats;

    useAppStore.getState().debugLayEgg(1000);
    expect(useAppStore.getState().eggs).toHaveLength(1);
    useAppStore.getState().openEgg(2000);

    expect(useAppStore.getState().stats).toEqual(stats);
    expect(useAppStore.getState().fish.find((f) => f.id === 'ill')?.health).toBe('sick');
    expect(useAppStore.getState().earned).toBe(1);
  });

  it('counts debug hatches as earned too', () => {
    useAppStore.getState().debugHatchFry(1);
    expect(useAppStore.getState().earned).toBe(1);
    useAppStore.getState().debugHatchJuvenile(2);
    expect(useAppStore.getState().earned).toBe(4);
  });
});

describe('selling', () => {
  it('takes the animal away and pays what it is worth', () => {
    useAppStore.setState({ fish: [animal('a'), animal('s', 1, { speciesId: 'reef-shark' })], points: 2, earned: 11 });

    expect(useAppStore.getState().sellFish('s')).toMatchObject({ ok: true, value: 10 });

    expect(ids()).toEqual(['a']);
    expect(useAppStore.getState().points).toBe(12);
    expect(useAppStore.getState().earned).toBe(11);
  });

  it('refuses an unwell animal and changes nothing', () => {
    useAppStore.setState({ fish: [animal('ill', 0, { health: 'sick' })] });
    const before = useAppStore.getState();

    expect(before.sellFish('ill')).toEqual({ ok: false, reason: 'unwell' });
    expect(useAppStore.getState()).toBe(before);
  });

  it('never makes the tank smaller, and neither does merging', () => {
    useAppStore.setState({ fish: [animal('a'), animal('b'), animal('c'), animal('d'), animal('e')], earned: 5 });
    useAppStore.getState().mergeFish(['a', 'b', 'c'], 1000);
    for (const id of ids()) useAppStore.getState().sellFish(id);

    expect(ids()).toEqual([]);
    expect(useAppStore.getState().earned).toBe(5);
    // 5 earned is two extra squares.
    expect(useAppStore.getState().toggleTankSquare([3, 0]).ok).toBe(true);
    expect(useAppStore.getState().toggleTankSquare([3, 1]).ok).toBe(true);
    expect(useAppStore.getState().tank.cells).toHaveLength(8);
  });

  it('can be undone once, and the animal goes back in order of birth', () => {
    useAppStore.setState({ fish: [animal('a', 1), animal('b', 2), animal('c', 3)], points: 4 });
    useAppStore.getState().sellFish('b');

    expect(useAppStore.getState().undoSale()).toBe(true);
    expect(ids()).toEqual(['a', 'b', 'c']);
    expect(useAppStore.getState().points).toBe(4);

    expect(useAppStore.getState().undoSale()).toBe(false);
    expect(ids()).toEqual(['a', 'b', 'c']);
    expect(useAppStore.getState().points).toBe(4);
  });

  it('cannot be undone when the points are no longer there', () => {
    useAppStore.setState({ fish: [animal('s', 0, { speciesId: 'reef-shark' })] });
    useAppStore.getState().sellFish('s');
    useAppStore.setState({ points: 9 });

    expect(useAppStore.getState().undoSale()).toBe(false);
    expect(ids()).toEqual([]);
    expect(useAppStore.getState().points).toBe(9);
  });

  // Plenty of points are left in both, so only having spent some can refuse the undo.
  it.each([
    ['a kind', () => useAppStore.getState().buySpecies(GOLDEN_KOI_SPECIES_ID)],
    ['a thing', () => useAppStore.getState().placeThing('coral', [0, 0])],
  ])('cannot be undone after buying %s', (_name, buy) => {
    useAppStore.setState({ fish: [animal('a')], points: 100 });
    useAppStore.getState().sellFish('a');
    expect(buy()).toEqual({ ok: true });
    const points = useAppStore.getState().points;

    expect(useAppStore.getState().undoSale()).toBe(false);
    expect(ids()).toEqual([]);
    expect(useAppStore.getState().points).toBe(points);
  });
});

describe('buying', () => {
  it('pays once for a double tap, and the new kind hatches next', () => {
    useAppStore.setState({ points: 100 });

    const first = useAppStore.getState().buySpecies(GOLDEN_KOI_SPECIES_ID);
    const second = useAppStore.getState().buySpecies(GOLDEN_KOI_SPECIES_ID);

    expect(first).toEqual({ ok: true });
    expect(second).toEqual({ ok: false, reason: 'already-yours' });
    const { points, entitlements, settings } = useAppStore.getState();
    expect(points).toBe(70);
    expect(entitlements.unlockedSpeciesIds).toEqual(['coral-tetra', 'golden-koi']);
    expect(settings.activeSpeciesId).toBe('golden-koi');
  });

  it('says how many points are missing and changes nothing', () => {
    useAppStore.setState({ points: 29 });
    const before = useAppStore.getState();

    expect(before.buySpecies(GOLDEN_KOI_SPECIES_ID)).toEqual({ ok: false, reason: 'too-dear', missing: 1 });
    expect(useAppStore.getState()).toBe(before);
  });

  it('refuses a kind that is not in the catalog', () => {
    useAppStore.setState({ points: 100 });

    expect(useAppStore.getState().buySpecies('snake').ok).toBe(false);
    expect(useAppStore.getState().points).toBe(100);
    expect(useAppStore.getState().entitlements.unlockedSpeciesIds).toEqual(['coral-tetra']);
  });

  it('pays once for a double tap on a thing', () => {
    useAppStore.setState({ points: 20 });

    useAppStore.getState().placeThing('pot', [1, 0]);
    expect(useAppStore.getState().placeThing('pot', [1, 0])).toEqual({ ok: false, reason: 'already-yours' });

    expect(useAppStore.getState().points).toBe(8);
    expect(useAppStore.getState().tank.decor).toEqual({ '1,0': 'pot' });
  });

  it('keeps what you replace, and puts a spare one down for free', () => {
    useAppStore.setState({ points: 8 });
    useAppStore.getState().placeThing('coral', [0, 0]);
    useAppStore.getState().placeThing('star', [0, 0]);
    expect(useAppStore.getState().tank).toMatchObject({ decor: { '0,0': 'star' }, spare: { coral: 1 } });
    expect(useAppStore.getState().points).toBe(0);

    expect(useAppStore.getState().placeThing('coral', [1, 0])).toEqual({ ok: true });
    expect(useAppStore.getState().tank.decor).toEqual({ '0,0': 'star', '1,0': 'coral' });
    expect(useAppStore.getState().tank.spare).toEqual({});
    expect(useAppStore.getState().points).toBe(0);
  });

  it('gives back the thing on a square that is taken away', () => {
    useAppStore.setState({ points: 10 });
    useAppStore.getState().placeThing('coral', [2, 1]);
    useAppStore.getState().placeThing('star', [0, 0]);

    expect(useAppStore.getState().toggleTankSquare([2, 1]).ok).toBe(true);

    expect(useAppStore.getState().tank.decor).toEqual({ '0,0': 'star' });
    expect(useAppStore.getState().tank.spare).toEqual({ coral: 1 });
    expect(useAppStore.getState().points).toBe(2);
  });
});
