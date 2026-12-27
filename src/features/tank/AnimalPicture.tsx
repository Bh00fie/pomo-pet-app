import { Image, View, type StyleProp, type ViewStyle } from 'react-native';

import type { StageId } from '@/config';
import { SPECIES_ORDER, type SpeciesId } from '@/features/pet/model';
import { PICTURE } from './picture';

const SHEET = require('../../../assets/animals.webp');

interface AnimalPictureProps {
  speciesId: SpeciesId;
  stage?: StageId;
  /** Width and height. The animal fills it, so pass a smaller number for a smaller animal. */
  size: number;
  style?: StyleProp<ViewStyle>;
}

/** A still picture of an animal, cut out of one sheet drawn by the same code as the tank. */
export function AnimalPicture({ speciesId, stage = 'elder', size, style }: AnimalPictureProps) {
  const column = Math.max(0, SPECIES_ORDER.indexOf(speciesId));
  const row = PICTURE.ages.indexOf(stage);
  return (
    <View style={[{ width: size, height: size, overflow: 'hidden' }, style]} accessible={false}>
      <Image
        source={SHEET}
        fadeDuration={0}
        style={{
          position: 'absolute',
          left: -column * size,
          top: -row * size,
          width: SPECIES_ORDER.length * size,
          height: PICTURE.ages.length * size,
        }}
      />
    </View>
  );
}
