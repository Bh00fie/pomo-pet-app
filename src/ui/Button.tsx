import { Pressable, type StyleProp, type ViewStyle } from 'react-native';

import { makeStyles, radius, spacing } from '@/theme';
import { Text } from './Text';

type Variant = 'primary' | 'quiet' | 'danger';

interface ButtonProps {
  label: string;
  /** What VoiceOver says, when the label alone is not enough. */
  accessibilityLabel?: string;
  onPress?: () => void;
  variant?: Variant;
  /** For a button inside a card or a list. */
  small?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, accessibilityLabel, onPress, variant = 'primary', small = false, disabled = false, style }: ButtonProps) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        small && styles.small,
        styles[variant],
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Text
        variant="label"
        color={variant === 'quiet' ? 'ink' : 'onInk'}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={small ? styles.smallText : styles.text}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  base: {
    minHeight: 56,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  small: { minHeight: 44, paddingHorizontal: spacing.lg, borderWidth: 2 },
  text: { fontSize: 19, lineHeight: 24 },
  smallText: { fontSize: 16, lineHeight: 20 },
  primary: { backgroundColor: colors.ink, borderColor: colors.ink },
  quiet: { backgroundColor: 'transparent', borderColor: colors.ink },
  /** Only for something that cannot be undone. */
  danger: { backgroundColor: colors.danger, borderColor: colors.danger },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.38 },
}));
