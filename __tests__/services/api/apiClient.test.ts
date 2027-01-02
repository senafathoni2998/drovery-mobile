import { api, ApiError, isUnanswered, setOnLogout } from '@/services/api/apiClient';
import { setLanguage } from '@/i18n';
import * as tokenStorage from '@/services/api/tokenStorage';

// ── Mocks ──────────────────────────────────────────────────────────────────
jest.mock('@/services/api/tokenStorage');
jest.mock('@/config/env', () => ({
  ENV: {
    API_URL: 'http://test-api.com/api/v1',
    API_TIMEOUT: '5000',
  },
}));

const mockGetAccessToken = tokenStorage.getAccessToken as jest.Mock;
const mockGetRefreshToken = tokenStorage.getRefreshToken as jest.Mock;
const mockSaveTokens = tokenStorage.saveTokens as jest.Mock;
const mockClearTokens = tokenStorage.clearTokens as jest.Mock;

// Helper to build a mock Response
function mockResponse(
  body: unknown,
  status = 200,
  ok = status >= 200 && status < 300,
): Response {
  return {
    ok,
    status,
    json: jest.fn().mockResolvedValue(body),
  } as unknown as Response;
}

beforeEach(() => {
  jest.clearAllMocks();
  globalThis.fetch = jest.fn();
  mockGetAccessToken.mockResolvedValue('token-abc');
  mockGetRefreshToken.mockResolvedValue(null);
  mockSaveTokens.mockResolvedValue(undefined);
  mockClearTokens.mockResolvedValue(undefined);
});

// ==================== ApiError ====================

describe('ApiError', () => {
  it('extracts message from body.message when present', () => {
    const both = new ApiError(400, { message: ['The size is wrong', 'The weight is missing'] });
    expect(both.message).toBe('The size is wrong\nThe weight is missing');
    const err = new ApiError(400, { message: 'Bad request' });
    expect(err.message).toBe('Bad request');
  });

  it('falls back to generic message when body has no message', () => {
    const err = new ApiError(418, { code: 'ERR' });
    expect(err.message).toBe('Request failed with status 418');
  });

  it('falls back to generic message when body is a string', () => {
    const err = new ApiError(404, 'not found');
    expect(err.message).toBe('Request failed with status 404');
  });

  it.each([
    [404, 'Request failed with status 404', false],
    [413, 'This is too large to send.', false],
    [502, 'Drovery has a problem at the moment. Please try again in a few minutes.', true],
    [0, 'Request failed with status 0', true],
  ])('has words for a %i without any, and knows whether the request can have gone through', (status, words, unanswered) => {
    const err = new ApiError(status, null);
    expect(err.message).toBe(words);
    expect(isUnanswered(err)).toBe(unanswered);
  });

  it('takes an answer of our own server for one, whatever it says', () => {
    expect(isUnanswered(new ApiError(503, { message: 'The weather is too bad to fly' }))).toBe(false);
    expect(isUnanswered(new Error('something else'))).toBe(false);
  });

  it('sets name to ApiError', () => {
    const err = new ApiError(400, {});
    expect(err.name).toBe('ApiError');
  });

  it('stores status as a public field', () => {
    const err = new ApiError(422, {});
    expect(err.status).toBe(422);
  });

  it('stores body as a public field', () => {
    const body = { message: 'Oops' };
    const err = new ApiError(400, body);
    expect(err.body).toBe(body);
  });
});

// ==================== HTTP methods ====================

describe('api.get', () => {
  it('calls fetch with GET method and correct URL', async () => {
    (fetch as jest.Mock).mockResolvedValue(mockResponse({ data: 'result' }));

    await api.get('/deliveries');

    expect(fetch).toHaveBeenCalledWith(
      'http://test-api.com/api/v1/deliveries',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('does not send a body', async () => {
    (fetch as jest.Mock).mockResolvedValue(mockResponse({ data: 'result' }));

    await api.get('/deliveries');

    expect(fetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ body: undefined }),
    );
  });
});

describe('api.post', () => {
  it('calls fetch with POST method and JSON-stringified body', async () => {
    (fetch as jest.Mock).mockResolvedValue(mockResponse({ data: 'created' }));

    await api.post('/deliveries', { packages: 'Box' });

    expect(fetch).toHaveBeenCalledWith(
      'http://test-api.com/api/v1/deliveries',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ packages: 'Box' }),
      }),
    );
  });

  it('sends no body when none provided', async () => {
    (fetch as jest.Mock).mockResolvedValue(mockResponse({ data: 'ok' }));

    await api.post('/auth/logout');

    expect(fetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ body: undefined }),
    );
  });
});

describe('api.patch', () => {
  it('calls fetch with PATCH method', async () => {
    (fetch as jest.Mock).mockResolvedValue(mockResponse({ data: 'updated' }));

    await api.patch('/users/me', { name: 'Ahmad' });

    expect(fetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ method: 'PATCH' }),
    );
  });
});

describe('api.put', () => {
  it('calls fetch with PUT method', async () => {
    (fetch as jest.Mock).mockResolvedValue(mockResponse({ data: 'replaced' }));

    await api.put('/resource/1', { value: 'x' });

    expect(fetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ method: 'PUT' }),
    );
  });
});

describe('api.delete', () => {
  it('calls fetch with DELETE method and no body', async () => {
    (fetch as jest.Mock).mockResolvedValue(mockResponse({ data: null }, 200));

    await api.delete('/payment-methods/1');

    expect(fetch).toHaveBeenCalledWith(
      'http://test-api.com/api/v1/payment-methods/1',
      expect.objectContaining({ method: 'DELETE', body: undefined }),
    );
  });
});

// ==================== Auth headers ====================

describe('auth headers', () => {
  it('includes Authorization Bearer header when token exists', async () => {
    mockGetAccessToken.mockResolvedValue('my-token');
    (fetch as jest.Mock).mockResolvedValue(mockResponse({ data: 'ok' }));

    await api.get('/protected');

    const callHeaders = (fetch as jest.Mock).mock.calls[0][1].headers;
    expect(callHeaders['Authorization']).toBe('Bearer my-token');
  });

  it('omits Authorization header when skipAuth is true', async () => {
    (fetch as jest.Mock).mockResolvedValue(mockResponse({ data: 'ok' }));

    await api.post('/auth/login', {}, { skipAuth: true });

    const callHeaders = (fetch as jest.Mock).mock.calls[0][1].headers;
    expect(callHeaders['Authorization']).toBeUndefined();
    expect(mockGetAccessToken).not.toHaveBeenCalled();
  });

  it('omits Authorization header when no token is stored', async () => {
    mockGetAccessToken.mockResolvedValue(null);
    (fetch as jest.Mock).mockResolvedValue(mockResponse({ data: 'ok' }));

    await api.get('/protected');

    const callHeaders = (fetch as jest.Mock).mock.calls[0][1].headers;
    expect(callHeaders['Authorization']).toBeUndefined();
  });

  it('says which language the answers should be in', async () => {
    (fetch as jest.Mock).mockResolvedValue(mockResponse({ data: 'ok' }));
    const asked = () => (fetch as jest.Mock).mock.calls.at(-1)[1].headers['Accept-Language'];
    await api.get('/support/faq');
    expect(asked()).toBe('en');
    setLanguage('id');
    try {
      await api.get('/support/faq');
      expect(asked()).toBe('id');
    } finally {
      setLanguage('en');
    }
  });

  it('merges custom headers with defaults', async () => {
    (fetch as jest.Mock).mockResolvedValue(mockResponse({ data: 'ok' }));

    await api.get('/protected', { headers: { 'X-Custom': 'value' } });

    const callHeaders = (fetch as jest.Mock).mock.calls[0][1].headers;
    expect(callHeaders['X-Custom']).toBe('value');
    expect(callHeaders['Content-Type']).toBe('application/json');
  });
});

// ==================== Response handling ====================

describe('response handling', () => {
  it('unwraps json.data when response has the envelope wrapper', async () => {
    (fetch as jest.Mock).mockResolvedValue(
      mockResponse({ data: { id: '1', name: 'Box' }, success: true, timestamp: '...' }),
    );

    const result = await api.get('/deliveries/1');

    expect(result).toEqual({ id: '1', name: 'Box' });
  });

  it('returns raw json when json.data is undefined', async () => {
    (fetch as jest.Mock).mockResolvedValue(
      mockResponse({ id: '1', name: 'Box' }),
    );

    const result = await api.get('/deliveries/1');

    expect(result).toEqual({ id: '1', name: 'Box' });
  });

  it('returns undefined for 204 No Content responses', async () => {
    (fetch as jest.Mock).mockResolvedValue(mockResponse(null, 204));

    const result = await api.delete('/resource/1');

    expect(result).toBeUndefined();
  });
});

// ==================== Error handling ====================

describe('error handling', () => {
  it('throws ApiError with parsed json body for 400 responses', async () => {
    (fetch as jest.Mock).mockResolvedValue(
      mockResponse({ message: 'Bad request' }, 400, false),
    );

    await expect(api.get('/bad')).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      message: 'Bad request',
    });
  });

  it('throws ApiError with parsed json body for 500 responses', async () => {
    (fetch as jest.Mock).mockResolvedValue(
      mockResponse({ message: 'Server error' }, 500, false),
    );

    await expect(api.get('/bad')).rejects.toMatchObject({
      name: 'ApiError',
      status: 500,
    });
  });

  it('throws ApiError with timeout message when request is aborted', async () => {
    (fetch as jest.Mock).mockRejectedValue(
      Object.assign(new Error('aborted'), { name: 'AbortError' }),
    );

    await expect(api.get('/slow', { timeout: 1 })).rejects.toMatchObject({
      name: 'ApiError',
      status: 0,
      message: 'Request timed out',
    });
  });

  it('does not blame the connection for a page of HTML from what stands in front of the server', async () => {
    (fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 502,
      json: () => Promise.reject(new SyntaxError('Unexpected token <')),
    });
    await expect(api.get('/any')).rejects.toMatchObject({
      status: 502,
      message: 'Drovery has a problem at the moment. Please try again in a few minutes.',
    });
  });

  it('throws ApiError with network error message on fetch failure', async () => {
    (fetch as jest.Mock).mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(api.get('/any')).rejects.toMatchObject({
      name: 'ApiError',
      status: 0,
      message: 'Network error. Please check your connection.',
    });
  });
});

// ==================== 401 refresh flow ====================

describe('401 token refresh flow', () => {
  it('calls refreshAccessToken using the stored refresh token on 401', async () => {
    mockGetRefreshToken.mockResolvedValue('refresh-token');
    mockSaveTokens.mockResolvedValue(undefined);

    // First call: 401. Refresh call: 200 with new tokens. Retry call: 200 success.
    (fetch as jest.Mock)
      .mockResolvedValueOnce(mockResponse({}, 401, false))          // original → 401
      .mockResolvedValueOnce(
        mockResponse({ accessToken: 'new-access', refreshToken: 'new-refresh' }, 200), // refresh
      )
      .mockResolvedValueOnce(mockResponse({ data: 'ok' }, 200));    // retry

    await api.get('/protected');

    expect(mockGetRefreshToken).toHaveBeenCalled();
  });

  it('saves new tokens and retries the original request on successful refresh', async () => {
    mockGetRefreshToken.mockResolvedValue('refresh-token');

    (fetch as jest.Mock)
      .mockResolvedValueOnce(mockResponse({}, 401, false))
      .mockResolvedValueOnce(
        mockResponse({ accessToken: 'new-access', refreshToken: 'new-refresh' }, 200),
      )
      .mockResolvedValueOnce(mockResponse({ data: 'retried-result' }, 200));

    const result = await api.get('/protected');

    expect(mockSaveTokens).toHaveBeenCalledWith('new-access', 'new-refresh');
    expect(result).toBe('retried-result');
  });

  it('clears tokens and calls onLogout when no refresh token is stored', async () => {
    mockGetRefreshToken.mockResolvedValue(null);
    const onLogout = jest.fn();
    setOnLogout(onLogout);

    (fetch as jest.Mock).mockResolvedValue(mockResponse({}, 401, false));

    await expect(api.get('/protected')).rejects.toMatchObject({
      status: 401,
      message: 'Session expired. Please login again.',
    });

    expect(mockClearTokens).toHaveBeenCalled();
    expect(onLogout).toHaveBeenCalled();
  });

  it('clears tokens and calls onLogout when the server refuses the refresh token', async () => {
    mockGetRefreshToken.mockResolvedValue('stale-refresh');
    const onLogout = jest.fn();
    setOnLogout(onLogout);

    (fetch as jest.Mock)
      .mockResolvedValueOnce(mockResponse({}, 401, false))     // original
      .mockResolvedValueOnce(mockResponse({}, 401, false));    // refresh refused

    await expect(api.get('/protected')).rejects.toMatchObject({ status: 401 });

    expect(mockClearTokens).toHaveBeenCalled();
    expect(onLogout).toHaveBeenCalled();
  });

  // Only the server's "no" (401) ends a session. These say nothing about it.
  it.each([429, 500, 502, 503])('keeps the session when the refresh is answered with %i', async (status) => {
    mockGetRefreshToken.mockResolvedValue('refresh-token');
    const onLogout = jest.fn();
    setOnLogout(onLogout);
    (fetch as jest.Mock)
      .mockResolvedValueOnce(mockResponse({}, 401, false))
      .mockResolvedValueOnce(mockResponse({ message: 'Busy' }, status, false));

    await expect(api.get('/protected')).rejects.toMatchObject({ status, message: 'Busy' });

    expect(mockClearTokens).not.toHaveBeenCalled();
    expect(onLogout).not.toHaveBeenCalled();
  });

  it('keeps the session when the refresh gets no answer', async () => {
    mockGetRefreshToken.mockResolvedValue('refresh-token');
    const onLogout = jest.fn();
    setOnLogout(onLogout);
    (fetch as jest.Mock)
      .mockResolvedValueOnce(mockResponse({}, 401, false))
      .mockRejectedValueOnce(new TypeError('Network request failed'));

    await expect(api.get('/protected')).rejects.toMatchObject({
      status: 0,
      message: 'Network error. Please check your connection.',
    });

    expect(mockClearTokens).not.toHaveBeenCalled();
    expect(onLogout).not.toHaveBeenCalled();
  });

  it('does not bring back a session that was signed out during the refresh', async () => {
    mockGetRefreshToken.mockResolvedValueOnce('refresh-token').mockResolvedValue(null);
    (fetch as jest.Mock)
      .mockResolvedValueOnce(mockResponse({}, 401, false))
      .mockResolvedValueOnce(mockResponse({ accessToken: 'new-access', refreshToken: 'new-refresh' }));

    await expect(api.get('/protected')).rejects.toMatchObject({ status: 401 });

    expect(mockSaveTokens).not.toHaveBeenCalled();
  });

  it.each([200, 401])('leaves whoever signed in during the refresh alone when it is answered with %i', async (status) => {
    mockGetRefreshToken.mockResolvedValueOnce('refresh-token').mockResolvedValue('of-somebody-else');
    const onLogout = jest.fn();
    setOnLogout(onLogout);
    (fetch as jest.Mock)
      .mockResolvedValueOnce(mockResponse({}, 401, false))
      .mockResolvedValueOnce(mockResponse({ accessToken: 'new-access', refreshToken: 'new-refresh' }, status));

    await expect(api.post('/deliveries', {})).rejects.toMatchObject({ status: 401 });

    expect(mockSaveTokens).not.toHaveBeenCalled();
    expect(mockClearTokens).not.toHaveBeenCalled();
    expect(onLogout).not.toHaveBeenCalled();
    // Nor is the old request repeated in their name.
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('does not wait for a refresh longer than for any other request', async () => {
    mockGetRefreshToken.mockResolvedValue('refresh-token');
    (fetch as jest.Mock)
      .mockResolvedValueOnce(mockResponse({}, 401, false))
      .mockImplementationOnce(
        (_url, { signal }) =>
          new Promise((_resolve, reject) => {
            signal.addEventListener('abort', () =>
              reject(Object.assign(new Error('aborted'), { name: 'AbortError' })),
            );
          }),
      );
    jest.useFakeTimers();

    const answer = expect(api.get('/protected')).rejects.toMatchObject({
      status: 0,
      message: 'Request timed out',
    });
    await jest.advanceTimersByTimeAsync(5000);
    await answer;
    jest.useRealTimers();

    expect(mockClearTokens).not.toHaveBeenCalled();
  });

  it('refreshes once for requests that are refused together', async () => {
    mockGetRefreshToken.mockResolvedValue('refresh-token');
    mockSaveTokens.mockImplementation(async (access) => mockGetAccessToken.mockResolvedValue(access));
    (fetch as jest.Mock).mockImplementation(async (url, { headers }) =>
      url.endsWith('/auth/refresh')
        ? mockResponse({ accessToken: 'new-access', refreshToken: 'new-refresh' })
        : headers.Authorization === 'Bearer new-access'
          ? mockResponse({ data: 'ok' })
          : mockResponse({}, 401, false),
    );

    await expect(Promise.all([api.get('/a'), api.get('/b'), api.get('/c')])).resolves.toEqual(['ok', 'ok', 'ok']);

    const refreshes = (fetch as jest.Mock).mock.calls.filter(([url]) => url.endsWith('/auth/refresh'));
    expect(refreshes).toHaveLength(1);
  });

  it('tries the refresh again with the next request after it failed for a moment', async () => {
    mockGetRefreshToken.mockResolvedValue('refresh-token');
    (fetch as jest.Mock)
      .mockResolvedValueOnce(mockResponse({}, 401, false))
      .mockResolvedValueOnce(mockResponse({}, 502, false))
      .mockResolvedValueOnce(mockResponse({}, 401, false))
      .mockResolvedValueOnce(mockResponse({ accessToken: 'new-access', refreshToken: 'new-refresh' }))
      .mockResolvedValueOnce(mockResponse({ data: 'ok' }));

    await expect(api.get('/protected')).rejects.toMatchObject({ status: 502 });

    await expect(api.get('/protected')).resolves.toBe('ok');
  });

  it('repeats a request only once, also when it is refused again', async () => {
    mockGetRefreshToken.mockResolvedValue('refresh-token');
    (fetch as jest.Mock)
      .mockResolvedValueOnce(mockResponse({}, 401, false))
      .mockResolvedValueOnce(mockResponse({ accessToken: 'new-access', refreshToken: 'new-refresh' }))
      .mockResolvedValue(mockResponse({ message: 'Not yours' }, 401, false));

    await expect(api.get('/protected')).rejects.toMatchObject({ status: 401, message: 'Not yours' });

    expect(fetch).toHaveBeenCalledTimes(3);
    expect(mockClearTokens).not.toHaveBeenCalled();
  });

  it('does not trigger refresh flow when skipAuth is true', async () => {
    (fetch as jest.Mock).mockResolvedValue(mockResponse({ message: 'Unauthorized' }, 401, false));

    await expect(api.post('/auth/login', {}, { skipAuth: true })).rejects.toMatchObject({
      status: 401,
    });

    // refresh token should never be checked
    expect(mockGetRefreshToken).not.toHaveBeenCalled();
    expect(mockClearTokens).not.toHaveBeenCalled();
  });

  it('leaves the session alone when a 401 names another reason', async () => {
    // A wrong handoff code. Sent again after a refresh, it would count as a second wrong try.
    mockGetRefreshToken.mockResolvedValue('refresh-token');
    const onLogout = jest.fn();
    setOnLogout(onLogout);
    (fetch as jest.Mock).mockResolvedValue(
      mockResponse({ message: 'Invalid handoff code.', code: 'HANDOFF_INVALID_CODE' }, 401, false),
    );

    await expect(api.post('/deliveries/d-1/confirm-handoff', { code: '000000' })).rejects.toMatchObject({
      status: 401,
      code: 'HANDOFF_INVALID_CODE',
      message: 'Invalid handoff code.',
    });

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(mockClearTokens).not.toHaveBeenCalled();
    expect(onLogout).not.toHaveBeenCalled();
  });

  it('unwraps data envelope from refresh response when present', async () => {
    mockGetRefreshToken.mockResolvedValue('refresh-token');

    (fetch as jest.Mock)
      .mockResolvedValueOnce(mockResponse({}, 401, false))
      .mockResolvedValueOnce(
        mockResponse({ data: { accessToken: 'new-access', refreshToken: 'new-refresh' } }, 200),
      )
      .mockResolvedValueOnce(mockResponse({ data: 'ok' }, 200));

    await api.get('/protected');

    expect(mockSaveTokens).toHaveBeenCalledWith('new-access', 'new-refresh');
  });
});
