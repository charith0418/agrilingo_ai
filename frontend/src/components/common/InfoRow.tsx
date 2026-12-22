import Ionicons from '@expo/vector-icons/Ionicons';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme';

import { AppText } from './AppText';
import type { IconName } from './icons';

interface InfoRowProps {
  icon: IconName;
  label: string;
  value: string;
  last?: boolean;
}

export const InfoRow = memo(function InfoRow({ icon, label, value, last = false }: InfoRowProps) {
  return (
    <View style={[styles.row, !last && styles.divider]} accessible accessibilityLabel={`${label}: ${value}`}>
      <Ionicons name={icon} size={22} color={colors.secondary} />
      <AppText variant="small" style={styles.label}>
        {label}
      </AppText>
      <AppText variant="small" align="right" style={styles.value}>
        {value}
      </AppText>
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 50, paddingVertical: spacing.sm },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  label: { flex: 4, fontWeight: '600' },
  value: { flex: 5 },
});
