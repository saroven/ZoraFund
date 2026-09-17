import type { Schemas } from './client';

export interface ReceiptDescriptor {
  uri: string;
  filename?: string;
  mimeType?: string;
}

export interface QueuedMutation {
  client_id: string;
  entity: 'transaction' | 'account' | 'category' | 'budget' | 'goal';
  action: 'create' | 'update' | 'delete';
  payload: Record<string, unknown>;
  receipt?: ReceiptDescriptor;
  createdAt: string;
  /** Number of failed flush attempts. Managed by the queue, not callers. */
  retryCount?: number;
}

export const OFFLINE_RECEIPT_KEY = '__receipt' as const;

export function splitOfflineReceipt(
  payload: Record<string, unknown>
): { rest: Record<string, unknown>; receipt?: ReceiptDescriptor } {
  const { [OFFLINE_RECEIPT_KEY]: receipt, ...rest } = payload as Record<string, unknown> & {
    [OFFLINE_RECEIPT_KEY]?: ReceiptDescriptor;
  };
  return { rest, receipt };
}

type SyncMutation = Schemas['BatchSyncRequest']['mutations'][number];

export function buildBatchSyncPayload(queue: QueuedMutation[]): Schemas['BatchSyncRequest'] {
  return {
    mutations: queue.map(
      (q): SyncMutation => ({
        client_id: q.client_id,
        entity: q.entity,
        action: q.action,
        payload: q.payload as SyncMutation['payload'],
      })
    ),
  };
}
