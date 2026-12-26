import { View } from 'react-native';

import { palettes } from '@/theme';

// The same by day and by night, so the fish stays easy to see on the yellow.
const { ink, sun } = palettes.day;

/** The coin next to the points: a fish on gold. */
export function Coin() {
  return (
    <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: sun, borderWidth: 2.5, borderColor: ink }}>
      {/* Tail, a triangle made of borders. */}
      <View
        style={{
          position: 'absolute',
          left: 3.5,
          top: 6,
          borderTopWidth: 4.5,
          borderBottomWidth: 4.5,
          borderLeftWidth: 6,
          borderTopColor: 'transparent',
          borderBottomColor: 'transparent',
          borderLeftColor: ink,
        }}
      />
      <View style={{ position: 'absolute', left: 7.5, top: 6.5, width: 11, height: 8, borderRadius: 4, backgroundColor: ink }} />
      <View style={{ position: 'absolute', left: 14.5, top: 8.5, width: 2, height: 2, borderRadius: 1, backgroundColor: sun }} />
    </View>
  );
}
