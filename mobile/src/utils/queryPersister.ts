import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient } from '@tanstack/react-query';

const QUERY_CACHE_STORAGE_KEY = '@zorafund_query_cache_v1';

// Whitelisted query keys for offline data persistence
const PERSISTENT_QUERY_KEYS = [
  'dashboard',
  'accounts',
  'transactions',
  'budgets',
  'goals',
  'debts',
  'recurring',
  'categories',
  'insights',
  'notification-rules',
];

interface PersistedCacheEntry {
  queryKey: string;
  data: any;
  timestamp: number;
}

/**
 * Restores pre-cached query data from AsyncStorage into QueryClient cache on app startup.
 */
export async function restoreQueryCache(queryClient: QueryClient): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(QUERY_CACHE_STORAGE_KEY);
    if (!raw) return;

    const entries: Record<string, PersistedCacheEntry> = JSON.parse(raw);
    const now = Date.now();
    const maxAgeMs = 1000 * 60 * 60 * 24 * 7; // 7 days cache validity

    Object.values(entries).forEach((entry) => {
      if (entry && entry.queryKey && entry.data && now - entry.timestamp < maxAgeMs) {
        queryClient.setQueryData([entry.queryKey], entry.data);
      }
    });
  } catch (error) {
    console.warn('[OfflinePersistence] Failed to restore cached query data:', error);
  }
}

/**
 * Subscribes to QueryClient query cache updates and saves whitelisted query data into AsyncStorage.
 */
export function setupQueryCachePersister(queryClient: QueryClient): () => void {
  const queryCache = queryClient.getQueryCache();

  const unsubscribe = queryCache.subscribe(async (event) => {
    if (event?.type === 'updated' && event?.action?.type === 'success') {
      const query = event.query;
      const keyFirstSegment = query.queryKey[0];

      if (typeof keyFirstSegment === 'string' && PERSISTENT_QUERY_KEYS.includes(keyFirstSegment)) {
        try {
          const raw = await AsyncStorage.getItem(QUERY_CACHE_STORAGE_KEY);
          const currentMap: Record<string, PersistedCacheEntry> = raw ? JSON.parse(raw) : {};

          currentMap[keyFirstSegment] = {
            queryKey: keyFirstSegment,
            data: query.state.data,
            timestamp: Date.now(),
          };

          await AsyncStorage.setItem(QUERY_CACHE_STORAGE_KEY, JSON.stringify(currentMap));
        } catch (e) {
          console.warn('[OfflinePersistence] Failed to write query cache update:', e);
        }
      }
    }
  });

  return unsubscribe;
}
