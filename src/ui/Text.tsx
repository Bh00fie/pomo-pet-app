import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { typography, useTheme, type ColorToken, type TypographyToken } from '@/theme';

interface TextProps extends RNTextProps {
  variant?: TypographyToken;
  color?: ColorToken;
}

export function Text({ variant = 'body', color = 'ink', style, ...rest }: TextProps) {
  const { colors } = useTheme();
  const base = typography[variant] as TextStyle;
  return <RNText maxFontSizeMultiplier={1.4} {...rest} style={[base, { color: colors[color] }, style]} />;
}
