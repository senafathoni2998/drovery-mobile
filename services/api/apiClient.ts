import { ENV } from '@/config/env';
import { getAccessToken, getRefreshToken, saveTokens, clearTokens } from './tokenStorage';
import { currentLanguage, t } from '@/i18n';

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

interface RequestOptions {
  headers?: Record<string, string>;
  timeout?: number;
  skipAuth?: boolean;
  // Set for the second try, after a refresh: a 401 is thrown then, without another refresh.
  noAuthRetry?: boolean;
}

/** For an answer that did not come from our server, but from what stands in front of it. */
function withoutWords(status: number): string {
  if (status >= 500) return t('Drovery has a problem at the moment. Please try again in a few minutes.');
  if (status === 413) return t('This is too large to send.');
  return t('Request failed with status {status}', { status });
}

export class ApiError extends Error {
  /** Names the reason where the status alone does not tell, like HANDOFF_INVALID_CODE. */
  readonly code?: string;

  constructor(
    public status: number,
    public body: unknown,
  ) {
    // Several things can be wrong with a request, and then it is a list.
    const message = (body as { message?: string | string[] } | null)?.message;
    super([message ?? withoutWords(status)].flat().join('\n'));
    this.name = 'ApiError';
    this.code = (body as { code?: string } | null)?.code;
  }
}

/**
 * Whether it is not known what became of a request. Nobody answered, or only what stands in front
 * of the server did: that can give up on a request which the server goes on with.
 */
export const isUnanswered = (error: unknown): boolean =>
  error instanceof ApiError && (error.status === 0 || (error.status >= 500 && error.body === null));

/** The refresh that is running. Every request that is refused meanwhile waits for the same one. */
let refreshing: Promise<boolean> | null = null;
let onLogout: (() => void) | null = null;

export function setOnLogout(callback: () => void) {
  onLogout = callback;
}

/**
 * Swaps the refresh token for a new pair. False when the server refuses it: the session is over.
 * Anything else that goes wrong (no signal, a timeout, 429, 5xx) throws, because it says nothing
 * about the session. The stored tokens then stay for the next request to try again.
 */
async function refreshAccessToken(): Promise<boolean> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return false;

  const tokens = await request<{ accessToken: string; refreshToken: string }>(
    'POST',
    '/auth/refresh',
    { refreshToken },
    { skipAuth: true },
  ).catch((error) => {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  });

  // Signed out while this was on its way, and maybe signed in again as somebody else. The
  // answer is about the old session: storing it would bring that one back.
  if ((await getRefreshToken()) !== refreshToken) throw sessionExpired();

  if (!tokens) return false;
  await saveTokens(tokens.accessToken, tokens.refreshToken);
  return true;
}

const sessionExpired = () => new ApiError(401, { message: t('Session expired. Please login again.') });

async function request<T>(
  method: HttpMethod,
  path: string,
  body?: unknown,
  options: RequestOptions = {},
): Promise<T> {
  const url = `${ENV.API_URL}${path}`;
  const timeout = options.timeout ?? Number(ENV.API_TIMEOUT);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    // Refusals and questions are in the language of the app too.
    'Accept-Language': currentLanguage(),
    ...options.headers,
  };

  if (!options.skipAuth) {
    const token = await getAccessToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    clearTimeout(timer);

    // Handle 401 - try refresh, unless the server names another reason than the session
    if (res.status === 401 && !options.skipAuth && !options.noAuthRetry) {
      const refusal = new ApiError(401, await res.json().catch(() => null));
      if (refusal.code) throw refusal;

      refreshing ??= refreshAccessToken().finally(() => {
        refreshing = null;
      });

      if (await refreshing) {
        // Retry with new token, once: a 401 with a fresh token is not about the session.
        return request<T>(method, path, body, { ...options, noAuthRetry: true });
      }

      // Refresh refused - logout
      await clearTokens();
      onLogout?.();
      throw sessionExpired();
    }

    // Handle no-content responses
    if (res.status === 204) return undefined as T;

    if (!res.ok) {
      // A page of HTML, when it does not come from our server.
      throw new ApiError(res.status, await res.json().catch(() => null));
    }
    const json = await res.json();

    // Unwrap TransformInterceptor wrapper: { success, data, timestamp }
    return (json.data !== undefined ? json.data : json) as T;
  } catch (error) {
    clearTimeout(timer);
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError(0, { message: t('Request timed out') });
    }
    throw new ApiError(0, { message: t('Network error. Please check your connection.') });
  }
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) =>
    request<T>('GET', path, undefined, options),

  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>('POST', path, body, options),

  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>('PATCH', path, body, options),

  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>('PUT', path, body, options),

  delete: <T>(path: string, options?: RequestOptions) =>
    request<T>('DELETE', path, undefined, options),
};
