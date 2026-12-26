import { Tabs } from 'expo-router';

import { TabIcon, TABS } from '@/features/navigation';
import { colors } from '@/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.coral,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.abyss, borderTopColor: colors.outline },
      }}
    >
      {TABS.map(({ name, title, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color, size }) => <TabIcon icon={icon} color={color} size={size} />,
          }}
        />
      ))}
    </Tabs>
  );
}
