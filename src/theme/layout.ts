/**
 * Where things go on the screen. There are two shapes, and one app.
 *
 * On a phone everything is stacked, with the tank between the clock and the buttons. On a wide screen
 * (a computer, or an iPad on its side) that would leave a tiny tank and a lot of empty room. There,
 * what you do stands in a column on the left, and the tank gets everything to the right of it.
 */
import { useWindowDimensions } from 'react-native';

export interface Layout {
  width: number;
  height: number;
  wide: boolean;
  /** The column on a wide screen: how far from the left, and how wide. On a phone, the whole screen. */
  left: number;
  column: number;
  /** The height of a digit of the clock. */
  clock: number;
  /** The size of the big words that take the clock's place, such as "Your egg is ready". */
  title: number;
}

/** Below this there is no room for a column and a tank next to each other. */
const MIN_WIDE = 560;
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

export function layoutFor(width: number, height: number): Layout {
  if (width < MIN_WIDE || width < height * 0.95) {
    return { width, height, wide: false, left: 0, column: width, clock: Math.min(width * 0.252, 150), title: 44 };
  }
  const left = Math.round(clamp(width * 0.04, 16, 72));
  // With the space beside it the column takes about 40%, and the tank 60%.
  const column = Math.round(clamp(width * 0.36, 276, 580));
  // Five characters are 2.64 digits wide, so this fills the column.
  return { width, height, wide: true, left, column, clock: Math.min(column / 2.66, height * 0.25), title: Math.max(36, column * 0.118) };
}

export function useLayout(): Layout {
  const { width, height } = useWindowDimensions();
  return layoutFor(width, height);
}
