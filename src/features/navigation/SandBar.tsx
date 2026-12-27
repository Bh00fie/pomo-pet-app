import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { springs, useReduceMotion } from '@/anim';
import { useAppStore } from '@/store';
import { fonts, useLayout, useTheme } from '@/theme';
import { Text } from '@/ui';
import { TABS, type TabName } from './tabs';

const PICTURES: Record<TabName, ImageSourcePropType> = {
  timer: require('../../../assets/bar/egg.png'),
  past: require('../../../assets/bar/jar.png'),
  aquarium: require('../../../assets/bar/tank.png'),
};
const SAND = { day: require('../../../assets/bar/sand-day.png'), night: require('../../../assets/bar/sand-night.png') };
const HILL = { day: require('../../../assets/bar/hill-day.png'), night: require('../../../assets/bar/hill-night.png') };

/** The sand is light by day and by night, so the words on it stay dark. */
const INK = '#2B182B';
const ICON = 34;
/** How wide the three tabs are together on a wide screen. */
const GROUP = 540;
/** A little less overshoot than `snappy`: a wide hill that wobbles looks loose. */
const SLIDE = { damping: 18, stiffness: 200, mass: 0.8 };

/** Room under the words. Never so little that they would stand on the coloured stripes. */
const under = (inset: number) => Math.max(24, inset - 4);

/** The sand reaches just over the small pictures, so the jar does not stick out of it. */
const SAND_LEVEL = 78;

/** The bar's whole height, the part behind the home indicator included. */
export function useBarHeight(): number {
  return SAND_LEVEL + under(useSafeAreaInsets().bottom);
}

export function SandBar({ tab, onChange }: { tab: TabName; onChange: (tab: TabName) => void }) {
  const { look } = useTheme();
  const height = useBarHeight();
  const bottom = under(useSafeAreaInsets().bottom);
  const still = useReduceMotion() !== 1;
  const haptics = useAppStore((s) => s.settings.hapticsEnabled);
  const { width: window, wide } = useLayout();
  /** The whole bar on a phone. In the middle on a wide screen, where the user wants it. */
  const group = wide ? Math.min(window, GROUP) : window;
  const [width, setWidth] = useState(0);

  const index = TABS.findIndex((t) => t.name === tab);
  const at = useSharedValue(index);
  useEffect(() => {
    at.value = still ? index : withSpring(index, SLIDE);
  }, [at, index, still]);
  const slot = width / TABS.length;
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: at.value * slot }] }), [slot]);

  const press = (name: TabName) => {
    if (name !== tab && haptics) Haptics.selectionAsync().catch(() => {});
    onChange(name);
  };

  return (
    <View style={[styles.bar, { height }]} pointerEvents="box-none">
      <Image source={SAND[look]} fadeDuration={0} resizeMode="stretch" style={styles.sand} />
      <View style={[styles.under, { left: (window - group) / 2, width: group }]} pointerEvents="box-none" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <Animated.View style={[styles.hill, slide]} pointerEvents="none">
          <Image source={HILL[look]} fadeDuration={0} resizeMode="stretch" style={styles.full} />
        </Animated.View>
        <View style={styles.tabs} accessibilityRole="tablist">
          {TABS.map(({ name, title }) => (
            <Tab key={name} title={title} picture={PICTURES[name]} chosen={name === tab} still={still} bottom={bottom} onPress={() => press(name)} />
          ))}
        </View>
      </View>
    </View>
  );
}

function Tab({ title, picture, chosen, still, bottom, onPress }: { title: string; picture: ImageSourcePropType; chosen: boolean; still: boolean; bottom: number; onPress: () => void }) {
  const on = useSharedValue(chosen ? 1 : 0);
  useEffect(() => {
    const to = chosen ? 1 : 0;
    on.value = still ? to : withSpring(to, springs.snappy);
  }, [on, chosen, still]);
  const grow = useAnimatedStyle(() => ({ transform: [{ translateY: -6 * on.value }, { scale: 1 + 0.34 * on.value }] }));

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={title}
      accessibilityState={{ selected: chosen }}
      aria-selected={chosen}
      onPress={onPress}
      style={[styles.tab, { paddingBottom: bottom }, !chosen && styles.faded]}
    >
      <Animated.View style={[styles.icon, grow]}>
        <Image source={picture} fadeDuration={0} style={styles.full} />
      </Animated.View>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.15} style={styles.label}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 3 },
  sand: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' },
  under: { position: 'absolute', top: 0, bottom: 0 },
  // One pixel over the egg and the jar when they are chosen.
  hill: { position: 'absolute', left: 0, top: 8, width: '33.333%', height: 35 },
  full: { width: '100%', height: '100%' },
  tabs: { flex: 1, flexDirection: 'row' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  faded: { opacity: 0.8 },
  icon: { width: ICON, height: ICON, transformOrigin: 'bottom' },
  label: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 17, color: INK },
});
