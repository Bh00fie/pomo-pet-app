import { useWindowDimensions, View } from 'react-native';

import { fonts, makeStyles } from '@/theme';
import { Text } from '@/ui';
import { clockSize } from './clockSize';

/**
 * The time left, as big as the phone allows. Every digit sits in a box of the same width, so the
 * numbers do not wobble as they change.
 */
export function Clock({ time }: { time: string }) {
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const size = clockSize(width);
  return (
    <View style={styles.row} accessible accessibilityRole="timer" accessibilityLabel={`${time} left`}>
      {[...time].map((char, i) => (
        <Text
          key={i}
          allowFontScaling={false}
          style={[styles.digit, { fontSize: size, lineHeight: size * 1.02, width: size * (char === ':' ? 0.3 : 0.585) }]}
        >
          {char}
        </Text>
      ))}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  row: { flexDirection: 'row' },
  digit: { fontFamily: fonts.heavy, textAlign: 'center' },
}));
