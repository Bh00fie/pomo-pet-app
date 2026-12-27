/** The web view's side: what is sent to the page, when, and what happens when iOS kills the page. */
import { act, render, screen } from '@testing-library/react-native';
import React from 'react';

const mockInject = jest.fn();
let mockProps: Record<string, any>;
const mockMounts = jest.fn();
jest.mock('react-native-webview', () => {
  const R = require('react');
  return {
    __esModule: true,
    WebView: R.forwardRef((props: Record<string, unknown>, ref: unknown) => {
      mockProps = props;
      R.useImperativeHandle(ref, () => ({ injectJavaScript: mockInject }));
      R.useEffect(() => void mockMounts(), []);
      return null;
    }),
  };
});

import type { TankWant } from '../protocol';
import { TankView } from '../TankView';

const want: TankWant = {
  room: { top: 0.3, bottom: 0.8 }, hatch: null, decor: {}, place: false,
  cells: [[0, 0], [1, 0]], animals: [], edit: false, night: false, egg: true, rock: false, motion: 1,
  paused: false, picked: [], fresh: null, merged: null, tour: false,
};
const from = (message: object) => act(async () => mockProps.onMessage({ nativeEvent: { data: JSON.stringify(message) } }));

beforeEach(() => jest.clearAllMocks());

it('waits until the page is ready, then sends everything once', async () => {
  const onMessage = jest.fn();
  const view = await render(<TankView want={want} onMessage={onMessage} />);
  expect(mockInject).not.toHaveBeenCalled();

  await from({ type: 'ready' });
  expect(mockInject).toHaveBeenCalledTimes(1);
  expect(mockInject.mock.calls[0][0]).toContain('"egg":true');

  // The clock draws this again four times a second. The tank should only hear about real changes.
  await view.rerender(<TankView want={{ ...want }} onMessage={onMessage} />);
  expect(mockInject).toHaveBeenCalledTimes(1);
  await view.rerender(<TankView want={{ ...want, night: true }} onMessage={onMessage} />);
  expect(mockInject).toHaveBeenCalledTimes(2);
  expect(mockInject.mock.calls[1][0]).toContain('"night":true');

  const hatch = { id: 'egg-1', kind: 'clownfish', age: 'fry' as const, open: false };
  await view.rerender(<TankView want={{ ...want, night: true, hatch }} onMessage={onMessage} />);
  expect(mockInject.mock.calls[2][0]).toContain('"id":"egg-1"');
});

it.each([
  ['iOS ends the page', () => act(async () => mockProps.onContentProcessDidTerminate())],
  ['the page loses its drawing memory', () => from({ type: 'lost' })],
])('starts a new page and sends everything again when %s', async (_name, crash) => {
  await render(<TankView want={want} onMessage={jest.fn()} />);
  await from({ type: 'ready' });
  await crash();
  expect(mockMounts).toHaveBeenCalledTimes(2);
  expect(mockInject).toHaveBeenCalledTimes(1); // nothing is sent to a page that is still loading
  await from({ type: 'ready' });
  expect(mockInject).toHaveBeenCalledTimes(2);
});

it('ignores a message that is not ours', async () => {
  const onMessage = jest.fn();
  await render(<TankView want={want} onMessage={onMessage} />);
  await act(async () => mockProps.onMessage({ nativeEvent: { data: 'hello' } }));
  expect(onMessage).not.toHaveBeenCalled();
  expect(screen.toJSON()).toBeNull();
});
