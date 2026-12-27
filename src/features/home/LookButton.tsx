import { selectSettings, useAppStore } from '@/store';
import { swapLook, useTheme } from '@/theme';
import { IconButton } from '@/ui';

/** Swaps day and night. */
export function LookButton() {
  const { look } = useTheme();
  const settings = useAppStore(selectSettings);
  const setSettings = useAppStore((s) => s.setSettings);
  return (
    <IconButton
      name={look === 'day' ? 'sun' : 'moon'}
      label={look === 'day' ? 'Change to night' : 'Change to day'}
      onPress={() => setSettings({ look: swapLook(settings.look, new Date()) })}
    />
  );
}
