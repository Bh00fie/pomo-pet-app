/**
 * Every icon in the app: white pictures made by scripts/draw-parts.mjs, which also holds their
 * shapes. `Icon.tsx` gives them their colour.
 */
export const ICONS = {
  settings: require('../../assets/icons/settings.png'),
  sun: require('../../assets/icons/sun.png'),
  moon: require('../../assets/icons/moon.png'),
  close: require('../../assets/icons/close.png'),
  minus: require('../../assets/icons/minus.png'),
  plus: require('../../assets/icons/plus.png'),
  grow: require('../../assets/icons/grow.png'),
  shrink: require('../../assets/icons/shrink.png'),
} as const;

export type IconName = keyof typeof ICONS;
