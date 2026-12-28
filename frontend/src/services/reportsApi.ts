import { API_ENDPOINTS, appConfig } from '@/constants/config';
import { MOCK_REPORTS } from '@/mocks/reports';
import type { DiseaseReport } from '@/types';
import { simulateNetwork } from '@/utils/async';

import { ApiError } from './apiError';
import { httpRequest } from './httpClient';

export interface ReportsService {
  getReports(farmerId: string): Promise<DiseaseReport[]>;
  getReportById(id: string): Promise<DiseaseReport>;
}

class MockReportsService implements ReportsService {
  async getReports(farmerId: string): Promise<DiseaseReport[]> {
    await simulateNetwork(0.6);
    return MOCK_REPORTS.filter((r) => r.farmerId === farmerId).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
  }

  async getReportById(id: string): Promise<DiseaseReport> {
    await simulateNetwork(0.5);
    const report = MOCK_REPORTS.find((r) => r.id === id);
    if (!report) throw new ApiError('notFound');
    return report;
  }
}

class ApiReportsService implements ReportsService {
  getReports(farmerId: string): Promise<DiseaseReport[]> {
    return httpRequest<DiseaseReport[]>(API_ENDPOINTS.reports(farmerId));
  }

  getReportById(id: string): Promise<DiseaseReport> {
    return httpRequest<DiseaseReport>(API_ENDPOINTS.report(id));
  }
}

export const reportsApi: ReportsService = appConfig.useMockApi
  ? new MockReportsService()
  : new ApiReportsService();
