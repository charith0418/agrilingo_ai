function readBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') return fallback;
  return value.toLowerCase() === 'true';
}

function readNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export const appConfig = {
  detectionApiBaseUrl: process.env.EXPO_PUBLIC_DETECTION_API_BASE_URL ?? '',
  detectionTimeoutMs: readNumber(process.env.EXPO_PUBLIC_DETECTION_TIMEOUT_MS, 180000) || 180000,
  useMockApi: readBoolean(process.env.EXPO_PUBLIC_USE_MOCK_API, true),
  apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:3000/api/v1',
  requestTimeoutMs: readNumber(process.env.EXPO_PUBLIC_API_TIMEOUT_MS, 15000),
  mockDelayMs: readNumber(process.env.EXPO_PUBLIC_MOCK_DELAY_MS, 700),
  simulateNetworkError: readBoolean(process.env.EXPO_PUBLIC_SIMULATE_NETWORK_ERROR, false),
} as const;

export const API_ENDPOINTS = {
  detectionAssess: '/api/detection/assess',
  diseaseRecommendation: '/api/recommendations/disease',
  login: '/auth/login',
  register: '/auth/register',
  logout: '/auth/logout',
  currentUser: '/auth/me',
  farmerProfile: (farmerId: string) => `/farmers/${encodeURIComponent(farmerId)}/profile`,
  chatMessages: '/chat/messages',
  chatConversation: (farmerId: string) => `/chat/conversations/${encodeURIComponent(farmerId)}`,
  fertilizerCalculate: '/fertilizer/calculate',
  fertilizerRecommendations: (farmerId: string) =>
    `/fertilizer/recommendations?farmerId=${encodeURIComponent(farmerId)}`,
  fertilizerRecommendation: (id: string) => `/fertilizer/recommendations/${encodeURIComponent(id)}`,
  history: (farmerId: string) => `/history?farmerId=${encodeURIComponent(farmerId)}`,
  reports: (farmerId: string) => `/reports?farmerId=${encodeURIComponent(farmerId)}`,
  report: (id: string) => `/reports/${encodeURIComponent(id)}`,
} as const;