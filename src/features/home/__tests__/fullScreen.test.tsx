/** The button that lets the app fill the whole screen. It exists only in a browser. */
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import React from 'react';

import { FullScreenButton } from '../FullScreenButton';
import * as phone from '../useFullScreen';
import { useFullScreen as useInBrowser } from '../useFullScreen.web';

/** As much of a browser's document as this needs. */
function browser({ allowed = true, refuses = false } = {}) {
  const heard = new Set<() => void>();
  const doc = {
    fullscreenEnabled: allowed,
    fullscreenElement: null as object | null,
    documentElement: { requestFullscreen: jest.fn((): Promise<void> => (refuses ? Promise.reject(new Error('no')) : change(doc.documentElement))) },
    exitFullscreen: jest.fn(() => change(null)),
    addEventListener: (_: string, run: () => void) => heard.add(run),
    removeEventListener: (_: string, run: () => void) => heard.delete(run),
  };
  const change = async (element: object | null): Promise<void> => {
    doc.fullscreenElement = element;
    heard.forEach((run) => run());
  };
  (globalThis as { document?: unknown }).document = doc;
  return { doc, heard, change };
}

afterEach(() => {
  delete (globalThis as { document?: unknown }).document;
  jest.restoreAllMocks();
});

it('is not there on a phone', async () => {
  await render(<FullScreenButton />);
  expect(screen.queryByRole('button')).toBeNull();
});

it('is not there in a browser that cannot do it', async () => {
  browser({ allowed: false });
  expect((await renderHook(useInBrowser)).result.current).toBeNull();
});

it('fills the screen, and goes back', async () => {
  const { doc } = browser();
  jest.spyOn(phone, 'useFullScreen').mockImplementation(useInBrowser);
  await render(<FullScreenButton />);

  await fireEvent.press(screen.getByLabelText('Full screen'));
  expect(doc.documentElement.requestFullscreen).toHaveBeenCalledTimes(1);

  await fireEvent.press(screen.getByLabelText('Leave full screen'));
  expect(doc.exitFullscreen).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText('Full screen')).toBeTruthy();
});

it('notices when you leave with Escape', async () => {
  const { doc, change } = browser();
  const { result } = await renderHook(useInBrowser);
  await act(() => change(doc.documentElement));
  expect(result.current?.full).toBe(true);
  await act(() => change(null));
  expect(result.current?.full).toBe(false);
});

it('stays as it was when the browser says no, and stops listening when it goes away', async () => {
  const { heard } = browser({ refuses: true });
  const { result, unmount } = await renderHook(useInBrowser);
  await act(async () => result.current?.toggle());
  expect(result.current?.full).toBe(false);
  await unmount();
  expect(heard.size).toBe(0);
});
