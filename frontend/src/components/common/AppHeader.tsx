import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTranslation } from '@/context/LanguageContext';
import { colors, layout, radius, spacing } from '@/theme';

import { AppText } from './AppText';
import type { IconName } from './icons';

export interface AppHeaderAction {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  disabled?: boolean;
}

interface AppHeaderProps {
  title: string;
  showBack?: boolean;
  onBack?: () => void;
  action?: AppHeaderAction;
}

export const AppHeader = memo(function AppHeader({ title, showBack = false, onBack, action }: AppHeaderProps) {
  const { t } = useTranslation();
  const handleBack = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));

  return (
    <View style={[styles.container, !showBack && styles.containerNoBack]}>
      {showBack ? (
        <Pressable
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
      ) : null}
      <AppText variant="title" numberOfLines={2} style={styles.title} accessibilityRole="header">
        {title}
      </AppText>
      {action ? (
        <Pressable
          onPress={action.onPress}
          disabled={action.disabled}
          accessibilityRole="button"
          accessibilityLabel={action.accessibilityLabel}
          accessibilityState={{ disabled: !!action.disabled }}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed, action.disabled && styles.disabled]}>
          <Ionicons name={action.icon} size={22} color={colors.primary} />
        </Pressable>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingLeft: spacing.xs,
    paddingRight: spacing.sm,
    paddingVertical: spacing.sm,
    minHeight: 60,
  },
  containerNoBack: { paddingLeft: layout.screenPadding },
  title: { flex: 1 },
  iconButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: colors.primaryLight },
  disabled: { opacity: 0.4 },
});
