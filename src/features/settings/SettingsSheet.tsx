import Constants from 'expo-constants';
import { useState } from 'react';
import { Alert, Linking, Platform, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LINKS } from '@/config';
import { AccountPanel } from '@/features/account/AccountPanel';
import { useAccountStore } from '@/features/account/engine';
import { BottomSheet } from '@/features/aquarium/BottomSheet';
import { getSpecies } from '@/features/pet/model';
import { isAtSessionBound, stepSessionMinutes } from '@/features/timer/durations';
import { canNotify } from '@/features/timer/notifications';
import { useTimerStore } from '@/features/timer/useTimerStore';
import type { ReduceMotionPreference } from '@/store';
import { selectSettings, selectSpawnSpeciesId, useAppStore } from '@/store';
import { makeStyles, spacing, useTheme, type LookPreference } from '@/theme';
import { Button, Card, Choice, IconButton, StepButton, Text } from '@/ui';
import { showsTestButtons } from './testing';

const ACCOUNT_STATE = {
  saving: 'Saving…',
  saved: 'Your tank is saved.',
  offline: 'Not saved yet, there is no internet.',
  'old-app': 'Refresh this page to save again.',
} as const;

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
export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const settings = useAppStore(selectSettings);
  const setSettings = useAppStore((s) => s.setSettings);
  const resetAll = useAppStore((s) => s.resetAll);
  const user = useAccountStore((s) => s.user);
  const expired = useAccountStore((s) => s.expired);
  const accountState = useAccountStore((s) => s.state);
  const [showsAccount, setShowsAccount] = useState<'no' | 'new' | 'log in'>('no');
  const debugHatchFry = useAppStore((s) => s.debugHatchFry);
  const debugHatchJuvenile = useAppStore((s) => s.debugHatchJuvenile);
  const debugLayEgg = useAppStore((s) => s.debugLayEgg);
  const debugAddPoints = useAppStore((s) => s.debugAddPoints);
  // Not `settings.activeSpeciesId`: the store checks that the species is owned before hatching it,
  // so the button has to read the same checked answer or it could name an animal you will not get.
  const spawnSpeciesName = getSpecies(useAppStore(selectSpawnSpeciesId)).name;

  const startOver = () => {
    resetAll();
    // Or a session that is still running would put an egg in the empty tank.
    useTimerStore.getState().reset({ mode: 'focus' });
    onClose();   // the welcome screen is under this sheet
  };
  const askToReset = () => {
    const title = 'Start all over?';
    const where = user ? ', here and on every device with your account' : '';
    const body = `This deletes every animal, your points, your streak and all stats${where}, and puts the settings back. You cannot undo it.`;
    // React Native has no such question in a browser.
    if (Platform.OS === 'web') {
      if (window.confirm(`${title}\n\n${body}`)) startOver();
      return;
    }
    Alert.alert(title, body, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete everything', style: 'destructive', onPress: startOver },
    ]);
  };

  if (showsAccount !== 'no') {
    return (
      <BottomSheet onClose={onClose} style={styles.sheet}>
        <AccountPanel startsNew={showsAccount === 'new'} onClose={() => setShowsAccount('no')} />
      </BottomSheet>
    );
  }
  return (
    <BottomSheet onClose={onClose} style={styles.sheet}>
      <View style={styles.top}>
        <Text variant="title" accessibilityRole="header">
          Settings
        </Text>
        <IconButton name="close" label="Close settings" onPress={onClose} />
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}>
        <Card style={[styles.card, styles.section]}>
          <Text variant="heading" numberOfLines={1} adjustsFontSizeToFit>
            {user ? (user.email ?? 'Your account') : expired ? 'You were logged out' : 'Save your tank'}
          </Text>
          <Text color="inkSoft">
            {user
              ? ACCOUNT_STATE[accountState]
              : expired
                ? 'What you do now stays on this device until you log in again.'
                : 'With an account you can go on with it on another device.'}
          </Text>
          {!user && !expired && <Button small label="Make an account" onPress={() => setShowsAccount('new')} />}
          <Button small variant={expired ? 'primary' : 'quiet'} label={user ? 'Your account' : 'Log in'} onPress={() => setShowsAccount('log in')} />
        </Card>

        <Card style={[styles.card, styles.section]}>
          <Text variant="heading">Day or night</Text>
          <Text color="inkSoft">Automatic is day from 7 in the morning to 7 in the evening.</Text>
          <Choice label="Look" options={LOOKS} value={settings.look} onChange={(look) => setSettings({ look })} />
        </Card>

        <Card style={[styles.card, styles.line]}>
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

        {canNotify && (
          <Card style={[styles.card, styles.line]}>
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
        )}

        <Card style={[styles.card, styles.line]}>
          <View style={styles.grow}>
            <Text variant="heading">Haptics</Text>
            <Text color="inkSoft">A tap you can feel when the egg warms up.</Text>
          </View>
          <Switch
            accessibilityLabel="Haptics"
            value={settings.hapticsEnabled}
            onValueChange={(hapticsEnabled) => setSettings({ hapticsEnabled })}
            trackColor={{ false: colors.line, true: colors.sea }}
            thumbColor="#FFFFFF"
            ios_backgroundColor={colors.line}
          />
        </Card>

        <Card style={[styles.card, styles.section]}>
          <Text variant="heading">Less motion</Text>
          <Text color="inkSoft">Slower animals, and nothing that jumps or spins. Automatic follows your phone.</Text>
          <Choice label="Less motion" options={REDUCE_MOTION} value={settings.reduceMotion} onChange={(reduceMotion) => setSettings({ reduceMotion })} />
        </Card>

        <Card style={[styles.card, styles.section]}>
          <Text variant="heading">Your data</Text>
          <Text color="inkSoft">
            {user
              ? 'Your tank is on this device and in your account. Google keeps the login.'
              : 'Without an account everything stays on this device, and nothing is sent anywhere.'}
          </Text>
          <Button small variant="quiet" label="Privacy policy" onPress={() => Linking.openURL(LINKS.privacy)} />
          <Button small variant="quiet" label="Help" onPress={() => Linking.openURL(LINKS.help)} />
          <Button small variant="danger" label="Start all over" onPress={askToReset} />
          <Text variant="small" color="inkSoft" style={styles.version}>
            Version {Constants.expoConfig?.version}
          </Text>
        </Card>

        {/*
          Merging and a newly bought species take hours of real focus to reach, so these buttons hatch
          animals through `hatchFish`, the same function a finished session uses. The dashed border says
          it is not part of the app.
        */}
        {showsTestButtons && (
          <Card style={[styles.section, styles.testing]}>
            <Text variant="heading">For testing only</Text>
            <Text color="inkSoft">Hatches an animal without a session. Three of the same can merge.</Text>
            <Button small variant="quiet" label={`Hatch a ${spawnSpeciesName} Fry`} onPress={() => debugHatchFry(Date.now())} />
            <Button small variant="quiet" label="Hatch a random Juvenile" onPress={() => debugHatchJuvenile(Date.now())} />
            <Button
              small
              variant="quiet"
              label="Give me an egg"
              onPress={() => {
                debugLayEgg(Date.now());
                // Closed, so that you see the egg.
                onClose();
              }}
            />
            <Button small variant="quiet" label="Give me 50 points" onPress={() => debugAddPoints(50)} />
          </Card>
        )}
      </ScrollView>
    </BottomSheet>
  );
}

const useStyles = makeStyles((colors) => ({
  sheet: { height: '88%' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 19, paddingRight: 12, paddingTop: spacing.lg },
  content: { padding: spacing.lg, gap: spacing.md },
  // Lighter than the sheet, or the cards would not show.
  card: { backgroundColor: colors.panelRaised },
  section: { gap: spacing.md },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  grow: { flex: 1 },
  minutes: { minWidth: 58, textAlign: 'center' },
  version: { textAlign: 'center' },
  testing: { backgroundColor: 'transparent', borderWidth: 2, borderStyle: 'dashed', borderColor: colors.inkSoft },
}));
