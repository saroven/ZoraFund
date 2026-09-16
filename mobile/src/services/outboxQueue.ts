import { getDatabase } from './database';
import { Platform } from 'react-native';
import { generateUuid } from '../utils/uuid';

export { generateUuid };

/**
 * @deprecated No writers remain. The single offline queue is
 * `useOfflineQueueStore` (AsyncStorage, `BatchSyncRequest {mutations}`
 * shape). `syncWorker` delegates to that store. This SQLite outbox is kept
 * only until a DB migration drops `outbox_mutations` — do not enqueue here.
 */

export interface OutboxItem {
  id: string;
  client_tx_id: string;
  endpoint: string;
  method: string;
  payload: string; // JSON string
  idempotency_key: string;
  status: 'pending' | 'processing' | 'synced' | 'failed';
  error_message?: string;
  retry_count: number;
  created_at: string;
}

// In-memory fallback queue for Web environment
const webQueue: OutboxItem[] = [];

export function enqueueMutation(params: {
  endpoint: string;
  method?: string;
  payload: Record<string, any>;
  clientTxId?: string;
  idempotencyKey?: string;
}): OutboxItem {
  const id = generateUuid();
  const clientTxId = params.clientTxId || generateUuid();
  const idempotencyKey = params.idempotencyKey || generateUuid();
  const method = params.method || 'POST';
  const payloadStr = JSON.stringify(params.payload);

  const item: OutboxItem = {
    id,
    client_tx_id: clientTxId,
    endpoint: params.endpoint,
    method,
    payload: payloadStr,
    idempotency_key: idempotencyKey,
    status: 'pending',
    retry_count: 0,
    created_at: new Date().toISOString(),
  };

  const db = getDatabase();
  if (db && Platform.OS !== 'web') {
    try {
      db.runSync(
        `INSERT OR REPLACE INTO outbox_mutations (id, client_tx_id, endpoint, method, payload, idempotency_key, status, retry_count, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'pending', 0, ?)`,
        [id, clientTxId, params.endpoint, method, payloadStr, idempotencyKey, item.created_at]
      );
    } catch (e) {
      console.error('[OutboxQueue] Enqueue failed in SQLite:', e);
      webQueue.push(item);
    }
  } else {
    webQueue.push(item);
  }

  return item;
}

export function getPendingMutations(): OutboxItem[] {
  const db = getDatabase();
  if (db && Platform.OS !== 'web') {
    try {
      const rows = db.getAllSync(
        `SELECT * FROM outbox_mutations WHERE status = 'pending' ORDER BY created_at ASC`
      ) as OutboxItem[];
      return rows;
    } catch (e) {
      console.error('[OutboxQueue] Fetch pending failed in SQLite:', e);
      return webQueue.filter((x) => x.status === 'pending');
    }
  }
  return webQueue.filter((x) => x.status === 'pending');
}

export function markMutationSynced(id: string): void {
  const db = getDatabase();
  if (db && Platform.OS !== 'web') {
    try {
      db.runSync(`UPDATE outbox_mutations SET status = 'synced' WHERE id = ?`, [id]);
    } catch (e) {
      console.error('[OutboxQueue] Mark synced failed in SQLite:', e);
    }
  }
  const idx = webQueue.findIndex((x) => x.id === id);
  if (idx !== -1) webQueue[idx].status = 'synced';
}

export function markMutationFailed(id: string, errorMessage: string): void {
  const db = getDatabase();
  if (db && Platform.OS !== 'web') {
    try {
      db.runSync(
        `UPDATE outbox_mutations SET status = 'failed', error_message = ?, retry_count = retry_count + 1 WHERE id = ?`,
        [errorMessage, id]
      );
    } catch (e) {
      console.error('[OutboxQueue] Mark failed in SQLite:', e);
    }
  }
  const idx = webQueue.findIndex((x) => x.id === id);
  if (idx !== -1) {
    webQueue[idx].status = 'failed';
    webQueue[idx].error_message = errorMessage;
    webQueue[idx].retry_count += 1;
  }
}

export function purgeSyncedMutations(): void {
  const db = getDatabase();
  if (db && Platform.OS !== 'web') {
    try {
      db.runSync(`DELETE FROM outbox_mutations WHERE status = 'synced'`);
    } catch (e) {
      console.error('[OutboxQueue] Purge synced failed in SQLite:', e);
    }
  }
  for (let i = webQueue.length - 1; i >= 0; i--) {
    if (webQueue[i].status === 'synced') {
      webQueue.splice(i, 1);
    }
  }
}
