import { useEffect, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { durations, easings, useReduceMotion } from '@/anim';
import { makeStyles, palettes, useLayout } from '@/theme';

interface BottomSheetProps {
  onClose: () => void;
  style?: StyleProp<ViewStyle>;
  /** Drawn over the sheet and the dark part, for a note. */
  over?: ReactNode;
  children: ReactNode;
}

/** On a wide screen it comes up over the column, and may be a little wider. */
const MIN_SHEET = 390;

/** A sheet from the bottom. It is a modal, because it has to cover the tab bar too. */
export function BottomSheet({ onClose, style, over, children }: BottomSheetProps) {
  const styles = useStyles();
  const { height, wide, left, column } = useLayout();
  const still = useReduceMotion() !== 1;
  const down = useSharedValue(still ? 0 : height);

  useEffect(() => {
    down.value = still ? 0 : withTiming(0, { duration: durations.base, easing: easings.decelerate });
  }, [still, down]);

  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: down.value }] }));

  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose}>
      {/* On the whole modal, so VoiceOver can also reach Undo in the note over the sheet. */}
      <View style={styles.root} accessibilityViewIsModal onAccessibilityEscape={onClose}>
        <Pressable testID="backdrop" accessible={false} onPress={onClose} style={styles.dark} />
        <View style={[styles.place, wide && { marginLeft: left, maxWidth: Math.max(column, MIN_SHEET), alignSelf: 'flex-start' }]} pointerEvents="box-none">
          <Animated.View style={[styles.sheet, style, slide]}>{children}</Animated.View>
          {over}
        </View>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1 },
  // Not wider than a phone needs, for iPad.
  place: { flex: 1, justifyContent: 'flex-end', width: '100%', maxWidth: 640, alignSelf: 'center' },
  // Plum by day and by night: the night's ink is light and would not darken anything.
  dark: { ...StyleSheet.absoluteFill, backgroundColor: palettes.day.ink, opacity: 0.35 },
  sheet: { backgroundColor: colors.panel, borderTopLeftRadius: 31, borderTopRightRadius: 31, overflow: 'hidden' },
}));
