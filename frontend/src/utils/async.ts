import { appConfig } from '@/constants/config';
import { ApiError } from '@/services/apiError';

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function simulateNetwork(multiplier = 1): Promise<void> {
  await delay(appConfig.mockDelayMs * multiplier);
  if (appConfig.simulateNetworkError) {
    throw new ApiError('network');
  }
}

let counter = 0;
export function createId(prefix: string): string {
  counter = (counter + 1) % 1_000_000;
  return `${prefix}-${Date.now().toString(36)}-${counter.toString(36)}`;
}
