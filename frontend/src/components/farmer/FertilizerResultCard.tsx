import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/common/AppButton';
import { AppText } from '@/components/common/AppText';
import { images } from '@/constants/images';
import { useTranslation } from '@/context/LanguageContext';
import { colors, layout, radius, spacing } from '@/theme';
import type { FertilizerRecommendation } from '@/types';
import { formatNumber } from '@/utils/units';

import { FertilizerItemCard } from './FertilizerItemCard';

interface FertilizerResultCardProps {
  result: FertilizerRecommendation;
  onViewDetails: () => void;
}

export const FertilizerResultCard = memo(function FertilizerResultCard({
  result,
  onViewDetails,
}: FertilizerResultCardProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.card} accessibilityLiveRegion="polite">
      <View style={styles.top}>
        <View style={styles.text}>
          <View style={styles.titleRow}>
            <Ionicons name="information-circle" size={24} color={colors.primary} />
            <AppText variant="heading" style={styles.flex}>
              {t('fertilizer.resultGuideline')}
            </AppText>
          </View>
          <AppText variant="small">
            {t('fertilizer.forAreaStage', {
              area: formatNumber(result.area),
              unit: t(`units.${result.unit}`),
              stage: t(`fertilizer.stages.${result.stage}`),
            })}
          </AppText>
        </View>
        <Image source={images.fertilizerBags} style={styles.bags} contentFit="cover" accessible={false} />
      </View>
      {result.items.map((item) => (
        <FertilizerItemCard key={item.type} item={item} />
      ))}
      <AppButton
        title={t('fertilizer.viewDetails')}
        icon="document-text-outline"
        variant="outline"
        onPress={onViewDetails}
        testID="fertilizer-details"
      />
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    padding: layout.cardPadding,
    gap: spacing.sm,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  text: { flex: 1, gap: spacing.xs },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  bags: { width: 72, height: 64, borderRadius: radius.sm },
});
