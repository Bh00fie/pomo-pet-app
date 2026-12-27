/**
 * One typeface, Gabarito: round, heavy and friendly, like the animals. It is bundled with the app
 * (Open Font License), and loaded in `app/_layout.tsx`.
 *
 * Each weight is its own font family, so never set `fontWeight` next to one of these: iOS would
 * look for a second, bolder cut of a font that is already the bold one.
 */
export const fonts = {
  medium: 'Gabarito_500Medium',
  bold: 'Gabarito_700Bold',
  heavy: 'Gabarito_800ExtraBold',
} as const;

export const typography = {
  title: { fontFamily: fonts.heavy, fontSize: 38, lineHeight: 40, letterSpacing: -0.6 },
  heading: { fontFamily: fonts.heavy, fontSize: 21, lineHeight: 25 },
  body: { fontFamily: fonts.medium, fontSize: 17, lineHeight: 23 },
  label: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 21 },
  small: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 19 },
} as const;

export type TypographyToken = keyof typeof typography;
