import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReduceMotion } from '@/anim';
import { AquariumPanel } from '@/features/aquarium/AquariumPanel';
import { useAquarium } from '@/features/aquarium/useAquarium';
import { SandBar, useBarHeight } from '@/features/navigation/SandBar';
import type { TabName } from '@/features/navigation/tabs';
import { PastScreen } from '@/features/past/PastScreen';
import type { Fish } from '@/features/pet/model';
import type { TankMessage, TankWant } from '@/features/tank/protocol';
import { TankView } from '@/features/tank/TankView';
import { animalsToShow } from '@/features/tank/words';
import { useTimer } from '@/features/timer';
import { selectEgg, selectFish, selectHydrated, useAppStore } from '@/store';
import { makeStyles, spacing, useLayout, useTheme } from '@/theme';
import { Text } from '@/ui';
import { EggScreen } from './EggScreen';
import { FullScreenButton } from './FullScreenButton';
import { LookButton } from './LookButton';
import { TimerScreen } from './TimerScreen';
import { roomFor } from './room';

/** The egg starts to rock for the last part of a session. */
const ROCKS_AFTER = 0.85;

/**
 * The whole app is this one screen: the 3D tank behind everything, and one of three tabs on top of
 * it. They are not three routes, because then there would be two tanks, and a tank is a web page
 * that takes a moment and a lot of memory to start.
 *
 * It holds no timing rules and no game rules. The timer decides when a session ends, the store
 * decides what is in the egg and what things cost, and this puts the result on the screen.
 */
export function HomeScreen() {
  const styles = useStyles();
  const bottom = useBarHeight();
  const layout = useLayout();
  const { wide } = layout;
  const { top } = useSafeAreaInsets();
  const { look } = useTheme();
  const motion = useReduceMotion();
  const timer = useTimer();
  const aquarium = useAquarium();

  const hydrated = useAppStore(selectHydrated);
  const fish = useAppStore(selectFish);
  const egg = useAppStore(selectEgg);
  const noSessionYet = useAppStore((s) => s.stats.completedSessions === 0);
  const tank = useAppStore((s) => s.tank);
  const lastMerge = useAppStore((s) => s.lastMerge);
  const openEgg = useAppStore((s) => s.openEgg);
  const haptics = useAppStore((s) => s.settings.hapticsEnabled);

  const [tab, setTab] = useState<TabName>('timer');
  /** The animal that just came out of its egg, until you put it in the tank. It is already saved. */
  const [newcomer, setNewcomer] = useState<Fish | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const focus = timer.mode === 'focus';
  const justNow = focus && timer.isCompleted;
  /** An egg comes before everything else, on whichever tab you were. It never covers a running clock. */
  const hatching = newcomer !== null || (egg !== null && !timer.isActive);

  const { close } = aquarium;
  useEffect(() => {
    if (!hatching) return;
    setTab('timer');
    close();
  }, [hatching, close]);

  const animals = useMemo(() => animalsToShow(newcomer ? fish.filter((f) => f.id !== newcomer.id) : fish), [fish, newcomer]);
  const inAquarium = tab === 'aquarium' && !hatching;
  const hatch = newcomer
    ? { id: newcomer.id, kind: newcomer.speciesId, age: newcomer.stage, open: true }
    : hatching && egg
      ? { id: egg.id, kind: egg.speciesId, age: egg.stage, open: false }
      : null;
  const want: TankWant = {
    room: roomFor(hatching ? 'egg' : tab === 'aquarium' ? 'aquarium' : 'timer', layout, { top, bar: bottom }),
    hatch,
    cells: tank.cells,
    decor: tank.decor,
    place: inAquarium && aquarium.placing !== null,
    animals,
    edit: inAquarium && aquarium.edit,
    night: look === 'night',
    egg: tab === 'timer' && focus && (timer.isIdle || timer.isActive),
    rock: focus && timer.isRunning && timer.progress > ROCKS_AFTER,
    motion,
    // On a wide screen the tank stands next to Past, and not behind it.
    paused: (tab === 'past' && !hatching && !wide) || aquarium.settingsOpen,
    picked: inAquarium ? aquarium.picked : [],
    fresh,
    merged: lastMerge,
    tour: true,
  };

  const open = useCallback(() => {
    const animal = openEgg(Date.now());
    if (!animal) return;
    setNewcomer(animal);
    if (haptics) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, [openEgg, haptics]);

  const { onAnimal, onSquare } = aquarium;
  const receive = useCallback(
    (message: TankMessage) => {
      switch (message.type) {
        case 'warm':
          if (haptics) Haptics.impactAsync(message.step > 3 ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          break;
        case 'hatched':
          // The page also says this for an egg that is already open, for example after it had to start again.
          if (message.id === egg?.id) open();
          break;
        case 'animal':
          if (inAquarium) onAnimal(message.id);
          break;
        case 'square':
          if (inAquarium) onSquare(message.cell);
          break;
        case 'failed':
          setFailure(message.reason);
          break;
        case 'ready':
          setFailure(null);
          break;
      }
    },
    [haptics, egg?.id, open, inAquarium, onAnimal, onSquare],
  );

  const keep = () => {
    setFresh(newcomer?.id ?? null);
    setNewcomer(null);
    // Back to a clock that is ready to start. Not when an egg waited and the clock is already there.
    if (timer.isCompleted) timer.setMode('focus');
  };
  const change = (next: TabName) => {
    if (next !== tab) close();
    setTab(next);
  };

  return (
    <View style={styles.root}>
      <TankView want={want} onMessage={receive} />

      {failure && (wide || tab !== 'past') && (
        <View style={[styles.failure, wide && { left: layout.left + layout.column + spacing.xxl }]} pointerEvents="none">
          <Text style={styles.centred}>The 3D tank could not start on this phone. Your {fish.length} animals are safe, and the timer still works.</Text>
        </View>
      )}

      {hatching ? (
        <EggScreen
          animal={newcomer}
          count={newcomer ? fish.filter((f) => f.speciesId === newcomer.speciesId && f.stage === newcomer.stage).length : 0}
          justNow={justNow}
          first={noSessionYet && fish.every((f) => f.id === newcomer?.id)}
          broken={failure !== null}
          onOpen={open}
          onKeep={keep}
        />
      ) : (
        <>
          {tab === 'timer' && <TimerScreen timer={timer} ready={hydrated} bottom={bottom} />}
          {tab === 'past' && (
            <View style={wide ? [styles.beside, { width: layout.left * 2 + layout.column }] : styles.cover} pointerEvents="box-none">
              <PastScreen bottom={bottom} />
            </View>
          )}
          {tab === 'aquarium' && <AquariumPanel aquarium={aquarium} bottom={bottom} />}
          <SandBar tab={tab} onChange={change} />
          {wide && (
            <View style={[styles.corner, { top: top + spacing.md }]}>
              <FullScreenButton />
              <LookButton />
            </View>
          )}
        </>
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.room },
  cover: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: colors.room },
  beside: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  corner: { position: 'absolute', right: spacing.lg, flexDirection: 'row', gap: spacing.xs },
  failure: { position: 'absolute', left: spacing.xxl, right: spacing.xxl, top: '48%' },
  centred: { textAlign: 'center' },
}));
