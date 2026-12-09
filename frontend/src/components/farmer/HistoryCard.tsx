import Ionicons from '@expo/vector-icons/Ionicons';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { useTranslation } from '@/context/LanguageContext';
import { colors, layout, radius, spacing } from '@/theme';
import type { HistoryItem } from '@/types';
import { formatDate } from '@/utils/format';
import { formatNumber } from '@/utils/units';

import { SEVERITY_STYLES } from './severity';

interface HistoryCardProps {
  item: HistoryItem;
  onPress: (item: HistoryItem) => void;
}

const THUMB_SIZE = 48;

export const HistoryCard = memo(function HistoryCard({ item, onPress }: HistoryCardProps) {
  const { t, language } = useTranslation();

  const isDisease = item.kind === 'disease';
  const title = isDisease
    ? item.diseaseName[language]
    : t('history.fertilizerTitle', { stage: t(`fertilizer.stages.${item.stage}`) });
  const subtitle = isDisease
    ? t(`reports.severityLevels.${item.severity}`)
    : t('history.fertilizerSubtitle', { area: formatNumber(item.area), unit: t(`units.${item.unit}`) });
  const date = formatDate(item.date, language);
  const severity = isDisease ? SEVERITY_STYLES[item.severity] : undefined;

  return (
    <Pressable
      onPress={() => onPress(item)}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${subtitle}, ${date}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.thumb}>
        <Ionicons name={isDisease ? 'bug-outline' : 'flask-outline'} size={24} color={colors.secondary} />
      </View>
      <View style={styles.body}>
        <AppText variant="bodyStrong">{title}</AppText>
        <View style={styles.metaRow}>
          {severity ? <Ionicons name={severity.icon} size={14} color={severity.color} /> : null}
          <AppText variant="small" color={colors.textSecondary} style={styles.flex}>
            {subtitle} · {date}
          </AppText>
        </View>
      </View>
      <Ionicons name={isDisease ? 'document-text-outline' : 'calculator-outline'} size={20} color={colors.primary} />
      <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.minTouchTarget,
    padding: layout.cardPadding,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.primaryLight },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, gap: spacing.xs },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  flex: { flex: 1 },
});
