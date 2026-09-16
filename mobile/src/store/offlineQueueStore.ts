import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../api/client';
import { buildBatchSyncPayload, type QueuedMutation } from '../api/batchSync';
import { generateUuid } from '../utils/uuid';
import { useNetworkStore } from './networkStore';

export type { QueuedMutation };

export interface FlushResult {
  processedCount: number;
  syncedEntities: string[];
}

interface OfflineQueueState {
  queue: QueuedMutation[];
  isFlushing: boolean;
  enqueueMutation: (mutation: Omit<QueuedMutation, 'client_id' | 'createdAt'>) => Promise<string>;
  flushQueue: () => Promise<FlushResult>;
  loadQueue: () => Promise<void>;
  clearQueue: () => Promise<void>;
}

const QUEUE_STORAGE_KEY = 'zorafund_offline_mutations_queue';

export const useOfflineQueueStore = create<OfflineQueueState>((set, get) => ({
  queue: [],
  isFlushing: false,

  enqueueMutation: async (item) => {
    const client_id = generateUuid();
    const newMutation: QueuedMutation = {
      ...item,
      client_id,
      createdAt: new Date().toISOString(),
    };

    const updatedQueue = [...get().queue, newMutation];
    set({ queue: updatedQueue });

    try {
      await AsyncStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(updatedQueue));
    } catch (e) {
      console.warn('Failed to persist offline mutation queue:', e);
    }

    // Auto-attempt flush if network is active
    if (useNetworkStore.getState().isConnected) {
      void get()
        .flushQueue()
        .catch(() => {});
    }

    return client_id;
  },

  flushQueue: async () => {
    const { queue, isFlushing } = get();
    if (queue.length === 0 || isFlushing) return { processedCount: 0, syncedEntities: [] };
    if (!useNetworkStore.getState().isConnected) return { processedCount: 0, syncedEntities: [] };

    set({ isFlushing: true });

    try {
      const response = await api.syncBatch(buildBatchSyncPayload(queue));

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
        remaining = queue.filter((q) => failedIds.has(q.client_id));
        processedCount = queue.length - remaining.length;
      } else {
        remaining = queue.filter(
          (q) => q.receipt && (q.action === 'create' || q.action === 'update')
        );
        processedCount = queue.length - remaining.length;
      }

      for (const q of queue) {
        if (remaining.includes(q)) continue;
        if (!q.receipt || (q.action !== 'create' && q.action !== 'update')) continue;
        const serverId = serverIdByClient.get(q.client_id);
        if (!serverId) {
          remaining.push(q);
          continue;
        }
        try {
          await api.uploadReceipt(serverId, q.receipt.uri, q.receipt.filename, q.receipt.mimeType);
        } catch {
          remaining.push(q);
        }
      }

      set({ queue: remaining, isFlushing: false });
      if (remaining.length === 0) {
        await AsyncStorage.removeItem(QUEUE_STORAGE_KEY);
      } else {
        try {
          await AsyncStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(remaining));
        } catch (e) {
          console.warn('Failed to persist remaining offline mutations:', e);
        }
      }

      const syncedEntities = Array.from(
        new Set(
          queue
            .filter((q) => !remaining.some((r) => r.client_id === q.client_id))
            .map((q) => q.entity)
        )
      );

      return { processedCount, syncedEntities };
    } catch (e) {
      console.warn('Batch sync flush failed:', e);
      set({ isFlushing: false });
      return { processedCount: 0, syncedEntities: [] };
    }
  },

  loadQueue: async () => {
    try {
      const json = await AsyncStorage.getItem(QUEUE_STORAGE_KEY);
      if (json) {
        const parsed = JSON.parse(json) as QueuedMutation[];
        if (Array.isArray(parsed)) {
          set({ queue: parsed });
        }
      }
    } catch (e) {
      console.warn('Failed to load offline queue:', e);
    }
  },

  clearQueue: async () => {
    set({ queue: [] });
    await AsyncStorage.removeItem(QUEUE_STORAGE_KEY);
  },
}));
