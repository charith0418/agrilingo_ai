import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, TextInput, View } from 'react-native';

import { HistoryCard } from '@/components/farmer/HistoryCard';
import { AppText } from '@/components/common/AppText';
import { AppScreen } from '@/components/common/AppScreen';
import { AppHeader } from '@/components/common/AppHeader';
import { StatusMessage } from '@/components/common/StatusMessage';
import { useTranslation } from '@/context/LanguageContext';
import { openHistoryItem, useHistory } from '@/hooks/useHistory';
import type { IconName } from '@/components/common/icons';
import type { TranslationKey } from '@/i18n';
import { isOfflineError } from '@/services/apiError';
import { colors, layout, radius, spacing, typography } from '@/theme';
import type { HistoryFilter, HistoryItem } from '@/types';
import { formatDate } from '@/utils/format';

const FILTERS: readonly { value: HistoryFilter; label: TranslationKey; icon: IconName }[] = [
  { value: 'all', label: 'history.filterAll', icon: 'grid' },
  { value: 'disease', label: 'history.filterDisease', icon: 'leaf' },
  { value: 'fertilizer', label: 'history.filterFertilizer', icon: 'calculator' },
];

export default function HistoryScreen() {
  const { t, tApiError, language } = useTranslation();
  const history = useHistory();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<HistoryFilter>('all');

  const filtered = useMemo(() => {
    const items = history.data ?? [];
    const q = query.trim().toLowerCase();
    const searchableText = (item: HistoryItem) =>
      [
        item.kind === 'disease' ? Object.values(item.diseaseName).join(' ') : t(`fertilizer.stages.${item.stage}`),
        formatDate(item.date, language),
        formatDate(item.date, 'en'),
      ]
        .join(' ')
        .toLowerCase();
    return items.filter((item) => (filter === 'all' || item.kind === filter) && (!q || searchableText(item).includes(q)));
  }, [history.data, query, filter, t, language]);

  const renderBody = () => {
    if (history.isLoading) return <StatusMessage type="loading" />;
    if (history.error) {
      return (
        <StatusMessage
          type={isOfflineError(history.error) ? 'offline' : 'error'}
          message={tApiError(history.error)}
          onRetry={history.reload}
        />
      );
    }
    return (
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <HistoryCard item={item} onPress={openHistoryItem} />}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={history.isRefreshing}
            onRefresh={history.refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressBackgroundColor={colors.surface}
          />
        }
        ListEmptyComponent={
          <StatusMessage
            type="empty"
            icon={query || filter !== 'all' ? 'search-outline' : 'time-outline'}
            message={query || filter !== 'all' ? t('history.emptySearch') : t('history.empty')}
          />
        }
      />
    );
  };

  return (
    <AppScreen scroll={false} keyboard header={<AppHeader title={t('history.title')} />}>
      <View style={styles.controls}>
        <View style={styles.search}>
          <Ionicons name="search-outline" size={20} color={colors.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('history.searchPlaceholder')}
            placeholderTextColor={colors.textSecondary}
            selectionColor={colors.primary}
            maxFontSizeMultiplier={1.6}
            accessibilityLabel={t('common.search')}
            style={styles.searchInput}
            returnKeyType="search"
            testID="history-search"
          />
          {query ? (
            <Pressable
              onPress={() => setQuery('')}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              style={styles.clear}>
              <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>
        <View style={styles.filters} accessibilityRole="radiogroup">
          {FILTERS.map((f) => {
            const selected = f.value === filter;
            return (
              <Pressable
                key={f.value}
                onPress={() => setFilter(f.value)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                style={[styles.filterChip, selected && styles.filterChipSelected]}>
                <Ionicons name={f.icon} size={16} color={selected ? colors.gold : colors.secondary} />
                <AppText variant="small" color={selected ? colors.onHeader : colors.text}>
                  {t(f.label)}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>
      {renderBody()}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  controls: { paddingHorizontal: layout.screenPadding, gap: spacing.md, paddingTop: spacing.lg, paddingBottom: spacing.md },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: layout.controlHeight,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  searchInput: { flex: 1, ...typography.body, color: colors.text, paddingVertical: spacing.sm, outlineWidth: 0 },
  clear: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filters: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  filterChipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  list: { flexGrow: 1, paddingHorizontal: layout.screenPadding, paddingBottom: spacing.xxl, gap: spacing.md },
});
