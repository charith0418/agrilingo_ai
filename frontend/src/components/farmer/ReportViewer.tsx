import Ionicons from '@expo/vector-icons/Ionicons';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import type { IconName } from '@/components/common/icons';
import { useTranslation } from '@/context/LanguageContext';
import { colors, layout, radius, spacing } from '@/theme';
import type { DiseaseReport } from '@/types';

import { ReportPreview } from './ReportPreview';

interface ReportViewerProps {
  reports: readonly DiseaseReport[];
  index: number;
  onChangeIndex: (index: number) => void;
  onOpen: (report: DiseaseReport) => void;
}

interface ViewerButtonProps {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}

function ViewerButton({ icon, label, onPress, disabled = false }: ViewerButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={[styles.button, disabled && styles.disabled]}>
      <Ionicons name={icon} size={24} color={colors.onHeader} />
    </Pressable>
  );
}

export const ReportViewer = memo(function ReportViewer({ reports, index, onChangeIndex, onOpen }: ReportViewerProps) {
  const { t, language } = useTranslation();
  const report = reports[index];
  if (!report) return null;

  return (
    <View style={styles.frame}>
      <View style={styles.bar}>
        <Ionicons name="document-text" size={20} color={colors.onHeader} />
        <AppText variant="bodyStrong" color={colors.onHeader} numberOfLines={2} style={styles.title}>
          {report.diseaseName[language]}
        </AppText>
        <ViewerButton icon="expand" label={t('reports.openFull')} onPress={() => onOpen(report)} />
      </View>
      <ReportPreview report={report} compact />
      <View style={styles.pager}>
        <ViewerButton
          icon="chevron-back"
          label={t('reports.previous')}
          onPress={() => onChangeIndex(index - 1)}
          disabled={index === 0}
        />
        <AppText variant="bodyStrong" color={colors.onHeader}>
          {index + 1} / {reports.length}
        </AppText>
        <ViewerButton
          icon="chevron-forward"
          label={t('reports.nextReport')}
          onPress={() => onChangeIndex(index + 1)}
          disabled={index === reports.length - 1}
        />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  frame: { backgroundColor: colors.header, borderRadius: radius.md, paddingHorizontal: spacing.xs },
  bar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingLeft: spacing.md, minHeight: 52 },
  title: { flex: 1 },
  pager: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xl, minHeight: 52 },
  button: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.35 },
});
