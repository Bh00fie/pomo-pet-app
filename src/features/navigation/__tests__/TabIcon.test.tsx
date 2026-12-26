import { render } from '@testing-library/react-native';
import React from 'react';

import { colors } from '@/theme';
import TabsLayout from '../../../../app/(tabs)/_layout';
import { TABS } from '../tabs';

interface PathProps {
  path: string;
  color: string;
  opacity: number;
  strokeWidth?: number;
}
interface ScreenProps {
  name: string;
  options: { title: string; tabBarIcon: (p: { color: string; size: number; focused: boolean }) => React.ReactElement };
}

const mockPaths: PathProps[] = [];
const mockScreens: ScreenProps[] = [];

/** Same idea as the other suites' Skia stub, but `Path` records what it was asked to draw. */
jest.mock('@shopify/react-native-skia', () => ({
  __esModule: true,
  Canvas: ({ children }: { children?: React.ReactNode }) => children ?? null,
  Group: ({ children }: { children?: React.ReactNode }) => children ?? null,
  Path: (props: PathProps) => {
    mockPaths.push(props);
    return null;
  },
}));

/** Records what the layout hands to the real tab bar, which needs a navigation container to mount. */
jest.mock('expo-router', () => {
  const Tabs = ({ children }: { children?: React.ReactNode }) => children ?? null;
  Tabs.Screen = (props: ScreenProps) => {
    mockScreens.push(props);
    return null;
  };
  return { __esModule: true, Tabs };
});

beforeEach(() => {
  mockPaths.length = 0;
  mockScreens.length = 0;
});

describe('the tab bar', () => {
  it('gives every tab its title and an icon, in order', async () => {
    await render(<TabsLayout />);

    expect(mockScreens.map((s) => [s.name, s.options.title])).toEqual([
      ['index', 'Focus'],
      ['aquarium', 'Aquarium'],
      ['stats', 'Stats'],
      ['shop', 'Shop'],
      ['settings', 'Settings'],
    ]);
    for (const screen of mockScreens) expect(screen.options.tabBarIcon).toBeInstanceOf(Function);
  });

  it.each(TABS.map((tab, i) => [tab.title, i] as const))(
    "draws %s's own icon in the colour the tab bar asks for",
    async (_, i) => {
      await render(<TabsLayout />);
      await render(mockScreens[i].options.tabBarIcon({ color: 'tomato', size: 24, focused: true }));

      expect(mockPaths.map((p) => p.path)).toEqual(TABS[i].icon.map((layer) => layer.d));
      // An eye is a hole in the fish, so it takes the bar's background and never the tint.
      expect(mockPaths.map((p) => p.color)).toEqual(
        TABS[i].icon.map((layer) => (layer.cutout ? colors.abyss : 'tomato')),
      );
    },
  );
});
