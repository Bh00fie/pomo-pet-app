import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect } from 'react';

import { useTimerStore } from './useTimerStore';

const TAG = 'focus-session';

/**
 * Keeps the screen on while a focus session runs. Without it the phone locks itself after half a
 * minute, iOS puts the app in the background, and the user is punished for leaving when they never
 * did. A break or a pause may lock as usual.
 *
 * Expo Go keeps the screen on by itself while developing, which hides this. It would only have
 * shown in a released app.
 */
export function useStayAwake(): void {
  const running = useTimerStore((s) => s.timer.status === 'running' && s.timer.mode === 'focus');

  useEffect(() => {
    if (!running) return;
    // Not worth interrupting a session over if the phone refuses.
    activateKeepAwakeAsync(TAG).catch(() => undefined);
    return () => {
      deactivateKeepAwake(TAG).catch(() => undefined);
    };
  }, [running]);
}
