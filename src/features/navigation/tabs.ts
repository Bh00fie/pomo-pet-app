import type { IconName } from '@/ui/icons';

/** Route file name in `app/(tabs)`. */
export type TabName = 'index' | 'stats' | 'shop' | 'settings';

export interface TabDefinition {
  name: TabName;
  title: string;
  icon: IconName;
}

/** The tabs, in bar order. The clock and the tank are one screen, so there is no separate Focus tab. */
export const TABS: readonly TabDefinition[] = [
  { name: 'index', title: 'Tank', icon: 'tank' },
  { name: 'stats', title: 'Stats', icon: 'stats' },
  { name: 'shop', title: 'Shop', icon: 'shop' },
  { name: 'settings', title: 'Settings', icon: 'settings' },
];
