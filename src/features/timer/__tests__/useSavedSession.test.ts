/** A refresh or a restart in the middle of a session, with the real stores and a pretend storage. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';

import { useSessionReward } from '@/features/pet';
import { useAppStore } from '@/store';
import { leavingCounts } from '../leaving';
import { createTimerState } from '../machine';
import { cancelSessionEndNotification } from '../notifications';
import { SESSION_KEY } from '../savedSession';
import { tabId } from '../tabId';
import { useSavedSession } from '../useSavedSession';
import { useTimerStore } from '../useTimerStore';

jest.mock('../notifications', () => ({
  __esModule: true,
  configureNotificationHandler: jest.fn(),
  scheduleSessionEndNotification: jest.fn().mockResolvedValue('planned'),
  cancelSessionEndNotification: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../leaving', () => ({ leavingCounts: jest.fn(() => false) }));
jest.mock('../tabId', () => ({ tabId: jest.fn(() => 'first') }));

const MINUTE = 60_000;
const NOON = new Date(2027, 0, 5, 12, 0, 0).getTime();
const inComputer = () => (leavingCounts as jest.Mock).mockReturnValue(false);
const onPhone = () => (leavingCounts as jest.Mock).mockReturnValue(true);
const inTab = (name: string) => (tabId as jest.Mock).mockReturnValue(name);
const timer = () => useTimerStore.getState().timer;
const eggs = () => useAppStore.getState().eggs;
const onDisk = async () => JSON.parse((await AsyncStorage.getItem(SESSION_KEY)) ?? 'null');

const open = () => renderHook(() => {
  useSessionReward();
  return useSavedSession();
});
/** The page or the app is gone: nothing in memory survives, what was saved does. */
async function close(view: Awaited<ReturnType<typeof open>>) {
  await view.unmount();
  useTimerStore.setState({ timer: createTimerState('focus', 25 * MINUTE), notificationId: null, backgroundedAt: null, leftEarly: false });
}
const wait = (ms: number) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });

beforeEach(async () => {
  jest.useFakeTimers({ now: NOON });
  jest.clearAllMocks();
  await AsyncStorage.clear();
  inComputer();
  inTab('first');
  useAppStore.setState((s) => ({ hydrated: true, eggs: [], fish: [], settings: { ...s.settings, workMinutes: 25 }, stats: { ...s.stats, focusMsByDate: {}, sessionsCompleted: 0 } }));
  useTimerStore.setState({ timer: createTimerState('focus', 25 * MINUTE), notificationId: null, backgroundedAt: null, leftEarly: false });
});
afterEach(() => jest.useRealTimers());

it('goes on with the session after a refresh, and gives one egg at the end', async () => {
  const before = await open();
  await act(async () => useTimerStore.getState().start());
  await wait(10 * MINUTE);
  await close(before);
  expect(timer().status).toBe('idle');

  const after = await open();
  expect(after.result.current).toBe(true);
  expect(timer()).toMatchObject({ status: 'running', endsAt: NOON + 25 * MINUTE });

  await wait(15 * MINUTE);
  await act(async () => useTimerStore.getState().tick());
  expect(eggs()).toHaveLength(1);
  expect(await onDisk()).toBeNull();
  await close(after);

  await open(); // Another refresh does not give it again.
  expect(timer().status).toBe('idle');
  expect(eggs()).toHaveLength(1);
});

it('keeps a paused session paused', async () => {
  const before = await open();
  await act(async () => useTimerStore.getState().start());
  await wait(5 * MINUTE);
  await act(async () => useTimerStore.getState().pause());
  await close(before);
  await wait(60 * MINUTE);
  await open();
  expect(timer()).toMatchObject({ status: 'paused', pausedRemainingMs: 20 * MINUTE });
});

it('on a computer it may have ended while the browser was closed, and counts for the day it ended', async () => {
  jest.setSystemTime(new Date(2027, 0, 5, 23, 30, 0));
  const before = await open();
  await act(async () => useTimerStore.getState().start());
  await wait(MINUTE);
  await close(before);
  jest.setSystemTime(new Date(2027, 0, 6, 9, 0, 0));
  const after = await open();
  expect(eggs()).toHaveLength(1);
  expect(useAppStore.getState().stats.focusMsByDate).toEqual({ '2027-01-05': 25 * MINUTE });

  expect(await onDisk()).toBeNull();
  await close(after);
  await open(); // The next refresh does not give it again.
  expect(eggs()).toHaveLength(1);
});

it('on a phone a quick restart goes on, and a long one forgets the session without an egg', async () => {
  onPhone();
  let view = await open();
  await act(async () => useTimerStore.getState().start());
  await wait(MINUTE);
  await close(view);
  await wait(4000);
  view = await open();
  expect(timer().status).toBe('running');

  await close(view);
  await wait(30 * MINUTE);
  await open();
  expect(timer().status).toBe('idle');
  expect(eggs()).toHaveLength(0);
  expect(await onDisk()).toBeNull();
  expect(cancelSessionEndNotification).toHaveBeenCalledWith('planned');
});

it('does not move the moment you left while the app is in the background', async () => {
  onPhone();
  await open();
  await act(async () => useTimerStore.getState().start());
  await wait(MINUTE);
  await act(async () => useTimerStore.getState().noteBackgrounded());
  const { seenAt } = await onDisk();
  await wait(MINUTE);
  expect((await onDisk()).seenAt).toBe(seenAt);
});

it('leaves a session alone that another tab is running, and takes it when that tab is gone', async () => {
  const first = await open();
  await act(async () => useTimerStore.getState().start());
  await wait(MINUTE);
  await close(first);

  inTab('second');
  await wait(1000);
  const second = await open();
  expect(second.result.current).toBe(true);
  expect(timer().status).toBe('idle');
  expect((await onDisk()).tab).toBe('first'); // An idle tab does not throw away what the other one saved.

  await wait(6000);
  expect(timer().status).toBe('running');
  expect((await onDisk()).tab).toBe('second');
});

it('lets go when another tab turns out to have it too', async () => {
  await open();
  await act(async () => useTimerStore.getState().start());
  await wait(MINUTE);
  const saved = { ...(await onDisk()), tab: 'second' };
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify({ ...saved, seenAt: Date.now() }));
  await wait(2000);
  expect(timer().status).toBe('idle');
  expect((await onDisk()).tab).toBe('second');
  await wait(30 * MINUTE);
  expect(eggs()).toHaveLength(0);
});

it('waits until the animals are read back', async () => {
  const before = await open();
  await act(async () => useTimerStore.getState().start());
  await wait(MINUTE);
  await close(before);
  useAppStore.setState({ hydrated: false });
  const { result } = await open();
  await wait(5000);
  expect(result.current).toBe(false);
  expect(timer().status).toBe('idle');
  await act(async () => useAppStore.setState({ hydrated: true }));
  await wait(0);
  expect(result.current).toBe(true);
  expect(timer().status).toBe('running');
});

it('works without storage', async () => {
  jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('off'));
  const { result } = await open();
  expect(result.current).toBe(true);
  expect(timer().status).toBe('idle');
});
