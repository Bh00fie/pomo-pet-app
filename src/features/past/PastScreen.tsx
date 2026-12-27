/** Past data: how consistent you have been, month by month. All date rules live in `past.ts`. */
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { selectStats, useAppStore } from '@/store';
import { fonts, makeStyles, spacing, useLayout, type Layout } from '@/theme';
import { Text } from '@/ui';
import { Calendar } from './Calendar';
import { bestWeekday, daysInRow, firstMonthOffset, longestRow, monthOf, WEEKDAYS, weekdayOf, type PastMonth } from './past';

/** Keeps the calendar a phone's size on an iPad. */
const MAX_CALENDAR = 460;

/** Everything around the calendar: the month and the count over it, and the lines under it. */
const AROUND = 212;
/** The calendar with six weeks, and the spaces round the lines, in hundredths of a phone's width. */
const TALL = 131;

function calendarWidth({ width, height, wide, column }: Layout, bottom: number): number {
  // The design has 5% of the width on each side of the calendar.
  if (!wide) return Math.min(width * 0.9, MAX_CALENDAR);
  // Next to the tank it is as wide as fits without scrolling, but never too small to read.
  return Math.min(column, Math.max(((height - bottom - AROUND) / TALL) * 90, 300));
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function PastScreen({ bottom }: { bottom: number }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const { focusMsByDate, longestStreak } = useAppStore(selectStats);
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);

  const now = new Date();
  const month = monthOf(focusMsByDate, now, offset);
  const width = calendarWidth(layout, bottom);
  const unit = width / 90;

  const move = (by: number) => {
    setOffset(offset + by);
    setSelected(null);
  };
  const rows = [
    ['In a row now', plural(daysInRow(focusMsByDate, now), 'day')],
    ['Longest', plural(Math.max(longestRow(focusMsByDate), longestStreak), 'day')],
    ['Your best day', bestWeekday(focusMsByDate) ?? 'None yet'],
  ];

  return (
    <View style={[styles.root, layout.wide && styles.clear]} pointerEvents="box-none">
      <ScrollView
        contentContainerStyle={[{ alignItems: 'center', paddingTop: insets.top + spacing.sm, paddingBottom: bottom + spacing.lg }, layout.wide && [styles.middle, { paddingLeft: layout.left }]]}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ width }}>
          <View style={styles.head}>
            <Text variant="title" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={[styles.title, { fontSize: Math.min(43, width * 0.125) }]}>
              {month.title}
            </Text>
            <Arrow mark="‹" label="Earlier month" disabled={offset <= firstMonthOffset(focusMsByDate, now)} onPress={() => move(-1)} />
            <Arrow mark="›" label="Later month" disabled={offset >= 0} onPress={() => move(1)} />
          </View>
          <Text style={styles.big}>
            <Text style={[styles.big, styles.heavy]}>{month.focusedDays}</Text> of {plural(month.countedDays, 'day')}
          </Text>
          <Calendar month={month} width={width} selected={selected} onPress={(day) => setSelected(selected === day ? null : day)} />
          <Text style={[styles.tip, { marginTop: 3.4 * unit }]}>
            <Tip month={month} selected={selected} now={now} offset={offset} />
          </Text>
          {rows.map(([name, value]) => (
            <View key={name} style={[styles.row, { marginTop: 2 * unit, paddingTop: 2 * unit }]} accessible accessibilityLabel={`${name}: ${value}`}>
              <Text>{name}</Text>
              <Text style={styles.heavy}>{value}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function Tip({ month, selected, now, offset }: { month: PastMonth; selected: number | null; now: Date; offset: number }) {
  const styles = useStyles();
  const day = selected === null ? undefined : month.days[selected - 1];
  if (!day) return <>Days in a row join into one tank. Tap a day.</>;
  const weekday = WEEKDAYS[weekdayOf(new Date(now.getFullYear(), now.getMonth() + offset, day.day))];
  let said = day.isLater ? 'still to come' : 'a day off';
  if (day.minutes) said = plural(day.minutes, 'minute');
  return (
    <>
      <Text style={styles.heavy}>{`${weekday} ${day.day}:`}</Text> {said}
    </>
  );
}

function Arrow({ mark, label, disabled, onPress }: { mark: string; label: string; disabled: boolean; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.arrow, pressed && styles.pressed, disabled && styles.off]}
    >
      <Text maxFontSizeMultiplier={1} style={styles.mark}>
        {mark}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.room },
  clear: { backgroundColor: 'transparent' },
  middle: { flexGrow: 1, justifyContent: 'center', alignItems: 'flex-start' },
  head: { flexDirection: 'row', alignItems: 'center' },
  // The size follows the width, because a browser cannot shrink "September" to fit.
  title: { flex: 1, lineHeight: 46 },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  mark: { fontFamily: fonts.bold, fontSize: 35, lineHeight: 40 },
  pressed: { opacity: 0.6 },
  off: { opacity: 0.25 },
  big: { fontSize: 21, lineHeight: 26, marginTop: spacing.xs },
  heavy: { fontFamily: fonts.heavy },
  /** Room for two lines, so the rows below do not jump when a day is tapped. */
  tip: { minHeight: 46, marginBottom: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 2, borderTopColor: colors.line },
}));
