import { Platform } from 'react-native';
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, type Schemas } from '../api/client';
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

function generateUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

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
      get().flushQueue();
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
      const processedCount = response.data?.processed_count || queue.length;

      // Clear synced queue
      set({ queue: [], isFlushing: false });
      await AsyncStorage.removeItem(QUEUE_STORAGE_KEY);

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
