/**
 * The home screen, as the user presses it. The 3D tank itself is replaced by a stand-in that
 * remembers what the screen asked for and lets a test send the messages a finger would cause, so
 * these check the whole path from a press to the store and back to the tank.
 */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { AppState } from 'react-native';

import type { TankViewProps } from '@/features/tank/TankView';

let mockTank: TankViewProps;
jest.mock('@/features/tank/TankView', () => ({
  __esModule: true,
  TankView: (props: TankViewProps) => {
    mockTank = props;
    return null;
  },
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
import type { TankMessage } from '@/features/tank/protocol';
import { HomeScreen } from '../HomeScreen';

const MINUTE = 60_000;
/** Noon in New York, where the tests run, so automatic means day. */
const NOON = new Date(2026, 11, 26, 12, 0, 0).getTime();

function App() {
  useSessionReward();
  useLeaveEarlyPenalty();
  return (
    <ThemeProvider>
      <HomeScreen />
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
const openTab = (name: string) => fireEvent.press(screen.getByRole('tab', { name }));
/** What the 3D page says once the egg is warm. */
const warmEgg = () => say({ type: 'hatched', id: store().eggs[0]!.id });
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
  it('starts with the length under the pointer, also while the ruler still moves', async () => {
    await render(<App />);
    await fireEvent(screen.getByTestId('length-ruler'), 'layout', { nativeEvent: { layout: { width: 240 } } });
    const ruler = screen.getByTestId('length-scroll');
    await fireEvent(ruler, 'contentSizeChange', 768, 56);
    await fireEvent.scroll(ruler, { nativeEvent: { contentOffset: { x: (40 / 5 - 1) * 32, y: 0 } } });
    expect(screen.getByLabelText('40:00 left')).toBeTruthy();
    expect(store().settings.workMinutes).toBe(25); // not saved for every mark it passes
    await press('Start');
    expect(store().settings.workMinutes).toBe(40);
    expect(useTimerStore.getState().timer).toMatchObject({ status: 'running', durationMs: 40 * MINUTE });
  });

  it('starts, counts down, and gives an egg with the animal it promised', async () => {
    await render(<App />);
    expect(screen.getByLabelText('25:00 left')).toBeTruthy();
    expect(screen.getByText('Hatches a Coral Tetra Fry')).toBeTruthy();
    expect(mockTank.want.egg).toBe(true);
    expect(mockTank.want.hatch).toBeNull();

    await press('Start');
    await pass(10 * MINUTE);
    expect(screen.getByLabelText('15:00 left')).toBeTruthy();
    expect(mockTank.want.rock).toBe(false);
    await pass(12 * MINUTE);
    expect(mockTank.want.rock).toBe(true); // the egg rocks near the end

    await pass(3 * MINUTE);
    expect(screen.getByText('Session done!')).toBeTruthy();
    expect(screen.getByText('Hold the egg to warm it.')).toBeTruthy();
    expect(store().fish).toHaveLength(0);
    expect(mockTank.want.hatch).toEqual({ id: store().eggs[0]!.id, kind: 'coral-tetra', age: 'fry', open: false });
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
    await press('Back');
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
    expect(store().fish.map((f) => f.health)).toEqual(['healthy']);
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

describe('the egg', () => {
  const lay = (id = 'e1') => useAppStore.setState((s) => ({ eggs: [...s.eggs, { id, speciesId: 'reef-shark', stage: 'fry' as const, laidAt: 1 }] }));

  it('waits for you when the app was closed, and opens into the tank', async () => {
    lay();
    useAppStore.setState({ fish: [animal('s', 'reef-shark')] });
    await render(<App />);
    expect(screen.getByText('Your egg is ready')).toBeTruthy();
    expect(screen.queryByRole('tab', { name: 'Past' })).toBeNull();

    await warmEgg();
    expect(store().fish.map((f) => f.id)).toEqual(['s', 'e1']); // saved before anything else happens
    expect(screen.getByText('A Fry, worth 10 points. You have 2 now.')).toBeTruthy();
    expect(mockTank.want.hatch).toMatchObject({ id: 'e1', open: true });
    expect(mockTank.want.animals.map((a) => a.id)).toEqual(['s']); // it is not in the tank yet

    await press('Put it in my tank');
    expect(mockTank.want).toMatchObject({ hatch: null, fresh: 'e1' });
    expect(mockTank.want.animals.map((a) => a.id)).toEqual(['s', 'e1']);
    expect(screen.getByLabelText('25:00 left')).toBeTruthy();
  });

  it('is there the moment you start, and says how to get the next one', async () => {
    store().completeOnboarding();
    await render(<App />);
    expect(screen.getByText('Your first egg')).toBeTruthy();
    expect(screen.getByText('Hold the egg to warm it.')).toBeTruthy();
    await warmEgg();
    expect(screen.getByText('Your first animal. Every session you finish gives you another egg.')).toBeTruthy();
    await press('Put it in my tank');
    expect(store().fish).toHaveLength(1);
    expect(screen.getByLabelText('25:00 left')).toBeTruthy();
  });

  it('says what it is worth from the first session on', async () => {
    store().completeOnboarding();
    store().openEgg(NOON);
    store().awardSessionCompletion(25 * MINUTE, NOON);
    await render(<App />);
    expect(screen.getByText('Your egg is ready')).toBeTruthy();
    await warmEgg();
    expect(screen.getByText('A Fry, worth 1 point. You have 2 now.')).toBeTruthy();
  });

  it('opens once, also when the page says so twice', async () => {
    lay('e1');
    lay('e2');
    await render(<App />);
    await say({ type: 'hatched', id: 'e1' });
    await say({ type: 'hatched', id: 'e1' });
    expect(store().fish.map((f) => f.id)).toEqual(['e1']);
    await press('Put it in my tank');
    expect(mockTank.want.hatch).toMatchObject({ id: 'e2', open: false });
  });

  it('comes to you when you are on another tab at the end', async () => {
    await render(<App />);
    await press('Start');
    const { room } = mockTank.want;
    await openTab('My aquarium');
    expect(mockTank.want.room.bottom).toBeLessThan(0.6); // above the panel
    await pass(25 * MINUTE);
    expect(screen.getByText('Session done!')).toBeTruthy();
    expect(mockTank.want.room.bottom).toBe(1); // the egg has the whole screen under its words
    await warmEgg();
    await press('Put it in my tank');
    expect(mockTank.want.room).toEqual(room);
    expect(screen.getByLabelText('25:00 left')).toBeTruthy();
  });

  it('can be opened with a button when the phone cannot draw it', async () => {
    lay();
    await render(<App />);
    expect(screen.queryByLabelText('Open the egg')).toBeNull();
    await say({ type: 'failed', reason: 'no WebGL' });
    await press('Open the egg');
    expect(store().fish).toHaveLength(1);
  });
});

describe('the tabs', () => {
  it('stops drawing the tank on Past, and moves it up on My aquarium', async () => {
    await render(<App />);
    expect(mockTank.want).toMatchObject({ paused: false });
    await openTab('Past');
    expect(mockTank.want.paused).toBe(true);
    await openTab('My aquarium');
    expect(mockTank.want.paused).toBe(false);
    expect(mockTank.want.room.bottom).toBeLessThan(0.6);
  });

  it('only My aquarium answers to a tap on an animal, and it forgets it when you leave', async () => {
    useAppStore.setState({ fish: [animal('a'), animal('b')] });
    await render(<App />);
    await say({ type: 'animal', id: 'a' });
    expect(mockTank.want.picked).toEqual([]);
    await openTab('My aquarium');
    await say({ type: 'animal', id: 'a' });
    expect(mockTank.want.picked).toEqual(['a', 'b']);
    await press('Close');
    await openTab('Timer');
    await openTab('My aquarium');
    expect(mockTank.want.picked).toEqual([]);
  });

  it('merges three from the sheet, and tells the tank in the same update', async () => {
    useAppStore.setState({ fish: [animal('a'), animal('b'), animal('c')] });
    await render(<App />);
    await openTab('My aquarium');
    await say({ type: 'animal', id: 'b' });
    await press('Merge three');
    expect(store().fish.map((f) => f.stage)).toEqual(['juvenile']);
    expect(mockTank.want.merged).toEqual({ id: store().fish[0]!.id, from: expect.arrayContaining(['a', 'b', 'c']) });
  });

  it('puts coral on the square you tap', async () => {
    useAppStore.setState({ points: 5 });
    await render(<App />);
    await openTab('My aquarium');
    await press('Show: Shop');
    expect(mockTank.want.edit).toBe(false);
    await press('Buy Staghorn coral for 5 points');
    expect(mockTank.want).toMatchObject({ edit: true, place: true });
    await say({ type: 'square', cell: [2, 1] });
    expect(mockTank.want).toMatchObject({ edit: false, place: false, decor: { '2,1': 'coral' } });
    expect(store().points).toBe(0);
  });

  it('adds a square you have earned and refuses one you have not', async () => {
    useAppStore.setState({ earned: 2 }); // one square
    await render(<App />);
    await openTab('My aquarium');
    await press('Show: Shape');
    expect(mockTank.want).toMatchObject({ edit: true, place: false });
    await say({ type: 'square', cell: [3, 0] });
    expect(mockTank.want.cells).toHaveLength(7);
    await say({ type: 'square', cell: [3, 1] });
    expect(mockTank.want.cells).toHaveLength(7);
    expect(screen.getByText('No squares left. Take one back first, or finish more sessions.')).toBeTruthy();
    await openTab('Timer');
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
