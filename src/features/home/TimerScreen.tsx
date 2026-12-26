import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { daysInRow } from '@/features/past/past';
import { Clock } from '@/features/tank/Clock';
import { hatchPreview, unwellMessage } from '@/features/tank/words';
import { useTimerStore, type useTimer } from '@/features/timer';
import { LengthPicker } from '@/features/timer/LengthPicker';
import { selectFish, selectSettings, selectSpawnSpeciesId, selectStats, useAppStore } from '@/store';
import { makeStyles, spacing, swapLook, useTheme } from '@/theme';
import { Button, IconButton, Text } from '@/ui';

interface TimerScreenProps {
  timer: ReturnType<typeof useTimer>;
  /** False until the saved data is read back. A session started before that would be lost. */
  ready: boolean;
  /** The height of the bar at the bottom. */
  bottom: number;
}

/** The clock, how long the next session is, and one or two buttons, over the tank. */
export function TimerScreen({ timer, ready, bottom }: TimerScreenProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { look } = useTheme();
  const settings = useAppStore(selectSettings);
  const setSettings = useAppStore((s) => s.setSettings);
  const spawnSpeciesId = useAppStore(selectSpawnSpeciesId);
  const fish = useAppStore(selectFish);
  const inRow = daysInRow(useAppStore(selectStats).focusMsByDate, new Date());
  const leftEarly = useTimerStore((s) => s.leftEarly);

  const focus = timer.mode === 'focus';
  /** Always back to a focus clock, also from a break. A break is started, never set up. */
  const backToClock = () => timer.setMode('focus');

  return (
    <View style={styles.root} pointerEvents="box-none">
      <View style={{ paddingTop: insets.top + spacing.xs }} pointerEvents="box-none">
        <View style={styles.bar} pointerEvents="box-none">
          <Text variant="label" color="inkSoft">
            {inRow > 1 ? `${inRow} days in a row` : ''}
          </Text>
          <IconButton
            name={look === 'day' ? 'sun' : 'moon'}
            label={look === 'day' ? 'Change to night' : 'Change to day'}
            onPress={() => setSettings({ look: swapLook(settings.look, new Date()) })}
          />
        </View>

        {timer.isCompleted && !focus ? (
          <Say title="Break over" body="Ready when you are." />
        ) : timer.isAbandoned && focus ? (
          <Say title={leftEarly ? 'You left early' : 'You gave up'} body={leftEarly ? unwellMessage(fish) : 'No egg this time.'} />
        ) : (
          <View style={styles.time} pointerEvents="box-none">
            <Clock time={timer.clock} />
            {timer.isIdle ? (
              <LengthPicker
                minutes={settings.workMinutes}
                onChange={(workMinutes) => setSettings({ workMinutes })}
                hint={hatchPreview(settings.workMinutes, spawnSpeciesId)}
              />
            ) : (
              <Text>{timer.isPaused ? 'Paused' : focus ? ' ' : 'Break'}</Text>
            )}
          </View>
        )}
      </View>

      <View style={[styles.buttons, { marginBottom: bottom + spacing.md }]} pointerEvents="box-none">{buttons()}</View>
    </View>
  );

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
          <Button label="Start" disabled={!ready} onPress={() => timer.start('focus')} style={styles.main} />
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
  return (
    <View style={styles.say} pointerEvents="none" accessibilityLiveRegion="polite">
      <Text variant="title" style={styles.sayTitle} adjustsFontSizeToFit numberOfLines={1}>
        {title}
      </Text>
      <Text style={styles.sayBody}>{body}</Text>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  root: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, justifyContent: 'space-between' },
  bar: { height: 44, marginLeft: spacing.xl, marginRight: spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  time: { alignItems: 'center', gap: spacing.sm },
  say: { paddingHorizontal: spacing.xl, gap: spacing.xs },
  sayTitle: { fontSize: 44, lineHeight: 48, letterSpacing: -0.9 },
  sayBody: { fontSize: 18.5, lineHeight: 25 },
  buttons: { flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg },
  side: { flex: 1, paddingHorizontal: spacing.md },
  main: { flex: 1.7 },
}));
