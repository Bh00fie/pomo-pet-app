import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TABS } from '@/features/navigation/tabs';
import { fonts, useTheme } from '@/theme';
import { Icon } from '@/ui';

export default function TabsLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.room },
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.inkSoft,
        // The bar is the same wall as the screen above it, so the tank does not sit in a box.
        tabBarStyle: { height: 56 + insets.bottom, backgroundColor: colors.room, borderTopWidth: 0, elevation: 0, shadowOpacity: 0 },
        tabBarLabelStyle: { fontFamily: fonts.bold, fontSize: 12.5, lineHeight: 16 },
      }}
    >
      {TABS.map(({ name, title, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color, size }) => <Icon name={icon} color={color} size={size} />,
          }}
        />
      ))}
    </Tabs>
  );
}
