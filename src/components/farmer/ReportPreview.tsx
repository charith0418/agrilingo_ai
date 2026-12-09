import Ionicons from '@expo/vector-icons/Ionicons';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppCard } from '@/components/common/AppCard';
import { AppText } from '@/components/common/AppText';
import { useTranslation } from '@/context/LanguageContext';
import { colors, radius, spacing } from '@/theme';
import type { DiseaseReport } from '@/types';
import { formatDateTime } from '@/utils/format';

import { SEVERITY_STYLES } from './severity';

interface ReportPreviewProps {
  report: DiseaseReport;
}

const ILLUSTRATION_SIZE = 88;

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <AppText variant="small" color={colors.textSecondary} style={styles.fieldLabel}>
        {label}
      </AppText>
      <AppText variant="small" style={styles.fieldValue}>
        {value}
      </AppText>
    </View>
  );
}

function SectionHeading({ title }: { title: string }) {
  return (
    <View style={styles.sectionHeading}>
      <AppText variant="heading" color={colors.primary} accessibilityRole="header">
        {title}
      </AppText>
    </View>
  );
}

export const ReportPreview = memo(function ReportPreview({ report }: ReportPreviewProps) {
  const { t, language } = useTranslation();
  const severity = SEVERITY_STYLES[report.severity];

  return (
    <AppCard elevated>
      <View style={styles.brandRow}>
        <View style={styles.logo}>
          <Ionicons name="leaf" size={20} color={colors.primary} />
        </View>
        <View style={styles.flex}>
          <AppText variant="bodyStrong" color={colors.primary}>
            {t('common.appName')}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            {t('reports.reportHeading')}
          </AppText>
        </View>
      </View>

      <View style={styles.summary}>
        <View style={styles.illustration}>
          <Ionicons name="leaf" size={48} color={colors.secondary} />
          <View style={[styles.severityBadge, { borderColor: severity.color }]}>
            <Ionicons name={severity.icon} size={14} color={severity.color} />
            <AppText variant="caption" color={colors.text}>
              {t(`reports.severityLevels.${report.severity}`)}
            </AppText>
          </View>
        </View>
        <View style={styles.fields}>
          <Field label={t('reports.disease')} value={report.diseaseName[language]} />
          <Field label={t('reports.assessment')} value={report.assessment[language]} />
          <Field label={t('reports.severity')} value={t(`reports.severityLevels.${report.severity}`)} />
          <Field label={t('reports.confidence')} value={`${Math.round(report.confidence * 100)}%`} />
          <Field label={t('reports.dateTime')} value={formatDateTime(report.createdAt, language)} />
          <Field label={t('reports.farmer')} value={report.farmerName} />
          <Field label={t('reports.location')} value={report.location} />
          <Field label={t('reports.cultivationArea')} value={report.cultivationArea} />
        </View>
      </View>

      <SectionHeading title={t('reports.diseaseInfo')} />
      <AppText>{report.description[language]}</AppText>

      <SectionHeading title={t('reports.management')} />
      <View style={styles.list}>
        {report.guidance.map((item) => (
          <View key={item.en} style={styles.listItem}>
            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            <AppText style={styles.flex}>{item[language]}</AppText>
          </View>
        ))}
      </View>
    </AppCard>
  );
});

const styles = StyleSheet.create({
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
  summary: { flexDirection: 'row', gap: spacing.lg, flexWrap: 'wrap' },
  illustration: {
    width: ILLUSTRATION_SIZE + spacing.xl,
    minHeight: ILLUSTRATION_SIZE,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
  },
  severityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: 1,
    backgroundColor: colors.surface,
  },
  fields: { flex: 1, minWidth: 200, gap: spacing.xs },
  field: { flexDirection: 'row', gap: spacing.sm },
  fieldLabel: { flexBasis: '42%', flexShrink: 0 },
  fieldValue: { flex: 1 },
  sectionHeading: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  list: { gap: spacing.sm },
  listItem: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
});
