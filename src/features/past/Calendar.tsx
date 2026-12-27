/**
 * The month as small tanks. Every size is a multiple of `unit`, which is 1% of the phone's width in
 * the design, so the calendar keeps its shape on any screen.
 */
import { Pressable, View } from 'react-native';

import { fonts, SAND_LAYERS, useTheme } from '@/theme';
import { Text } from '@/ui';
import type { PastDay, PastMonth, RunPiece } from './past';

/** The tanks keep their own water and glass, which are not room colours. */
const TANK = {
  day: { water: '#7FCFCA', rim: '#FFF6EE', number: '#17323A' },
  night: { water: '#2F8FB4', rim: '#D8FFFA', number: '#FFFFFF' },
} as const;

/** How thick the glass is. */
const GLASS = 0.95;

/** Readable even on the smallest phone. */
const MIN_TEXT = 13.5;

interface CalendarProps {
  month: PastMonth;
  width: number;
  /** How far days in a row that carry on into another week stick out at the side. */
  overhang: number;
  selected: number | null;
  onPress: (day: number) => void;
}

export function Calendar({ month, width, overhang, selected, onPress }: CalendarProps) {
  const unit = width / 90;
  const column = width / 7;
  const height = 15.4 * unit;
  const step = height + 1.7 * unit;
  const rows = Math.ceil((month.lead + month.days.length) / 7);
  const text = { textAlign: 'center' as const, fontSize: Math.max(MIN_TEXT, 3.7 * unit), lineHeight: Math.max(MIN_TEXT, 3.7 * unit) * 1.3 };

  return (
    <View>
      <View style={{ flexDirection: 'row', marginTop: 4 * unit }}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((letter, i) => (
          <Text key={i} color="inkSoft" style={[text, { width: column, fontFamily: fonts.bold }]}>
            {letter}
          </Text>
        ))}
      </View>
      <View style={{ height: rows * step - 1.7 * unit, marginTop: 1.2 * unit }}>
        {month.runs.map((run) => (
          <Tank key={`${run.row}-${run.from}`} run={run} days={month.days} lead={month.lead} unit={unit} column={column} overhang={overhang} top={run.row * step} height={height} />
        ))}
        {month.days.map((day) => {
          const at = month.lead + day.day - 1;
          return (
            <Day
              key={day.dateKey}
              day={day}
              label={`${day.day} ${month.name}, ${day.minutes} minutes`}
              selected={selected === day.day}
              onPress={() => onPress(day.day)}
              unit={unit}
              frame={{ position: 'absolute', left: (at % 7) * column, top: Math.floor(at / 7) * step, width: column, height }}
            />
          );
        })}
      </View>
    </View>
  );
}

interface TankProps {
  run: RunPiece;
  days: readonly PastDay[];
  lead: number;
  unit: number;
  column: number;
  overhang: number;
  top: number;
  height: number;
}

/**
 * One outline around days in a row. An open end runs off to the side, to say it carries on.
 *
 * Three layers: the water, the sand, and the glass on top. The sand is cut to the shape of the tank
 * and runs on under the glass, so it follows the round corners and never lies over the edge.
 */
function Tank({ run, days, lead, unit, column, overhang, top, height }: TankProps) {
  const { look, colors } = useTheme();
  const tank = TANK[look];
  const left = run.continuesFrom ? -overhang : run.from * column + 0.5 * unit;
  const right = run.continuesTo ? 7 * column + overhang : (run.to + 1) * column - 0.5 * unit;
  const radius = 3.6 * unit;
  const corners = {
    borderTopLeftRadius: run.continuesFrom ? 0 : radius,
    borderBottomLeftRadius: run.continuesFrom ? 0 : radius,
    borderTopRightRadius: run.continuesTo ? 0 : radius,
    borderBottomRightRadius: run.continuesTo ? 0 : radius,
  };
  const box = { position: 'absolute' as const, left, top, width: right - left, height, ...corners };
  return (
    <>
      {look === 'day' && <View style={[box, { top: top + 0.9 * unit, backgroundColor: colors.inkSoft }]} />}
      <View
        testID="tank"
        style={[
          box,
          { backgroundColor: tank.water },
          look === 'night' && { shadowColor: '#3FD8CF', shadowOpacity: 0.5, shadowRadius: 1.5 * unit, shadowOffset: { width: 0, height: 0 } },
        ]}
      />
      <View style={[box, { overflow: 'hidden' }]}>
        {days.slice(run.row * 7 + run.from - lead, run.row * 7 + run.to - lead + 1).map((day, i, all) => {
          const at = run.from + i;
          const from = i === 0 && !run.continuesFrom ? 0 : at * column + 1.45 * unit - left;
          const to = i === all.length - 1 && !run.continuesTo ? right - left : (at + 1) * column - 1.45 * unit - left;
          return (
            <View key={day.day} style={{ position: 'absolute', left: from, width: to - from, bottom: 0, flexDirection: 'column-reverse' }}>
              {Array.from({ length: day.layers }, (_, k) => (
                <View key={k} testID={`sand-${day.day}`} style={{ height: (k ? 1.45 : 1.45 + GLASS) * unit, backgroundColor: SAND_LAYERS[k] }} />
              ))}
            </View>
          );
        })}
      </View>
      <View style={[box, { borderColor: tank.rim, borderWidth: GLASS * unit }, run.continuesFrom && { borderLeftWidth: 0 }, run.continuesTo && { borderRightWidth: 0 }]} />
    </>
  );
}

interface DayProps {
  day: PastDay;
  label: string;
  selected: boolean;
  onPress: () => void;
  unit: number;
  frame: { position: 'absolute'; left: number; top: number; width: number; height: number };
}

function Day({ day, label, selected, onPress, unit, frame }: DayProps) {
  const { look, colors } = useTheme();
  const on = day.minutes > 0;
  const size = Math.max(MIN_TEXT, 4 * unit);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress} style={frame}>
      <Text
        maxFontSizeMultiplier={1}
        style={[
          { textAlign: 'center', fontSize: size, lineHeight: size * 1.3, marginTop: (on ? 1.3 : 4.2) * unit, fontFamily: on ? fonts.heavy : fonts.bold },
          on && { color: TANK[look].number },
          !on && !day.isToday && { opacity: day.isLater ? 0.28 : 0.55 },
        ]}
      >
        {day.day}
      </Text>
      {selected && (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', top: -0.4 * unit, bottom: -0.4 * unit, left: 0.1 * unit, right: 0.1 * unit, borderWidth: 0.8 * unit, borderColor: colors.ink, borderRadius: 3.6 * unit }}
        />
      )}
    </Pressable>
  );
}
