import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import React from 'react';

import { useAppStore } from '@/store';
import { SandBar } from '../SandBar';

jest.mock('expo-haptics', () => ({ __esModule: true, selectionAsync: jest.fn() }));

const tick = Haptics.selectionAsync as jest.Mock;

beforeEach(() => {
  useAppStore.getState().resetAll();
  tick.mockReset().mockResolvedValue(undefined);
});

describe('the sand bar', () => {
  it('has three tabs and marks the chosen one', async () => {
    await render(<SandBar tab="past" onChange={() => {}} />);
    for (const [title, selected] of [['Timer', false], ['Past', true], ['My aquarium', false]] as const) {
      expect(screen.getByLabelText(title).props.accessibilityState.selected).toBe(selected);
      expect(screen.getByText(title)).toBeTruthy();
    }
  });

  it('changes tab with one tick, and no tick on the tab you are on', async () => {
    const onChange = jest.fn();
    await render(<SandBar tab="timer" onChange={onChange} />);
    await fireEvent.press(screen.getByLabelText('My aquarium'));
    expect(onChange).toHaveBeenLastCalledWith('aquarium');
    expect(tick).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByLabelText('Timer'));
    expect(tick).toHaveBeenCalledTimes(1);
  });

  it('still changes tab when the phone cannot tick', async () => {
    tick.mockRejectedValue(new Error('no motor'));
    const onChange = jest.fn();
    await render(<SandBar tab="timer" onChange={onChange} />);
    await fireEvent.press(screen.getByLabelText('Past'));
    expect(onChange).toHaveBeenCalledWith('past');
  });

  it('does not tick when haptics are off', async () => {
    useAppStore.setState((s) => ({ settings: { ...s.settings, hapticsEnabled: false } }));
    await render(<SandBar tab="timer" onChange={() => {}} />);
    await fireEvent.press(screen.getByLabelText('Past'));
    expect(tick).not.toHaveBeenCalled();
  });
});
