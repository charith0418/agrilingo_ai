import { router } from 'expo-router';
import { useCallback } from 'react';

import { useSignedInUser } from '@/context/SessionContext';
import { historyApi } from '@/services/historyApi';
import type { HistoryItem } from '@/types';

import { useAsyncData } from './useAsyncData';

export function useHistory() {
  const user = useSignedInUser();
  const loader = useCallback(() => historyApi.getHistory(user.id), [user.id]);
  return useAsyncData(loader, { refetchOnFocus: true });
}

export function openHistoryItem(item: HistoryItem): void {
  if (item.kind === 'disease') {
    router.push({ pathname: '/reports/[id]', params: { id: item.reportId } });
  } else {
    router.push({ pathname: '/fertilizer-result', params: { id: item.recommendationId } });
  }
}
