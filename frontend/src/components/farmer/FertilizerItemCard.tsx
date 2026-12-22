import Ionicons from '@expo/vector-icons/Ionicons';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { useTranslation } from '@/context/LanguageContext';
import { colors, radius, spacing } from '@/theme';
import type { FertilizerItem } from '@/types';
import { formatNumber } from '@/utils/units';

interface FertilizerItemCardProps {
  item: FertilizerItem;
}

const ICON_BOX_SIZE = 40;
const BAG_SIZE_KG = 50;

export const FertilizerItemCard = memo(function FertilizerItemCard({ item }: FertilizerItemCardProps) {
  const { t } = useTranslation();
  const name = t(`fertilizer.types.${item.type}`);
  const quantity = `${formatNumber(item.quantityKg, 1)} ${t('units.kg')}`;

  const bags = t('fertilizer.bags', { bags: formatNumber(item.quantityKg / BAG_SIZE_KG, 1) });

  return (
    <View style={styles.row} accessible accessibilityLabel={`${name}: ${quantity}`}>
      <View style={styles.icon}>
        <Ionicons name={item.type === 'organic' ? 'leaf' : 'bag'} size={20} color={colors.secondary} />
      </View>
      <View style={styles.name}>
        <AppText variant="bodyStrong">{name}</AppText>
        {item.type === 'organic' ? null : (
          <AppText variant="caption" color={colors.textSecondary}>
            {bags}
          </AppText>
        )}
      </View>
      <AppText variant="heading" color={colors.primary}>
        {quantity}
      </AppText>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  icon: {
    width: ICON_BOX_SIZE,
    height: ICON_BOX_SIZE,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { flex: 1 },
});
