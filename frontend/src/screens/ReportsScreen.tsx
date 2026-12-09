import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { SEVERITY_STYLES } from '@/components/farmer/severity';
import { AppScreen } from '@/components/common/AppScreen';
import { AppHeader } from '@/components/common/AppHeader';
import { StatusMessage } from '@/components/common/StatusMessage';
import { useTranslation } from '@/context/LanguageContext';
import { useSignedInUser } from '@/context/SessionContext';
import { useAsyncData } from '@/hooks/useAsyncData';
import { reportsApi } from '@/services/reportsApi';
import { isOfflineError } from '@/services/apiError';
import { colors, layout, radius, spacing } from '@/theme';
import type { DiseaseReport } from '@/types';
import { formatDate } from '@/utils/format';

export default function ReportsScreen() {
  const { t, tApiError, language } = useTranslation();
  const user = useSignedInUser();
  const loader = useCallback(() => reportsApi.getReports(user.id), [user.id]);
  const reports = useAsyncData(loader);

  const renderItem = ({ item }: { item: DiseaseReport }) => (
    <Pressable
      onPress={() => router.push({ pathname: '/reports/[id]', params: { id: item.id } })}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.thumb}>
        <Ionicons name="leaf-outline" size={26} color={colors.secondary} />
      </View>
      <View style={styles.body}>
        <AppText variant="bodyStrong">{item.diseaseName[language]}</AppText>
        <View style={styles.meta}>
          <Ionicons name={SEVERITY_STYLES[item.severity].icon} size={14} color={SEVERITY_STYLES[item.severity].color} />
          <AppText variant="small" color={colors.textSecondary} style={styles.flex}>
            {t(`reports.severityLevels.${item.severity}`)} · {formatDate(item.createdAt, language)}
          </AppText>
        </View>
      </View>
      <Ionicons name="document-text-outline" size={20} color={colors.primary} />
      <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
    </Pressable>
  );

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
          data={reports.data}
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
        />
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 1, padding: layout.screenPadding, gap: spacing.md },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: layout.cardPadding,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.primaryLight },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, gap: spacing.xs },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  flex: { flex: 1 },
});
