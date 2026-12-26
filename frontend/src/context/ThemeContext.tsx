import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { useColorScheme } from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { colors as existingColors } from '@/theme/colors';

// ==========================================
// CONFIGURATION
// ==========================================

const THEME_KEY =
  'agrilingo:settings:dashboard-theme';

export type ThemeMode = 'light' | 'dark';

export type ThemeColors = {
  [K in keyof typeof existingColors]: string;
};

// ==========================================
// LIGHT THEME
// ==========================================

export const lightColors: ThemeColors = {
  ...existingColors,

  background: '#FAF9EF',
  surface: '#FFFFFF',

  header: '#013A1C',
  onHeader: '#FFF6DF',

  primary: '#0A5B32',
  primaryLight: '#E3F0DD',

  secondary: '#3B7A1E',

  text: '#10251A',
  textSecondary: '#5E6D62',

  border: '#DFE4D4',

  gold: '#F2D98B',

  assistantBubble: '#EFE6FB',
  userBubble: '#D5F0B8',

  success: '#218653',
  warning: '#B87410',
  error: '#C93A3A',

  overlay: 'rgba(0, 25, 15, 0.50)',
};

// ==========================================
// DARK THEME
// ==========================================

export const darkColors: ThemeColors = {
  ...lightColors,

  background: '#17221D',
  surface: '#24332B',

  header: '#10291C',
  onHeader: '#F0F5E9',

  primary: '#A5D797',
  primaryLight: '#304B36',

  secondary: '#82BD70',

  text: '#F0F5E9',
  textSecondary: '#BBC8B8',

  border: '#3A4D41',

  gold: '#E9CE7D',

  assistantBubble: '#393448',
  userBubble: '#304A35',

  success: '#7BD69C',
  warning: '#F3C477',
  error: '#F28B8B',

  overlay: 'rgba(0, 0, 0, 0.65)',
};

// ==========================================
// CONTEXT TYPES
// ==========================================

interface ThemeContextValue {
  mode: ThemeMode;

  dark: boolean;

  isReady: boolean;

  colors: ThemeColors;

  setTheme: (mode: ThemeMode) => void;

  toggleTheme: () => void;
}

const ThemeContext =
  createContext<ThemeContextValue | null>(null);

// ==========================================
// GLOBAL PROVIDER
// ==========================================

export function AppThemeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const systemTheme = useColorScheme();

  const [selectedTheme, setSelectedTheme] =
    useState<ThemeMode | null>(null);

  const [isReady, setIsReady] =
    useState(false);

  const mode: ThemeMode =
    selectedTheme ??
    (systemTheme === 'dark' ? 'dark' : 'light');

  const dark = mode === 'dark';

  // Restore saved theme

  useEffect(() => {
    let active = true;

    async function restoreTheme() {
      try {
        const savedTheme =
          await AsyncStorage.getItem(THEME_KEY);

        if (!active) return;

        if (
          savedTheme === 'dark' ||
          savedTheme === 'light'
        ) {
          setSelectedTheme(savedTheme);
        }
      } catch (error) {
        console.warn(
          'Unable to restore theme',
          error
        );
      } finally {
        if (active) {
          setIsReady(true);
        }
      }
    }

    restoreTheme();

    return () => {
      active = false;
    };
  }, []);

  // Change and save theme

  const setTheme = useCallback(
    (nextTheme: ThemeMode) => {
      setSelectedTheme(nextTheme);

      AsyncStorage.setItem(
        THEME_KEY,
        nextTheme
      ).catch(error => {
        console.warn(
          'Unable to save theme',
          error
        );
      });
    },
    []
  );

  const toggleTheme = useCallback(() => {
    setTheme(
      mode === 'dark' ? 'light' : 'dark'
    );
  }, [mode, setTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,

      dark,

      isReady,

      colors: dark
        ? darkColors
        : lightColors,

      setTheme,

      toggleTheme,
    }),
    [
      mode,
      dark,
      isReady,
      setTheme,
      toggleTheme,
    ]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

// ==========================================
// GLOBAL THEME HOOK
// ==========================================

export function useAppTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      'useAppTheme must be used inside AppThemeProvider'
    );
  }

  return context;
}