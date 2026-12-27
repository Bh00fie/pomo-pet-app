import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, View, type AccessibilityActionEvent, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance, type ViewStyle } from 'react-native';

import { useReduceMotion } from '@/anim';
import { REWARDS, TIMER } from '@/config';
import { useAppStore } from '@/store';
import { fonts, makeStyles, useLayout, useTheme } from '@/theme';
import { StepButton, Text } from '@/ui';
import { isAtSessionBound, stepSessionMinutes } from './durations';

const STEP = 32;
const MARKS = Array.from({ length: (TIMER.maxMinutes - TIMER.minMinutes) / TIMER.stepMinutes + 1 }, (_, i) => TIMER.minMinutes + i * TIMER.stepMinutes);
/** From here on a session hatches a bigger animal. */
const LONG = { day: '#C2542F', night: '#FFB45C' };

// react-native-web has no `snapToInterval`, so the browser snaps by its own rules.
const SNAP = Platform.OS === 'web' ? ({ scrollSnapType: 'x mandatory' } as object as ViewStyle) : undefined;
const SNAP_MARK = Platform.OS === 'web' ? ({ scrollSnapAlign: 'center' } as object as ViewStyle) : undefined;

/** No movement for this long means the slide is over. A browser has no other way to say so. */
const SETTLED_MS = 140;
/** A very fast slide passes all eighteen marks in a moment. The phone cannot tick that quickly. */
const TICK_GAP_MS = 40;

const offsetOf = (minutes: number) => ((minutes - TIMER.minMinutes) / TIMER.stepMinutes) * STEP;
const minutesAt = (x: number) => MARKS[Math.min(MARKS.length - 1, Math.max(0, Math.round(x / STEP)))]!;

interface LengthPickerProps {
  minutes: number;
  /** What the ruler passes while it still moves. Show it, and save nothing yet. */
  onSlide: (minutes: number) => void;
  /** The choice, once the ruler rests or a button is pressed. */
  onChange: (minutes: number) => void;
  hint: string;
}

/**
 * Minus, a ruler to slide, plus, and under them what the session will give.
 *
 * While you slide, the ruler is the boss and `minutes` only follows it, a moment later. Two things
 * must never happen then, or a quick flick fights itself and sticks (the user found this on his
 * phone): `contentOffset` must not change, because iOS jumps to every new value, and a late `minutes`
 * must not move the ruler back.
 */
export function LengthPicker({ minutes, onSlide, onChange, hint }: LengthPickerProps) {
  const styles = useStyles();
  const { look } = useTheme();
  const { wide } = useLayout();
  const still = useReduceMotion() !== 1;
  const haptics = useAppStore((s) => s.settings.hapticsEnabled);
  const [width, setWidth] = useState(0);

  const ruler = useRef<ScrollViewInstance>(null);
  /** The value the ruler stands on, or is on its way to. */
  const shown = useRef(minutes);
  const placed = useRef(false);
  /** Only where it starts. Afterwards it moves with `scrollTo`. */
  const [start] = useState(() => ({ x: offsetOf(minutes), y: 0 }));
  /** A finger or its momentum is moving the ruler. */
  const held = useRef(false);
  /** The last value we passed on. Until `minutes` says the same, what it says is old news. */
  const told = useRef<number | null>(null);
  const settling = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ticked = useRef(0);
  /** Where we are sliding it ourselves. The values it passes on the way are not choices. */
  const heading = useRef<number | null>(null);
  const arrival = useRef<ReturnType<typeof setTimeout>>(undefined);
  const letGo = useRef<ReturnType<typeof setTimeout>>(undefined);

  const slideTo = useCallback((value: number, animated: boolean) => {
    shown.current = value;
    clearTimeout(arrival.current);
    heading.current = animated ? offsetOf(value) : null;
    // A scroll view does not always say that it has arrived, above all in a browser.
    if (animated) arrival.current = setTimeout(() => (heading.current = null), 700);
    ruler.current?.scrollTo({ x: offsetOf(value), animated });
  }, []);

  // After every render, because `minutes` can go up and back without ever looking different here.
  useEffect(() => {
    if (told.current !== null) {
      if (minutes === told.current) told.current = null;
      return;
    }
    if (minutes !== shown.current && !held.current) slideTo(minutes, placed.current && !still);
  });

  const choose = useRef(onChange);
  useEffect(() => {
    choose.current = onChange;
  });
  /** The ruler rests, so what it shows is the choice. Does nothing when that was already said. */
  const settle = useCallback(() => {
    if (settling.current === null) return;
    clearTimeout(settling.current);
    settling.current = null;
    choose.current(shown.current);
  }, []);

  useEffect(
    () => () => {
      clearTimeout(arrival.current);
      clearTimeout(letGo.current);
      // Flicked, and straight to another tab: that was still a choice.
      settle();
    },
    [settle],
  );

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!placed.current) return;
    const x = e.nativeEvent.contentOffset.x;
    if (heading.current !== null) {
      if (Math.abs(x - heading.current) < 1) heading.current = null;
      return;
    }
    const next = minutesAt(x);
    const changed = next !== shown.current;
    if (changed || settling.current !== null) {
      if (settling.current !== null) clearTimeout(settling.current);
      settling.current = setTimeout(settle, SETTLED_MS);
    }
    if (!changed) return;
    shown.current = told.current = next;
    onSlide(next);
    const now = Date.now();
    if (!haptics || now - ticked.current < TICK_GAP_MS) return;
    ticked.current = now;
    Haptics.selectionAsync().catch(() => {});
  };

  const touch = () => {
    clearTimeout(letGo.current);
    heading.current = null;
  };
  const grab = () => {
    touch();
    held.current = true;
  };
  const release = () => {
    // Momentum, if there is any, starts right after and cancels this.
    letGo.current = setTimeout(() => (held.current = false), 80);
  };
  const rest = () => {
    held.current = false;
    heading.current = null;
    settle();
  };

  const step = (direction: 1 | -1) => {
    if (isAtSessionBound(minutes, direction)) return;
    // A button wins from a slide that is still on its way.
    if (settling.current !== null) clearTimeout(settling.current);
    settling.current = told.current = null;
    held.current = false;
    onChange(stepSessionMinutes(minutes, direction));
  };
  const onAccessibilityAction = (e: AccessibilityActionEvent) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1);

  return (
    <View style={[styles.picker, wide && styles.flush]}>
      <View style={styles.row}>
        <StepButton kind="minus" label="Shorter session" disabled={isAtSessionBound(minutes, -1)} onPress={() => step(-1)} />
        <View
          testID="length-ruler"
          style={styles.ruler}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Session length"
          accessibilityValue={{ text: `${minutes} minutes` }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={onAccessibilityAction}
        >
          {width > 0 && (
            <ScrollView
              testID="length-scroll"
              ref={ruler}
              horizontal
              style={SNAP}
              showsHorizontalScrollIndicator={false}
              snapToInterval={STEP}
              decelerationRate="fast"
              scrollEventThrottle={16}
              contentOffset={start}
              contentContainerStyle={{ paddingHorizontal: (width - STEP) / 2 }}
              // Only now is there something to scroll: stand at the value, without a show.
              onContentSizeChange={() => {
                if (held.current || settling.current !== null) return;
                slideTo(minutes, false);
                placed.current = true;
              }}
              onScroll={onScroll}
              onTouchStart={touch}
              onScrollBeginDrag={grab}
              onScrollEndDrag={release}
              onMomentumScrollBegin={() => clearTimeout(letGo.current)}
              onMomentumScrollEnd={rest}
            >
              {MARKS.map((value) => {
                const long = value >= REWARDS.longSessionThresholdMinutes;
                const numbered = value % 15 === 0;
                const away = Math.abs(value - minutes) / TIMER.stepMinutes;
                return (
                  <View key={value} style={[styles.mark, SNAP_MARK, { opacity: Math.max(0, 1 - Math.max(0, away - 1) * 0.32) }]}>
                    {numbered && (
                      <Text maxFontSizeMultiplier={1} style={styles.number}>
                        {value}
                      </Text>
                    )}
                    <View style={[styles.line, numbered ? styles.tall : !long && styles.soft, long && { backgroundColor: LONG[look] }]} />
                  </View>
                );
              })}
            </ScrollView>
          )}
          <View style={styles.pointer} />
        </View>
        <StepButton kind="plus" label="Longer session" disabled={isAtSessionBound(minutes, 1)} onPress={() => step(1)} />
      </View>
      <Text variant="label" style={styles.hint}>
        {hint}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  picker: { width: '100%', maxWidth: 560, gap: 6, paddingHorizontal: 20 },
  flush: { paddingHorizontal: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ruler: { flex: 1, height: 68 },
  mark: { width: STEP, height: 56, alignItems: 'center', justifyContent: 'flex-end' },
  // Wider than its mark, so two digits never wrap.
  number: { position: 'absolute', top: 0, width: STEP * 1.5, textAlign: 'center', fontFamily: fonts.heavy, fontSize: 17, lineHeight: 21 },
  line: { width: 4, height: 16, borderRadius: 2, backgroundColor: colors.ink },
  soft: { opacity: 0.55 },
  tall: { height: 25 },
  pointer: {
    position: 'absolute',
    bottom: 0,
    alignSelf: 'center',
    width: 0,
    height: 0,
    pointerEvents: 'none',
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 11,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: colors.ink,
  },
  hint: { textAlign: 'center' },
}));
