/**
 * The time left in the tab's title, so on a computer you can see it while you work in another tab.
 * There is no browser notification on purpose: the user finds them annoying.
 */
import { useEffect } from 'react';

import { selectEgg, useAppStore } from '@/store';
import { keepTime } from './keepTime';
import { tabTitle } from './tabTitle';
import { useTimerStore } from './useTimerStore';

const EVERY_MS = 500;

export function useTabTitle(): void {
  const timer = useTimerStore((s) => s.timer);
  const egg = useAppStore((s) => selectEgg(s) !== null);

  useEffect(() => {
    const show = () => {
      const title = tabTitle(timer, Date.now(), egg);
      if (document.title !== title) document.title = title;
    };
    show();
    if (timer.status !== 'running') return;
    return keepTime(() => {
      show();
      // Also ends the session on time while the tab is hidden. Does nothing before the end.
      useTimerStore.getState().tick();
    }, EVERY_MS);
  }, [timer, egg]);
}
