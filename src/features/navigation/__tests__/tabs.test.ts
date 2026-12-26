import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';

import { ICONS, type IconLayer } from '@/ui/icons';
import { TABS } from '../tabs';

const routes = readdirSync(resolve(__dirname, '../../../../app/(tabs)'))
  .filter((file) => file.endsWith('.tsx') && !file.startsWith('_'))
  .map((file) => file.replace(/\.tsx$/, ''));

describe('tabs', () => {
  it('has one tab for each route file', () => {
    expect(TABS.map((tab) => tab.name).sort()).toEqual(routes.sort());
  });

  it('has an icon for every tab', () => {
    for (const tab of TABS) {
      expect(Object.keys(ICONS)).toContain(tab.icon);
    }
  });
});

describe('icons', () => {
  it.each(Object.entries(ICONS) as [string, IconLayer[]][])('%s stays on the 24 by 24 grid', (_name, layers) => {
    expect(layers.length).toBeGreaterThan(0);
    for (const { d } of layers) {
      // Only commands with absolute positions. Small letters and arcs are left alone.
      const numbers = (d.match(/[MLCQHV][^A-Za-z]*/g) ?? []).flatMap(
        (part) => part.slice(1).match(/-?\d*\.?\d+/g) ?? [],
      );
      expect(numbers.length).toBeGreaterThan(0);
      for (const value of numbers.map(Number)) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(24);
      }
    }
  });
});
