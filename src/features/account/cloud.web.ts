/** In a browser Firebase is a file of its own, so somebody without an account never fetches it. */
import type { Cloud } from './cloud';
export type { AccountUser, Cloud } from './cloud';

export const googleWorks: boolean = true;

let opened: Promise<Cloud> | null = null;

export function openCloud(): Promise<Cloud> {
  opened ??= import('./firebase').then(({ connect }) => connect());
  // Without internet it could not be fetched. Try again the next time.
  opened.catch(() => { opened = null; });
  return opened;
}
