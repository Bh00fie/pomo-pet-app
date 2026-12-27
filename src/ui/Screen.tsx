import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, spacing } from '@/theme';
import { Text } from './Text';

interface ScreenProps {
  title: string;
  /** Goes on the right of the title. */
  corner?: ReactNode;
  children: ReactNode;
}

/**
 * An ordinary screen: a title, then content that scrolls when it is taller than the phone. The tank
 * is the one screen that does not use this, because it fills the whole window.
 *
 * The bottom needs no safe-area inset. The tab bar already sits above the home indicator, and adding
 * it again would leave an empty strip.
 */
export function Screen({ title, corner, children }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.lg }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.top}>
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
        {corner}
      </View>
      {children}
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.room },
  content: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: spacing.lg },
  top: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
}));
