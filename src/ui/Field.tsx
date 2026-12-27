import { useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { fonts, makeStyles, radius, spacing, useTheme } from '@/theme';
import { Text } from './Text';

/** Something to type in, with its name above it. */
export function Field({ label, ...rest }: { label: string } & TextInputProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [on, setOn] = useState(false);
  return (
    <View style={styles.field}>
      <Text variant="label">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        maxFontSizeMultiplier={1.4}
        placeholderTextColor={colors.inkSoft}
        autoCapitalize="none"
        autoCorrect={false}
        {...rest}
        onFocus={(e) => { setOn(true); rest.onFocus?.(e); }}
        onBlur={(e) => { setOn(false); rest.onBlur?.(e); }}
        style={[styles.input, on && styles.on]}
      />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  field: { gap: spacing.xs },
  input: {
    minHeight: 50,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.panelRaised,
    color: colors.ink,
    fontFamily: fonts.medium,
    // Under 16, Safari zooms the whole page in when you tap it.
    fontSize: 17,
  },
  on: { borderColor: colors.ink },
}));
