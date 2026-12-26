import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState, StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import { useAppStore } from '@/store';
import { palettes, type Palette } from './colors';
import { msUntilChange, resolveLook, type Look } from './daylight';

interface Theme {
  look: Look;
  colors: Palette;
}

/** Day until told otherwise, so a component rendered on its own (in a test) still has colours. */
const ThemeContext = createContext<Theme>({ look: 'day', colors: palettes.day });

/**
 * Decides day or night once, for the whole app. Mounted at the root. It looks at the clock again at
 * 7 in the morning and 7 in the evening, and whenever the app comes back to the screen, because
 * iOS does not run timers while the app is away.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const preference = useAppStore((s) => s.settings.look);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setTimeout(() => setNow(new Date()), msUntilChange(now) + 500);
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') setNow(new Date());
    });
    return () => {
      clearTimeout(id);
      sub.remove();
    };
  }, [now]);

  const look = resolveLook(preference, now);
  const theme = useMemo(() => ({ look, colors: palettes[look] }), [look]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

type NamedStyles<T> = { [K in keyof T]: ViewStyle | TextStyle | ImageStyle };

/** Styles that need colours. Each palette's sheet is made once and kept. */
export function makeStyles<T extends NamedStyles<T>>(build: (colors: Palette) => T & NamedStyles<T>): () => T {
  const sheets = new Map<Palette, T>();
  return function useStyles() {
    const { colors } = useTheme();
    let sheet = sheets.get(colors);
    if (!sheet) sheets.set(colors, (sheet = StyleSheet.create(build(colors) as never) as T));
    return sheet;
  };
}
