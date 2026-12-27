/**
 * The time left in the tab's title, so on a computer you can see it while you work in another tab.
 * There is no browser notification on purpose: the user finds them annoying.
 */
import { useEffect } from 'react';

import { selectEgg, useAppStore } from '@/store';
import { tabTitle } from './tabTitle';
import { useTimerStore } from './useTimerStore';

const EVERY_MS = 500;

/**
 * A browser lets a hidden tab use its timers only once a minute, so the title would stand still. A
 * worker keeps the time there. If a worker is not allowed, an ordinary timer has to do.
 */
function keepTime(run: () => void): () => void {
  let stop = () => {};
  const plain = () => {
    const id = setInterval(run, EVERY_MS);
    stop = () => clearInterval(id);
  };
  try {
    const url = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${EVERY_MS})`], { type: 'text/javascript' }));
    const worker = new Worker(url);
    stop = () => {
      worker.terminate();
      URL.revokeObjectURL(url);
    };
    worker.onmessage = run;
    worker.onerror = () => {
      stop();
      plain();
    };
  } catch {
    plain();
  }
  return () => stop();
}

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
    });
  }, [timer, egg]);
}
