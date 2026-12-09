import Ionicons from '@expo/vector-icons/Ionicons';
import { memo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { useTranslation } from '@/context/LanguageContext';
import { colors, layout, radius, spacing } from '@/theme';

import { AppButton } from './AppButton';
import { AppText } from './AppText';
import type { IconName } from './icons';

export type StatusType = 'loading' | 'success' | 'offline' | 'error' | 'empty' | 'warning' | 'info';

interface StatusMessageProps {
  type: StatusType;
  message?: string;
  icon?: IconName;
  inline?: boolean;
  onRetry?: () => void;
  onDismiss?: () => void;
}

const STATUS_STYLES: Record<Exclude<StatusType, 'loading'>, { color: string; icon: IconName }> = {
  success: { color: colors.success, icon: 'checkmark-circle' },
  offline: { color: colors.warning, icon: 'cloud-offline-outline' },
  error: { color: colors.error, icon: 'alert-circle' },
  empty: { color: colors.secondary, icon: 'leaf-outline' },
  warning: { color: colors.warning, icon: 'warning' },
  info: { color: colors.secondary, icon: 'information-circle' },
};

export const StatusMessage = memo(function StatusMessage({
  type,
  message,
  icon,
  inline = false,
  onRetry,
  onDismiss,
}: StatusMessageProps) {
  const { t } = useTranslation();

  if (type === 'loading') {
    return (
      <View style={inline ? styles.inline : styles.block} accessibilityLiveRegion="polite">
        <ActivityIndicator size={inline ? 'small' : 'large'} color={colors.primary} />
        <AppText variant="small" color={colors.textSecondary}>
          {message ?? t('common.loading')}
        </AppText>
      </View>
    );
  }

  const status = STATUS_STYLES[type];
  const isAlert = type === 'error' || type === 'offline';

  if (inline) {
    return (
      <View
        style={[styles.inline, styles.inlineBox, { borderLeftColor: status.color }]}
        accessibilityRole={isAlert ? 'alert' : undefined}
        accessibilityLiveRegion="polite">
        <Ionicons name={icon ?? status.icon} size={20} color={status.color} />
        <AppText variant="small" style={styles.inlineText}>
          {message}
        </AppText>
        {onDismiss ? (
          <Pressable
            onPress={onDismiss}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            style={styles.dismiss}>
            <Ionicons name="close" size={18} color={colors.textSecondary} />
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.block} accessibilityRole={isAlert ? 'alert' : undefined} accessibilityLiveRegion="polite">
      <View style={styles.iconCircle}>
        <Ionicons name={icon ?? status.icon} size={32} color={status.color} />
      </View>
      {message ? (
        <AppText align="center" color={colors.textSecondary} style={styles.blockText}>
          {message}
        </AppText>
      ) : null}
      {onRetry ? <AppButton title={t('common.retry')} onPress={onRetry} variant="outline" icon="refresh" compact /> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  block: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    padding: spacing.xl,
    minHeight: 220,
  },
  blockText: { maxWidth: 320 },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryLight,
  },
  inline: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  inlineBox: {
    alignItems: 'flex-start',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderLeftWidth: 4,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
  },
  inlineText: { flex: 1, paddingTop: 1 },
  dismiss: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    marginVertical: -spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
