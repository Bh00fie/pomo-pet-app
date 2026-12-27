import { View } from 'react-native';

import { selectStats, useAppStore } from '@/store';
import { makeStyles, radius, SAND_LAYERS, spacing } from '@/theme';
import { Card, Screen, Text } from '@/ui';
import { getTodayFocusMs, getWeeklyFocus } from './stats';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** One layer of sand in a jar. */
const LAYER_MS = 25 * 60_000;
/** A jar holds at least this much, so one short session does not fill it to the brim. */
const SMALLEST_JAR_MS = 4 * LAYER_MS;

/** "50 min", or "2 h 5 min" from an hour up. */
function duration(ms: number): string {
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60) return `${minutes} min`;
  return minutes % 60 === 0 ? `${minutes / 60} h` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

/**
 * The numbers. Each of the last seven days is a jar, and every 25 minutes of focus adds a layer of
 * the same sand that lies in the tank.
 *
 * There is no date arithmetic here. `getWeeklyFocus` and `getTodayFocusMs` (`stats.ts`) do that and
 * have the tests for it.
 */
export function StatsScreen() {
  const styles = useStyles();
  const stats = useAppStore(selectStats);
  const now = new Date();
  const week = getWeeklyFocus(stats.focusMsByDate, now);
  const jar = Math.max(SMALLEST_JAR_MS, ...week.map((d) => d.focusMs));

  return (
    <Screen title="Stats">
      <View style={styles.pair}>
        <Figure label="Today" value={duration(getTodayFocusMs(stats.focusMsByDate, now))} />
        <Figure label="Streak" value={`${stats.currentStreak} ${stats.currentStreak === 1 ? 'day' : 'days'}`} />
      </View>

      <Card style={styles.week}>
        <Text variant="heading">The last seven days</Text>
        <Text variant="small" color="inkSoft">
          Every 25 minutes adds a layer of sand.
        </Text>
        <View style={styles.jars}>
          {week.map((day) => (
            <View
              key={day.dateKey}
              style={styles.day}
              accessible
              accessibilityLabel={`${WEEKDAYS[day.weekday]}, ${duration(day.focusMs)}`}
            >
              <View style={[styles.jar, day.isToday && styles.jarToday]}>
                {layers(day.focusMs).map((ms, i) => (
                  <View key={i} style={{ height: `${(ms / jar) * 100}%`, backgroundColor: SAND_LAYERS[i % SAND_LAYERS.length] }} />
                ))}
              </View>
              <Text variant="small" color={day.isToday ? 'ink' : 'inkSoft'}>
                {WEEKDAYS[day.weekday]}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      <Card style={styles.list}>
        <Row label="All your focus" value={duration(stats.totalFocusMs)} />
        <Row label="Sessions finished" value={String(stats.completedSessions)} />
        <Row label="Longest streak" value={`${stats.longestStreak} ${stats.longestStreak === 1 ? 'day' : 'days'}`} />
        <Row label="Left early" value={String(stats.abandonedSessions)} />
      </Card>
    </Screen>
  );
}

/** Splits a day into layers of 25 minutes, the last one shorter. */
function layers(ms: number): number[] {
  const out: number[] = [];
  for (let left = ms; left > 0; left -= LAYER_MS) out.push(Math.min(left, LAYER_MS));
  return out;
}

function Figure({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <Card style={styles.figure}>
      <Text color="inkSoft">{label}</Text>
      <Text variant="title" style={styles.number} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <Text>{label}</Text>
      <Text variant="label">{value}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  pair: { flexDirection: 'row', gap: spacing.md },
  figure: { flex: 1, gap: 0 },
  number: { fontSize: 34, lineHeight: 40 },
  /** Takes whatever height is left, so the screen reaches the tab bar on a tall phone. */
  week: { flexGrow: 1, gap: 0 },
  jars: { flexGrow: 1, minHeight: 190, flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  day: { flex: 1, alignItems: 'center', gap: spacing.xs },
  /** `column-reverse`, so the first layer lies on the bottom like real sand. */
  jar: {
    flex: 1,
    alignSelf: 'stretch',
    flexDirection: 'column-reverse',
    overflow: 'hidden',
    borderRadius: radius.sm + 2,
    borderWidth: 2.5,
    borderColor: colors.inkSoft,
    backgroundColor: colors.seaSoft,
  },
  jarToday: { borderColor: colors.ink },
  list: { gap: spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
}));
