import {
  DefaultTheme,
  DarkTheme,
  Stack,
  ThemeProvider,
  type Theme,
} from 'expo-router';

import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';

import {
  AppThemeProvider,
  useAppTheme,
} from '@/context/ThemeContext';

import {
  LanguageProvider,
  useTranslation,
} from '@/context/LanguageContext';

import {
  SessionProvider,
  useSession,
} from '@/context/SessionContext';

import OnboardingGate from '@/components/onboarding/OnboardingGate';
import AccountRoleGate from '@/components/onboarding/AccountRoleGate';
import ChristmasOverlay from '@/components/ChristmasOverlay';
import SantaFlight from '@/components/SantaFlight';

import {
  StorageKeys,
  writeJSON,
} from '@/utils/storage';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function RootNavigator() {
  const { status } = useSession();

  const {
    language,
    setLanguage,
    isReady: languageReady,
  } = useTranslation();

  const {
    colors,
    isReady: themeReady,
  } = useAppTheme();

  const ready =
    status !== 'loading' &&
    languageReady &&
    themeReady;

  return (
    <OnboardingGate
      ready={ready}
      language={language}
      onLanguageChange={async (next) => {
        await writeJSON(StorageKeys.language, next);
        setLanguage(next);
      }}
    >
      <AccountRoleGate>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            contentStyle: {
              backgroundColor: colors.background,
            },
          }}
        >
          {/* Public dashboard */}
          <Stack.Screen name="index" />

          {/* Disease detection */}
          <Stack.Screen name="paddy-check" />
          <Stack.Screen name="disease-result" />

          {/* Field assessment */}
          <Stack.Screen name="fertilizer-subsidy" />
          <Stack.Screen name="field-assessment" />

          {/* Remote farmer consultation */}
          <Stack.Screen name="volunteer-consultation" />

          {/* Physical field visit booking */}
          <Stack.Screen name="field-visit-booking" />

          {/* Existing route; not a newly authenticated volunteer workspace */}
          <Stack.Screen name="volunteer-dashboard" />

          {/* Protected farmer services */}
          <Stack.Protected guard={status === 'signedIn'}>
            <Stack.Screen name="(app)" />
          </Stack.Protected>

          {/* Government services */}
          <Stack.Screen name="government-services" />

          {/* Farmer authentication */}
          <Stack.Protected guard={status !== 'signedIn'}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
        </Stack>
      </AccountRoleGate>
    </OnboardingGate>
  );
}

function AppNavigation() {
  const { dark, colors } = useAppTheme();

  const baseTheme = dark ? DarkTheme : DefaultTheme;

  const navigationTheme: Theme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      notification: colors.error,
    },
  };

  return (
    <ThemeProvider value={navigationTheme}>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <StatusBar style={dark ? 'light' : 'dark'} />

        <RootNavigator />

        {/* Christmas snowfall */}
        <ChristmasOverlay />
      </View>

      {/* Santa flight animation */}
      <SantaFlight />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AppThemeProvider>
      <LanguageProvider>
        <SessionProvider>
          <AppNavigation />
        </SessionProvider>
      </LanguageProvider>
    </AppThemeProvider>
  );
}