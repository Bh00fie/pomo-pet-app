/** What the App Store gets: no test buttons, and a way to the privacy policy. */
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { Linking } from 'react-native';

import { SettingsSheet } from '../SettingsSheet';

jest.mock('../testing', () => ({ showsTestButtons: false }));

/** Loads `testing.ts` as a build of that kind would. */
function showsIn(executionEnvironment: string, dev = false, os = 'ios'): boolean {
  const was = (globalThis as { __DEV__?: boolean }).__DEV__;
  let shows = true;
  (globalThis as { __DEV__?: boolean }).__DEV__ = dev;
  try {
    jest.isolateModules(() => {
      jest.doMock('expo-constants', () => ({
        __esModule: true,
        default: { executionEnvironment },
        ExecutionEnvironment: { Bare: 'bare', Standalone: 'standalone', StoreClient: 'storeClient' },
      }));
      jest.doMock('react-native', () => ({ Platform: { OS: os } }));
      shows = (jest.requireActual('../testing') as typeof import('../testing')).showsTestButtons;
    });
  } finally {
    (globalThis as { __DEV__?: boolean }).__DEV__ = was;
    jest.dontMock('expo-constants');
    jest.dontMock('react-native');
  }
  return shows;
}

it('has no test buttons', async () => {
  await render(<SettingsSheet onClose={() => {}} />);
  expect(screen.queryByText('For testing only')).toBeNull();
  expect(screen.queryByText('Give me 50 points')).toBeNull();
  expect(screen.getByText('Start all over')).toBeTruthy();
});

it('offers an account, and can do without one', async () => {
  await render(<SettingsSheet onClose={() => {}} />);
  expect(screen.getByText('Make an account')).toBeTruthy();
  expect(screen.getByText('Log in')).toBeTruthy();
  expect(screen.getByText('Without an account everything stays on this device, and nothing is sent anywhere.')).toBeTruthy();
});

it('opens the privacy policy and the help page', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue();
  await render(<SettingsSheet onClose={() => {}} />);
  await fireEvent.press(screen.getByText('Privacy policy'));
  await fireEvent.press(screen.getByText('Help'));
  expect(open.mock.calls.map(([url]) => url)).toEqual(['https://abhinandanthour.com/pomo-pet/privacy/', 'https://abhinandanthour.com/pomo-pet/']);
  open.mockRestore();
});

it('decides by the kind of build', () => {
  expect(showsIn('standalone')).toBe(false); // TestFlight and the App Store
  expect(showsIn('bare')).toBe(false);
  expect(showsIn('storeClient')).toBe(true); // Expo Go
  expect(showsIn('standalone', true)).toBe(true); // while developing
  expect(showsIn('bare', false, 'web')).toBe(true); // the browser copy
});
