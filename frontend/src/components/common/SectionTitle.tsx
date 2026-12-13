import { Pressable, StyleSheet, View } from 'react-native';

import { colors, layout, spacing } from '@/theme';

import { AppText } from './AppText';

interface SectionTitleProps {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function SectionTitle({ title, actionLabel, onAction }: SectionTitleProps) {
  return (
    <View style={styles.row}>
      <AppText variant="heading" style={styles.title} accessibilityRole="header">
        {title}
      </AppText>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="link" style={styles.action}>
          <AppText variant="small" color={colors.primary}>
            {actionLabel}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flex: 1 },
  action: { minHeight: layout.minTouchTarget, justifyContent: 'center', paddingHorizontal: spacing.xs },
});
