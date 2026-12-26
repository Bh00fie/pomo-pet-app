import { Image, View } from 'react-native';

import { THINGS, type ThingId } from './things';

const SHEET = require('../../../assets/things.webp');

/** A still picture of a thing from the shop, cut out of one sheet drawn by the same code as the tank. */
export function ThingPicture({ id, size }: { id: ThingId; size: number }) {
  const column = Math.max(0, THINGS.findIndex((thing) => thing.id === id));
  return (
    <View style={{ width: size, height: size, overflow: 'hidden' }} accessible={false}>
      <Image source={SHEET} fadeDuration={0} style={{ position: 'absolute', left: -column * size, top: 0, width: THINGS.length * size, height: size }} />
    </View>
  );
}
