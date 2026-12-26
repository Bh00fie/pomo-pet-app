import { Alert, Switch, View } from 'react-native';

import { getSpecies } from '@/features/pet/model';
import { isAtSessionBound, stepSessionMinutes } from '@/features/timer/durations';
import type { ReduceMotionPreference } from '@/store';
import { selectSettings, selectSpawnSpeciesId, useAppStore } from '@/store';
import { makeStyles, spacing, useTheme, type LookPreference } from '@/theme';
import { Button, Card, Choice, Screen, StepButton, Text } from '@/ui';

const LOOKS: readonly { value: LookPreference; label: string }[] = [
  { value: 'auto', label: 'Automatic' },
  { value: 'day', label: 'Day' },
  { value: 'night', label: 'Night' },
];

const REDUCE_MOTION: readonly { value: ReduceMotionPreference; label: string }[] = [
  { value: 'system', label: 'Automatic' },
  { value: 'on', label: 'On' },
  { value: 'off', label: 'Off' },
];

/**
 * Only settings that do something. The length of a focus session is not here: it is on the tank
 * screen, next to the clock, and a second control for the same number would only cause doubt.
 */
export function SettingsScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const settings = useAppStore(selectSettings);
  const setSettings = useAppStore((s) => s.setSettings);
  const resetAll = useAppStore((s) => s.resetAll);
  const debugHatchFry = useAppStore((s) => s.debugHatchFry);
  const debugHatchJuvenile = useAppStore((s) => s.debugHatchJuvenile);
  // Not `settings.activeSpeciesId`: the store checks that the species is owned before hatching it,
  // so the button has to read the same checked answer or it could name an animal you will not get.
  const spawnSpeciesName = getSpecies(useAppStore(selectSpawnSpeciesId)).name;

  const askToReset = () => {
    Alert.alert('Start all over?', 'This deletes every animal, your streak and all stats, and puts the settings back. You cannot undo it.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete everything', style: 'destructive', onPress: resetAll },
    ]);
  };

  return (
    <Screen title="Settings">
      <Card style={styles.section}>
        <Text variant="heading">Day or night</Text>
        <Text color="inkSoft">Automatic is day from 7 in the morning to 7 in the evening.</Text>
        <Choice label="Look" options={LOOKS} value={settings.look} onChange={(look) => setSettings({ look })} />
      </Card>

      <Card style={styles.line}>
        <Text variant="heading" style={styles.grow}>
          Break
        </Text>
        <StepButton
          kind="minus"
          label="Shorter break"
          disabled={isAtSessionBound(settings.shortBreakMinutes, -1)}
          onPress={() => setSettings({ shortBreakMinutes: stepSessionMinutes(settings.shortBreakMinutes, -1) })}
        />
        <Text variant="label" style={styles.minutes}>
          {settings.shortBreakMinutes} min
        </Text>
        <StepButton
          kind="plus"
          label="Longer break"
          disabled={isAtSessionBound(settings.shortBreakMinutes, 1)}
          onPress={() => setSettings({ shortBreakMinutes: stepSessionMinutes(settings.shortBreakMinutes, 1) })}
        />
      </Card>

      <Card style={styles.line}>
        <View style={styles.grow}>
          <Text variant="heading">Notifications</Text>
          <Text color="inkSoft">When a session or a break ends.</Text>
        </View>
        <Switch
          accessibilityLabel="Notifications when a session ends"
          value={settings.notificationsEnabled}
          onValueChange={(notificationsEnabled) => setSettings({ notificationsEnabled })}
          trackColor={{ false: colors.line, true: colors.sea }}
          thumbColor="#FFFFFF"
          ios_backgroundColor={colors.line}
        />
      </Card>

      <Card style={styles.section}>
        <Text variant="heading">Less motion</Text>
        <Text color="inkSoft">Slower animals, and nothing that jumps or spins. Automatic follows your phone.</Text>
        <Choice label="Less motion" options={REDUCE_MOTION} value={settings.reduceMotion} onChange={(reduceMotion) => setSettings({ reduceMotion })} />
      </Card>

      {/*
        TODO: remove or gate before EAS build submission. Merging and a newly bought species take
        hours of real focus to reach, so these buttons hatch animals through `hatchFish`, the same
        function a finished session uses. The dashed border says it is not part of the app.
      */}
      <Card style={[styles.section, styles.testing]}>
        <Text variant="heading">For testing only</Text>
        <Text color="inkSoft">Hatches an animal without a session. Three of the same can merge.</Text>
        <Button small variant="quiet" label={`Hatch a ${spawnSpeciesName} Fry`} onPress={() => debugHatchFry(Date.now())} />
        <Button small variant="quiet" label="Hatch a random Juvenile" onPress={() => debugHatchJuvenile(Date.now())} />
        <Button small variant="danger" label="Start all over" onPress={askToReset} />
      </Card>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  section: { gap: spacing.md },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  grow: { flex: 1 },
  minutes: { minWidth: 58, textAlign: 'center' },
  testing: { backgroundColor: 'transparent', borderWidth: 2, borderStyle: 'dashed', borderColor: colors.inkSoft },
}));
