import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReduceMotion } from '@/anim';
import { hatchHeadline } from '@/features/pet/names';
import { pickAlike } from '@/features/pet/trio';
import { totalValue } from '@/features/pet/value';
import { isAtSessionBound, stepSessionMinutes, useTimer, useTimerStore } from '@/features/timer';
import { selectFish, selectHydrated, selectNewestFish, selectSettings, selectSpawnSpeciesId, selectStats, useAppStore } from '@/store';
import { makeStyles, spacing, swapLook, useTheme } from '@/theme';
import { Button, IconButton, StepButton, Text } from '@/ui';
import { Clock } from './Clock';
import { squaresAllowed, valueToNextSquare } from './plan';
import type { TankMessage, TankWant } from './protocol';
import { TankView } from './TankView';
import { animalsToShow, hatchPreview, pickMessage, squareMessage, squareProblem, unwellMessage } from './words';

/** The egg starts to rock for the last part of a session. */
const ROCKS_AFTER = 0.85;

/**
 * The home screen: the tank fills it, with the clock on top and one or two buttons below. The clock
 * is the only thing that says how much time is left. Nothing in the tank counts down.
 *
 * It holds no timing rules and no game rules. The timer decides when a session ends, the store
 * decides what hatches, merges or falls ill, and this puts the result on the screen.
 */
export function TankScreen() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { look } = useTheme();
  const motion = useReduceMotion();
  const timer = useTimer();

  const hydrated = useAppStore(selectHydrated);
  const settings = useAppStore(selectSettings);
  const setSettings = useAppStore((s) => s.setSettings);
  const streak = useAppStore(selectStats).currentStreak;
  const fish = useAppStore(selectFish);
  const newest = useAppStore(selectNewestFish);
  const spawnSpeciesId = useAppStore(selectSpawnSpeciesId);
  const cells = useAppStore((s) => s.tank.cells);
  const lastMerge = useAppStore((s) => s.lastMerge);
  const mergeFish = useAppStore((s) => s.mergeFish);
  const toggleTankSquare = useAppStore((s) => s.toggleTankSquare);
  const leftEarly = useTimerStore((s) => s.leftEarly);

  const [editing, setEditing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [tapped, setTapped] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const [visible, setVisible] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setVisible(true);
      return () => setVisible(false);
    }, []),
  );

  const focus = timer.mode === 'focus';
  const hatched = timer.isCompleted && focus;
  // During a session the tank is for looking at. Picking animals and moving glass can wait.
  const pick = useMemo(() => (tapped && !timer.isActive ? pickAlike(fish, tapped) : null), [tapped, fish, timer.isActive]);
  const edit = editing && !timer.isActive;

  const value = totalValue(fish);
  const spare = squaresAllowed(value) - cells.length;

  const animals = useMemo(() => animalsToShow(fish), [fish]);
  const want: TankWant = {
    cells,
    animals,
    edit,
    night: look === 'night',
    egg: focus && (timer.isIdle || timer.isActive),
    rock: focus && timer.isRunning && timer.progress > ROCKS_AFTER,
    motion,
    paused: !visible,
    picked: pick?.ids ?? [],
    fresh: hatched ? (newest?.id ?? null) : null,
    merged: lastMerge,
    tour: true,
  };

  const receive = useCallback(
    (message: TankMessage) => {
      if (message.type === 'animal') setTapped((was) => (message.id === was ? null : message.id));
      if (message.type === 'square') {
        const result = toggleTankSquare(message.cell);
        setProblem(result.ok ? null : squareProblem(result.reason));
      }
      if (message.type === 'failed') setFailure(message.reason);
      if (message.type === 'ready') setFailure(null);
    },
    [toggleTankSquare],
  );

  const merge = () => {
    // The store reads the animals again and decides, so a second tap in the same moment finds the
    // three already gone and is refused.
    if (pick && mergeFish(pick.ids, Date.now()).ok) setTapped(null);
  };
  const stopEditing = () => {
    setEditing(false);
    setProblem(null);
  };

  const words = pick ? pickMessage(pick) : null;
  const over = timer.isCompleted || timer.isAbandoned;

  return (
    <View style={styles.root}>
      <TankView want={want} onMessage={receive} />

      <View style={[styles.top, { paddingTop: insets.top + spacing.xs }]} pointerEvents="box-none">
        <View style={styles.bar} pointerEvents="box-none">
          {over && !edit ? (
            <IconButton name="close" label="Close" onPress={backToClock} />
          ) : timer.isActive || edit ? (
            <View style={styles.corner} />
          ) : (
            <IconButton name="squares" label={spare > 0 ? `Change your tank, ${spare} ${spare === 1 ? 'square' : 'squares'} to add` : 'Change your tank'} onPress={() => { setTapped(null); setEditing(true); }} />
          )}
          {streak > 0 && !edit && (
            <Text variant="label" color="inkSoft">
              {streak}-day streak
            </Text>
          )}
          <IconButton
            name={look === 'day' ? 'sun' : 'moon'}
            label={look === 'day' ? 'Change to night' : 'Change to day'}
            onPress={() => setSettings({ look: swapLook(settings.look, new Date()) })}
          />
        </View>

        {edit ? (
          <Say title={spare > 0 ? 'Add squares' : 'Change your tank'} body={problem ?? squareMessage(spare, valueToNextSquare(value))} />
        ) : hatched ? (
          <Say title="Session done!" body={newest ? hatchHeadline(newest) : 'A new animal hatched.'} />
        ) : timer.isCompleted ? (
          <Say title="Break over" body="Ready when you are." />
        ) : timer.isAbandoned && focus ? (
          <Say title={leftEarly ? 'You left early' : 'You gave up'} body={leftEarly ? unwellMessage(fish) : 'Nothing hatched this time.'} />
        ) : (
          <View style={styles.time} pointerEvents="box-none">
            <View style={styles.clockRow} pointerEvents="box-none">
              {timer.isIdle && (
                <StepButton
                  kind="minus"
                  label="Shorter session"
                  disabled={isAtSessionBound(settings.workMinutes, -1)}
                  onPress={() => setSettings({ workMinutes: stepSessionMinutes(settings.workMinutes, -1) })}
                />
              )}
              <Clock time={timer.clock} />
              {timer.isIdle && (
                <StepButton
                  kind="plus"
                  label="Longer session"
                  disabled={isAtSessionBound(settings.workMinutes, 1)}
                  onPress={() => setSettings({ workMinutes: stepSessionMinutes(settings.workMinutes, 1) })}
                />
              )}
            </View>
            <Text>{statusLine()}</Text>
          </View>
        )}
      </View>

      {failure && (
        <View style={styles.failure} pointerEvents="none">
          <Text style={styles.centred}>The 3D tank could not start on this phone. Your {fish.length} animals are safe, and the timer still works.</Text>
        </View>
      )}

      <View style={styles.bottom} pointerEvents="box-none">
        {words && !edit && (
          <View style={styles.words} pointerEvents="none">
            <Text variant="heading" style={styles.centred}>{words.title}</Text>
            <Text style={styles.centred}>{words.body}</Text>
          </View>
        )}
        <View style={styles.buttons}>{buttons()}</View>
      </View>
    </View>
  );

  function statusLine(): string {
    if (timer.isPaused) return 'Paused';
    if (!focus) return 'Break';
    if (timer.isIdle) return hatchPreview(settings.workMinutes, spawnSpeciesId);
    return ' ';
  }

  function buttons() {
    if (edit) return <Button label="Done" onPress={stopEditing} style={styles.main} />;
    if (pick) {
      return (
        <>
          <Button label={pick.ready ? 'Not now' : 'OK'} variant={pick.ready ? 'quiet' : 'primary'} onPress={() => setTapped(null)} style={pick.ready ? styles.side : styles.main} />
          {pick.ready && <Button label="Merge" onPress={merge} style={styles.main} />}
        </>
      );
    }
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
    const again = timer.isAbandoned ? 'Start again' : hatched ? 'Focus again' : 'Start';
    return (
      <>
        {(timer.isIdle || hatched) && <Button label="Break" variant="quiet" onPress={() => timer.start('break')} style={styles.side} />}
        <Button label={again} disabled={!hydrated} onPress={() => { setTapped(null); timer.start('focus'); }} style={styles.main} />
      </>
    );
  }

  /** Always back to a focus clock, also from a break. A break is started, never set up. */
  function backToClock() {
    timer.setMode('focus');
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

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.room },
  top: { position: 'absolute', left: 0, right: 0, top: 0 },
  bar: { height: 44, marginHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  corner: { width: 44 },
  time: { alignItems: 'center', gap: spacing.xs },
  clockRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 },
  say: { paddingHorizontal: spacing.xl, gap: spacing.xs },
  sayTitle: { fontSize: 44, lineHeight: 48, letterSpacing: -0.9 },
  sayBody: { fontSize: 18.5, lineHeight: 25 },
  failure: { position: 'absolute', left: spacing.xxl, right: spacing.xxl, top: '48%' },
  centred: { textAlign: 'center' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: spacing.lg, gap: spacing.md },
  words: { alignItems: 'center' },
  buttons: { flexDirection: 'row', gap: spacing.md },
  side: { flex: 1, paddingHorizontal: spacing.md },
  main: { flex: 1.7 },
}));
