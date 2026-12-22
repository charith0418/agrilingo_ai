import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { Share, StyleSheet, View } from 'react-native';

import { FertilizerItemCard } from '@/components/farmer/FertilizerItemCard';
import { AppButton } from '@/components/common/AppButton';
import { AppText } from '@/components/common/AppText';
import { StatusMessage } from '@/components/common/StatusMessage';
import { AppCard } from '@/components/common/AppCard';
import { AppScreen } from '@/components/common/AppScreen';
import { AppHeader } from '@/components/common/AppHeader';
import { useTranslation } from '@/context/LanguageContext';
import { useSignedInUser } from '@/context/SessionContext';
import { useAsyncData } from '@/hooks/useAsyncData';
import { fertilizerApi } from '@/services/fertilizerApi';
import { isOfflineError } from '@/services/apiError';
import { colors, radius, spacing } from '@/theme';
import { isValidRecommendation } from '@/utils/fertilizerCalculator';
import { formatNumber } from '@/utils/units';

export default function FertilizerResultScreen() {
  const { t, tApiError } = useTranslation();
  const user = useSignedInUser();
  const { id } = useLocalSearchParams<{ id?: string }>();

  const loader = useCallback(() => {
    if (!id) return Promise.reject(new Error('missing id'));
    return fertilizerApi.getRecommendationById(user.id, id);
  }, [id, user.id]);
  const { data, error, isLoading, reload } = useAsyncData(loader);

  const header = (action?: Parameters<typeof AppHeader>[0]['action']) => (
    <AppHeader title={t('fertilizer.resultTitle')} showBack action={action} />
  );

  if (isLoading) {
    return (
      <AppScreen header={header()}>
        <StatusMessage type="loading" />
      </AppScreen>
    );
  }

  if (error || !data) {
    return (
      <AppScreen header={header()}>
        <StatusMessage
          type={id && isOfflineError(error) ? 'offline' : 'error'}
          message={id ? tApiError(error) : t('fertilizer.notFound')}
          onRetry={id ? reload : undefined}
        />
      </AppScreen>
    );
  }

  if (!isValidRecommendation(data)) {
    return (
      <AppScreen header={header()}>
        <StatusMessage type="error" message={t('fertilizer.invalidResult')} />
      </AppScreen>
    );
  }

  const stageLabel = t(`fertilizer.stages.${data.stage}`);
  const areaLabel = `${formatNumber(data.area)} ${t(`units.${data.unit}`)}`;

  const share = () => {
    const lines = [
      `${t('common.appName')} – ${t('fertilizer.resultTitle')}`,
      t('fertilizer.forAreaStage', { area: formatNumber(data.area), unit: t(`units.${data.unit}`), stage: stageLabel }),
      ...data.items.map((i) => `• ${t(`fertilizer.types.${i.type}`)}: ${formatNumber(i.quantityKg, 1)} ${t('units.kg')}`),
      '',
      data.isOfficial ? '' : t('fertilizer.demoWarning'),
    ];
    Share.share({ message: lines.join('\n') }).catch(() => undefined);
  };

  return (
    <AppScreen
      edges={['top', 'bottom']}
      header={header({ icon: 'share-outline', onPress: share, accessibilityLabel: t('common.share') })}>
      {!data.isOfficial ? <StatusMessage inline type="warning" message={t('fertilizer.demoWarning')} /> : null}

      <AppCard variant="tinted">
        <View style={styles.cardHeader}>
          <AppText variant="heading" color={colors.text} align="center">
            {t('fertilizer.recommendedFor')}
          </AppText>
          <AppText variant="caption" color={colors.text} align="center">
            {t('fertilizer.forAreaStage', {
              area: formatNumber(data.area),
              unit: t(`units.${data.unit}`),
              stage: stageLabel,
            })}
          </AppText>
          {!data.isOfficial ? (
            <View style={styles.demoBadge}>
              <Ionicons name="warning" size={14} color={colors.warning} />
              <AppText variant="small" color={colors.text}>
                {t('common.demoData')}
              </AppText>
            </View>
          ) : null}
        </View>
        <View style={styles.items}>
          {data.items.map((item) => (
            <FertilizerItemCard key={item.type} item={item} />
          ))}
        </View>
        <AppText variant="small" color={colors.text} align="center">
          {areaLabel} · {t('fertilizer.ruleSet', { name: data.ruleSetName })}
        </AppText>
      </AppCard>

      <AppCard>
        <AppText variant="heading" color={colors.text}>
          {t('fertilizer.applicationAdvice')}
        </AppText>
        {data.advice.map((key) => (
          <View key={key} style={styles.listItem}>
            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            <AppText color={colors.text} style={styles.flex}>
              {t(`fertilizer.advice.${key}`)}
            </AppText>
          </View>
        ))}
      </AppCard>

      <AppCard>
        <AppText variant="heading">{t('fertilizer.notesTitle')}</AppText>
        {data.notes.map((key) => (
          <View key={key} style={styles.listItem}>
            <Ionicons name="information-circle-outline" size={20} color={colors.warning} />
            <AppText color={colors.textSecondary} style={styles.flex}>
              {t(`fertilizer.notes.${key}`)}
            </AppText>
          </View>
        ))}
      </AppCard>

      <AppButton
        title={t('fertilizer.newCalculation')}
        icon="refresh"
        variant="outline"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/fertilizer'))}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  cardHeader: { alignItems: 'center', gap: spacing.xs },
  demoBadge: {
    marginTop: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.warning,
    backgroundColor: colors.surface,
  },
  items: { gap: spacing.sm },
  listItem: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  flex: { flex: 1 },
});
