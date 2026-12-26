import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, View } from 'react-native';

import { makeStyles, spacing } from '@/theme';
import { Text } from '@/ui';
import type { Note } from './useAquarium';

/** One line about what just happened, with Undo after a sale. */
export function NoteBar({ note, onUndo, bottom }: { note: Note | null; onUndo: () => void; bottom: number }) {
  const styles = useStyles();
  // VoiceOver on iOS says nothing about new text by itself.
  useEffect(() => {
    if (note) AccessibilityInfo.announceForAccessibility?.(note.text);
  }, [note]);

  if (!note) return null;
  return (
    <View style={[styles.note, { bottom }]} accessibilityLiveRegion="polite">
      <Text variant="small" color="onInk" style={styles.text}>
        {note.text}
      </Text>
      {note.canUndo && (
        <Pressable accessibilityRole="button" accessibilityLabel="Undo" onPress={onUndo} style={styles.undo}>
          <Text variant="label" color="onInk" style={styles.underline}>
            Undo
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  note: {
    position: 'absolute',
    left: 19,
    right: 19,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    borderRadius: 19,
    backgroundColor: colors.ink,
  },
  text: { flex: 1, fontSize: 16, lineHeight: 20 },
  undo: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  underline: { textDecorationLine: 'underline' },
}));
