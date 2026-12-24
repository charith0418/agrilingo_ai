/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */


// import '@/global.css';
import { Platform } from 'react-native';

// Main application colors
export const colors = {
  primary: '#176B42',
  primaryLight: '#E8F4EC',
  secondary: '#238C5B',

  background: '#F5F8F2',
  surface: '#FFFFFF',

  text: '#1C3026',
  textSecondary: '#536459',

  border: '#DCE6DC',

  success: '#218653',
  warning: '#D18B19',
  error: '#D64545',
} as const;

// Existing theme colors (kept for compatibility)
export const Colors = {
  light: {
    text: colors.text,
    background: colors.background,
    backgroundElement: colors.primaryLight,
    backgroundSelected: colors.border,
    textSecondary: colors.textSecondary,
  },
  dark: {
    text: '#FFFFFF',
    background: '#1D3325',
    backgroundElement: '#315C3B',
    backgroundSelected: '#456E4D',
    textSecondary: '#D5E3D7',
  },
} as const;

export type ThemeColor =
  keyof typeof Colors.light & keyof typeof Colors.dark;

// Font configuration
export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

// Spacing values
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

// Border radius values
export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 24,
} as const;

// Existing spacing (kept for compatibility)
export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

// Typography
export const typography = {
  screenTitle: {
    fontSize: 24,
    fontWeight: '700' as const,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
  },

  body: {
    fontSize: 16,
    fontWeight: '400' as const,
  },

  small: {
    fontSize: 14,
    fontWeight: '400' as const,
  },

  caption: {
    fontSize: 12,
    fontWeight: '400' as const,
  },

  button: {
    fontSize: 16,
    fontWeight: '600' as const,
  },
};

// Existing application settings
export const BottomTabInset =
  Platform.select({ ios: 50, android: 80 }) ?? 0;

export const MaxContentWidth = 800;
