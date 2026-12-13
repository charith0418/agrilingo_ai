import Ionicons from '@expo/vector-icons/Ionicons';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { useTranslation } from '@/context/LanguageContext';
import { colors, spacing } from '@/theme';

const LOGO_SIZE = 64;

export const BrandHeader = memo(function BrandHeader() {
  const { t } = useTranslation();
  return (
    <View style={styles.container}>
      <View style={styles.logo}>
        <Ionicons name="leaf" size={34} color={colors.primary} />
      </View>
      <AppText variant="title" align="center" color={colors.primary} accessibilityRole="header">
        {t('common.appName')}
      </AppText>
      <AppText variant="small" align="center" color={colors.textSecondary}>
        {t('common.tagline')}
      </AppText>
    </View>
  );
});

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.xs },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: LOGO_SIZE / 2,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
});
