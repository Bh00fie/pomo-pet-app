/**
 * Joining what two devices did with the same tank, so nobody loses an animal or a minute.
 *
 * It compares three tanks: `base` is what both sides last agreed on, `here` is this device now, and
 * `there` is the account now. What changed here since `base` is done again on top of `there`. So points
 * and minutes are never copied over each other, only the difference is added, and an animal that is
 * missing on one side was either sold there or is new on the other side: `base` tells which.
 *
 * The first time you log in there is no `base`. Then it is an empty tank, and the two are added up.
 *
 * Pure: no React, no store, no internet.
 */
import { TIMER } from '@/config';
import { longestRow } from '@/features/past/past';
import { SPECIES_ORDER, STARTER_SPECIES_ID, type Fish, type SpeciesId } from '@/features/pet/model';
import { fishValue } from '@/features/pet/value';
import { speciesPrice } from '@/features/shop/shop';
import { toLocalDateString } from '@/features/streak';
import { STARTER_CELLS } from '@/features/tank/plan';
import { THINGS, type Decor, type SpareThings, type ThingId } from '@/features/tank/things';
import type { Egg, PersistedState, Settings, Stats, Tank } from '@/store/types';

/** Settings about you. Day or night, haptics, motion and notifications belong to a device. */
const SHARED = ['workMinutes', 'shortBreakMinutes', 'longBreakMinutes', 'activeSpeciesId'] as const;
type SharedSettings = Pick<Settings, (typeof SHARED)[number]>;

/** What an account keeps. */
export type AccountTank = Omit<PersistedState, 'settings' | 'synced'> & { settings: SharedSettings };

/** What a device has before anything happened on it. */
export const EMPTY_TANK: AccountTank = {
  fish: [],
  eggs: [],
  points: 0,
  earned: 0,
  settings: {
    workMinutes: TIMER.defaultWorkMinutes,
    shortBreakMinutes: TIMER.defaultShortBreakMinutes,
    longBreakMinutes: TIMER.defaultLongBreakMinutes,
    activeSpeciesId: STARTER_SPECIES_ID,
  },
  stats: {
    totalFocusMs: 0,
    completedSessions: 0,
    abandonedSessions: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastCompletedLocalDate: null,
    focusMsByDate: {},
  },
  entitlements: { unlockedSpeciesIds: [STARTER_SPECIES_ID] },
  tank: { cells: [...STARTER_CELLS], decor: {}, spare: {} },
  onboardingCompletedAt: null,
};

const byBirth = (a: Fish, b: Fish) => a.bornAt - b.bornAt || (a.id < b.id ? -1 : 1);
const byLaying = (a: Egg, b: Egg) => a.laidAt - b.laidAt || (a.id < b.id ? -1 : 1);

/** Takes from the app's state what belongs in an account, always in the same order. */
export function toAccount(s: Omit<PersistedState, 'settings' | 'synced'> & { settings: SharedSettings }): AccountTank {
  return {
    fish: [...s.fish].sort(byBirth),
    eggs: [...s.eggs].sort(byLaying),
    points: s.points,
    earned: s.earned,
    settings: {
      workMinutes: s.settings.workMinutes,
      shortBreakMinutes: s.settings.shortBreakMinutes,
      longBreakMinutes: s.settings.longBreakMinutes,
      activeSpeciesId: s.settings.activeSpeciesId,
    },
    stats: s.stats,
    entitlements: { unlockedSpeciesIds: inCatalogOrder(s.entitlements.unlockedSpeciesIds) },
    tank: s.tank,
    onboardingCompletedAt: s.onboardingCompletedAt,
  };
}

/** Puts it back into the app. The settings of the device stay as they are. */
export function fromAccount(account: AccountTank, settings: Settings): Omit<PersistedState, 'synced'> {
  return { ...account, settings: { ...settings, ...account.settings } };
}

/** The same text for the same tank, whatever the order of the keys. */
export function asText(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) =>
    v !== null && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
      : v,
  );
}
export const isSame = (a: unknown, b: unknown): boolean => asText(a) === asText(b);

const inCatalogOrder = (ids: Iterable<SpeciesId>): SpeciesId[] => {
  const has = new Set(ids);
  return SPECIES_ORDER.filter((id) => has.has(id));
};

/** The side that changed wins. `both` decides when both did. */
function pick<T>(base: T, here: T, there: T, both: (here: T, there: T) => T = (h) => h): T {
  if (isSame(here, base)) return there;
  if (isSame(there, base) || isSame(here, there)) return here;
  return both(here, there);
}

/** Adds what changed here to what is there. Never below zero: two devices can spend the same points. */
const add = (base: number, here: number, there: number) => Math.max(0, there + here - base);

function addPerKey(base: Record<string, number>, here: Record<string, number>, there: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const key of [...new Set([...Object.keys(here), ...Object.keys(there)])].sort()) {
    const n = add(base[key] ?? 0, here[key] ?? 0, there[key] ?? 0);
    if (n > 0) out[key] = n;
  }
  return out;
}

function joinById<T extends { id: string }>(base: readonly T[], here: readonly T[], there: readonly T[]): T[] {
  const known = new Map(base.map((x) => [x.id, x]));
  const other = new Map(there.map((x) => [x.id, x]));
  const out: T[] = [];
  for (const mine of here) {
    const theirs = other.get(mine.id);
    other.delete(mine.id);
    const before = known.get(mine.id);
    if (theirs) out.push(before ? pick(before, mine, theirs) : mine);
    else if (!before) out.push(mine); // new here; else it was sold or merged there
  }
  for (const theirs of other.values()) if (!known.has(theirs.id)) out.push(theirs);
  return out;
}

function joinStats(base: Stats, here: Stats, there: Stats): Stats {
  const focusMsByDate = addPerKey(base.focusMsByDate, here.focusMsByDate, there.focusMsByDate);
  const last = Object.keys(focusMsByDate).at(-1) ?? null;
  // Monday and Tuesday here and Wednesday there are three in a row, and neither side knows it.
  const both = !isSame(base.focusMsByDate, here.focusMsByDate) && !isSame(base.focusMsByDate, there.focusMsByDate);
  return {
    totalFocusMs: add(base.totalFocusMs, here.totalFocusMs, there.totalFocusMs),
    completedSessions: add(base.completedSessions, here.completedSessions, there.completedSessions),
    abandonedSessions: add(base.abandonedSessions, here.abandonedSessions, there.abandonedSessions),
    focusMsByDate,
    lastCompletedLocalDate: both ? last : pick(base.lastCompletedLocalDate, here.lastCompletedLocalDate, there.lastCompletedLocalDate),
    currentStreak: both ? rowEndingAt(focusMsByDate, last) : pick(base.currentStreak, here.currentStreak, there.currentStreak),
    longestStreak: both
      ? Math.max(here.longestStreak, there.longestStreak, longestRow(focusMsByDate))
      : pick(base.longestStreak, here.longestStreak, there.longestStreak),
  };
}

/** Days in a row up to and including `last`. */
function rowEndingAt(days: Record<string, number>, last: string | null): number {
  if (!last) return 0;
  const [y, m, d] = last.split('-').map(Number) as [number, number, number];
  let n = 0;
  while ((days[toLocalDateString(new Date(y, m - 1, d - n))] ?? 0) > 0) n += 1;
  return n;
}

/** How many of each thing you own, standing or not. */
function owned(tank: Pick<Tank, 'decor' | 'spare'>): Record<string, number> {
  const count: Record<string, number> = { ...tank.spare };
  for (const id of Object.values(tank.decor)) count[id] = (count[id] ?? 0) + 1;
  return count;
}

function joinTank(base: Tank, here: Tank, there: Tank, first: boolean): Tank {
  const left = addPerKey(owned(base), owned(here), owned(there));
  const layout = ({ cells, decor }: Tank) => ({ cells, decor });
  const { cells, decor } = pick(layout(base), layout(here), layout(there), (h, t) => (first ? t : h));
  const stands: Record<string, ThingId> = {};
  for (const [square, id] of Object.entries(decor)) {
    if (!left[id]) continue;
    left[id] -= 1;
    stands[square] = id;
  }
  const spare: Partial<Record<ThingId, number>> = {};
  for (const { id } of THINGS) if (left[id]) spare[id] = left[id];
  return { cells, decor: stands as Decor, spare: spare as SpareThings };
}

/** `base` is `null` the first time a device logs in to an account. */
export function joinTanks(base: AccountTank | null, here: AccountTank, there: AccountTank): AccountTank {
  const first = base === null;
  const b = base ?? EMPTY_TANK;

  // An egg that both sides opened is one animal, but both counted it.
  const open = (tank: AccountTank) => new Set(tank.eggs.map((egg) => egg.id));
  const [eggsHere, eggsThere] = [open(here), open(there)];
  const openedTwice = b.eggs.filter((egg) => !eggsHere.has(egg.id) && !eggsThere.has(egg.id));

  const [hadSpecies, speciesHere, speciesThere] = [b, here, there].map((t) => new Set(t.entitlements.unlockedSpeciesIds)) as [Set<SpeciesId>, Set<SpeciesId>, Set<SpeciesId>];
  // A kind that both sides bought is yours once, so one of the two gets its points back.
  const boughtTwice = SPECIES_ORDER.filter((id) => !hadSpecies.has(id) && speciesHere.has(id) && speciesThere.has(id));
  const species = SPECIES_ORDER.filter((id) => (speciesHere.has(id) && speciesThere.has(id)) || (hadSpecies.has(id) ? false : speciesHere.has(id) || speciesThere.has(id)));

  return toAccount({
    fish: joinById(b.fish, here.fish, there.fish),
    eggs: joinById(b.eggs, here.eggs, there.eggs),
    points: add(b.points, here.points, there.points) + boughtTwice.reduce((sum, id) => sum + speciesPrice(id), 0),
    earned: Math.max(0, add(b.earned, here.earned, there.earned) - openedTwice.reduce((sum, egg) => sum + fishValue(egg), 0)),
    settings: Object.fromEntries(
      SHARED.map((key) => [key, pick<unknown>(b.settings[key], here.settings[key], there.settings[key], (h, t) => (first ? t : h))]),
    ) as unknown as SharedSettings,
    stats: joinStats(b.stats, here.stats, there.stats),
    entitlements: { unlockedSpeciesIds: species.includes(STARTER_SPECIES_ID) ? species : [STARTER_SPECIES_ID, ...species] },
    tank: joinTank(b.tank, here.tank, there.tank, first),
    onboardingCompletedAt: pick(b.onboardingCompletedAt, here.onboardingCompletedAt, there.onboardingCompletedAt, (h, t) => (h === null || t === null ? null : Math.min(h, t))),
  });
}
