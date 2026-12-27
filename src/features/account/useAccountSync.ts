import { useEffect } from 'react';
import { AppState } from 'react-native';

import { selectHydrated, useAppStore } from '@/store';
import { lookAgain, lookAway, resume } from './engine';

/** Mounted once, in `app/_layout.tsx`. Waits until the animals are read back, or an empty tank would be saved. */
export function useAccountSync(): void {
  const hydrated = useAppStore(selectHydrated);
  useEffect(() => {
    if (!hydrated) return;
    void resume().catch(() => {});
    const { remove } = AppState.addEventListener('change', (state) => {
      if (state === 'active') lookAgain();
      if (state === 'background') lookAway();
    });
    return remove;
  }, [hydrated]);
}
