import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';

import { useAppStore } from '@/store';
import { LengthPicker } from '../LengthPicker';

jest.mock('expo-haptics', () => ({ __esModule: true, selectionAsync: jest.fn(() => Promise.resolve()) }));

const tick = Haptics.selectionAsync as jest.Mock;
const chosen = jest.fn();
const passed = jest.fn();

function Picker({ start }: { start: number }) {
  const [minutes, setMinutes] = useState(start);
  return (
    <LengthPicker
      minutes={minutes}
      hint="Hatches a Clownfish Fry"
      onSlide={(next) => {
        passed(next);
        setMinutes(next);
      }}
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
/** The ruler has not moved for a while. */
const rest = () =>
  act(async () => {
    jest.advanceTimersByTime(200);
  });
const action = (actionName: string) => fireEvent(screen.getByTestId('length-ruler'), 'accessibilityAction', { nativeEvent: { actionName } });

beforeEach(() => {
  jest.useFakeTimers();
  useAppStore.getState().resetAll();
  chosen.mockClear();
  passed.mockClear();
  tick.mockClear();
});
afterEach(() => jest.useRealTimers());

describe('the length picker', () => {
  it('says the length and the hint', async () => {
    await show();
    expect(value()).toBe('25 minutes');
    expect(screen.getByText('Hatches a Clownfish Fry')).toBeTruthy();
  });

  it('shows what a slide passes, with a tick, and chooses only when it rests', async () => {
    await show();
    await scrollTo(35);
    await scrollTo(40);
    expect(value()).toBe('40 minutes');
    expect(passed.mock.calls).toEqual([[35], [40]]);
    expect(tick).toHaveBeenCalledTimes(1); // the second came too soon after the first
    expect(chosen).not.toHaveBeenCalled();
    await rest();
    expect(chosen.mock.calls).toEqual([[40]]);
  });

  it('keeps out of the way of a fast slide', async () => {
    await show();
    const ruler = () => screen.getByTestId('length-scroll');
    const start = ruler().props.contentOffset;
    for (const minutes of [30, 40, 55, 75, 90, 60, 20]) await scrollTo(minutes);
    // iOS jumps to every new contentOffset, so it has to stay the very same one.
    expect(ruler().props.contentOffset).toBe(start);
    expect(value()).toBe('20 minutes');
    await rest();
    expect(chosen.mock.calls).toEqual([[20]]);
  });

  it('does not go back when the screen is late with an older value', async () => {
    const late = (minutes: number) => <LengthPicker minutes={minutes} hint="" onSlide={() => {}} onChange={chosen} />;
    const { rerender } = await render(late(25));
    await fireEvent(screen.getByTestId('length-ruler'), 'layout', { nativeEvent: { layout: { width: 240 } } });
    const ruler = screen.getByTestId('length-scroll');
    await fireEvent(ruler, 'contentSizeChange', 768, 56);
    await scrollTo(40);
    await scrollTo(70);
    await rerender(late(40)); // the screen only now draws the first of the two
    await rest();
    expect(chosen.mock.calls).toEqual([[70]]);
    await rerender(late(70));
    await scrollTo(75);
    await rest();
    expect(chosen).toHaveBeenLastCalledWith(75);
  });

  it('still follows a change from somewhere else after a slide', async () => {
    await show();
    await scrollTo(30);
    await scrollTo(25); // back where it was, so the screen never saw a change
    await rest();
    await fireEvent.press(screen.getByLabelText('Longer session'));
    expect(value()).toBe('30 minutes');
    expect(chosen).toHaveBeenLastCalledWith(30);
  });

  it('keeps a choice when you leave before it rests', async () => {
    await show();
    await scrollTo(65);
    await screen.unmount();
    expect(chosen.mock.calls).toEqual([[65]]);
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
