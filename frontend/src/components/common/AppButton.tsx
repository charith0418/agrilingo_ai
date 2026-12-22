import Ionicons from '@expo/vector-icons/Ionicons';
import { memo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, layout, radius, spacing } from '@/theme';

import { AppText } from './AppText';
import type { IconName } from './icons';

export type AppButtonVariant = 'primary' | 'secondary' | 'outline' | 'destructive';

export interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: AppButtonVariant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

interface VariantStyle {
  background: string;
  pressedBackground: string;
  foreground: string;
  border: string;
}

const VARIANTS: Record<AppButtonVariant, VariantStyle> = {
  primary: {
    background: colors.primary,
    pressedBackground: colors.secondary,
    foreground: colors.onHeader,
    border: colors.primary,
  },
  secondary: {
    background: colors.primaryLight,
    pressedBackground: colors.border,
    foreground: colors.primary,
    border: colors.primaryLight,
  },
  outline: {
    background: colors.surface,
    pressedBackground: colors.primaryLight,
    foreground: colors.primary,
    border: colors.primary,
  },
  destructive: {
    background: colors.surface,
    pressedBackground: colors.background,
    foreground: colors.error,
    border: colors.error,
  },
};

export const AppButton = memo(function AppButton({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  compact = false,
  style,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: AppButtonProps) {
  const palette = VARIANTS[variant];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        compact && styles.compact,
        {
          backgroundColor: pressed ? palette.pressedBackground : palette.background,
          borderColor: palette.border,
          opacity: isDisabled && !loading ? 0.5 : 1,
        },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={palette.foreground} />
      ) : (
        <View style={styles.content}>
          {icon ? <Ionicons name={icon} size={20} color={palette.foreground} /> : null}
          <AppText variant="button" color={palette.foreground} align="center" style={styles.label}>
            {title}
          </AppText>
        </View>
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  base: {
    minHeight: layout.controlHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    boxShadow: '0px 2px 5px rgba(1, 58, 28, 0.14)',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.lg,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  label: { flexShrink: 1 },
});
