import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';

vi.mock('../config/env', () => ({
  getApiBaseUrl: () => 'https://api.test.local',
}));

// Pulled in transitively via receiptPicker; never exercised by these tests,
// but each one crashes the runner at import time if left unstubbed. netinfo
// declares "react-native": "src/index.ts", so the resolver hands vitest raw
// untransformed TypeScript; expo-image-manipulator's JS entry reaches into
// expo-modules-core's native JSI installer, which vitest never provides.
vi.mock('@react-native-community/netinfo', () => ({
  default: { addEventListener: vi.fn(), fetch: vi.fn() },
}));
vi.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: vi.fn(),
  launchImageLibraryAsync: vi.fn(),
}));
vi.mock('expo-file-system', () => ({
  cacheDirectory: 'file:///cache/',
  documentDirectory: 'file:///documents/',
  deleteAsync: vi.fn(),
}));
// Its JS entry reaches into expo-modules-core's native JSI installer at
// import time (globalThis.expo.EventEmitter), which doesn't exist under
// vitest regardless of whether any test actually calls it.
vi.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate: vi.fn() },
  SaveFormat: { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' },
}));

import {
  ZoraFundApiClient,
  setAuthTokenProvider,
  setUnauthorizedHandler,
  type ApiError,
} from './client';

const BASE_URL = 'https://api.test.local';

function jsonResponse(init: {
  status?: number;
  body?: unknown;
  headers?: Record<string, string>;
}): Response {
  const status = init.status ?? 200;
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get: (key: string) => init.headers?.[key] ?? null },
    json: async () => init.body ?? null,
  } as unknown as Response;
}

function lastRequestHeaders(mock: Mock): Record<string, string> {
  return mock.mock.calls[0][1].headers as Record<string, string>;
}

let fetchMock: Mock;
let now = 1_700_000_000_000;

describe('ZoraFundApiClient.request', () => {
  let client: ZoraFundApiClient;

  beforeEach(() => {
    // The 401 dedupe deadline lives in module scope and survives between
    // tests, so the clock only ever moves forward — each test starts well
    // past any window a previous one armed.
    now += 60_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    fetchMock = vi.fn().mockResolvedValue(jsonResponse({ body: { data: 'ok' } }));
    (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
    client = new ZoraFundApiClient(BASE_URL);
    setAuthTokenProvider(() => null);
    setUnauthorizedHandler(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('headers', () => {
    it('attaches the bearer token from the registered provider', async () => {
      setAuthTokenProvider(() => 'token-abc');

      await client.request('/api/v1/accounts');

      expect(lastRequestHeaders(fetchMock).Authorization).toBe('Bearer token-abc');
    });

    it('omits Authorization entirely when no token is available', async () => {
      await client.request('/api/v1/app/config');

      expect(lastRequestHeaders(fetchMock)).not.toHaveProperty('Authorization');
    });

    it('injects an Idempotency-Key only when the call requires one', async () => {
      await client.request('/api/v1/transactions', { method: 'POST' });
      expect(lastRequestHeaders(fetchMock)).not.toHaveProperty('Idempotency-Key');

      fetchMock.mockClear();
      await client.request('/api/v1/transactions', { method: 'POST' }, true);

      const key = lastRequestHeaders(fetchMock)['Idempotency-Key'];
      expect(key).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    });

    it('never overwrites an Idempotency-Key supplied by the caller', async () => {
      await client.request(
        '/api/v1/transactions',
        { method: 'POST', headers: { 'Idempotency-Key': 'caller-owned-key' } },
        true
      );

      expect(lastRequestHeaders(fetchMock)['Idempotency-Key']).toBe('caller-owned-key');
    });

    it('drops Content-Type for FormData so the runtime can set the multipart boundary', async () => {
      const body = new FormData();
      body.append('amount', '100');

      await client.request('/api/v1/transactions', { method: 'POST', body });

      expect(lastRequestHeaders(fetchMock)).not.toHaveProperty('Content-Type');
    });

    it('keeps the JSON Content-Type for ordinary bodies', async () => {
      await client.request('/api/v1/transactions', {
        method: 'POST',
        body: JSON.stringify({ amount: 100 }),
      });

      expect(lastRequestHeaders(fetchMock)['Content-Type']).toBe('application/json');
    });
  });

  describe('401 handling', () => {
    beforeEach(() => {
      setAuthTokenProvider(() => 'token-abc');
    });

    it('notifies the unauthorized handler and revokes the session server-side', async () => {
      const onUnauthorized = vi.fn();
      setUnauthorizedHandler(onUnauthorized);
      fetchMock.mockResolvedValue(jsonResponse({ status: 401 }));

      await expect(client.request('/api/v1/accounts')).rejects.toThrow(/session has expired/i);

      expect(onUnauthorized).toHaveBeenCalledTimes(1);
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(fetchMock.mock.calls[1][0]).toBe(`${BASE_URL}/api/v1/auth/logout`);
    });

    it('collapses a burst of 401s into a single logout', async () => {
      const onUnauthorized = vi.fn();
      setUnauthorizedHandler(onUnauthorized);
      fetchMock.mockResolvedValue(jsonResponse({ status: 401 }));

      // Several in-flight queries failing at once must not each log the user out.
      await expect(client.request('/api/v1/accounts')).rejects.toThrow();
      await expect(client.request('/api/v1/budgets')).rejects.toThrow();
      await expect(client.request('/api/v1/goals')).rejects.toThrow();

      expect(onUnauthorized).toHaveBeenCalledTimes(1);
    });

    it('notifies again once the dedupe window has elapsed', async () => {
      const onUnauthorized = vi.fn();
      setUnauthorizedHandler(onUnauthorized);
      fetchMock.mockResolvedValue(jsonResponse({ status: 401 }));

      await expect(client.request('/api/v1/accounts')).rejects.toThrow();
      now += 10_001;
      await expect(client.request('/api/v1/accounts')).rejects.toThrow();

      expect(onUnauthorized).toHaveBeenCalledTimes(2);
    });
  });

  describe('error surfacing', () => {
    it('carries status and field errors through as an ApiError', async () => {
      fetchMock.mockResolvedValue(
        jsonResponse({
          status: 422,
          body: { message: 'Validation failed', errors: { amount: ['Amount is required'] } },
        })
      );

      const error = (await client.request('/api/v1/transactions').catch((e) => e)) as ApiError;

      expect(error.message).toBe('Validation failed');
      expect(error.status).toBe(422);
      expect(error.errors).toEqual({ amount: ['Amount is required'] });
    });

    it('falls back to a status-based message when the body carries none', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ status: 500, body: {} }));

      const error = (await client.request('/api/v1/accounts').catch((e) => e)) as ApiError;

      expect(error.message).toBe('Request failed with status 500');
      expect(error.status).toBe(500);
    });

    it('reads a numeric Retry-After on 429 as milliseconds', async () => {
      fetchMock.mockResolvedValue(
        jsonResponse({ status: 429, body: { message: 'Too many' }, headers: { 'Retry-After': '30' } })
      );

      const error = (await client.request('/api/v1/transactions').catch((e) => e)) as ApiError;

      expect(error.retryAfterMs).toBe(30_000);
    });

    it('reads an HTTP-date Retry-After as the remaining wait', async () => {
      const inTwoMinutes = new Date(now + 120_000).toUTCString();
      fetchMock.mockResolvedValue(
        jsonResponse({ status: 429, body: {}, headers: { 'Retry-After': inTwoMinutes } })
      );

      const error = (await client.request('/api/v1/transactions').catch((e) => e)) as ApiError;

      // toUTCString drops sub-second precision, so allow a one-second band.
      expect(error.retryAfterMs).toBeGreaterThan(118_000);
      expect(error.retryAfterMs).toBeLessThanOrEqual(120_000);
    });

    it('leaves retryAfterMs unset when the header is unparseable', async () => {
      fetchMock.mockResolvedValue(
        jsonResponse({ status: 429, body: {}, headers: { 'Retry-After': 'whenever' } })
      );

      const error = (await client.request('/api/v1/transactions').catch((e) => e)) as ApiError;

      expect(error.retryAfterMs).toBeUndefined();
    });

    it('does not attach retryAfterMs to non-429 failures', async () => {
      fetchMock.mockResolvedValue(
        jsonResponse({ status: 503, body: {}, headers: { 'Retry-After': '30' } })
      );

      const error = (await client.request('/api/v1/accounts').catch((e) => e)) as ApiError;

      expect(error.retryAfterMs).toBeUndefined();
    });
  });

  describe('transport failures', () => {
    it('reports a dropped connection in plain language', async () => {
      fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

      await expect(client.request('/api/v1/accounts')).rejects.toThrow(
        /Network request failed: Failed to fetch/
      );
    });

    it('distinguishes an aborted request as a timeout', async () => {
      const abortError = new Error('Aborted');
      abortError.name = 'AbortError';
      fetchMock.mockRejectedValue(abortError);

      await expect(client.request('/api/v1/accounts')).rejects.toThrow(/timed out/i);
    });
  });
});
