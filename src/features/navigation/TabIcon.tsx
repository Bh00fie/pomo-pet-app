import { Canvas, Group, Path } from '@shopify/react-native-skia';

import { colors } from '@/theme';

import { ICON_GRID, type IconLayer } from './tabs';

export interface TabIconProps {
  icon: readonly IconLayer[];
  /** Tint, supplied by the tab bar: coral for the selected tab, muted for the rest. */
  color: string;
  size?: number;
}

/**
 * Draws one tab icon from its layers. Skia rather than an icon font or `react-native-svg`: Skia is
 * already a dependency and the other two are not. Nothing here moves, so there is no clock and no
 * shared value, and the paths are only parsed again if the tab bar changes the tint.
 *
 * It has no accessibility label on purpose. The tab button around it already announces the title,
 * and a second label would make VoiceOver read every tab twice.
 */
export function TabIcon({ icon, color, size = ICON_GRID }: TabIconProps) {
  return (
    <Canvas style={{ width: size, height: size }}>
      <Group transform={[{ scale: size / ICON_GRID }]}>
        {icon.map((layer, i) => {
          const tint = layer.cutout ? colors.abyss : color;
          return layer.strokeWidth === undefined ? (
            <Path key={i} path={layer.d} color={tint} opacity={layer.opacity ?? 1} />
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
          );
        })}
      </Group>
    </Canvas>
  );
}
