import { Pressable, type StyleProp, type ViewStyle } from 'react-native';

import { makeStyles } from '@/theme';
import { Icon } from './Icon';

/** A round minus or plus. */
export function StepButton({ kind, label, disabled, onPress, style }: { kind: 'minus' | 'plus'; label: string; disabled: boolean; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [styles.step, pressed && styles.pressed, disabled && styles.off, style]}
    >
      <Icon name={kind} size={22} />
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  step: { width: 44, height: 44, borderRadius: 22, borderWidth: 2.5, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  off: { opacity: 0.3 },
}));
