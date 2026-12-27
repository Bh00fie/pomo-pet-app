/**
 * The home screen, as the user presses it. The 3D tank itself is replaced by a stand-in that
 * remembers what the screen asked for and lets a test send the messages a finger would cause, so
 * these check the whole path from a press to the store and back to the tank.
 */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { AppState } from 'react-native';

import type { TankViewProps } from '../TankView';

let mockTank: TankViewProps;
jest.mock('../TankView', () => ({
  __esModule: true,
  TankView: (props: TankViewProps) => {
    mockTank = props;
    return null;
  },
}));
jest.mock('@shopify/react-native-skia', () => ({ __esModule: true, Canvas: () => null, Group: () => null, Path: () => null }));
jest.mock('expo-router', () => ({
  __esModule: true,
  useFocusEffect: (effect: () => void | (() => void)) => require('react').useEffect(effect, [effect]),
}));
jest.mock('@/features/timer/notifications', () => ({
  __esModule: true,
  configureNotificationHandler: jest.fn(),
  scheduleSessionEndNotification: jest.fn().mockResolvedValue('id'),
  cancelSessionEndNotification: jest.fn().mockResolvedValue(undefined),
}));

import { useLeaveEarlyPenalty, useSessionReward } from '@/features/pet';
import type { Fish, Stage } from '@/features/pet/model';
import { useTimerStore } from '@/features/timer';
import { createTimerState } from '@/features/timer/machine';
import { useAppStore } from '@/store';
import { ThemeProvider } from '@/theme';
import type { TankMessage } from '../protocol';
import { TankScreen } from '../TankScreen';

const MINUTE = 60_000;
/** Noon in New York, where the tests run, so automatic means day. */
const NOON = new Date(2026, 11, 26, 12, 0, 0).getTime();

function App() {
  useSessionReward();
  useLeaveEarlyPenalty();
  return (
    <ThemeProvider>
      <TankScreen />
    </ThemeProvider>
  );
}

const animal = (id: string, speciesId = 'clownfish', stage: Stage = 'fry', health: Fish['health'] = 'healthy'): Fish => ({ id, speciesId, stage, bornAt: 1, health });
const store = () => useAppStore.getState();
const pass = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });
const say = (message: TankMessage) => act(async () => mockTank.onMessage(message));
const press = (label: string) => fireEvent.press(screen.getByLabelText(label));
const appState = (next: 'active' | 'background') =>
  act(async () => {
    const listeners = (AppState.addEventListener as jest.Mock).mock.calls.filter(([event]) => event === 'change');
    listeners.forEach(([, listener]) => listener(next));
  });

beforeEach(() => {
  // Two timers can be due at the same moment here (the screen's and the root's). Jest's clock trips
  // over itself when the first one clears the second in a faked microtask, so leave those real.
  jest.useFakeTimers({ now: NOON, doNotFake: ['queueMicrotask', 'nextTick'] });
  (AppState.addEventListener as jest.Mock).mockClear();
  store().resetAll();
  useAppStore.setState({ hydrated: true });
  useTimerStore.setState({ timer: createTimerState('focus', 25 * MINUTE), backgroundedAt: null, lastPenaltyToken: 0, leftEarly: false });
});
afterEach(() => jest.useRealTimers());

describe('a session', () => {
  it('starts, counts down, and hatches the animal it promised', async () => {
    await render(<App />);
    expect(screen.getByLabelText('25:00 left')).toBeTruthy();
    expect(screen.getByText('Hatches a Coral Tetra Fry')).toBeTruthy();
    expect(mockTank.want.egg).toBe(true);

    await press('Start');
    await pass(10 * MINUTE);
    expect(screen.getByLabelText('15:00 left')).toBeTruthy();
    expect(mockTank.want.rock).toBe(false);
    await pass(12 * MINUTE);
    expect(mockTank.want.rock).toBe(true); // the egg rocks near the end

    await pass(3 * MINUTE);
    expect(screen.getByText('A Coral Tetra Fry hatched.')).toBeTruthy();
    expect(store().fish).toHaveLength(1);
    expect(mockTank.want.fresh).toBe(store().fish[0]!.id);
    expect(mockTank.want.animals.map((a) => a.kind)).toEqual(['coral-tetra']);
    expect(mockTank.want.egg).toBe(false);
  });

  it('changes length with the round buttons, and says when that hatches a bigger animal', async () => {
    useAppStore.setState((s) => ({ settings: { ...s.settings, workMinutes: 45 } }));
    await render(<App />);
    await press('Longer session');
    expect(screen.getByLabelText('50:00 left')).toBeTruthy();
    expect(screen.getByText('Hatches a Juvenile, any kind you own')).toBeTruthy();
    await press('Shorter session');
    expect(screen.getByText('Hatches a Coral Tetra Fry')).toBeTruthy();
  });

  it('pauses, goes on, and gives up without hurting an animal', async () => {
    useAppStore.setState({ fish: [animal('a')] });
    await render(<App />);
    await press('Start');
    await pass(5 * MINUTE);
    await press('Pause');
    await pass(9 * MINUTE);
    expect(screen.getByLabelText('20:00 left')).toBeTruthy();
    await press('Resume');
    await pass(MINUTE);
    expect(screen.getByLabelText('19:00 left')).toBeTruthy();

    await press('Give up');
    expect(screen.getByText('You gave up')).toBeTruthy();
    expect(store().fish[0]!.health).toBe('healthy');
    expect(store().stats.abandonedSessions).toBe(1);
    await press('Close');
    expect(screen.getByLabelText('25:00 left')).toBeTruthy();
  });

  it('makes an animal unwell when you stay away, and the next session cures it', async () => {
    useAppStore.setState({ fish: [animal('a')] });
    await render(<App />);
    await press('Start');
    await appState('background');
    await pass(20_000);
    await appState('active');

    expect(screen.getByText('You left early')).toBeTruthy();
    expect(screen.getByText('Your Clownfish is unwell. Finish a session and it gets better.')).toBeTruthy();
    expect(mockTank.want.animals[0]!.sick).toBe(true);

    await press('Start again');
    await pass(25 * MINUTE);
    expect(store().fish.map((f) => f.health)).toEqual(['healthy', 'healthy']);
  });

  it('takes a break, and comes back to a focus clock when it is skipped', async () => {
    await render(<App />);
    await press('Break');
    expect(screen.getByLabelText('05:00 left')).toBeTruthy();
    expect(mockTank.want.egg).toBe(false);
    await press('Skip');
    expect(screen.getByLabelText('25:00 left')).toBeTruthy();
    expect(screen.getByText('Hatches a Coral Tetra Fry')).toBeTruthy();
    expect(store().stats.abandonedSessions).toBe(0);
  });
});

describe('tapping an animal', () => {
  it('picks two more like it and merges the three', async () => {
    useAppStore.setState({ fish: [animal('a'), animal('x', 'crab'), animal('b'), animal('c'), animal('d')] });
    await render(<App />);
    await say({ type: 'animal', id: 'b' });
    expect(mockTank.want.picked).toEqual(['b', 'a', 'c']);
    expect(screen.getByText('You have 3. Merge them into one Juvenile.')).toBeTruthy();

    await press('Merge');
    expect(store().fish.map((f) => [f.speciesId, f.stage])).toEqual([
      ['crab', 'fry'],
      ['clownfish', 'fry'],
      ['clownfish', 'juvenile'],
    ]);
    // The tank hears about the merge together with the new list, or it could not show it.
    expect(mockTank.want.merged).toEqual({ id: store().fish[2]!.id, from: expect.arrayContaining(['a', 'b', 'c']) });
    expect(mockTank.want.picked).toEqual([]);
  });

  it('says how many more are needed, and offers no merge', async () => {
    useAppStore.setState({ fish: [animal('a'), animal('b')] });
    await render(<App />);
    await say({ type: 'animal', id: 'a' });
    expect(screen.getByText('1 more like this and they can merge into one Juvenile.')).toBeTruthy();
    expect(screen.queryByLabelText('Merge')).toBeNull();
    await say({ type: 'animal', id: null });
    expect(mockTank.want.picked).toEqual([]);
  });

  it('does nothing during a session', async () => {
    useAppStore.setState({ fish: [animal('a'), animal('b'), animal('c')] });
    await render(<App />);
    await press('Start');
    await say({ type: 'animal', id: 'a' });
    expect(mockTank.want.picked).toEqual([]);
    expect(screen.getByLabelText('Give up')).toBeTruthy();
  });
});

describe('changing the tank', () => {
  it('adds a square you have earned and refuses one you have not', async () => {
    useAppStore.setState({ fish: [animal('a'), animal('b')] }); // worth 2, which is one square
    await render(<App />);
    await press('Change your tank, 1 square to add');
    expect(mockTank.want.edit).toBe(true);

    await say({ type: 'square', cell: [3, 0] });
    expect(store().tank.cells).toHaveLength(7);
    expect(mockTank.want.cells).toHaveLength(7);

    await say({ type: 'square', cell: [3, 1] });
    expect(store().tank.cells).toHaveLength(7);
    expect(screen.getByText('No squares left. Take one back first, or finish more sessions.')).toBeTruthy();

    await press('Done');
    expect(mockTank.want.edit).toBe(false);
  });
});

describe('day and night', () => {
  it('follows the clock until you choose', async () => {
    await render(<App />);
    expect(mockTank.want.night).toBe(false);
    await pass(7 * 60 * MINUTE + 1000); // seven in the evening
    expect(mockTank.want.night).toBe(true);
    expect(store().settings.look).toBe('auto');
  });

  it('swaps with the button at the top right, and back again', async () => {
    await render(<App />);
    await press('Change to night');
    expect(mockTank.want.night).toBe(true);
    expect(store().settings.look).toBe('night');
    await press('Change to day');
    expect(mockTank.want.night).toBe(false);
    expect(store().settings.look).toBe('auto');
  });
});

it('keeps the timer going when the phone cannot draw the tank', async () => {
  await render(<App />);
  await say({ type: 'failed', reason: 'no WebGL' });
  expect(screen.getByText(/could not start on this phone/)).toBeTruthy();
  await press('Start');
  await pass(MINUTE);
  expect(screen.getByLabelText('24:00 left')).toBeTruthy();
});
