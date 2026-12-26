import { readdirSync } from 'fs';
import { join } from 'path';

import { ICON_GRID, TABS } from '../tabs';

const ROUTES_DIR = join(__dirname, '../../../../app/(tabs)');

/**
 * Smallest box that holds every point named in a path, control points included. Understands only
 * what `tabs.ts` writes: absolute M/L/H/V/Q/C/A and relative `a`. Throws on anything else, so a new
 * command cannot slip past unmeasured.
 */
function pathBounds(d: string) {
  const xs: number[] = [];
  const ys: number[] = [];
  let x = 0;
  let y = 0;
  const visit = (nx: number, ny: number) => {
    xs.push(nx);
    ys.push(ny);
  };
  for (const [, command, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const v = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    switch (command) {
      case 'M':
      case 'L':
      case 'Q':
      case 'C':
        for (let i = 0; i < v.length; i += 2) visit(v[i], v[i + 1]);
        [x, y] = v.slice(-2);
        break;
      case 'H':
        [x] = v;
        visit(x, y);
        break;
      case 'V':
        [y] = v;
        visit(x, y);
        break;
      case 'A':
        [x, y] = v.slice(-2);
        visit(x, y);
        break;
      case 'a': {
        // Every relative arc in this file is half an ellipse or a bar's round end, drawn sideways.
        const [, ry, , , , dx, dy] = v;
        visit(x, y - ry);
        visit(x, y + (d.includes('V') ? 0 : ry));
        x += dx;
        y += dy;
        visit(x, y);
        break;
      }
      case 'Z':
        break;
      default:
        throw new Error(`pathBounds does not understand "${command}" in ${d}`);
    }
  }
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

describe('tabs', () => {
  it('has exactly one entry for every route file, so no tab can ship without an icon', () => {
    const routes = readdirSync(ROUTES_DIR)
      .filter((file) => file !== '_layout.tsx')
      .map((file) => file.replace(/\.tsx$/, ''));

    expect(TABS.map((tab) => tab.name).sort()).toEqual(routes.sort());
  });

  it.each(TABS.map((tab) => [tab.title, tab] as const))('%s has something to draw at full strength', (_, tab) => {
    const solid = tab.icon.filter((layer) => !layer.cutout && (layer.opacity ?? 1) === 1);

    expect(solid.length).toBeGreaterThan(0);
  });

  it.each(TABS.map((tab) => [tab.title, tab] as const))('%s fits its canvas without being clipped', (_, tab) => {
    for (const layer of tab.icon) {
      const half = (layer.strokeWidth ?? 0) / 2;
      const { minX, maxX, minY, maxY } = pathBounds(layer.d);

      expect(minX - half).toBeGreaterThanOrEqual(0);
      expect(minY - half).toBeGreaterThanOrEqual(0);
      expect(maxX + half).toBeLessThanOrEqual(ICON_GRID);
      expect(maxY + half).toBeLessThanOrEqual(ICON_GRID);
    }
  });

  it('gives every tab its own icon', () => {
    const drawings = TABS.map((tab) => JSON.stringify(tab.icon));

    expect(new Set(drawings).size).toBe(TABS.length);
  });
});
