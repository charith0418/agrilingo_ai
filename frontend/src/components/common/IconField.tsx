import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme';

import type { IconName } from './icons';

export function IconField({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={24} color={colors.secondary} style={styles.icon} />
      <View style={styles.field}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  icon: { width: 26, marginTop: 36, textAlign: 'center' },
  field: { flex: 1 },
});
