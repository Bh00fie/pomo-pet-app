import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';


import { useAppStore } from '@/store';
import { PastScreen } from '../PastScreen';

const MIN = 60_000;

const save = (focusMsByDate: Record<string, number>, longestStreak = 0) =>
  useAppStore.setState((s) => ({ stats: { ...s.stats, focusMsByDate, longestStreak } }));
const press = (label: string) => fireEvent.press(screen.getByLabelText(label));

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 26, 12) });
  useAppStore.getState().resetAll();
});
afterEach(() => jest.useRealTimers());

it('shows an empty month', async () => {
  await render(<PastScreen bottom={80} />);
  expect(screen.getByText('December')).toBeTruthy();
  expect(screen.getByText('0 of 26 days', { exact: false })).toBeTruthy();
  expect(screen.getByText('None yet')).toBeTruthy();
  expect(screen.getByText('Days in a row join into one tank. Tap a day.')).toBeTruthy();
  expect(screen.getByLabelText('Earlier month').props.accessibilityState.disabled).toBe(true);
  expect(screen.getByLabelText('Later month').props.accessibilityState.disabled).toBe(true);
});

it('says what a tapped day held, and clears on a second tap', async () => {
  save({ '2026-12-15': 50 * MIN });
  await render(<PastScreen bottom={80} />);
  await press('15 December, 50 minutes');
  expect(screen.getByText('50 minutes', { exact: false })).toBeTruthy();
  expect(screen.getByText('Tuesday 15:')).toBeTruthy();
  expect(screen.getByLabelText('15 December, 50 minutes').props.accessibilityState.selected).toBe(true);
  expect(screen.getAllByTestId('sand-15', { includeHiddenElements: true })).toHaveLength(2);
  await press('15 December, 50 minutes');
  expect(screen.getByText('Days in a row join into one tank. Tap a day.')).toBeTruthy();
});

it('tells a later day from a day off', async () => {
  await render(<PastScreen bottom={80} />);
  await press('27 December, 0 minutes');
  expect(screen.getByText('still to come', { exact: false })).toBeTruthy();
  await press('3 December, 0 minutes');
  expect(screen.getByText('a day off', { exact: false })).toBeTruthy();
});

it('goes back as far as the oldest entry and forgets the tapped day', async () => {
  save({ '2026-11-30': 25 * MIN }, 11);
  await render(<PastScreen bottom={80} />);
  expect(screen.getByLabelText('Longest: 11 days')).toBeTruthy();
  await press('15 December, 0 minutes');
  await press('Earlier month');
  expect(screen.getByText('November')).toBeTruthy();
  expect(screen.getByText('1 of 30 days', { exact: false })).toBeTruthy();
  expect(screen.getByText('Days in a row join into one tank. Tap a day.')).toBeTruthy();
  expect(screen.getByLabelText('Earlier month').props.accessibilityState.disabled).toBe(true);
});

describe('the graph', () => {
  it('says the whole month in one sentence', async () => {
    save({ '2026-12-03': 50 * MIN, '2026-12-26': 25 * MIN });
    await render(<PastScreen bottom={80} />);
    expect(screen.getByLabelText('Focus each day in December, 1 h 15 in all. The most was 50 min, on the 3.')).toBeTruthy();
    expect(screen.getByText('1 h 15 in all')).toBeTruthy();
  });

  it('marks the same day as the calendar, whichever of the two you tap', async () => {
    save({ '2026-12-03': 50 * MIN });
    await render(<PastScreen bottom={80} />);
    await fireEvent.press(screen.getByTestId('graph-3', { includeHiddenElements: true }));
    expect(screen.getByText('Thu 3: 50 min')).toBeTruthy();
    expect(screen.getByLabelText('3 December, 50 minutes').props.accessibilityState.selected).toBe(true);
    await press('4 December, 0 minutes');
    expect(screen.getByText('Fri 4: 0 min')).toBeTruthy();
  });

  it('follows the month, and has nothing to say about later days', async () => {
    save({ '2026-11-30': 25 * MIN });
    await render(<PastScreen bottom={80} />);
    expect(screen.getByLabelText('Focus each day in December. Nothing yet.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('graph-30', { includeHiddenElements: true }));
    expect(screen.getByText('0 min in all')).toBeTruthy();
    await press('Earlier month');
    expect(screen.getByLabelText(/^Focus each day in November, 25 min in all/)).toBeTruthy();
  });
});

it('moves on to the new day at midnight, while it is open', async () => {
  jest.setSystemTime(new Date(2026, 11, 26, 23, 59, 30));
  await render(<PastScreen bottom={80} />);
  expect(screen.getByText('0 of 26 days', { exact: false })).toBeTruthy();
  await act(async () => jest.advanceTimersByTime(60_000));
  expect(screen.getByText('0 of 27 days', { exact: false })).toBeTruthy();
});
