import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';

import { selectHydrated, useAppStore } from '@/store';
import { keepTime } from './keepTime';
import { leavingCounts } from './leaving';
import { isActive } from './machine';
import { cancelSessionEndNotification } from './notifications';
import { BEAT_MS, GONE_MS, isElsewhere, mayGoOn, parseSession, SESSION_KEY } from './savedSession';
import { tabId } from './tabId';
import { useTimerStore } from './useTimerStore';

const read = () => AsyncStorage.getItem(SESSION_KEY).then(parseSession, () => null);
const quietly = (work: Promise<unknown>) => void work.catch(() => {}); // Storage is off or full. The clock goes on.

/** Picks up the saved session. False when another tab is still running it. */
async function pickUp(): Promise<boolean> {
  const saved = await read();
  const now = Date.now();
  if (!saved || isActive(useTimerStore.getState().timer)) return true;
  if (isElsewhere(saved, now, tabId())) return false;
  if (mayGoOn(saved, now, leavingCounts())) {
    // It ended in the meantime. Throw it away before the egg is given, or every refresh gives another one.
    const over = saved.timer.status === 'running' && saved.timer.endsAt !== null && saved.timer.endsAt <= now;
    if (over && !(await AsyncStorage.removeItem(SESSION_KEY).then(() => true, () => false))) return true;
    useTimerStore.getState().restore(saved.timer, saved.notificationId, now);
  } else {
    quietly(AsyncStorage.removeItem(SESSION_KEY));
    void cancelSessionEndNotification(saved.notificationId);
  }
  return true;
}

/**
 * Saves the session that is going on, and picks it up again when the app starts. Mounted once, in
 * `app/_layout.tsx`. Returns true once it has looked, so the clock does not jump from 25:00 to 12:31.
 *
 * It waits until the animals are read back. A session can turn out to be finished, and an egg that is
 * added before that would be written over everything you had.
 */
export function useSavedSession(): boolean {
  const hydrated = useAppStore(selectHydrated);
  const timer = useTimerStore((s) => s.timer);
  const notificationId = useTimerStore((s) => s.notificationId);
  const [looked, setLooked] = useState(false);
  /** Only a tab that saved a session may remove it. An idle one would remove another tab's. */
  const saves = useRef(false);

  useEffect(() => {
    if (!hydrated) return;
    let again: ReturnType<typeof setTimeout> | undefined;
    let here = true;
    void pickUp().then((done) => {
      if (!here) return;
      setLooked(true);
      // Perhaps that tab was closed a moment ago. Then this one can have it.
      if (!done) again = setTimeout(() => void pickUp(), GONE_MS);
    });
    return () => {
      here = false;
      clearTimeout(again);
    };
  }, [hydrated]);

  useEffect(() => {
    if (!isActive(timer)) {
      if (saves.current) quietly(AsyncStorage.removeItem(SESSION_KEY));
      saves.current = false;
      return;
    }
    saves.current = true;
    const save = () => {
      // Away from the phone: `seenAt` has to stay at the moment you left.
      if (useTimerStore.getState().backgroundedAt !== null) return;
      quietly(AsyncStorage.setItem(SESSION_KEY, JSON.stringify({ timer, notificationId, seenAt: Date.now(), tab: tabId() })));
    };
    save();
    // A browser that opens two tabs again at once can give both of them the session. The last one keeps it.
    return keepTime(() => {
      void read().then((saved) => {
        if (useTimerStore.getState().timer !== timer) return;
        if (!saved || !isElsewhere(saved, Date.now(), tabId())) return save();
        saves.current = false;
        useTimerStore.getState().letGo();
      });
    }, BEAT_MS);
  }, [timer, notificationId]);

  return looked;
}
