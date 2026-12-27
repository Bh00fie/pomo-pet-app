/**
 * Does going away during a session count as leaving?
 *
 * On a phone it does: the phone is what you are trying to stay off. On a computer it does not,
 * because there you work in other tabs and programs while the clock runs. The user decided this on
 * 2026-12-27. A phone's browser still counts, so it follows what you point with and not the platform.
 */
import { Platform } from 'react-native';

/** A mouse or a trackpad is the main way to point. An iPad and a phone say no. */
const COMPUTER = '(hover: hover) and (pointer: fine)';

export function onComputer(): boolean {
  return Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia?.(COMPUTER).matches === true;
}

export const leavingCounts = (): boolean => !onComputer();
