import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { ImageAsset } from '@/constants/images';
import { useTranslation } from '@/context/LanguageContext';
import { colors, layout, radius, spacing } from '@/theme';

import { AppMenu } from './AppMenu';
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
  avatar?: ImageAsset;
  action?: AppHeaderAction;
}

export const AppHeader = memo(function AppHeader({ title, showBack = false, onBack, avatar, action }: AppHeaderProps) {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const handleBack = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));

  return (
    <View style={styles.bar}>
      <View style={styles.container}>
        <Pressable
          onPress={showBack ? handleBack : () => setMenuOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={showBack ? t('common.back') : t('common.menu')}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
          <Ionicons name={showBack ? 'arrow-back' : 'menu'} size={26} color={colors.onHeader} />
        </Pressable>
        {avatar ? <Image source={avatar} style={styles.avatar} contentFit="cover" /> : null}
        <AppText
          variant="heading"
          numberOfLines={2}
          color={colors.onHeader}
          style={styles.title}
          accessibilityRole="header">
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
            <Ionicons name={action.icon} size={22} color={colors.onHeader} />
          </Pressable>
        ) : null}
      </View>
      {showBack ? null : <AppMenu visible={menuOpen} onClose={() => setMenuOpen(false)} />}
    </View>
  );
});

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.header },
  container: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    minHeight: 56,
  },
  title: { flex: 1 },
  avatar: { width: 32, height: 32, borderRadius: 16 },
  iconButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: colors.primary },
  disabled: { opacity: 0.4 },
});
