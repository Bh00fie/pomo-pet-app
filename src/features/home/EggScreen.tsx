import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Fish } from '@/features/pet/model';
import { STAGE_LABELS, withArticle } from '@/features/pet/names';
import { getSpecies } from '@/features/pet/model';
import { fishValue } from '@/features/pet/value';
import { makeStyles, spacing } from '@/theme';
import { Button, Text } from '@/ui';

/** The animal needs a moment to climb out before its name appears. */
const NAME_AFTER_MS = 900;

interface EggScreenProps {
  /** Null while the egg is still closed. */
  animal: Fish | null;
  /** How many like it you have, this one included. */
  count: number;
  /** True when the session ended just now, false when the egg waited while the app was closed. */
  justNow: boolean;
  /** The 3D egg cannot be shown on this phone, so a button opens it. */
  broken: boolean;
  onOpen: () => void;
  onKeep: () => void;
}

/** The words over the egg. The egg itself is in the 3D page (`tank/web/egg.js`), which also feels the
 *  finger that warms it, so nothing here may catch a touch except the buttons. */
export function EggScreen({ animal, count, justNow, broken, onOpen, onKeep }: EggScreenProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const top = { paddingTop: insets.top + spacing.xxl };

  if (!animal) {
    return (
      <View style={styles.root} pointerEvents="box-none">
        <View style={[styles.words, top]} pointerEvents="none" accessibilityLiveRegion="polite">
          <Text variant="title" style={styles.title}>{justNow ? 'Session done!' : 'Your egg is ready'}</Text>
          <Text style={styles.body}>{broken ? 'There is an animal in your egg.' : 'Hold the egg to warm it.'}</Text>
        </View>
        {broken && (
          <View style={[styles.buttons, { paddingBottom: insets.bottom + spacing.xl }]} pointerEvents="box-none">
            <Button label="Open the egg" onPress={onOpen} />
          </View>
        )}
      </View>
    );
  }

  const value = fishValue(animal);
  return (
    <View style={styles.root} pointerEvents="box-none">
      <Animated.View entering={FadeIn.delay(broken ? 0 : NAME_AFTER_MS).duration(300)} style={[styles.words, styles.centre, top]} pointerEvents="none" accessibilityLiveRegion="polite">
        <Text variant="title" style={styles.title} adjustsFontSizeToFit numberOfLines={1}>
          {getSpecies(animal.speciesId).name}
        </Text>
        <Text style={styles.body}>
          {capital(withArticle(STAGE_LABELS[animal.stage]))}, worth {value} {value === 1 ? 'point' : 'points'}.{count > 1 ? ` You have ${count} now.` : ''}
        </Text>
      </Animated.View>
      <Animated.View entering={FadeIn.delay(broken ? 0 : NAME_AFTER_MS + 200).duration(300)} style={[styles.buttons, { paddingBottom: insets.bottom + spacing.xl }]} pointerEvents="box-none">
        <Button label="Put it in my tank" onPress={onKeep} />
      </Animated.View>
    </View>
  );
}

const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

const useStyles = makeStyles(() => ({
  root: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, justifyContent: 'space-between' },
  words: { paddingHorizontal: spacing.xl, gap: spacing.xs },
  centre: { alignItems: 'center' },
  title: { fontSize: 44, lineHeight: 48, letterSpacing: -0.9 },
  body: { fontSize: 18.5, lineHeight: 25 },
  buttons: { paddingHorizontal: spacing.xl, marginTop: 'auto' },
}));
