import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';

import { useAppStore } from '@/store';
import { LengthPicker } from '../LengthPicker';

jest.mock('expo-haptics', () => ({ __esModule: true, selectionAsync: jest.fn(() => Promise.resolve()) }));

const tick = Haptics.selectionAsync as jest.Mock;
const chosen = jest.fn();

function Picker({ start }: { start: number }) {
  const [minutes, setMinutes] = useState(start);
  return (
    <LengthPicker
      minutes={minutes}
      hint="Hatches a Clownfish Fry"
      onChange={(next) => {
        chosen(next);
        setMinutes(next);
      }}
    />
  );
}

/** Lays the ruler out, as a phone would, so there is something to scroll. */
async function show(start = 25) {
  await render(<Picker start={start} />);
  await fireEvent(screen.getByTestId('length-ruler'), 'layout', { nativeEvent: { layout: { width: 240 } } });
  await fireEvent(screen.getByTestId('length-scroll'), 'contentSizeChange', 768, 56);
}
/** Each step is 32 points, and 5 minutes is at 0. */
const scrollTo = (minutes: number) => fireEvent.scroll(screen.getByTestId('length-scroll'), { nativeEvent: { contentOffset: { x: (minutes / 5 - 1) * 32, y: 0 } } });
const value = () => screen.getByTestId('length-ruler').props.accessibilityValue.text;
const action = (actionName: string) => fireEvent(screen.getByTestId('length-ruler'), 'accessibilityAction', { nativeEvent: { actionName } });

beforeEach(() => {
  jest.useFakeTimers();
  useAppStore.getState().resetAll();
  chosen.mockClear();
  tick.mockClear();
});
afterEach(() => jest.useRealTimers());

describe('the length picker', () => {
  it('says the length and the hint', async () => {
    await show();
    expect(value()).toBe('25 minutes');
    expect(screen.getByText('Hatches a Clownfish Fry')).toBeTruthy();
  });

  it('reports every step a slide passes, with a tick', async () => {
    await show();
    await scrollTo(40);
    expect(chosen.mock.calls).toEqual([[30], [35], [40]]);
    expect(tick).toHaveBeenCalledTimes(1);
    expect(value()).toBe('40 minutes');
  });

  it('steps with plus and minus, and ignores what the ruler passes on its way there', async () => {
    await show();
    await fireEvent.press(screen.getByLabelText('Longer session'));
    await scrollTo(25);
    await scrollTo(30);
    expect(chosen.mock.calls).toEqual([[30]]);
    await fireEvent.press(screen.getByLabelText('Shorter session'));
    expect(value()).toBe('25 minutes');
    expect(tick).not.toHaveBeenCalled();
  });

  it('listens to the ruler again when a finger takes it over', async () => {
    await show();
    await fireEvent.press(screen.getByLabelText('Longer session'));
    await fireEvent(screen.getByTestId('length-scroll'), 'scrollBeginDrag');
    await scrollTo(45);
    expect(value()).toBe('45 minutes');
  });

  it('listens again in the end when the scroll never says it has arrived', async () => {
    await show();
    await fireEvent.press(screen.getByLabelText('Longer session'));
    await act(async () => {
      jest.advanceTimersByTime(800);
    });
    await scrollTo(60);
    expect(value()).toBe('60 minutes');
  });

  it('can be adjusted with VoiceOver', async () => {
    await show();
    await action('increment');
    expect(value()).toBe('30 minutes');
    await action('decrement');
    await action('decrement');
    expect(value()).toBe('20 minutes');
  });

  it('stops at both ends', async () => {
    await show(90);
    expect(screen.getByLabelText('Longer session').props.accessibilityState.disabled).toBe(true);
    await action('increment');
    expect(chosen).not.toHaveBeenCalled();
  });
});
