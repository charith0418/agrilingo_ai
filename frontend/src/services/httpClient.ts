import { appConfig } from '@/constants/config';

import { ApiError, toApiError } from './apiError';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  anonymous?: boolean;
}

let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

function mapStatus(status: number): ApiError {
  if (status === 401 || status === 403) return new ApiError('unauthorized', undefined, status);
  if (status === 404) return new ApiError('notFound', undefined, status);
  if (status === 409) return new ApiError('accountExists', undefined, status);
  if (status === 400 || status === 422) return new ApiError('validation', undefined, status);
  if (status >= 500) return new ApiError('server', undefined, status);
  return new ApiError('unknown', undefined, status);
}

export async function httpRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), appConfig.requestTimeoutMs);

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (!options.anonymous && authToken) headers.Authorization = `Bearer ${authToken}`;

  try {
    const response = await fetch(`${appConfig.apiBaseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
    if (!response.ok) throw mapStatus(response.status);
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof TypeError) throw new ApiError('network', error.message);
    throw toApiError(error);
  } finally {
    clearTimeout(timeout);
  }
}
