import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { TANK_PAGE } from './page.generated';
import { readMessage, type TankMessage, type TankWant } from './protocol';

export interface TankViewProps {
  want: TankWant;
  onMessage: (message: TankMessage) => void;
}

/** One object for the life of the app. A new one would make the web view load the page again. */
const SOURCE = { html: TANK_PAGE };
const ANY = ['*'];

/**
 * The 3D tank. It is a small web page (three.js, about 570 KB, bundled with the app and never
 * downloaded) in a web view, rather than native 3D, for three reasons:
 *
 * - Expo Go can already run it. Native 3D that works there goes through OpenGL, which Apple has
 *   stopped supporting. A web view draws with Metal, Apple's current system.
 * - It runs in its own process, so the clock and the buttons never wait for the drawing.
 * - It is the same page that was designed and tested in a browser.
 *
 * iOS may shut that process down, or take its drawing memory back, when memory is short. A new page
 * then loads, says `ready`, and gets the whole state in one message.
 */
export const TankView = memo(function TankView({ want, onMessage }: TankViewProps) {
  const ref = useRef<WebView<object>>(null);
  const [ready, setReady] = useState(0);
  const [life, setLife] = useState(0);
  const json = JSON.stringify(want);

  useEffect(() => {
    if (ready > 0) ref.current?.injectJavaScript(`window.tank && window.tank.sync(${json}); true;`);
  }, [ready, json]);

  /** A page that came from a string has no address to reload, so start a new web view instead. */
  const startAgain = useCallback(() => {
    setReady(0);
    setLife((n) => n + 1);
  }, []);

  const receive = useCallback(
    (event: WebViewMessageEvent) => {
      const message = readMessage(event.nativeEvent.data);
      if (!message) return;
      if (message.type === 'ready') setReady((n) => n + 1);
      if (message.type === 'lost') startAgain();
      onMessage(message);
    },
    [onMessage, startAgain],
  );

  return (
    <WebView<object>
      key={life}
      ref={ref}
      testID="tank"
      source={SOURCE}
      originWhitelist={ANY}
      onMessage={receive}
      onContentProcessDidTerminate={startAgain}
      onError={(e) => onMessage({ type: 'failed', reason: e.nativeEvent.description })}
      style={styles.view}
      containerStyle={StyleSheet.absoluteFill}
      scrollEnabled={false}
      bounces={false}
      overScrollMode="never"
      contentInsetAdjustmentBehavior="never"
      textInteractionEnabled={false}
      allowsLinkPreview={false}
      setSupportMultipleWindows={false}
      webviewDebuggingEnabled={__DEV__}
    />
  );
});

const styles = StyleSheet.create({ view: { flex: 1, backgroundColor: 'transparent' } });
