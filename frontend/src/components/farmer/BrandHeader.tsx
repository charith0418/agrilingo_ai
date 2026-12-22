import Ionicons from '@expo/vector-icons/Ionicons';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { useTranslation } from '@/context/LanguageContext';
import { colors, radius, spacing } from '@/theme';

export const BrandHeader = memo(function BrandHeader() {
  const { t } = useTranslation();
  return (
    <View style={styles.container}>
      <Ionicons name="leaf" size={40} color={colors.gold} />
      <AppText
        variant="title"
        color={colors.onHeader}
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1}
        accessibilityRole="header">
        {t('common.appName')}
      </AppText>
      <AppText variant="caption" align="center" color={colors.onHeader} numberOfLines={2} maxFontSizeMultiplier={1.1}>
        {t('common.tagline')}
      </AppText>
      <View style={styles.pill}>
        <AppText variant="caption" color={colors.onHeader} numberOfLines={1} maxFontSizeMultiplier={1.1}>
          {t('common.farmerServices')}
        </AppText>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: spacing.md,
    top: 0,
    bottom: radius.xl,
    width: '54%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
  },
});
