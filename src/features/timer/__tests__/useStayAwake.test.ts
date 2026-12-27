import { act, renderHook } from '@testing-library/react-native';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

import type { TimerState } from '../machine';
import { useStayAwake } from '../useStayAwake';
import { useTimerStore } from '../useTimerStore';

jest.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: jest.fn(() => Promise.resolve()),
  deactivateKeepAwake: jest.fn(() => Promise.resolve()),
}));

const on = activateKeepAwakeAsync as jest.Mock;
const off = deactivateKeepAwake as jest.Mock;

const timer = (status: TimerState['status'], mode: TimerState['mode'] = 'focus'): TimerState => ({
  status,
  mode,
  durationMs: 60_000,
  endsAt: status === 'running' ? 60_000 : null,
  pausedRemainingMs: status === 'paused' ? 30_000 : null,
});

const show = async (next: TimerState) => {
  await act(async () => {
    useTimerStore.setState({ timer: next });
  });
};

beforeEach(async () => {
  await show(timer('idle'));
  jest.clearAllMocks();
});

describe('useStayAwake', () => {
  it('does nothing before a session starts', async () => {
    await renderHook(() => useStayAwake());
    expect(on).not.toHaveBeenCalled();
  });

  it('keeps the screen on while a focus session runs', async () => {
    await renderHook(() => useStayAwake());

    await show(timer('running'));

    expect(on).toHaveBeenCalledTimes(1);
    expect(off).not.toHaveBeenCalled();
  });

  it('leaves the screen alone during a break', async () => {
    await renderHook(() => useStayAwake());

    await show(timer('running', 'break'));

    expect(on).not.toHaveBeenCalled();
  });

  it.each(['paused', 'completed', 'abandoned'] as const)('lets the screen lock once %s', async (status) => {
    await renderHook(() => useStayAwake());
    await show(timer('running'));

    await show(timer(status));

    expect(off).toHaveBeenCalledTimes(1);
    expect(off.mock.calls[0]).toEqual(on.mock.calls[0]);
    expect(on).toHaveBeenCalledTimes(1);
  });

  it('lets the screen lock when the hook goes away', async () => {
    const hook = await renderHook(() => useStayAwake());
    await show(timer('running'));

    await hook.unmount();

    expect(off).toHaveBeenCalledTimes(1);
  });
});
