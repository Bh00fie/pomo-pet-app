import { IconButton } from '@/ui';
import { useFullScreen } from './useFullScreen';

/** Fills the whole screen, or goes back to the window. Only in a browser that can do it. */
export function FullScreenButton() {
  const screen = useFullScreen();
  if (!screen) return null;
  return <IconButton name={screen.full ? 'shrink' : 'grow'} label={screen.full ? 'Leave full screen' : 'Full screen'} onPress={screen.toggle} />;
}
