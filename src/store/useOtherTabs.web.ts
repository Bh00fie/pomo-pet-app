import { useEffect } from 'react';

import { APP } from '@/config';
import { useAppStore } from './useAppStore';

/**
 * Reads the animals and everything else again when another tab saved something. Each tab has its own
 * copy, and the last one to save wins, so an old tab could write over what you did in a newer one.
 */
export function useOtherTabs(): void {
  useEffect(() => {
    // The browser sends this only to the other tabs, and only when something really changed.
    const changed = (event: StorageEvent) => {
      if (event.key === APP.storageKey && event.newValue !== null) void useAppStore.persist.rehydrate();
    };
    window.addEventListener('storage', changed);
    return () => window.removeEventListener('storage', changed);
  }, []);
}
