/** When the app saves, what logging out does, and what happens without internet. The account is pretend. */
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Fish } from '@/features/pet/model';
import { SCHEMA_VERSION, useAppStore } from '@/store';
import type { AccountUser, Cloud } from '../cloud';
import { connect, deleteAccount, logOut, lookAgain, MEMORY_KEY, resume, useAccountStore } from '../engine';
import type { CloudTank } from '../sync';

const ME: AccountUser = { uid: 'me', email: 'me@example.com', hasPassword: true };
const mock = {
  records: {} as Record<string, CloudTank>,
  online: true,
  seen: (_: AccountUser | null) => {},
  saves: 0,
  opened: 0,
};
const online = () => { if (!mock.online) throw Object.assign(new Error('offline'), { code: 'unavailable' }); };

jest.mock('../cloud', () => ({
  accountsWork: true,
  openCloud: async (): Promise<Cloud> => {
    mock.opened += 1;
    return {
      watch: (seen) => { mock.seen = seen; return () => {}; },
      logIn: async () => mock.seen(ME),
      signUp: async () => mock.seen(ME),
      withGoogle: async () => {},
      sendNewPassword: async () => {},
      logOut: async () => mock.seen(null),
      confirm: async (password) => { if (password !== 'right') throw Object.assign(new Error(), { code: 'auth/wrong-password' }); },
      deleteAccount: async () => { online(); delete mock.records.me; mock.seen(null); },
      load: async (uid) => { online(); return mock.records[uid] ?? null; },
      save: async (uid, tank) => {
        online();
        if (tank.rev !== (mock.records[uid]?.rev ?? 0) + 1) return 'newer';
        mock.records[uid] = tank;
        mock.saves += 1;
        return 'saved';
      },
    };
  },
}));

const fish = (id: string): Fish => ({ id, speciesId: 'coral-tetra', stage: 'fry', health: 'healthy', bornAt: 1 }) as Fish;
const app = () => useAppStore.getState();
const account = () => useAccountStore.getState();
const saved = () => JSON.parse(mock.records.me!.state) as { fish: Fish[]; points: number };
const wait = (ms: number) => jest.advanceTimersByTimeAsync(ms);

beforeAll(() => { jest.useFakeTimers(); });
afterAll(() => jest.useRealTimers());
beforeEach(async () => {
  mock.online = true;
  await wait(2000);
  if (account().user) await logOut({ anyway: true });
  await AsyncStorage.clear();
  mock.records = {};
  mock.saves = 0;
  app().resetAll();
  useAppStore.setState({ hydrated: true, synced: null, fish: [fish('a')], onboardingCompletedAt: 5 });
});

it('does not contact anybody for somebody without an account', async () => {
  const before = mock.opened;
  await resume();
  expect(mock.opened).toBe(before);
});

it('saves the tank when you log in, and again shortly after a change', async () => {
  await (await connect()).logIn('', '');
  await wait(10);
  expect(account()).toMatchObject({ user: ME, state: 'saved' });
  expect(saved().fish).toHaveLength(1);
  expect(mock.records.me!.v).toBe(SCHEMA_VERSION);

  app().debugAddPoints(50);
  app().debugAddPoints(50);
  await wait(2000);
  expect(mock.saves).toBe(1);
  await wait(1000);
  expect(mock.saves).toBe(2); // both changes in one save
  expect(saved().points).toBe(100);

  await wait(300_000);
  expect(mock.saves).toBe(2); // only looking changes nothing
});

it('takes over what another device did', async () => {
  await (await connect()).logIn('', '');
  await wait(10);
  const other = saved();
  mock.records.me = { ...mock.records.me!, rev: 2, state: JSON.stringify({ ...other, points: 7 }) };
  await wait(31_000);
  expect(app().points).toBe(7);
  expect(app().fish).toHaveLength(1);
});

it('says so without internet, and tries again by itself', async () => {
  await (await connect()).logIn('', '');
  await wait(10);
  mock.online = false;
  app().debugAddPoints(50);
  await wait(3000);
  expect(account().state).toBe('offline');
  expect(app().points).toBe(50);
  mock.online = true;
  await wait(11_000);
  expect(account().state).toBe('saved');
  expect(saved().points).toBe(50);
});

it('logs out with an empty tank, and the account still has everything', async () => {
  await (await connect()).logIn('', '');
  await wait(10);
  app().debugAddPoints(50); // not saved yet
  expect(await logOut()).toBe('out');
  await wait(2000);
  expect(saved()).toMatchObject({ points: 50, fish: [{ id: 'a' }] });
  expect(app()).toMatchObject({ fish: [], points: 0, synced: null, onboardingCompletedAt: null });
  expect(await AsyncStorage.getItem(MEMORY_KEY)).toBeNull();
  expect(account()).toMatchObject({ user: null, expired: null });

  await (await connect()).logIn('', '');
  await wait(10);
  expect(app()).toMatchObject({ points: 50, fish: [{ id: 'a' }], onboardingCompletedAt: 5 });
});

it('does not log out when something would be lost', async () => {
  await (await connect()).logIn('', '');
  await wait(10);
  mock.online = false;
  app().debugAddPoints(50);
  expect(await logOut()).toBe('not-saved');
  expect(account().user).toEqual(ME);
  expect(app().points).toBe(50);
});

it('keeps the tank when the login runs out, and adds nothing twice when you log in again', async () => {
  await (await connect()).logIn('', '');
  await wait(10);
  mock.seen(null);
  await wait(1500);
  expect(account()).toMatchObject({ user: null, expired: 'me@example.com' });
  app().debugAddPoints(50);
  await wait(60_000);
  expect(saved().points).toBe(0);
  await (await connect()).logIn('', '');
  await wait(10);
  expect(saved()).toMatchObject({ points: 50, fish: [{ id: 'a' }] });
});

it('deletes the account only with the right password, and keeps the tank here', async () => {
  await (await connect()).logIn('', '');
  await wait(10);
  await expect(deleteAccount('wrong')).rejects.toMatchObject({ code: 'auth/wrong-password' });
  expect(mock.records.me).toBeDefined();
  await deleteAccount('right');
  await wait(60_000);
  expect(mock.records.me).toBeUndefined();
  expect(app()).toMatchObject({ fish: [{ id: 'a' }], synced: null });
  expect(account().user).toBeNull();
});

it('never puts the tank back in an account that was deleted on another device', async () => {
  await (await connect()).logIn('', '');
  await wait(10);
  delete mock.records.me;
  app().debugAddPoints(50);
  lookAgain();
  await wait(60_000);
  expect(mock.records.me).toBeUndefined();
  expect(account()).toMatchObject({ user: null, expired: null });
  expect(app()).toMatchObject({ points: 50, fish: [{ id: 'a' }] });
});

it('starting all over empties the account too', async () => {
  await (await connect()).logIn('', '');
  await wait(10);
  app().resetAll();
  await wait(3000);
  expect(saved()).toMatchObject({ fish: [], points: 0 });
});

it('starts Firebase only for an account, not with the app', () => {
  // On a phone it is in the same file as the rest, so only a `require` in a function keeps it asleep.
  const { readFileSync } = jest.requireActual<typeof import('node:fs')>('node:fs');
  const read = (file: string) => readFileSync(`${__dirname}/../${file}`, 'utf8');
  for (const file of ['engine.ts', 'AccountPanel.tsx', 'cloud.ts', 'cloud.web.ts', 'useAccountSync.ts', 'useAccountSync.web.ts']) {
    expect(read(file)).not.toMatch(/from '(firebase|\.\/firebase|\.\/login)/);
  }
});
