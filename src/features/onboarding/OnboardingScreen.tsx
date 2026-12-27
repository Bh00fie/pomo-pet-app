import { useState } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { APP } from '@/config';
import { AccountPanel } from '@/features/account/AccountPanel';
import { BottomSheet } from '@/features/aquarium/BottomSheet';
import type { SpeciesId, Stage } from '@/features/pet/model';
import { AnimalPicture } from '@/features/tank/AnimalPicture';
import { onComputer } from '@/features/timer/leaving';
import { useAppStore } from '@/store';
import { makeStyles, radius, spacing, useLayout } from '@/theme';
import { Button, Text } from '@/ui';

interface Step {
  title: string;
  body: string;
  animals: { speciesId: SpeciesId; stage: Stage; size: number }[];
}

/** On a computer you work in other tabs, so leaving is not punished there. */
const ON_A_COMPUTER = {
  title: 'Work in other tabs',
  body: 'The clock keeps going while you work in other tabs and programs. The name of this tab says how long is left.',
};

const STEPS: readonly Step[] = [
  {
    title: 'Focus hatches an egg',
    body: 'Your first egg is free and hatches in seconds. After that, every session you finish gives you one.',
    animals: [{ speciesId: 'coral-tetra', stage: 'fry', size: 62 }],
  },
  {
    title: 'Three become one',
    body: 'In My aquarium, tap an animal. Three alike can merge into a bigger one.',
    animals: [
      { speciesId: 'clownfish', stage: 'fry', size: 30 },
      { speciesId: 'clownfish', stage: 'fry', size: 30 },
      { speciesId: 'clownfish', stage: 'fry', size: 30 },
    ],
  },
  {
    title: 'Your tank grows',
    body: 'The more you have ever hatched, the more squares you can add. Drag to look all the way round.',
    animals: [{ speciesId: 'turtle', stage: 'elder', size: 88 }],
  },
  {
    title: 'Stay with it',
    body: 'Leave the app during a session and one animal falls ill. The next session you finish makes it better.',
    animals: [{ speciesId: 'octopus', stage: 'juvenile', size: 78 }],
  },
];

/**
 * Shown once, on the first launch (see `app/_layout.tsx`). The four things you cannot guess.
 *
 * On the phone it says nothing about accounts. The user wants people to try the app first, as easily as
 * possible (2026-12-27). Logging in is in Settings.
 */
export function OnboardingScreen() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { wide, left, column } = useLayout();
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const [logsIn, setLogsIn] = useState(false);

  const name = (
    <>
      <Text variant="title" style={[styles.name, wide && { fontSize: column * 0.2, lineHeight: column * 0.22 }]}>
        {APP.name}
      </Text>
      <Text style={styles.intro}>A focus timer with a tank full of animals that you earn.</Text>
    </>
  );
  const last = STEPS[STEPS.length - 1]!;
  const shown = onComputer() ? [...STEPS.slice(0, -1), { ...last, ...ON_A_COMPUTER }] : STEPS;
  const steps = shown.map((step) => (
    <View key={step.title} style={styles.step}>
      <View style={styles.picture}>
        {step.animals.map((a, i) => (
          <AnimalPicture key={i} speciesId={a.speciesId} stage={a.stage} size={a.size} />
        ))}
      </View>
      <View style={styles.words}>
        <Text variant="heading">{step.title}</Text>
        <Text color="inkSoft">{step.body}</Text>
      </View>
    </View>
  ));
  const button = (
    <View style={styles.buttons}>
      <Button label="Fill my tank" onPress={completeOnboarding} />
      {Platform.OS === 'web' && <Button small variant="quiet" label="I already have a tank" onPress={() => setLogsIn(true)} />}
      {logsIn && (
        <BottomSheet onClose={() => setLogsIn(false)} style={styles.sheet}>
          <AccountPanel onClose={() => setLogsIn(false)} onLoggedIn={() => setLogsIn(false)} />
        </BottomSheet>
      )}
    </View>
  );

  if (wide) {
    // The same two parts as the app itself: what you do on the left, and the rest next to it.
    return (
      <View style={[styles.root, styles.beside, { paddingLeft: left, gap: left }]}>
        <View style={[styles.side, { width: column }]}>
          {name}
          {button}
        </View>
        <ScrollView style={styles.words} contentContainerStyle={[styles.content, styles.list]} showsVerticalScrollIndicator={false}>
          {steps}
        </ScrollView>
      </View>
    );
  }
  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom + spacing.md }]}>
      <ScrollView contentContainerStyle={[styles.content, styles.list]} showsVerticalScrollIndicator={false}>
        {name}
        {steps}
      </ScrollView>
      {button}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.room, paddingHorizontal: spacing.lg },
  beside: { flexDirection: 'row' },
  side: { justifyContent: 'center', gap: spacing.lg },
  // Not wider than is easy to read, for an iPad.
  list: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  buttons: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: spacing.md },
  sheet: { height: '88%' },
  content: { flexGrow: 1, justifyContent: 'center', gap: spacing.lg, paddingVertical: spacing.lg },
  name: { fontSize: 52, lineHeight: 56, letterSpacing: -1.2 },
  intro: { fontSize: 19, lineHeight: 26, marginTop: -spacing.sm, marginBottom: spacing.sm },
  step: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  picture: {
    width: 108,
    height: 96,
    borderRadius: radius.lg,
    backgroundColor: colors.seaSoft,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    alignContent: 'center',
    gap: 2,
  },
  words: { flex: 1, gap: 2 },
}));
