import { Canvas, Group, Path } from '@shopify/react-native-skia';

import { useTheme } from '@/theme';
import { ICON_GRID, ICONS, type IconLayer, type IconName } from './icons';

interface IconProps {
  name: IconName;
  size?: number;
  /** Left out means the text colour. */
  color?: string;
}

/**
 * Draws one icon with Skia, which is already in the app; an icon font or `react-native-svg` is not.
 *
 * It has no accessibility label on purpose. The button around it announces what it does, and a
 * second label would make VoiceOver read everything twice.
 */
export function Icon({ name, size = ICON_GRID, color }: IconProps) {
  const { colors } = useTheme();
  const tint = color ?? colors.ink;
  return (
    <Canvas style={{ width: size, height: size }} pointerEvents="none">
      <Group transform={[{ scale: size / ICON_GRID }]}>
        {(ICONS[name] as IconLayer[]).map((layer, i) =>
          layer.strokeWidth === undefined ? (
            <Path key={i} path={layer.d} color={tint} opacity={layer.opacity ?? 1} fillType="evenOdd" />
          ) : (
            <Path
              key={i}
              path={layer.d}
              color={tint}
              opacity={layer.opacity ?? 1}
              style="stroke"
              strokeWidth={layer.strokeWidth}
              strokeCap="round"
            />
          ),
        )}
      </Group>
    </Canvas>
  );
}
