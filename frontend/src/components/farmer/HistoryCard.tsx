import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { images, SAMPLE_REPORT_IMAGES } from '@/constants/images';
import { useTranslation } from '@/context/LanguageContext';
import { colors, radius, spacing } from '@/theme';
import type { HistoryItem } from '@/types';
import { formatDateTime } from '@/utils/format';
import { formatNumber } from '@/utils/units';

import { SEVERITY_STYLES } from './severity';

interface HistoryCardProps {
  item: HistoryItem;
  onPress: (item: HistoryItem) => void;
}

const THUMB_SIZE = 84;

export const HistoryCard = memo(function HistoryCard({ item, onPress }: HistoryCardProps) {
  const { t, language } = useTranslation();

  const isDisease = item.kind === 'disease';
  const title = isDisease
    ? `${t('common.paddy')} – ${item.diseaseName[language]}`
    : t('history.fertilizerTitle', { stage: t(`fertilizer.stages.${item.stage}`) });
  const detail = isDisease
    ? t(`reports.severityLevels.${item.severity}`)
    : t('history.fertilizerSubtitle', { area: formatNumber(item.area), unit: t(`units.${item.unit}`) });
  const date = formatDateTime(item.date, language);
  const severity = isDisease ? SEVERITY_STYLES[item.severity] : undefined;
  const photo = isDisease ? SAMPLE_REPORT_IMAGES[item.reportId] : images.fertilizerBags;

  return (
    <Pressable
      onPress={() => onPress(item)}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${detail}, ${date}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      {photo ? (
        <Image source={photo} style={styles.thumb} contentFit="cover" />
      ) : (
        <View style={[styles.thumb, styles.thumbFallback]}>
          <Ionicons name="leaf" size={36} color={colors.secondary} />
        </View>
      )}
      <View style={styles.body}>
        <AppText variant="bodyStrong">{title}</AppText>
        <View style={styles.metaRow}>
          <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} />
          <AppText variant="caption" color={colors.textSecondary} style={styles.shrink}>
            {date}
          </AppText>
        </View>
        <View style={styles.badges}>
          {isDisease ? (
            <View style={styles.badge}>
              <Ionicons name="document-text" size={14} color={colors.secondary} />
              <AppText variant="caption" style={styles.shrink}>
                {t('history.reportSaved')}
              </AppText>
            </View>
          ) : null}
          <View style={styles.metaRow}>
            <Ionicons
              name={severity?.icon ?? 'grid'}
              size={14}
              color={severity?.color ?? colors.secondary}
            />
            <AppText variant="caption">{detail}</AppText>
          </View>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={22} color={colors.text} />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    boxShadow: '0px 2px 6px rgba(60, 45, 10, 0.08)',
  },
  pressed: { backgroundColor: colors.primaryLight },
  thumb: { width: THUMB_SIZE, height: THUMB_SIZE, borderRadius: radius.sm },
  thumbFallback: { backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: spacing.xs },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  badges: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    flexShrink: 1,
  },
  shrink: { flexShrink: 1 },
});
