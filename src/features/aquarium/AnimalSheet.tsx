import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GROWTH } from '@/config';
import { getSpecies, nextStage } from '@/features/pet/model';
import { STAGE_LABELS } from '@/features/pet/names';
import { fishValue } from '@/features/pet/value';
import { AnimalPicture } from '@/features/tank/AnimalPicture';
import { makeStyles, spacing, useLayout } from '@/theme';
import { Button, IconButton, Text } from '@/ui';
import { BottomSheet } from './BottomSheet';
import type { AnimalGroup } from './groups';
import { NoteBar } from './NoteBar';
import type { Aquarium } from './useAquarium';

function mergeLine({ stage, ids }: AnimalGroup): string {
  const next = nextStage(stage);
  if (!next) return 'Full grown.';
  if (ids.length >= GROWTH.fishPerMerge) return `Three make one ${STAGE_LABELS[next]}.`;
  return `${GROWTH.fishPerMerge - ids.length} more and they can merge.`;
}

/** The sheet for the animals of one kind and size. Nothing when none is open. */
export function AnimalSheet({ aquarium }: { aquarium: Aquarium }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { wide, column } = useLayout();
  const { group, openGroup, sell, merge, note, undo } = aquarium;
  if (!group) return null;

  const u = Math.min(column, 430) / 100;
  const { speciesId, stage, ids, unwell } = group;
  const close = () => openGroup(null);
  // Room for the note after a sale.
  const bottom = wide ? 88 : Math.max(30 * u, insets.bottom + 80);

  return (
    <BottomSheet onClose={close} over={<NoteBar note={note} onUndo={undo} bottom={insets.bottom + spacing.lg} />}>
      <View style={[styles.content, { paddingBottom: bottom }]}>
        <View style={[styles.sea, { height: 36 * u }]}>
          <AnimalPicture speciesId={speciesId} stage={stage} size={30 * u} />
        </View>
        <Text variant="title" accessibilityRole="header">
          {getSpecies(speciesId).name}
        </Text>
        <Text>{`${STAGE_LABELS[stage]}. You have ${ids.length}. ${mergeLine(group)}`}</Text>
        {unwell > 0 && (
          <Text color="danger">
            {unwell < ids.length
              ? `${unwell} of them ${unwell === 1 ? 'is' : 'are'} unwell.`
              : ids.length === 1
                ? 'It is unwell. Finish a session and it gets better.'
                : 'They are unwell. Finish a session and one gets better.'}
          </Text>
        )}
        <View style={styles.buttons}>
          {unwell < ids.length && (
            <Button label={`Sell one for ${fishValue(group)}`} variant="quiet" onPress={sell} style={styles.button} />
          )}
          {nextStage(stage) && ids.length >= GROWTH.fishPerMerge && <Button label="Merge three" onPress={merge} style={styles.button} />}
        </View>
        <View style={styles.close}>
          <IconButton name="close" label="Close" onPress={close} />
        </View>
      </View>
    </BottomSheet>
  );
}

const useStyles = makeStyles((colors) => ({
  content: { paddingHorizontal: 19, paddingTop: 23, gap: spacing.md },
  sea: { borderRadius: 18, backgroundColor: colors.seaSoft, alignItems: 'center', justifyContent: 'center' },
  buttons: { flexDirection: 'row', gap: 9 },
  button: { flex: 1, paddingHorizontal: spacing.md },
  close: { position: 'absolute', right: 12, top: 12 },
}));
