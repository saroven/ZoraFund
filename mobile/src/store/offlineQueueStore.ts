import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, type ApiError } from '../api/client';
import { buildBatchSyncPayload, type QueuedMutation } from '../api/batchSync';
import { generateUuid } from '../utils/uuid';
import { encryptForStorage, decryptFromStorage } from '../utils/cacheEncryption';
import { useNetworkStore } from './networkStore';

export type { QueuedMutation };

export interface FlushResult {
  processedCount: number;
  failedCount: number;
  deadLetterCount: number;
  syncedEntities: string[];
}

interface OfflineQueueState {
  queue: QueuedMutation[];
  /** Mutations that exhausted retries. Surfaced for manual review, never auto-retried. */
  deadLetter: QueuedMutation[];
  isFlushing: boolean;
  /** User id that owns the queued mutations. Never flush user A's queue as user B. */
  ownerUserId: string | null;
  setOwner: (userId: string | null) => void;
  enqueueMutation: (mutation: Omit<QueuedMutation, 'client_id' | 'createdAt' | 'retryCount'>) => Promise<string>;
  flushQueue: (options?: { force?: boolean }) => Promise<FlushResult>;
  loadQueue: (userId?: string | null) => Promise<void>;
  clearQueue: () => Promise<void>;
}

const QUEUE_STORAGE_KEY = 'zorafund_offline_mutations_queue';
const DEAD_LETTER_STORAGE_KEY = 'zorafund_offline_mutations_dead_letter';

/** Hard bound: offline-forever must not grow AsyncStorage without limit. */
export const MAX_QUEUE_SIZE = 100;
/** After this many failed flushes a mutation is parked, not retried forever. */
export const MAX_RETRIES = 10;
const MAX_DEAD_LETTER = 20;
const BASE_BACKOFF_MS = 5000;
const MAX_BACKOFF_MS = 5 * 60 * 1000;

let nextRetryAt: number | null = null;
let consecutiveFailures = 0;

interface PersistedQueue {
  owner: string | null;
  queue: QueuedMutation[];
}

async function persist(owner: string | null, queue: QueuedMutation[]): Promise<void> {
  try {
    if (queue.length === 0) {
      await AsyncStorage.removeItem(QUEUE_STORAGE_KEY);
      return;
    }
    const doc: PersistedQueue = { owner, queue };
    // Queued mutations carry real amounts/descriptions/categories — encrypt
    // before they hit AsyncStorage's plaintext-on-disk storage.
    const encrypted = await encryptForStorage(JSON.stringify(doc));
    if (encrypted === null) {
      console.warn('Failed to encrypt offline mutation queue; not persisting this update.');
      return;
    }
    await AsyncStorage.setItem(QUEUE_STORAGE_KEY, encrypted);
  } catch (e) {
    console.warn('Failed to persist offline mutation queue:', e);
  }
}

function backoffDelayMs(apiRetryAfterMs?: number): number {
  if (apiRetryAfterMs !== undefined && Number.isFinite(apiRetryAfterMs)) {
    return Math.min(Math.max(apiRetryAfterMs, 1000), MAX_BACKOFF_MS);
  }
  consecutiveFailures += 1;
  return Math.min(BASE_BACKOFF_MS * 2 ** (consecutiveFailures - 1), MAX_BACKOFF_MS);
}

export const useOfflineQueueStore = create<OfflineQueueState>((set, get) => ({
  queue: [],
  deadLetter: [],
  isFlushing: false,
  ownerUserId: null,

  setOwner: (userId) => {
    const prev = get().ownerUserId;
    if (prev === userId) return;
    // Owner switch (login/logout/account change): the previous owner's
    // queued mutations must not be visible or flushable under the new owner.
    set({ ownerUserId: userId, queue: [] });
    void AsyncStorage.removeItem(QUEUE_STORAGE_KEY).catch(() => {});
  },

  enqueueMutation: async (item) => {
    const { queue, ownerUserId } = get();
    if (queue.length >= MAX_QUEUE_SIZE) {
      throw new Error(
        `Offline queue is full (${MAX_QUEUE_SIZE} pending). Reconnect to sync before queuing more.`
      );
    }
    const client_id = generateUuid();
    const newMutation: QueuedMutation = {
      ...item,
      client_id,
      createdAt: new Date().toISOString(),
      retryCount: 0,
    };

    const updatedQueue = [...queue, newMutation];
    set({ queue: updatedQueue });
    await persist(ownerUserId, updatedQueue);

    // Auto-attempt flush if network is active
    if (useNetworkStore.getState().isConnected) {
      void get()
        .flushQueue()
        .catch(() => {});
    }

    return client_id;
  },

  flushQueue: async (options) => {
    const { queue, isFlushing, ownerUserId } = get();
    const empty: FlushResult = { processedCount: 0, failedCount: 0, deadLetterCount: get().deadLetter.length, syncedEntities: [] };
    if (queue.length === 0 || isFlushing) return empty;
    if (!useNetworkStore.getState().isConnected) return empty;
    // The queue is owned; without an owner (logged out) never flush —
    // the payload would be sent without (or with another user's) token.
    if (!ownerUserId) return empty;
    if (!options?.force && nextRetryAt !== null && Date.now() < nextRetryAt) return empty;

    set({ isFlushing: true });

    try {
      const response = await api.syncBatch(buildBatchSyncPayload(queue));
      consecutiveFailures = 0;
      nextRetryAt = null;

      const results = response.data?.results;
      const serverIdByClient = new Map<string, string>();
      if (Array.isArray(results)) {
        for (const r of results) {
          if (r.status === 'success' && r.client_id && r.server_id) {
            serverIdByClient.set(r.client_id, r.server_id);
          }
        }
      }

      let remaining: QueuedMutation[] = [];
      let processedCount = queue.length;
      if (Array.isArray(results) && results.length > 0) {
        const failedIds = new Set(
          results.filter((r) => r.status !== 'success' && r.client_id).map((r) => r.client_id as string)
        );
        remaining = queue
          .filter((q) => failedIds.has(q.client_id))
          .map((q) => ({ ...q, retryCount: (q.retryCount ?? 0) + 1 }));
        processedCount = queue.length - remaining.length;
      } else {
        remaining = queue.filter(
          (q) => q.receipt && (q.action === 'create' || q.action === 'update')
        );
        processedCount = queue.length - remaining.length;
      }

      for (const q of queue) {
        if (remaining.some((r) => r.client_id === q.client_id)) continue;
        if (!q.receipt || (q.action !== 'create' && q.action !== 'update')) continue;
        const serverId = serverIdByClient.get(q.client_id);
        if (!serverId) {
          remaining.push({ ...q, retryCount: (q.retryCount ?? 0) + 1 });
          continue;
        }
        try {
          await api.uploadReceipt(serverId, q.receipt.uri, q.receipt.filename, q.receipt.mimeType);
        } catch {
          remaining.push({ ...q, retryCount: (q.retryCount ?? 0) + 1 });
        }
      }

      // Park exhausted mutations in the dead letter instead of retrying forever.
      const freshDead = remaining.filter((q) => (q.retryCount ?? 0) >= MAX_RETRIES);
      if (freshDead.length > 0) {
        remaining = remaining.filter((q) => (q.retryCount ?? 0) < MAX_RETRIES);
        const deadLetter = [...get().deadLetter, ...freshDead].slice(-MAX_DEAD_LETTER);
        set({ deadLetter });
        try {
          const encrypted = await encryptForStorage(JSON.stringify(deadLetter));
          if (encrypted !== null) {
            await AsyncStorage.setItem(DEAD_LETTER_STORAGE_KEY, encrypted);
          }
        } catch (e) {
          console.warn('Failed to persist dead-letter mutations:', e);
        }
      }

      set({ queue: remaining, isFlushing: false });
      await persist(ownerUserId, remaining);

      const syncedEntities = Array.from(
        new Set(
          queue
            .filter((q) => !remaining.some((r) => r.client_id === q.client_id))
            .map((q) => q.entity)
        )
      );

      return {
        processedCount,
        failedCount: remaining.length,
        deadLetterCount: get().deadLetter.length,
        syncedEntities,
      };
    } catch (e) {
      const retryAfterMs = (e as ApiError)?.retryAfterMs;
      nextRetryAt = Date.now() + backoffDelayMs(retryAfterMs);
      console.warn('Batch sync flush failed:', e);
      set({ isFlushing: false });
      return {
        processedCount: 0,
        failedCount: get().queue.length,
        deadLetterCount: get().deadLetter.length,
        syncedEntities: [],
      };
    }
  },

  loadQueue: async (userId) => {
    try {
      const owner = userId ?? get().ownerUserId ?? null;
      const raw = await AsyncStorage.getItem(QUEUE_STORAGE_KEY);
      if (raw) {
        // A pre-encryption plaintext entry (or corrupted data) fails to
        // decrypt — treat it as unreadable rather than crash on JSON.parse.
        const json = await decryptFromStorage(raw);
        if (json) {
          const parsed = JSON.parse(json) as PersistedQueue | QueuedMutation[];
          // Legacy shape (bare array, pre-owner-scoping): adopt only when no
          // owner is pinned yet; otherwise it could be another user's queue.
          const doc: PersistedQueue = Array.isArray(parsed)
            ? { owner: null, queue: parsed }
            : parsed;
          if (Array.isArray(doc.queue) && (doc.owner === null || doc.owner === owner)) {
            set({ queue: doc.queue, ownerUserId: doc.owner ?? owner });
          } else {
            set({ queue: [], ownerUserId: owner });
          }
        } else {
          set({ queue: [], ownerUserId: owner });
          await AsyncStorage.removeItem(QUEUE_STORAGE_KEY).catch(() => {});
        }
      } else {
        set({ ownerUserId: owner });
      }
      const deadRaw = await AsyncStorage.getItem(DEAD_LETTER_STORAGE_KEY);
      if (deadRaw) {
        const deadJson = await decryptFromStorage(deadRaw);
        if (deadJson) {
          const dead = JSON.parse(deadJson) as QueuedMutation[];
          if (Array.isArray(dead)) set({ deadLetter: dead.slice(-MAX_DEAD_LETTER) });
        } else {
          await AsyncStorage.removeItem(DEAD_LETTER_STORAGE_KEY).catch(() => {});
        }
      }
    } catch (e) {
      console.warn('Failed to load offline queue:', e);
    }
  },

  clearQueue: async () => {
    nextRetryAt = null;
    consecutiveFailures = 0;
    set({ queue: [], deadLetter: [], ownerUserId: null });
    await AsyncStorage.removeItem(QUEUE_STORAGE_KEY).catch(() => {});
    await AsyncStorage.removeItem(DEAD_LETTER_STORAGE_KEY).catch(() => {});
  },
}));
