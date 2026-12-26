/**
 * @jest-environment node
 */
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

describe('page.generated.ts', () => {
  it('matches the tank sources (if this fails, run `npm run tank`)', () => {
    const root = resolve(__dirname, '../../../..');

    expect(() =>
      execFileSync(process.execPath, ['scripts/build-tank.mjs', '--check'], { cwd: root, stdio: 'pipe' }),
    ).not.toThrow();
  }, 60_000);
});
