import { useEffect } from 'react';

import { selectHydrated, useAppStore } from '@/store';
import { lookAgain, lookAway, resume } from './engine';

/** Mounted once, in `app/_layout.tsx`. Waits until the animals are read back, or an empty tank would be saved. */
export function useAccountSync(): void {
  const hydrated = useAppStore(selectHydrated);
  useEffect(() => {
    if (!hydrated) return;
    resume().catch(() => {
      // No internet when the page opened. `online` tries again.
    });
    const back = () => void resume().then(lookAgain, () => {});
    const seen = () => (document.visibilityState === 'visible' ? lookAgain() : lookAway());
    window.addEventListener('online', back);
    document.addEventListener('visibilitychange', seen);
    return () => {
      window.removeEventListener('online', back);
      document.removeEventListener('visibilitychange', seen);
    };
  }, [hydrated]);
}
