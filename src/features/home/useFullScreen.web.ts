import { useSyncExternalStore } from 'react';

import type { FullScreen } from './useFullScreen';

const listen = (changed: () => void) => {
  document.addEventListener('fullscreenchange', changed);
  return () => document.removeEventListener('fullscreenchange', changed);
};
const isFull = () => document.fullscreenElement !== null;

/**
 * Lets the app fill the whole screen, without the browser's bars. Null where the browser does not allow
 * that, such as Safari on an iPhone, so there is no button that does nothing.
 *
 * It asks the browser what is true and remembers nothing, because Escape also ends it.
 */
export function useFullScreen(): FullScreen | null {
  const full = useSyncExternalStore(listen, isFull);
  if (!document.fullscreenEnabled) return null;
  return {
    full,
    toggle: () => {
      // The whole page, because sheets such as Settings are drawn outside the app's own element.
      const done = isFull() ? document.exitFullscreen() : document.documentElement.requestFullscreen();
      done.catch(() => {}); // The browser said no. Nothing changed, and the button still says so.
    },
  };
}
