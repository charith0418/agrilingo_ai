import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from './AppText';
import { colors, radius, spacing } from '../../theme';

type Status = 'loading' | 'success' | 'offline' | 'error' | 'empty';

export function StatusMessage({ status, text }: { status: Status; text: string }) {
  const config = {
    loading: { icon: 'hourglass-outline' as const, color: colors.primary },
    success: { icon: 'checkmark-circle-outline' as const, color: colors.success },
    offline: { icon: 'cloud-offline-outline' as const, color: colors.warning },
    error: { icon: 'alert-circle-outline' as const, color: colors.error },
    empty: { icon: 'information-circle-outline' as const, color: colors.textSecondary },
  }[status];

  return (
    <View style={[styles.message, { borderColor: config.color }]}>
      <Ionicons name={config.icon} size={22} color={config.color} />
      <AppText variant="small" style={{ flex: 1, color: config.color }}>{text}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  message: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
