import { Platform } from 'react-native';

import { ACCOUNTABILITY } from '@/config';
import { leavingCounts } from '../leaving';
import { createTimerState } from '../machine';
import { useTimerStore } from '../useTimerStore';

jest.mock('../notifications', () => ({
  __esModule: true,
  scheduleSessionEndNotification: jest.fn().mockResolvedValue(null),
  cancelSessionEndNotification: jest.fn().mockResolvedValue(undefined),
}));

const MINUTE = 60_000;
const NOW = 1_700_000_000_000;
const os = Platform.OS;
const matchMedia = window.matchMedia;

/** What the browser answers when asked whether you point with a mouse. */
function device(platform: typeof Platform.OS, mouse?: boolean) {
  Platform.OS = platform;
  window.matchMedia = (mouse === undefined ? undefined : (query: string) => ({ matches: mouse && query.includes('fine') })) as typeof window.matchMedia;
}

beforeEach(() => {
  jest.spyOn(Date, 'now').mockReturnValue(NOW);
  useTimerStore.setState({ timer: createTimerState('focus', 25 * MINUTE), backgroundedAt: null, lastPenaltyToken: 0, leftEarly: false });
});
afterEach(() => {
  Platform.OS = os;
  window.matchMedia = matchMedia;
  jest.restoreAllMocks();
});

it.each([
  ['the app on an iPhone', 'ios', undefined, true],
  ['the app, whatever the screen says about a mouse', 'ios', true, true],
  ["a phone's browser", 'web', false, true],
  ['a browser too old to say', 'web', undefined, true],
  ['a computer', 'web', true, false],
] as const)('leaving counts on %s', (_name, platform, mouse, counts) => {
  device(platform, mouse);
  expect(leavingCounts()).toBe(counts);
});

/** Away for the whole session: past the grace time, and past the end. */
function awayForAll() {
  const { start, noteBackgrounded, tick, resolveForeground } = useTimerStore.getState();
  start();
  noteBackgrounded(NOW + 1000);
  tick(NOW + 25 * MINUTE + 500);
  const hidden = useTimerStore.getState().timer.status;
  resolveForeground(NOW + 40 * MINUTE);
  return hidden;
}

it('finishes the session in a hidden tab on a computer, with no penalty', () => {
  device('web', true);
  expect(awayForAll()).toBe('completed');
  expect(useTimerStore.getState()).toMatchObject({ timer: { status: 'completed' }, lastPenaltyToken: 0, leftEarly: false });
});

it('carries on after a while in another tab on a computer', () => {
  device('web', true);
  const { start, noteBackgrounded, resolveForeground } = useTimerStore.getState();
  start();
  noteBackgrounded(NOW + 1000);
  resolveForeground(NOW + 1000 + ACCOUNTABILITY.backgroundGraceMs * 10);
  expect(useTimerStore.getState()).toMatchObject({ timer: { status: 'running' }, lastPenaltyToken: 0 });
});

it("still punishes the same thing in a phone's browser", () => {
  device('web', false);
  expect(awayForAll()).toBe('running');
  expect(useTimerStore.getState()).toMatchObject({ timer: { status: 'abandoned' }, lastPenaltyToken: 1, leftEarly: true });
});
