import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { daysInRow } from '@/features/past/past';
import { useToday } from '@/features/past/useToday';
import { Clock } from '@/features/tank/Clock';
import { hatchPreview, unwellMessage } from '@/features/tank/words';
import { useTimerStore, type useTimer } from '@/features/timer';
import { minutesToMs } from '@/features/timer/durations';
import { LengthPicker } from '@/features/timer/LengthPicker';
import { formatClock } from '@/features/timer/machine';
import { selectFish, selectSettings, selectSpawnSpeciesId, selectStats, useAppStore } from '@/store';
import { makeStyles, spacing, useLayout } from '@/theme';
import { Button, Text } from '@/ui';
import { FullScreenButton } from './FullScreenButton';
import { LookButton } from './LookButton';
import { UNDER_CLOCK } from './room';

interface TimerScreenProps {
  timer: ReturnType<typeof useTimer>;
  /** False until the saved data is read back. A session started before that would be lost. */
  ready: boolean;
  /** The height of the bar at the bottom. */
  bottom: number;
}

/** The clock, how long the next session is, and one or two buttons. Over the tank on a phone, and in the
 *  column next to it on a wide screen. */
export function TimerScreen({ timer, ready, bottom }: TimerScreenProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { wide, left, column } = useLayout();
  const settings = useAppStore(selectSettings);
  const setSettings = useAppStore((s) => s.setSettings);
  const spawnSpeciesId = useAppStore(selectSpawnSpeciesId);
  const fish = useAppStore(selectFish);
  const inRow = daysInRow(useAppStore(selectStats).focusMsByDate, useToday());
  const leftEarly = useTimerStore((s) => s.leftEarly);

  /** The length under the pointer while the ruler moves. It is saved when the ruler rests, because
   *  saving and drawing the whole app again for every mark would hold up a quick slide. */
  const [sliding, setSliding] = useState<number | null>(null);
  const minutes = sliding ?? settings.workMinutes;
  const choose = (workMinutes: number) => {
    setSettings({ workMinutes });
    setSliding(null);
  };
  const startFocus = () => {
    // Pressed while the ruler still moves: what you see is what you get.
    if (sliding !== null) choose(sliding);
    timer.start('focus');
  };

  const focus = timer.mode === 'focus';
  /** Always back to a focus clock, also from a break. A break is started, never set up. */
  const backToClock = () => timer.setMode('focus');

  const row = (
    <Text variant="label" color="inkSoft">
      {inRow > 1 ? `${inRow} days in a row` : ''}
    </Text>
  );

  if (wide) {
    return (
      <View style={[styles.column, { left, width: column, bottom }]} pointerEvents="box-none">
        {row}
        {face()}
        <View style={styles.wideButtons}>{buttons()}</View>
      </View>
    );
  }
  return (
    <View style={styles.root} pointerEvents="box-none">
      <View style={{ paddingTop: insets.top + spacing.xs }} pointerEvents="box-none">
        <View style={styles.bar} pointerEvents="box-none">
          {row}
          <View style={styles.corner}>
            <FullScreenButton />
            <LookButton />
          </View>
        </View>
        {face()}
      </View>
      <View style={[styles.buttons, { marginBottom: bottom + spacing.md }]} pointerEvents="box-none">{buttons()}</View>
    </View>
  );

  function face() {
    if (timer.isCompleted && !focus) return <Say title="Break over" body="Ready when you are." />;
    if (timer.isAbandoned && focus) {
      return <Say title={leftEarly ? 'You left early' : 'You gave up'} body={leftEarly ? unwellMessage(fish) : 'No egg this time.'} />;
    }
    return (
      <View style={styles.time} pointerEvents="box-none">
        <Clock time={timer.isIdle && focus ? formatClock(minutesToMs(minutes)) : timer.clock} />
        {/* As high as the ruler, so on a wide screen the clock stays where it is when you press Start. */}
        <View style={[styles.under, wide && { minHeight: UNDER_CLOCK }]} pointerEvents="box-none">
          {timer.isIdle ? (
            <LengthPicker
              minutes={minutes}
              onSlide={setSliding}
              onChange={choose}
              hint={hatchPreview(minutes, spawnSpeciesId)}
            />
          ) : (
            <Text>{timer.isPaused ? 'Paused' : focus ? ' ' : 'Break'}</Text>
          )}
        </View>
      </View>
    );
  }

  function buttons() {
    if (timer.isActive) {
      return (
        <>
          <Button label={focus ? 'Give up' : 'Skip'} variant="quiet" onPress={focus ? timer.abandon : backToClock} style={styles.side} />
          {timer.isRunning ? (
            <Button label="Pause" onPress={timer.pause} style={styles.main} />
          ) : (
            <Button label="Resume" onPress={timer.resume} style={styles.main} />
          )}
        </>
      );
    }
    if (timer.isIdle) {
      return (
        <>
          <Button label="Break" variant="quiet" onPress={() => timer.start('break')} style={styles.side} />
          <Button label="Start" disabled={!ready} onPress={startFocus} style={styles.main} />
        </>
      );
    }
    return (
      <>
        <Button label="Back" variant="quiet" onPress={backToClock} style={styles.side} />
        <Button label={timer.isAbandoned ? 'Start again' : 'Start'} disabled={!ready} onPress={() => timer.start('focus')} style={styles.main} />
      </>
    );
  }
}

function Say({ title, body }: { title: string; body: string }) {
  const styles = useStyles();
  const { wide, clock, title: size } = useLayout();
  // On a wide screen as high as the clock and the ruler, so the buttons stay where they are.
  const place = wide && [styles.flush, { minHeight: clock * 1.02 + spacing.sm + UNDER_CLOCK }];
  return (
    <View style={[styles.say, place]} pointerEvents="none" accessibilityLiveRegion="polite">
      <Text variant="title" style={[styles.sayTitle, { fontSize: size, lineHeight: size * 1.1 }]} adjustsFontSizeToFit numberOfLines={1}>
        {title}
      </Text>
      <Text style={styles.sayBody}>{body}</Text>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  root: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, justifyContent: 'space-between' },
  bar: { height: 44, marginLeft: spacing.xl, marginRight: spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  corner: { flexDirection: 'row', gap: spacing.xs },
  time: { alignItems: 'center', gap: spacing.sm },
  under: { alignSelf: 'stretch', alignItems: 'center' },
  column: { position: 'absolute', top: 0, justifyContent: 'center' },
  flush: { paddingHorizontal: 0, justifyContent: 'center' },
  say: { paddingHorizontal: spacing.xl, gap: spacing.xs },
  sayTitle: { letterSpacing: -0.9 },
  sayBody: { fontSize: 18.5, lineHeight: 25 },
  // Not wider than a thumb needs, for an iPad.
  buttons: { flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg, width: '100%', maxWidth: 560, alignSelf: 'center' },
  wideButtons: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xl },
  side: { flex: 1, paddingHorizontal: spacing.md },
  main: { flex: 1.7 },
}));
