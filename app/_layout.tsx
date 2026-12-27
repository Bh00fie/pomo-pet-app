// One weight at a time: importing from the package itself would bundle all six.
import { Gabarito_500Medium } from '@expo-google-fonts/gabarito/500Medium';
import { Gabarito_700Bold } from '@expo-google-fonts/gabarito/700Bold';
import { Gabarito_800ExtraBold } from '@expo-google-fonts/gabarito/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAccountSync } from '@/features/account/useAccountSync';
import { OnboardingScreen } from '@/features/onboarding/OnboardingScreen';
import { useLeaveEarlyPenalty, useSessionReward } from '@/features/pet';
import { useSavedSession, useStayAwake, useTabTitle } from '@/features/timer';
import { selectHydrated, useAppStore } from '@/store';
import { useOtherTabs } from '@/store/useOtherTabs';
import { ThemeProvider, useTheme } from '@/theme';

/** Renders nothing. What a finished or broken-off session does, keeping the screen on while one
 *  runs, and the time in a browser's tab belong to the app and not to a screen: they must work whichever tab is open. */
function SessionBridge() {
  useSessionReward();
  useLeaveEarlyPenalty();
  useStayAwake();
  useTabTitle();
  useOtherTabs();
  useAccountSync();
  return null;
}

/**
 * The welcome screens, on the first launch only. They lie over the tabs instead of being a route, so
 * the tank is already running underneath when they close. They wait for `hydrated`, or a returning
 * user would see them flash by on every launch.
 */
function OnboardingGate() {
  const hydrated = useAppStore(selectHydrated);
  const onboardingCompletedAt = useAppStore((s) => s.onboardingCompletedAt);

  if (!hydrated || onboardingCompletedAt !== null) return null;

  return (
    <View style={StyleSheet.absoluteFill}>
      <OnboardingScreen />
    </View>
  );
}

function App() {
  const { colors, look } = useTheme();
  const hydrated = useAppStore(selectHydrated);
  const sessionReady = useSavedSession();
  const [fontsReady, fontsFailed] = useFonts({ Gabarito_500Medium, Gabarito_700Bold, Gabarito_800ExtraBold });

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.room }}>
      <SafeAreaProvider>
        <StatusBar style={look === 'day' ? 'dark' : 'light'} />
        <SessionBridge />
        {/* Wait for the saved look, the running session and the typeface, so nothing jumps from day to
            night, from 25:00 to 12:31, or from one font to another. A font that fails to load is no reason to show nothing. */}
        {hydrated && sessionReady && (fontsReady || fontsFailed) && (
          <>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.room } }} />
            <OnboardingGate />
          </>
        )}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <App />
    </ThemeProvider>
  );
}
