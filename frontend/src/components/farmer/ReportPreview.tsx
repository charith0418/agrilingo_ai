import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { SAMPLE_REPORT_IMAGES } from '@/constants/images';
import { useTranslation } from '@/context/LanguageContext';
import { colors, layout, radius, spacing } from '@/theme';
import type { DiseaseReport } from '@/types';
import { formatDateTime } from '@/utils/format';

import { SEVERITY_STYLES } from './severity';

interface ReportPreviewProps {
  report: DiseaseReport;
  compact?: boolean;
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <AppText variant="caption" style={styles.fieldLabel}>
        {label}
      </AppText>
      <AppText variant="caption" style={styles.fieldValue}>
        {value}
      </AppText>
    </View>
  );
}

export const ReportPreview = memo(function ReportPreview({ report, compact = false }: ReportPreviewProps) {
  const { t, language } = useTranslation();
  const severity = SEVERITY_STYLES[report.severity];
  const photo = SAMPLE_REPORT_IMAGES[report.id];

  return (
    <View style={styles.paper}>
      <View style={styles.brandRow}>
        <Ionicons name="leaf" size={24} color={colors.primary} />
        <AppText variant="bodyStrong" color={colors.primary}>
          {t('common.appName')}
        </AppText>
        <AppText variant="caption" color={colors.primary} align="right" style={styles.heading}>
          {t('reports.reportHeading')}
        </AppText>
      </View>

      <View style={styles.summary}>
        <View style={styles.photoColumn}>
          {photo ? (
            <Image source={photo} style={styles.photo} contentFit="cover" accessible={false} />
          ) : (
            <View style={[styles.photo, styles.photoFallback]}>
              <Ionicons name="leaf" size={44} color={colors.secondary} />
            </View>
          )}
          <View style={[styles.severity, { borderColor: severity.color }]}>
            <Ionicons name={severity.icon} size={14} color={severity.color} />
            <AppText variant="caption" style={styles.shrink}>
              {t(`reports.severityLevels.${report.severity}`)}
            </AppText>
          </View>
        </View>
        <View style={styles.fields}>
          <Field label={t('common.crop')} value={t('common.paddy')} />
          <Field label={t('reports.disease')} value={report.diseaseName[language]} />
          <Field label={t('reports.confidence')} value={`${Math.round(report.confidence * 100)}%`} />
          <Field label={t('reports.dateTime')} value={formatDateTime(report.createdAt, language)} />
          {compact ? null : (
            <>
              <Field label={t('reports.assessment')} value={report.assessment[language]} />
              <Field label={t('reports.farmer')} value={report.farmerName} />
              <Field label={t('reports.location')} value={report.location} />
              <Field label={t('reports.cultivationArea')} value={report.cultivationArea} />
            </>
          )}
        </View>
      </View>

      {compact ? null : (
        <View style={styles.section}>
          <AppText variant="bodyStrong" accessibilityRole="header">
            {t('reports.diseaseInfo')}
          </AppText>
          <AppText variant="small">{report.description[language]}</AppText>
        </View>
      )}

      <View style={styles.section}>
        <AppText variant="bodyStrong" accessibilityRole="header">
          {t('reports.recommendation')}
        </AppText>
        {report.guidance.map((item) => (
          <View key={item.en} style={styles.listItem}>
            <Ionicons name="checkmark-circle" size={18} color={colors.success} />
            <AppText variant="small" style={styles.flex}>
              {item[language]}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  paper: {
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    padding: layout.cardPadding,
    gap: spacing.md,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  heading: { flex: 1, fontWeight: '700' },
  summary: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  photoColumn: { width: '36%', maxWidth: 160, gap: spacing.sm },
  photo: { width: '100%', aspectRatio: 0.9, borderRadius: radius.sm },
  photoFallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryLight },
  severity: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  shrink: { flexShrink: 1 },
  fields: { flex: 1, borderTopWidth: 1, borderTopColor: colors.border },
  field: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  fieldLabel: { flex: 5, fontWeight: '700' },
  fieldValue: { flex: 6 },
  section: { gap: spacing.sm },
  listItem: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  flex: { flex: 1 },
});
