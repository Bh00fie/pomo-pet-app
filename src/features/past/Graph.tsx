/**
 * The month as one line. Under it lies the same sand as in the calendar, one colour for every 25
 * minutes, so a high day shows more colours and there is nothing new to learn.
 */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Line, Path, Rect } from 'react-native-svg';

import { fonts, makeStyles, SAND_LAYERS, spacing, useTheme } from '@/theme';
import { Text } from '@/ui';
import { shortTime, smoothLine, ticksFor } from './graph';
import { LAYER_MINUTES, WEEKDAYS, type PastMonth } from './past';

const HEIGHT = 118;
/** Room for "30 min" next to the lines, and for a dot on the first day and on the highest one. */
const LABELS = 50;
const AIR = 7;
const LINE = 2.6;

interface GraphProps {
  month: PastMonth;
  width: number;
  selected: number | null;
  onPress: (day: number) => void;
}

export function Graph({ month, width, selected, onPress }: GraphProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [over, setOver] = useState<number | null>(null);

  const past = month.days.filter((d) => !d.isLater);
  const best = past.reduce((a, b) => (b.minutes > a.minutes ? b : a));
  const all = past.reduce((sum, d) => sum + d.minutes, 0);
  const ticks = ticksFor(best.minutes);
  const plot = width - LABELS;
  const slot = (plot - AIR * 2) / month.days.length;
  const x = (day: number) => AIR + (day - 0.5) * slot;
  const y = (minutes: number) => HEIGHT - (minutes / ticks[ticks.length - 1]) * (HEIGHT - AIR);

  const line = smoothLine(past.map((d) => ({ x: x(d.day), y: y(d.minutes) })));
  const area = `${line}L${x(past.length)} ${HEIGHT}L${x(1)} ${HEIGHT}Z`;
  const marked = month.days[(over ?? selected ?? 0) - 1];
  const dot = marked && !marked.isLater ? marked : past[past.length - 1];

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        all ? `Focus each day in ${month.name}, ${shortTime(all)} in all. The most was ${shortTime(best.minutes)}, on the ${best.day}.` : `Focus each day in ${month.name}. Nothing yet.`
      }
    >
      <View style={styles.head}>
        <Text style={styles.heavy}>Each day</Text>
        <Text>{marked && !marked.isLater ? `${WEEKDAYS[(month.lead + marked.day - 1) % 7].slice(0, 3)} ${marked.day}: ${shortTime(marked.minutes)}` : `${shortTime(all)} in all`}</Text>
      </View>

      <View style={{ height: HEIGHT }}>
        <Svg width={plot} height={HEIGHT + LINE}>
          <Defs>
            <ClipPath id="under">
              <Path d={area} />
            </ClipPath>
          </Defs>
          {ticks.map((t) => (
            <Line key={t} x1={0} x2={plot} y1={y(t)} y2={y(t)} stroke={colors.line} strokeWidth={1.5} />
          ))}
          <G clipPath="url(#under)">
            {SAND_LAYERS.map((color, i) => {
              const top = i === SAND_LAYERS.length - 1 ? 0 : y((i + 1) * LAYER_MINUTES);
              const bottom = y(i * LAYER_MINUTES);
              return bottom > 0 && <Rect key={color} x={0} y={top} width={plot} height={bottom - top + 0.5} fill={color} />;
            })}
          </G>
          <Line x1={0} x2={plot} y1={HEIGHT} y2={HEIGHT} stroke={colors.line} strokeWidth={1.5} />
          <Path testID="line" d={line} fill="none" stroke={colors.ink} strokeWidth={LINE} strokeLinejoin="round" strokeLinecap="round" />
          <Circle testID="dot" cx={x(dot.day)} cy={y(dot.minutes)} r={5} fill={colors.ink} stroke={colors.room} strokeWidth={2} />
        </Svg>
        {ticks.map((t) => (
          <Text key={t} maxFontSizeMultiplier={1} color="inkSoft" style={[styles.small, styles.tick, { top: y(t) - 9 }]}>
            {shortTime(t)}
          </Text>
        ))}
        {/* The calendar already has a button for every day, so these are only for a finger or a mouse. */}
        <View style={[styles.days, { left: AIR, width: slot * month.days.length }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {month.days.map((d) => (
            <Pressable
              key={d.day}
              testID={`graph-${d.day}`}
              focusable={false}
              tabIndex={-1}
              disabled={d.isLater}
              onPress={() => onPress(d.day)}
              onHoverIn={() => setOver(d.day)}
              onHoverOut={() => setOver(null)}
              style={styles.day}
            />
          ))}
        </View>
      </View>

      <View style={styles.dates}>
        {[1, 8, 15, 22, 29]
          .filter((d) => d <= month.days.length)
          .map((d) => (
            <Text key={d} maxFontSizeMultiplier={1} color="inkSoft" style={[styles.small, styles.date, { left: x(d) - 15 }]}>
              {d}
            </Text>
          ))}
      </View>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  head: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  heavy: { fontFamily: fonts.heavy },
  small: { fontSize: 13.5, lineHeight: 18, fontFamily: fonts.bold },
  tick: { position: 'absolute', right: 0 },
  days: { position: 'absolute', top: 0, bottom: 0, flexDirection: 'row' },
  day: { flex: 1 },
  dates: { height: 18, marginTop: 6 },
  date: { position: 'absolute', width: 30, textAlign: 'center' },
}));
