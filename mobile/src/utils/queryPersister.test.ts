import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';

const mocks = vi.hoisted(() => ({
  storage: new Map<string, string>(),
  decryptOverride: null as ((payload: string) => Promise<string | null>) | null,
}));

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getAllKeys: () => Promise.resolve(Array.from(mocks.storage.keys())),
    multiGet: (keys: string[]) =>
      Promise.resolve(keys.map((k) => [k, mocks.storage.get(k) ?? null] as [string, string | null])),
    multiSet: (pairs: [string, string][]) => {
      for (const [k, v] of pairs) mocks.storage.set(k, v);
      return Promise.resolve();
    },
    multiRemove: (keys: string[]) => {
      for (const k of keys) mocks.storage.delete(k);
      return Promise.resolve();
    },
    removeItem: (k: string) => {
      mocks.storage.delete(k);
      return Promise.resolve();
    },
  },
}));

// Identity stub — real encrypt/decrypt behavior (round-trips, tampering,
// nonce randomness) is covered in cacheEncryption.test.ts. Here we're only
// verifying the persister's own logic: whitelisting, TTL, owner-scoping,
// eviction, and legacy-entry cleanup.
vi.mock('./cacheEncryption', () => ({
  encryptForStorage: async (s: string) => s,
  decryptFromStorage: async (s: string) =>
    mocks.decryptOverride ? mocks.decryptOverride(s) : s,
}));

import {
  restoreQueryCache,
  setupQueryCachePersister,
  setQueryCacheOwner,
  clearQueryCache,
} from './queryPersister';

function newClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

async function persistAndTeardown(queryClient: QueryClient, key: unknown[], data: unknown) {
  const teardown = setupQueryCachePersister(queryClient);
  queryClient.setQueryData(key, data);
  await vi.advanceTimersByTimeAsync(2000);
  teardown();
}

describe('queryPersister', () => {
  beforeEach(() => {
    mocks.storage.clear();
    mocks.decryptOverride = null;
    setQueryCacheOwner(null);
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('persists a whitelisted query and restores it into a fresh client', async () => {
    const client = newClient();
    const data = { score: 82, grade: 'B' };
    await persistAndTeardown(client, ['health-score'], data);

    expect(mocks.storage.size).toBe(1);
    const [raw] = Array.from(mocks.storage.values());
    const entry = JSON.parse(raw);
    expect(entry.encryptedData).toBe(JSON.stringify(data));
    expect(entry.queryKey).toEqual(['health-score']);

    const fresh = newClient();
    await restoreQueryCache(fresh);
    expect(fresh.getQueryData(['health-score'])).toEqual(data);
  });

  it('restores the original fetch time, not the restore time, so staleTime still triggers a refetch', async () => {
    const client = newClient();
    await persistAndTeardown(client, ['health-diagnostics', undefined], { items: [] });
    const [raw] = Array.from(mocks.storage.values());
    const persistedAt = JSON.parse(raw).timestamp;

    await vi.advanceTimersByTimeAsync(5 * 60 * 1000);

    const fresh = newClient();
    await restoreQueryCache(fresh);

    expect(fresh.getQueryState(['health-diagnostics', undefined])?.dataUpdatedAt).toBe(persistedAt);
  });

  it('does not persist a query key outside the whitelist', async () => {
    const client = newClient();
    await persistAndTeardown(client, ['not-a-tracked-domain'], { foo: 'bar' });
    expect(mocks.storage.size).toBe(0);
  });

  it('does not persist entity reads served by the offline SQLite store', async () => {
    const client = newClient();
    await persistAndTeardown(client, ['accounts'], { accounts: [] });
    await persistAndTeardown(client, ['transactions'], { pages: [] });
    await persistAndTeardown(client, ['budgets'], { budgets: [] });
    await persistAndTeardown(client, ['debts'], { debts: [] });
    await persistAndTeardown(client, ['goals'], { goals: [] });
    expect(mocks.storage.size).toBe(0);
  });

  it('evicts an entry that fails to decrypt (corruption, tampering, or wrong key)', async () => {
    const client = newClient();
    await persistAndTeardown(client, ['notification-rules'], { rules: [] });
    expect(mocks.storage.size).toBe(1);

    mocks.decryptOverride = async () => null;
    const fresh = newClient();
    await restoreQueryCache(fresh);

    expect(fresh.getQueryData(['notification-rules'])).toBeUndefined();
    expect(mocks.storage.size).toBe(0);
  });

  it('does not restore an entry scoped to a different owner', async () => {
    setQueryCacheOwner('user-a');
    const client = newClient();
    await persistAndTeardown(client, ['health-score'], { score: 70 });

    setQueryCacheOwner('user-b');
    const fresh = newClient();
    await restoreQueryCache(fresh);

    expect(fresh.getQueryData(['health-score'])).toBeUndefined();
  });

  it('clearQueryCache removes every persisted entry', async () => {
    const client = newClient();
    await persistAndTeardown(client, ['health-diagnostics'], { items: [] });
    expect(mocks.storage.size).toBe(1);

    await clearQueryCache();

    expect(mocks.storage.size).toBe(0);
  });
});
