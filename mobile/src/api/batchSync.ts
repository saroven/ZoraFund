import type { Schemas } from './client';

export interface QueuedMutation {
  client_id: string;
  entity: 'transaction' | 'account' | 'category' | 'budget' | 'goal';
  action: 'create' | 'update' | 'delete';
  payload: Record<string, unknown>;
  createdAt: string;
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
