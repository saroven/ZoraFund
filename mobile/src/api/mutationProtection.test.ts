import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { generateUuid } from '../utils/uuid';

vi.mock('../config/env', () => ({ getApiBaseUrl: () => 'https://api.test.local' }));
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
vi.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate: vi.fn() },
  SaveFormat: { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' },
}));

import { ZoraFundApiClient } from './client';

function okResponse(): Response {
  return {
    status: 200,
    ok: true,
    headers: { get: () => null },
    json: async () => ({ data: { id: 'tx-1' } }),
  } as unknown as Response;
}

function sentKeys(fetchMock: Mock): string[] {
  return fetchMock.mock.calls.map(
    (call) => (call[1].headers as Record<string, string>)['Idempotency-Key']
  );
}

describe('Financial mutation safeguards — idempotency keys', () => {
  let client: ZoraFundApiClient;
  let fetchMock: Mock;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(okResponse());
    (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
    client = new ZoraFundApiClient('https://api.test.local');
  });

  it('generates distinct UUID v4 keys for separate submissions', () => {
    const first = generateUuid();
    const second = generateUuid();

    expect(first).not.toBe(second);
    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  });

  it('reuses the caller key across retries so the server can collapse duplicates', async () => {
    // The screen holds one key per submission in a ref; retrying after a
    // failure must present the same key, otherwise the retry books a second
    // transaction instead of being recognised as the same one.
    const submissionKey = generateUuid();

    await client.createTransaction({ amount: 100 } as never, submissionKey);
    await client.createTransaction({ amount: 100 } as never, submissionKey);

    expect(sentKeys(fetchMock)).toEqual([submissionKey, submissionKey]);
  });

  it('issues a key even when the caller supplies none', async () => {
    await client.createTransaction({ amount: 100 } as never);

    const [key] = sentKeys(fetchMock);
    expect(key).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  });

  it('gives genuinely separate submissions different keys', async () => {
    await client.createTransaction({ amount: 100 } as never);
    await client.createTransaction({ amount: 250 } as never);

    const [first, second] = sentKeys(fetchMock);
    expect(first).not.toBe(second);
  });

  it('keeps the key on receipt uploads while leaving the multipart boundary to the runtime', async () => {
    const submissionKey = generateUuid();
    const body = new FormData();
    body.append('amount', '100');

    await client.createTransaction(body, submissionKey);

    const headers = fetchMock.mock.calls[0][1].headers as Record<string, string>;
    expect(headers['Idempotency-Key']).toBe(submissionKey);
    expect(headers).not.toHaveProperty('Content-Type');
  });
});
