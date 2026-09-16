import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, type Schemas } from '../api/client';
import { generateUuid } from '../utils/uuid';
import { useNetworkStore } from './networkStore';

export interface QueuedMutation {
  client_id: string;
  entity: 'transaction' | 'account' | 'category' | 'budget' | 'goal';
  action: 'create' | 'update' | 'delete';
  payload: Record<string, any>;
  createdAt: string;
}

interface OfflineQueueState {
  queue: QueuedMutation[];
  isFlushing: boolean;
  enqueueMutation: (mutation: Omit<QueuedMutation, 'client_id' | 'createdAt'>) => Promise<string>;
  flushQueue: () => Promise<number>;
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
    if (queue.length === 0 || isFlushing) return 0;
    if (!useNetworkStore.getState().isConnected) return 0;

    set({ isFlushing: true });

    try {
      const payload: Schemas['BatchSyncRequest'] = {
        mutations: queue.map((q) => ({
          client_id: q.client_id,
          entity: q.entity,
          action: q.action,
          payload: q.payload as any,
        })),
      };

      const response = await api.syncBatch(payload);

      // Keep per-item failures queued for retry — only drop mutations the
      // server confirmed. Falls back to clearing all when the backend omits
      // per-item results (legacy response shape).
      const results = response.data?.results;
      let remaining: QueuedMutation[] = [];
      let processedCount = queue.length;
      if (Array.isArray(results) && results.length > 0) {
        const failedIds = new Set(
          results.filter((r) => r.status !== 'success' && r.client_id).map((r) => r.client_id as string)
        );
        remaining = queue.filter((q) => failedIds.has(q.client_id));
        processedCount = queue.length - remaining.length;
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

      return processedCount;
    } catch (e) {
      console.warn('Batch sync flush failed:', e);
      set({ isFlushing: false });
      return 0;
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
