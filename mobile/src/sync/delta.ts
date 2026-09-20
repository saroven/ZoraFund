import { api } from '../api/client';
import { applyDeletes, applyUpserts } from './apply';
import { recordServerClock } from './lww';
import { getMeta, setMeta } from './meta';
import { useSyncProgressStore } from '../store/syncProgressStore';
import type { DeltaResponse } from './types';
import type { EntityKind } from '../db/schema';

const KEY_MAP: Record<EntityKind, keyof DeltaResponse> = {
  account: 'accounts',
  transaction: 'transactions',
  category: 'categories',
  budget: 'budgets',
  goal: 'goals',
  debt: 'debts',
  recurring: 'recurring',
  insight: 'insights',
  notification: 'notifications',
};

const ORDER: EntityKind[] = [
  'account',
  'category',
  'budget',
  'debt',
  'goal',
  'recurring',
  'transaction',
  'insight',
  'notification',
];

/**
 * Incremental pull since `sync_meta.last_sync_at`. Server applies its own
 * updated_at filter; we just apply LWW row-by-row.
 */
export async function pullDelta(): Promise<{ upserts: number; deletes: number }> {
  const progress = useSyncProgressStore.getState();
  progress.setPhase('delta');

  const since = (await getMeta('last_sync_at')) ?? undefined;
  const response = await api.syncDelta(since ?? undefined);
  const delta = (response.data ?? {}) as unknown as DeltaResponse;

  let upserts = 0;
  let deletes = 0;

  for (const entity of ORDER) {
    const key = KEY_MAP[entity];
    const section = delta[key];
    if (!section) continue;
    const upserted = Array.isArray((section as { upserted?: unknown[] }).upserted)
      ? ((section as { upserted: unknown[] }).upserted as Record<string, unknown>[])
      : [];
    const deletedIds = Array.isArray((section as { deleted_ids?: string[] }).deleted_ids)
      ? ((section as { deleted_ids: string[] }).deleted_ids as string[])
      : [];

    const u = await applyUpserts(entity, upserted);
    const d = await applyDeletes(entity, deletedIds);
    upserts += u.applied;
    deletes += d;
  }

  if (delta.synced_at) {
    await recordServerClock(delta.synced_at);
    await setMeta('last_sync_at', delta.synced_at);
  }

  progress.setPhase('idle');
  return { upserts, deletes };
}
