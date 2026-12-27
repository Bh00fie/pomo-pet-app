import { Pressable } from 'react-native';

import { Icon } from './Icon';
import type { IconName } from './icons';

/** A bare icon you can press, with the 44 point target Apple asks for. */
export function IconButton({ name, label, onPress }: { name: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
    >
      <Icon name={name} size={27} />
    </Pressable>
  );
}
