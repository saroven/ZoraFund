import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient } from '@tanstack/react-query';
import { encryptForStorage, decryptFromStorage } from './cacheEncryption';

// v3: entry.data (account balances, transaction amounts, budgets, debts...)
// is now AES-256-GCM encrypted before it reaches AsyncStorage. Bumping the
// version means old plaintext v2 entries fail the version check below and
// get evicted rather than misread.
const CACHE_VERSION = 3;
const CACHE_KEY_PREFIX = `@zorafund_query_cache_v${CACHE_VERSION}:`;
const LEGACY_CACHE_KEY = '@zorafund_query_cache_v1';
const MAX_ENTRIES = 100;
const MAX_ENTRY_BYTES = 400 * 1024;
const FLUSH_DEBOUNCE_MS = 1000;

// Drizzle SQLite is the source of truth for entity reads. This persister is
// now scoped to server-computed aggregates that can't be reconstructed offline
// (health scoring rules live server-side).
const PERSISTENT_QUERY_KEYS = [
  'health-score',
  'health-diagnostics',
  'notification-rules',
];

const TTL_BY_DOMAIN: Record<string, number> = {
  'health-score': 60 * 60 * 1000,
  'health-diagnostics': 60 * 60 * 1000,
  'notification-rules': 24 * 60 * 60 * 1000,
};

const DEFAULT_TTL_MS = 5 * 60 * 1000;

interface PersistedCacheEntry {
  version: number;
  queryKey: unknown[];
  /** AES-256-GCM ciphertext (hex) of JSON.stringify(data) — see cacheEncryption.ts. */
  encryptedData: string;
  timestamp: number;
  /** User id that owned this entry. Entries without an owner predate scoping. */
  owner?: string | null;
}

/**
 * Current session owner. When set, restore skips entries belonging to other
 * users (or legacy owner-less entries) so a second login on the same device
 * never sees the previous account's balances.
 */
let cacheOwner: string | null = null;

export function setQueryCacheOwner(userId: string | null): void {
  cacheOwner = userId;
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? '';
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`);
  return `{${entries.join(',')}}`;
}

function entryKey(queryKey: readonly unknown[]): string {
  return CACHE_KEY_PREFIX + stableStringify(queryKey);
}

function ttlFor(queryKey: readonly unknown[]): number {
  const first = queryKey[0];
  if (typeof first === 'string' && first in TTL_BY_DOMAIN) return TTL_BY_DOMAIN[first];
  return DEFAULT_TTL_MS;
}

function isWhitelisted(queryKey: readonly unknown[]): boolean {
  return typeof queryKey[0] === 'string' && PERSISTENT_QUERY_KEYS.includes(queryKey[0]);
}

async function removeLegacyCache(): Promise<void> {
  try {
    await AsyncStorage.removeItem(LEGACY_CACHE_KEY);
  } catch {
    // best effort
  }
}

let isRestoringCache = false;

export async function restoreQueryCache(queryClient: QueryClient): Promise<void> {
  isRestoringCache = true;
  try {
    await removeLegacyCache();
    const allKeys = await AsyncStorage.getAllKeys();
    const keys = allKeys.filter((k) => k.startsWith(CACHE_KEY_PREFIX));
    if (keys.length === 0) return;

    const pairs = await AsyncStorage.multiGet(keys);
    const now = Date.now();
    const expired: string[] = [];

    for (const [storageKey, raw] of pairs) {
      if (!raw) {
        expired.push(storageKey);
        continue;
      }
      let entry: PersistedCacheEntry;
      try {
        entry = JSON.parse(raw) as PersistedCacheEntry;
      } catch {
        expired.push(storageKey);
        continue;
      }
      if (
        entry?.version !== CACHE_VERSION ||
        !Array.isArray(entry.queryKey) ||
        typeof entry.encryptedData !== 'string' ||
        typeof entry.timestamp !== 'number' ||
        now - entry.timestamp > ttlFor(entry.queryKey) ||
        !cacheOwner ||
        entry.owner !== cacheOwner
      ) {
        expired.push(storageKey);
        continue;
      }
      const decryptedJson = await decryptFromStorage(entry.encryptedData);
      if (decryptedJson === null) {
        expired.push(storageKey);
        continue;
      }
      let data: unknown;
      try {
        data = JSON.parse(decryptedJson);
      } catch {
        expired.push(storageKey);
        continue;
      }
      // Keep the original fetch time so staleTime still triggers a refetch.
      queryClient.setQueryData(entry.queryKey, data, { updatedAt: entry.timestamp });
    }

    if (expired.length > 0) {
      try {
        await AsyncStorage.multiRemove(expired);
      } catch {
        // best effort
      }
    }

    await evictOverflow();
  } catch (error) {
    console.warn('[OfflinePersistence] Failed to restore cached query data:', error);
  } finally {
    isRestoringCache = false;
  }
}

async function evictOverflow(): Promise<void> {
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const keys = allKeys.filter((k) => k.startsWith(CACHE_KEY_PREFIX));
    if (keys.length <= MAX_ENTRIES) return;

    const pairs = await AsyncStorage.multiGet(keys);
    const stamped = pairs
      .map(([storageKey, raw]) => {
        try {
          const entry = JSON.parse(raw ?? '') as PersistedCacheEntry;
          return { storageKey, timestamp: entry.timestamp || 0 };
        } catch {
          return { storageKey, timestamp: 0 };
        }
      })
      .sort((a, b) => a.timestamp - b.timestamp);
    const victims = stamped.slice(0, stamped.length - MAX_ENTRIES).map((s) => s.storageKey);
    if (victims.length > 0) await AsyncStorage.multiRemove(victims);
  } catch {
    // best effort
  }
}

export function setupQueryCachePersister(queryClient: QueryClient): () => void {
  const pending = new Map<string, { storageKey: string; raw: string }>();
  let timer: ReturnType<typeof setTimeout> | null = null;

  const flush = () => {
    timer = null;
    if (pending.size === 0) return;
    const batch = Array.from(pending.values());
    pending.clear();
    AsyncStorage.multiSet(
      batch.map((e) => [e.storageKey, e.raw])
    ).catch((e) => {
      console.warn('[OfflinePersistence] Failed to write query cache update:', e);
    });
  };

  const schedule = () => {
    if (timer) return;
    timer = setTimeout(flush, FLUSH_DEBOUNCE_MS);
  };

  const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
    if (isRestoringCache) return;
    if (event?.type !== 'updated' || event?.action?.type !== 'success') return;
    const ownerAtEnqueue = cacheOwner;
    if (!ownerAtEnqueue) return;
    const query = event.query;
    const queryKey = [...query.queryKey];
    if (!isWhitelisted(queryKey)) return;

    let dataJson: string;
    try {
      dataJson = JSON.stringify(query.state.data);
    } catch {
      return;
    }
    if (dataJson.length > MAX_ENTRY_BYTES) return;

    const storageKey = entryKey(queryKey);
    void (async () => {
      const encryptedData = await encryptForStorage(dataJson);
      if (encryptedData === null || cacheOwner !== ownerAtEnqueue) return;
      const entry: PersistedCacheEntry = {
        version: CACHE_VERSION,
        queryKey,
        encryptedData,
        timestamp: Date.now(),
        owner: ownerAtEnqueue,
      };
      let raw: string;
      try {
        raw = JSON.stringify(entry);
      } catch {
        return;
      }
      pending.set(storageKey, { storageKey, raw });
      schedule();
    })();
  });

  return () => {
    unsubscribe();
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    flush();
  };
}

export async function clearQueryCache(): Promise<void> {
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const keys = allKeys.filter((k) => k.startsWith(CACHE_KEY_PREFIX));
    if (keys.length > 0) await AsyncStorage.multiRemove(keys);
    await removeLegacyCache();
  } catch (error) {
    console.warn('[OfflinePersistence] Failed to clear cached query data:', error);
  }
}
