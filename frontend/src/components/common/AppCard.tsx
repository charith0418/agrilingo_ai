import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, layout, radius, spacing } from '@/theme';

interface AppCardProps {
  children: ReactNode;
  variant?: 'default' | 'tinted';
  elevated?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function AppCard({ children, variant = 'default', elevated = false, style }: AppCardProps) {
  return (
    <View style={[styles.base, variant === 'tinted' && styles.tinted, elevated && styles.elevated, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: layout.cardPadding,
    gap: spacing.md,
  },
  tinted: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primaryLight,
  },
  elevated: {
    boxShadow: '0px 2px 8px rgba(28, 48, 38, 0.08)',
  },
});
