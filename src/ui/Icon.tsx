import { Image } from 'react-native';

import { useTheme } from '@/theme';
import { ICONS, type IconName } from './icons';

interface IconProps {
  name: IconName;
  size?: number;
  /** Left out means the text colour. */
  color?: string;
}

/**
 * One icon, in one colour.
 *
 * It has no accessibility label on purpose. The button around it announces what it does, and a
 * second label would make VoiceOver read everything twice.
 */
export function Icon({ name, size = 24, color }: IconProps) {
  const { colors } = useTheme();
  return <Image source={ICONS[name]} fadeDuration={0} tintColor={color ?? colors.ink} style={{ width: size, height: size }} accessible={false} />;
}
