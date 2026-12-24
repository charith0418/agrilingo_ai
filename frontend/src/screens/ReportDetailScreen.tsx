import { useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { Share, StyleSheet, View } from 'react-native';

import { ReportPreview } from '@/components/farmer/ReportPreview';
import { StatusMessage } from '@/components/common/StatusMessage';
import { AppScreen } from '@/components/common/AppScreen';
import { AppHeader } from '@/components/common/AppHeader';
import { appConfig } from '@/constants/config';
import { useTranslation } from '@/context/LanguageContext';
import { useAsyncData } from '@/hooks/useAsyncData';
import { isOfflineError } from '@/services/apiError';
import { reportsApi } from '@/services/reportsApi';
import { colors, radius, spacing } from '@/theme';
import { formatDate } from '@/utils/format';

export default function ReportDetailScreen() {
  const { t, tApiError, language } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const loader = useCallback(() => reportsApi.getReportById(id ?? ''), [id]);
  const { data, error, isLoading, reload } = useAsyncData(loader);

  const share = () => {
    if (!data) return;
    const text = [
      t('reports.shareText', {
        appName: t('common.appName'),
        disease: data.diseaseName[language],
        date: formatDate(data.createdAt, language),
      }),
      '',
      data.description[language],
      '',
      ...data.guidance.map((g) => `• ${g[language]}`),
    ].join('\n');
    Share.share({ message: text }).catch(() => undefined);
  };

  return (
    <AppScreen
      edges={['top', 'bottom']}
      header={
        <AppHeader
          title={t('reports.detailTitle')}
          showBack
          action={data ? { icon: 'share-outline', onPress: share, accessibilityLabel: t('common.share') } : undefined}
        />
      }>
      {isLoading ? (
        <StatusMessage type="loading" />
      ) : error || !data ? (
        <StatusMessage
          type={error && isOfflineError(error) ? 'offline' : 'error'}
          message={error ? tApiError(error) : t('reports.notFound')}
          onRetry={reload}
        />
      ) : (
        <>
          <View style={styles.frame}>
            <ReportPreview report={data} />
          </View>
          {appConfig.useMockApi ? <StatusMessage inline type="info" message={t('chat.disclaimer')} /> : null}
        </>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  frame: { backgroundColor: colors.header, borderRadius: radius.md, padding: spacing.xs },
});
