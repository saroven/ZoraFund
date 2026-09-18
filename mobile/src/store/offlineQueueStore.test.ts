import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { QueuedMutation } from '../api/batchSync';

const mocks = vi.hoisted(() => ({
  syncBatch: vi.fn(),
  uploadReceipt: vi.fn(),
  network: { isConnected: true },
  storage: new Map<string, string>(),
}));

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: (k: string) => Promise.resolve(mocks.storage.get(k) ?? null),
    setItem: (k: string, v: string) => {
      mocks.storage.set(k, v);
      return Promise.resolve();
    },
    removeItem: (k: string) => {
      mocks.storage.delete(k);
      return Promise.resolve();
    },
  },
}));

// Also keeps the real api client (and its netinfo dependency) out of the graph.
vi.mock('../api/client', () => ({
  api: { syncBatch: mocks.syncBatch, uploadReceipt: mocks.uploadReceipt },
}));

vi.mock('./networkStore', () => ({
  useNetworkStore: { getState: () => mocks.network },
}));

// cacheEncryption pulls in expo-crypto/expo-secure-store, which reach into
// expo-modules-core's native JSI installer at import time and crash vitest
// (same class of problem as netinfo/expo-image-manipulator in client.test.ts).
// Identity stub keeps every existing assertion against plaintext JSON in
// mocks.storage valid — real encrypt/decrypt behavior has its own test file.
vi.mock('../utils/cacheEncryption', () => ({
  encryptForStorage: async (s: string) => s,
  decryptFromStorage: async (s: string) => s,
}));

import { useOfflineQueueStore, MAX_RETRIES, MAX_QUEUE_SIZE } from './offlineQueueStore';

const QUEUE_STORAGE_KEY = 'zorafund_offline_mutations_queue';
const OWNER = 'user-1';

let now = 1_700_000_000_000;

const store = () => useOfflineQueueStore.getState();

function mutation(overrides: Partial<QueuedMutation> = {}): QueuedMutation {
  return {
    client_id: 'client-1',
    entity: 'transaction',
    action: 'create',
    payload: { amount: 100 },
    createdAt: new Date(now).toISOString(),
    retryCount: 0,
    ...overrides,
  };
}

/** Queue while offline so the auto-flush in enqueueMutation stays out of the way. */
async function enqueueWhileOffline(
  overrides: Partial<Pick<QueuedMutation, 'entity' | 'action' | 'payload'>> = {}
): Promise<string> {
  mocks.network.isConnected = false;
  const id = await store().enqueueMutation({
    entity: 'transaction',
    action: 'create',
    payload: { amount: 100 },
    ...overrides,
  });
  mocks.network.isConnected = true;
  return id;
}

describe('offlineQueueStore', () => {
  beforeEach(async () => {
    // Backoff deadlines live in module scope, so the clock only moves forward.
    now += 600_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    mocks.storage.clear();
    mocks.syncBatch.mockReset();
    mocks.uploadReceipt.mockReset();
    mocks.network.isConnected = true;
    // clearQueue also resets the module-level backoff counters.
    await store().clearQueue();
    store().setOwner(OWNER);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('enqueueing', () => {
    it('stamps queued mutations and persists them against the owner', async () => {
      const clientId = await enqueueWhileOffline();

      const queue = store().queue;
      expect(queue).toHaveLength(1);
      expect(queue[0].client_id).toBe(clientId);
      expect(queue[0].retryCount).toBe(0);

      const persisted = JSON.parse(mocks.storage.get(QUEUE_STORAGE_KEY)!);
      expect(persisted.owner).toBe(OWNER);
      expect(persisted.queue).toHaveLength(1);
    });

    it('refuses to grow past the hard queue bound', async () => {
      useOfflineQueueStore.setState({
        queue: Array.from({ length: MAX_QUEUE_SIZE }, (_, i) =>
          mutation({ client_id: `c-${i}` })
        ),
      });

      await expect(enqueueWhileOffline()).rejects.toThrow(/queue is full/i);
    });
  });

  describe('flush guards', () => {
    it('never flushes a queue with no pinned owner', async () => {
      await enqueueWhileOffline();
      useOfflineQueueStore.setState({ ownerUserId: null });

      const result = await store().flushQueue();

      // Flushing ownerless would send one user's mutations under whatever
      // token happens to be active — it must not reach the network at all.
      expect(mocks.syncBatch).not.toHaveBeenCalled();
      expect(result.processedCount).toBe(0);
      expect(store().queue).toHaveLength(1);
    });

    it('does not flush while offline', async () => {
      await enqueueWhileOffline();
      mocks.network.isConnected = false;

      await store().flushQueue();

      expect(mocks.syncBatch).not.toHaveBeenCalled();
    });

    it('drops another owner queue instead of adopting it on owner switch', async () => {
      await enqueueWhileOffline();
      expect(store().queue).toHaveLength(1);

      store().setOwner('user-2');

      expect(store().queue).toHaveLength(0);
      expect(mocks.storage.has(QUEUE_STORAGE_KEY)).toBe(false);
    });
  });

  describe('flushing', () => {
    it('clears the queue and reports synced entities on success', async () => {
      await enqueueWhileOffline({ entity: 'transaction' });
      await enqueueWhileOffline({ entity: 'account' });
      mocks.syncBatch.mockResolvedValue({ data: { results: [] } });

      const result = await store().flushQueue();

      expect(result.processedCount).toBe(2);
      expect(result.failedCount).toBe(0);
      expect(result.syncedEntities.sort()).toEqual(['account', 'transaction']);
      expect(store().queue).toHaveLength(0);
    });

    it('keeps server-rejected mutations queued with an incremented retry count', async () => {
      useOfflineQueueStore.setState({
        queue: [mutation({ client_id: 'ok-1' }), mutation({ client_id: 'bad-1' })],
      });
      mocks.syncBatch.mockResolvedValue({
        data: {
          results: [
            { client_id: 'ok-1', status: 'success', server_id: 'srv-1' },
            { client_id: 'bad-1', status: 'failed' },
          ],
        },
      });

      const result = await store().flushQueue();

      expect(result.processedCount).toBe(1);
      expect(store().queue).toHaveLength(1);
      expect(store().queue[0].client_id).toBe('bad-1');
      expect(store().queue[0].retryCount).toBe(1);
    });

    it('parks a mutation in the dead letter once it exhausts its retries', async () => {
      useOfflineQueueStore.setState({
        queue: [mutation({ client_id: 'doomed', retryCount: MAX_RETRIES - 1 })],
      });
      mocks.syncBatch.mockResolvedValue({
        data: { results: [{ client_id: 'doomed', status: 'failed' }] },
      });

      const result = await store().flushQueue();

      // Parked rather than retried forever, and no longer in the live queue.
      expect(store().queue).toHaveLength(0);
      expect(store().deadLetter).toHaveLength(1);
      expect(store().deadLetter[0].client_id).toBe('doomed');
      expect(result.deadLetterCount).toBe(1);
    });
  });

  describe('backoff', () => {
    it('backs off after a failed flush and honours force to bypass it', async () => {
      await enqueueWhileOffline();
      mocks.syncBatch.mockRejectedValue(new Error('sync exploded'));

      await store().flushQueue();
      expect(mocks.syncBatch).toHaveBeenCalledTimes(1);

      // Inside the backoff window the queue must stay put.
      await store().flushQueue();
      expect(mocks.syncBatch).toHaveBeenCalledTimes(1);

      await store().flushQueue({ force: true });
      expect(mocks.syncBatch).toHaveBeenCalledTimes(2);
    });

    it('escalates the delay across consecutive failures', async () => {
      await enqueueWhileOffline();
      mocks.syncBatch.mockRejectedValue(new Error('sync exploded'));

      await store().flushQueue();
      now += 5_001; // first window (5s) elapses
      await store().flushQueue();
      expect(mocks.syncBatch).toHaveBeenCalledTimes(2);

      // Second failure doubles the window, so the same wait is no longer enough.
      now += 5_001;
      await store().flushQueue();
      expect(mocks.syncBatch).toHaveBeenCalledTimes(2);

      now += 5_001;
      await store().flushQueue();
      expect(mocks.syncBatch).toHaveBeenCalledTimes(3);
    });

    it('prefers the server Retry-After over its own backoff curve', async () => {
      await enqueueWhileOffline();
      const rateLimited = Object.assign(new Error('Too many requests'), {
        status: 429,
        retryAfterMs: 90_000,
      });
      mocks.syncBatch.mockRejectedValue(rateLimited);

      await store().flushQueue();

      now += 60_000; // past the 5s default curve, still inside the server's window
      await store().flushQueue();
      expect(mocks.syncBatch).toHaveBeenCalledTimes(1);

      now += 31_000;
      await store().flushQueue();
      expect(mocks.syncBatch).toHaveBeenCalledTimes(2);
    });
  });

  describe('restoring from storage', () => {
    it('adopts a persisted queue belonging to the same owner', async () => {
      mocks.storage.set(
        QUEUE_STORAGE_KEY,
        JSON.stringify({ owner: OWNER, queue: [mutation({ client_id: 'mine' })] })
      );

      await store().loadQueue(OWNER);

      expect(store().queue).toHaveLength(1);
      expect(store().queue[0].client_id).toBe('mine');
    });

    it('discards a persisted queue belonging to a different user', async () => {
      mocks.storage.set(
        QUEUE_STORAGE_KEY,
        JSON.stringify({ owner: 'someone-else', queue: [mutation({ client_id: 'theirs' })] })
      );

      await store().loadQueue(OWNER);

      // Shared-device safety: another account's pending writes must never be
      // replayed under this session.
      expect(store().queue).toHaveLength(0);
      expect(store().ownerUserId).toBe(OWNER);
    });

    it('adopts a legacy unowned queue for the current user', async () => {
      mocks.storage.set(QUEUE_STORAGE_KEY, JSON.stringify([mutation({ client_id: 'legacy' })]));

      await store().loadQueue(OWNER);

      expect(store().queue).toHaveLength(1);
      expect(store().ownerUserId).toBe(OWNER);
    });
  });

  it('clearQueue wipes queue, dead letter and owner', async () => {
    await enqueueWhileOffline();
    useOfflineQueueStore.setState({ deadLetter: [mutation({ client_id: 'dead' })] });

    await store().clearQueue();

    expect(store().queue).toHaveLength(0);
    expect(store().deadLetter).toHaveLength(0);
    expect(store().ownerUserId).toBeNull();
    expect(mocks.storage.has(QUEUE_STORAGE_KEY)).toBe(false);
  });
});
