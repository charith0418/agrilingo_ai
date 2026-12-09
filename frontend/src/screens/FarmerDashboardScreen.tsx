import Ionicons from '@expo/vector-icons/Ionicons';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppCard } from '@/components/common/AppCard';
import { AppScreen } from '@/components/common/AppScreen';
import { AppText } from '@/components/common/AppText';
import type { IconName } from '@/components/common/icons';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { SectionTitle } from '@/components/common/SectionTitle';
import { StatusMessage } from '@/components/common/StatusMessage';
import { HistoryCard } from '@/components/farmer/HistoryCard';
import { getDistrictName } from '@/constants/districts';
import { useTranslation } from '@/context/LanguageContext';
import { useSession } from '@/context/SessionContext';
import { openHistoryItem, useHistory } from '@/hooks/useHistory';
import type { TranslationKey } from '@/i18n';
import { isOfflineError } from '@/services/apiError';
import { colors, layout, radius, spacing } from '@/theme';
import { formatNumber } from '@/utils/units';

interface QuickAction {
  icon: IconName;
  title: TranslationKey;
  description: TranslationKey;
  href: Href;
}

const QUICK_ACTIONS: readonly QuickAction[] = [
  { icon: 'chatbubbles-outline', title: 'dashboard.assistant', description: 'dashboard.assistantDesc', href: '/chat' },
  { icon: 'calculator-outline', title: 'dashboard.fertilizer', description: 'dashboard.fertilizerDesc', href: '/fertilizer' },
  { icon: 'time-outline', title: 'dashboard.history', description: 'dashboard.historyDesc', href: '/history' },
  { icon: 'document-text-outline', title: 'dashboard.reports', description: 'dashboard.reportsDesc', href: '/reports' },
];

const RECENT_COUNT = 3;
const ACTION_ICON_SIZE = 44;

export default function FarmerDashboardScreen() {
  const { t, tApiError, language } = useTranslation();
  const { profile } = useSession();
  const history = useHistory();

  const firstName = profile?.fullName.split(' ')[0] ?? '';

  return (
    <AppScreen refreshing={history.isRefreshing} onRefresh={history.refresh}>
      <View style={styles.topRow}>
        <View style={styles.brand}>
          <Ionicons name="leaf" size={22} color={colors.primary} />
          <AppText variant="bodyStrong" color={colors.primary}>
            {t('common.appName')}
          </AppText>
        </View>
        <LanguageSelector />
      </View>

      <AppCard style={styles.greetingCard}>
        <AppText variant="title" color={colors.surface} accessibilityRole="header">
          {t('dashboard.greeting', { name: firstName })}
        </AppText>
        <AppText color={colors.primaryLight}>{t('dashboard.subtitle')}</AppText>
        {profile ? (
          <View style={styles.farmChip}>
            <Ionicons name="leaf-outline" size={16} color={colors.primary} />
            <AppText variant="small" color={colors.primary} style={styles.farmChipText}>
              {t('dashboard.farmSummary', {
                area: formatNumber(profile.cultivationArea),
                unit: t(`units.${profile.areaUnit}`),
                variety: profile.paddyVariety,
                district: getDistrictName(profile.district, language),
              })}
            </AppText>
          </View>
        ) : null}
      </AppCard>

      <View style={styles.section}>
        <SectionTitle title={t('dashboard.quickActions')} />
        <View style={styles.grid}>
          {QUICK_ACTIONS.map((action) => (
            <Pressable
              key={action.title}
              onPress={() => router.push(action.href)}
              accessibilityRole="button"
              accessibilityLabel={t(action.title)}
              accessibilityHint={t(action.description)}
              style={({ pressed }) => [styles.tile, pressed && styles.tilePressed]}>
              <View style={styles.tileIcon}>
                <Ionicons name={action.icon} size={24} color={colors.primary} />
              </View>
              <AppText variant="bodyStrong">{t(action.title)}</AppText>
              <AppText variant="small" color={colors.textSecondary}>
                {t(action.description)}
              </AppText>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <SectionTitle
          title={t('dashboard.recentActivity')}
          actionLabel={history.data?.length ? t('common.viewAll') : undefined}
          onAction={() => router.push('/history')}
        />
        {history.isLoading ? (
          <StatusMessage type="loading" />
        ) : history.error ? (
          <StatusMessage
            type={isOfflineError(history.error) ? 'offline' : 'error'}
            message={tApiError(history.error)}
            onRetry={history.reload}
          />
        ) : !history.data?.length ? (
          <StatusMessage type="empty" message={t('dashboard.noActivity')} />
        ) : (
          <View style={styles.list}>
            {history.data.slice(0, RECENT_COUNT).map((item) => (
              <HistoryCard key={item.id} item={item} onPress={openHistoryItem} />
            ))}
          </View>
        )}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  greetingCard: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    gap: spacing.xs,
  },
  farmChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    maxWidth: '100%',
  },
  farmChipText: { flexShrink: 1 },
  section: { gap: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    gap: spacing.xs,
    padding: layout.cardPadding,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  tilePressed: { backgroundColor: colors.primaryLight },
  tileIcon: {
    width: ACTION_ICON_SIZE,
    height: ACTION_ICON_SIZE,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  list: { gap: spacing.md },
});
