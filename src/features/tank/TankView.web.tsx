import { memo, useEffect, useRef, useState } from 'react';

import { TANK_PAGE } from './page.generated';
import { readMessage } from './protocol';
import type { TankViewProps } from './TankView';

/** The same page in a frame, for `npm run web`. The phone uses `TankView.tsx`. */
export const TankView = memo(function TankView({ want, onMessage }: TankViewProps) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(0);
  const json = JSON.stringify(want);

  useEffect(() => {
    if (ready > 0) ref.current?.contentWindow?.postMessage(`{"type":"sync","want":${json}}`, '*');
  }, [ready, json]);

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.source !== ref.current?.contentWindow) return;
      const message = readMessage(String(event.data));
      if (!message) return;
      if (message.type === 'ready') setReady((n) => n + 1);
      onMessage(message);
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [onMessage]);

  return <iframe ref={ref} title="Your tank" srcDoc={TANK_PAGE} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }} />;
});
