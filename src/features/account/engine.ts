/**
 * Keeps this device and your account the same: who is logged in, when to exchange, and what the screen says
 * about it. The exchange itself is in `sync.ts`.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { create } from 'zustand';

import { APP } from '@/config';
import { useTimerStore } from '@/features/timer/useTimerStore';
import { migrate, SCHEMA_VERSION, useAppStore, type AppStore } from '@/store';
import { openCloud, type AccountUser, type Cloud } from './cloud';
import { EMPTY_TANK, fromAccount, toAccount, type AccountTank } from './join';
import { syncOnce, type Memory, type SyncResult } from './sync';

export const MEMORY_KEY = 'pomo-pet-account';
/** After a change it waits this long, so buying five things is one save. */
const AFTER_CHANGE_MS = 2500;
/** Another device may have done something. */
const LOOK_AGAIN_MS = 30_000;
const RETRY_MS = [10_000, 30_000, 60_000, 300_000];

interface AccountState {
  /** Who is logged in. */
  user: AccountUser | null;
  /** The email of the account this device belongs to while nobody is logged in: the login ran out. */
  expired: string | null;
  /** Firebase is there, so the buttons work. */
  ready: boolean;
  state: 'saving' | 'saved' | 'offline' | 'old-app';
}

export const useAccountStore = create<AccountState>(() => ({ user: null, expired: null, ready: false, state: 'saving' }));
const show = useAccountStore.setState;

const readMemory = async (): Promise<Memory | null> => {
  const text = await AsyncStorage.getItem(MEMORY_KEY);
  try {
    return text ? (JSON.parse(text) as Memory) : null;
  } catch {
    return null;
  }
};
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** One at a time, also over all tabs of the browser. */
let queue: Promise<unknown> = Promise.resolve();
function alone<T>(work: () => Promise<T>): Promise<T> {
  const locks = typeof navigator === 'undefined' ? undefined : (navigator as { locks?: { request: <R>(name: string, run: () => Promise<R>) => Promise<R> } }).locks;
  const mine = queue.then(() => (locks ? locks.request(MEMORY_KEY, work) : work()));
  queue = mine.catch(() => {});
  return mine;
}

/** Another tab may have put a new tank in place a moment ago, and this one has not heard of it yet. */
async function catchUp(): Promise<void> {
  if (Platform.OS !== 'web') return; // An app has no tabs.
  const text = await AsyncStorage.getItem(APP.storageKey);
  if (!text) return;
  const { state } = JSON.parse(text) as { state?: { synced?: string | null } };
  if ((state?.synced ?? null) !== useAppStore.getState().synced) await useAppStore.persist.rehydrate();
}

function put(tank: AccountTank, synced: string | null): void {
  useAppStore.setState({ ...fromAccount(tank, useAppStore.getState().settings), synced });
}

let cloud: Cloud | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let failures = 0;
let changed = false;

function later(ms: number): void {
  clearTimeout(timer);
  timer = setTimeout(() => void sync().catch(() => {}), ms);
}

/** Saves what is new here and takes what is new there. Throws when it did not work. */
export async function sync(): Promise<SyncResult | null> {
  const { user } = useAccountStore.getState();
  if (!cloud || !user) return null;
  const open = cloud;
  clearTimeout(timer);
  // Only looking whether there is something new does not say "Saving" every half a minute.
  if (changed || useAccountStore.getState().state !== 'saved') show({ state: 'saving' });
  try {
    changed = false;
    const result = await alone(async () => {
      await catchUp();
      return syncOnce({
        uid: user.uid,
        email: user.email,
        version: SCHEMA_VERSION,
        load: () => open.load(user.uid),
        save: (tank) => open.save(user.uid, tank),
        read: readMemory,
        write: (memory) => AsyncStorage.setItem(MEMORY_KEY, JSON.stringify(memory)),
        tank: () => ({ tank: toAccount(useAppStore.getState()), synced: useAppStore.getState().synced }),
        put,
        upgrade: (state, from) => toAccount(migrate(state, from)),
        newId,
      });
    });
    if (useAccountStore.getState().user?.uid !== user.uid) return null;
    failures = 0;
    if (result === 'gone') {
      await leave(open);
      return result;
    }
    show({ state: result });
    if (result === 'saved') later(changed ? AFTER_CHANGE_MS : LOOK_AGAIN_MS);
    return result;
  } catch (error) {
    if (useAccountStore.getState().user?.uid === user.uid) {
      show({ state: 'offline' });
      later(RETRY_MS[Math.min(failures, RETRY_MS.length - 1)]!);
      failures += 1;
    }
    throw error;
  }
}

/** The account is gone. What is on this device stays, as a tank without an account. */
async function leave(open: Cloud): Promise<void> {
  await alone(async () => {
    clearTimeout(timer);
    await open.logOut();
    useAppStore.setState({ synced: null });
    await AsyncStorage.removeItem(MEMORY_KEY);
    show({ user: null, expired: null });
  });
}

const KEPT = ['fish', 'eggs', 'points', 'earned', 'stats', 'entitlements', 'tank', 'settings', 'onboardingCompletedAt'] as const;
function noticeChange(now: AppStore, before: AppStore): void {
  // `synced` changes only when an exchange puts its result in place. That is not news.
  if (now.synced !== before.synced || !useAccountStore.getState().user) return;
  if (KEPT.every((key) => now[key] === before[key])) return;
  changed = true;
  if (useAccountStore.getState().state !== 'old-app') later(AFTER_CHANGE_MS);
}

let watching = false;
/** Fetches Firebase and finds out who is logged in. Safe to call often. */
export async function connect(): Promise<Cloud> {
  cloud = await openCloud();
  if (!watching) {
    watching = true;
    useAppStore.subscribe(noticeChange);
    cloud.watch((user) => {
      const before = useAccountStore.getState().user;
      show({ user, ready: true, expired: null });
      if (user) {
        if (before?.uid !== user.uid) void sync().catch(() => {});
        return;
      }
      clearTimeout(timer);
      // The login ran out, or you logged out, also in another tab. Then the memory is gone in a moment.
      setTimeout(() => {
        void readMemory().then((memory) => {
          if (memory && !useAccountStore.getState().user) show({ expired: memory.email ?? 'your account' });
        });
      }, 1000);
    });
  }
  return cloud;
}

/** When the app opens. Somebody without an account never contacts Google. */
export async function resume(): Promise<void> {
  if (await readMemory()) await connect();
}

/** You look at the page again, or the internet is back. */
export const lookAgain = (): void => {
  if (useAccountStore.getState().user) void sync().catch(() => {});
};
/** You look away. Save what is not saved yet, because the page may be closed. */
export const lookAway = (): void => {
  if (changed) void sync().catch(() => {});
};

/** `not-saved`: there is something on this device that did not reach the account, and it would be lost. */
export async function logOut({ anyway = false } = {}): Promise<'out' | 'not-saved'> {
  if (!anyway) {
    const result = await sync().catch(() => 'offline' as const);
    if (result === 'gone') return 'out';
    if (result === 'offline' || result === 'old-app') return 'not-saved';
  }
  const open = await connect();
  await alone(async () => {
    clearTimeout(timer);
    // The memory goes last. Without it, the same tank would be added to the account a second time.
    await open.logOut();
    useTimerStore.getState().reset({ mode: 'focus' });
    // The tank is safe in the account. The next person here starts with an empty one.
    put(EMPTY_TANK, null);
    await AsyncStorage.removeItem(MEMORY_KEY);
    show({ user: null, expired: null });
  });
  return 'out';
}

/** Deletes the account and the tank in it. What is on this device stays, as a tank without an account. */
export async function deleteAccount(password: string | null): Promise<void> {
  const open = await connect();
  await open.confirm(password);
  await alone(() => open.deleteAccount());
  await leave(open);
}
