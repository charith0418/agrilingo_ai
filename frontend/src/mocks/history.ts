import type { DiseaseHistoryItem } from '@/types';

import { MOCK_REPORTS } from './reports';

export const MOCK_DISEASE_HISTORY: readonly (DiseaseHistoryItem & { farmerId: string })[] =
  MOCK_REPORTS.map((report) => ({
    kind: 'disease',
    id: `history-${report.id}`,
    farmerId: report.farmerId,
    date: report.createdAt,
    diseaseName: report.diseaseName,
    severity: report.severity,
    reportId: report.id,
  }));
