import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import { toLocalDateString } from '@/features/streak';

/** Looks at the date again this often while the app is open. */
const CHECK_MS = 60_000;

/** Now, as far as the date goes. A screen that is open at midnight, or the next morning, moves on to the new day. */
export function useToday(): Date {
  const [key, setKey] = useState(() => toLocalDateString(new Date()));

  useEffect(() => {
    const look = () => setKey(toLocalDateString(new Date()));
    const id = setInterval(look, CHECK_MS);
    const sub = AppState.addEventListener('change', (state) => state === 'active' && look());
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, []);

  // A new date only when the day is another one.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => new Date(), [key]);
}
