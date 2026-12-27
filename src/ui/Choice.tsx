import { Pressable, View } from 'react-native';

import { makeStyles } from '@/theme';
import { Text } from './Text';

interface ChoiceProps<T extends string> {
  /** Says what is being chosen, for VoiceOver: "Look: Night". */
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Two or three choices in a row, one of them picked. */
export function Choice<T extends string>({ label, options, value, onChange }: ChoiceProps<T>) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      {options.map((option, i) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityLabel={`${label}: ${option.label}`}
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.option, i > 0 && styles.divider, selected && styles.selected]}
          >
            <Text variant="label" color={selected ? 'onInk' : 'ink'}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', borderWidth: 2, borderColor: colors.ink, borderRadius: 16, overflow: 'hidden' },
  option: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  divider: { borderLeftWidth: 2, borderLeftColor: colors.ink },
  selected: { backgroundColor: colors.ink },
}));
