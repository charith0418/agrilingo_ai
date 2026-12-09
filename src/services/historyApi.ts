import { API_ENDPOINTS, appConfig } from '@/constants/config';
import { MOCK_DISEASE_HISTORY } from '@/mocks/history';
import type { HistoryItem } from '@/types';
import { simulateNetwork } from '@/utils/async';

import { fertilizerApi } from './fertilizerApi';
import { httpRequest } from './httpClient';

export interface HistoryService {
  getHistory(farmerId: string): Promise<HistoryItem[]>;
}

function sortNewestFirst(items: HistoryItem[]): HistoryItem[] {
  return [...items].sort((a, b) => b.date.localeCompare(a.date));
}

class MockHistoryService implements HistoryService {
  async getHistory(farmerId: string): Promise<HistoryItem[]> {
    const [, calculations] = await Promise.all([
      simulateNetwork(0.5),
      fertilizerApi.getRecommendations(farmerId),
    ]);
    const detections: HistoryItem[] = MOCK_DISEASE_HISTORY.filter((h) => h.farmerId === farmerId).map(
      ({ farmerId: _owner, ...item }) => item,
    );
    const fertilizer: HistoryItem[] = calculations.map((c) => ({
      kind: 'fertilizer',
      id: `history-${c.id}`,
      date: c.createdAt,
      stage: c.stage,
      area: c.area,
      unit: c.unit,
      recommendationId: c.id,
    }));
    return sortNewestFirst([...detections, ...fertilizer]);
  }
}

class ApiHistoryService implements HistoryService {
  async getHistory(farmerId: string): Promise<HistoryItem[]> {
    return sortNewestFirst(await httpRequest<HistoryItem[]>(API_ENDPOINTS.history(farmerId)));
  }
}

export const historyApi: HistoryService = appConfig.useMockApi
  ? new MockHistoryService()
  : new ApiHistoryService();
