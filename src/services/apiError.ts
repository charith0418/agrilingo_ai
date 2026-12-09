export type ApiErrorCode =
  | 'network'
  | 'timeout'
  | 'unauthorized'
  | 'invalidCredentials'
  | 'accountExists'
  | 'notFound'
  | 'validation'
  | 'server'
  | 'unknown';

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status?: number;

  constructor(code: ApiErrorCode, message?: string, status?: number) {
    super(message ?? code);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof Error && error.name === 'AbortError') return new ApiError('timeout');
  return new ApiError('unknown', error instanceof Error ? error.message : undefined);
}

export function isOfflineError(error: unknown): boolean {
  const code = toApiError(error).code;
  return code === 'network' || code === 'timeout';
}
