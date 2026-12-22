import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/common/AppHeader';
import { AppScreen } from '@/components/common/AppScreen';
import { AppText } from '@/components/common/AppText';
import { StatusMessage } from '@/components/common/StatusMessage';
import { ReportViewer } from '@/components/farmer/ReportViewer';
import { SEVERITY_STYLES } from '@/components/farmer/severity';
import { useTranslation } from '@/context/LanguageContext';
import { useSignedInUser } from '@/context/SessionContext';
import { useAsyncData } from '@/hooks/useAsyncData';
import { isOfflineError } from '@/services/apiError';
import { reportsApi } from '@/services/reportsApi';
import { colors, layout, radius, spacing } from '@/theme';
import type { DiseaseReport } from '@/types';
import { formatDate } from '@/utils/format';

function openReport(report: DiseaseReport): void {
  router.push({ pathname: '/reports/[id]', params: { id: report.id } });
}

export default function ReportsScreen() {
  const { t, tApiError, language } = useTranslation();
  const user = useSignedInUser();
  const loader = useCallback(() => reportsApi.getReports(user.id), [user.id]);
  const reports = useAsyncData(loader);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const data = reports.data ?? [];
  const currentIndex = Math.min(selectedIndex, Math.max(0, data.length - 1));

  const renderItem = ({ item, index }: { item: DiseaseReport; index: number }) => {
    const severity = SEVERITY_STYLES[item.severity];
    const selected = index === currentIndex;
    return (
      <View style={[styles.card, selected && styles.cardSelected]}>
        <Pressable
          onPress={() => setSelectedIndex(index)}
          accessibilityRole="button"
          accessibilityState={{ selected }}
          style={styles.cardMain}>
          <View style={styles.docIcon}>
            <Ionicons name="document-text" size={24} color={colors.surface} />
          </View>
          <View style={styles.body}>
            <AppText variant="bodyStrong">
              {t('common.paddy')} – {item.diseaseName[language]}
            </AppText>
            <View style={styles.meta}>
              <Ionicons name={severity.icon} size={14} color={severity.color} />
              <AppText variant="caption" color={colors.textSecondary} style={styles.flex}>
                {t(`reports.severityLevels.${item.severity}`)} · {formatDate(item.createdAt, language)}
              </AppText>
            </View>
          </View>
        </Pressable>
        <Pressable
          onPress={() => openReport(item)}
          accessibilityRole="button"
          accessibilityLabel={`${t('reports.openFull')}: ${item.diseaseName[language]}`}
          style={styles.open}>
          <Ionicons name="chevron-forward" size={22} color={colors.text} />
        </Pressable>
      </View>
    );
  };

  return (
    <AppScreen scroll={false} header={<AppHeader title={t('reports.title')} showBack />}>
      {reports.isLoading ? (
        <StatusMessage type="loading" />
      ) : reports.error ? (
        <StatusMessage
          type={isOfflineError(reports.error) ? 'offline' : 'error'}
          message={`${t('reports.loadError')}. ${tApiError(reports.error)}`}
          onRetry={reports.reload}
        />
      ) : (
        <FlatList
          data={data}
          extraData={currentIndex}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={reports.isRefreshing}
              onRefresh={reports.refresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
              progressBackgroundColor={colors.surface}
            />
          }
          ListEmptyComponent={<StatusMessage type="empty" icon="document-text-outline" message={t('reports.empty')} />}
          ListFooterComponent={
            data.length ? (
              <View style={styles.viewer}>
                <ReportViewer
                  reports={data}
                  index={currentIndex}
                  onChangeIndex={setSelectedIndex}
                  onOpen={openReport}
                />
              </View>
            ) : undefined
          }
        />
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 1, padding: layout.screenPadding, gap: spacing.sm },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cardSelected: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  cardMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  docIcon: {
    width: 40,
    height: 46,
    borderRadius: radius.sm,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, gap: spacing.xs },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  flex: { flex: 1 },
  open: {
    width: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewer: { marginTop: spacing.sm, paddingBottom: spacing.lg },
});
