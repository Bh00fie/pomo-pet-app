import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { APP } from '@/config';
import type { SpeciesId, Stage } from '@/features/pet/model';
import { AnimalPicture } from '@/features/tank/AnimalPicture';
import { useAppStore } from '@/store';
import { makeStyles, radius, spacing } from '@/theme';
import { Button, Text } from '@/ui';

interface Step {
  title: string;
  body: string;
  animals: { speciesId: SpeciesId; stage: Stage; size: number }[];
}

const STEPS: readonly Step[] = [
  {
    title: 'Focus hatches an egg',
    body: 'A finished session gives you an egg. Hold it to warm it. From 50 minutes the animal is bigger.',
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

/** Shown once, on the first launch (see `app/_layout.tsx`). The four things you cannot guess. */
export function OnboardingScreen() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom + spacing.md }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text variant="title" style={styles.name}>
          {APP.name}
        </Text>
        <Text style={styles.intro}>A focus timer with a tank full of animals that you earn.</Text>

        {STEPS.map((step) => (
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
        ))}
      </ScrollView>

      <Button label="Fill my tank" onPress={completeOnboarding} />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.room, paddingHorizontal: spacing.lg },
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
