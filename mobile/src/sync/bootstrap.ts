import { api } from '../api/client';
import { wipeDatabase } from '../db/client';
import { useSyncProgressStore } from '../store/syncProgressStore';
import { applyDeletes, applyUpserts, repairOrphanedUserIds } from './apply';
import { recordServerClock } from './lww';
import { getMeta, setMeta } from './meta';
import type { DeltaResponse } from './types';
import type { EntityKind } from '../db/schema';

const ENTITY_KEYS: EntityKind[] = [
  'account',
  'category',
  'budget',
  'contact',
  'debt',
  'lending',
  'goal',
  'recurring',
  'transaction',
  'insight',
  'notification',
];

const RESPONSE_KEY: Record<EntityKind, keyof DeltaResponse> = {
  account: 'accounts',
  transaction: 'transactions',
  category: 'categories',
  budget: 'budgets',
  goal: 'goals',
  debt: 'debts',
  contact: 'contacts',
  lending: 'lendings',
  recurring: 'recurring',
  insight: 'insights',
  notification: 'notifications',
};

/**
 * Full initial sync. Called after login when {@link isBootstrapComplete} is
 * false. Wipes the DB if a different user id owned it previously and pulls
 * every entity from `/api/v1/sync?since=` (empty = full lifetime).
 */
let bootstrapInFlight: { userId: string; promise: Promise<void> } | null = null;

export async function bootstrapSync(userId: string): Promise<void> {
  // Concurrent callers (bootstrap gate + guest bind) share one pull instead
  // of interleaving two upsert batches on the same local DB.
  if (bootstrapInFlight) {
    if (bootstrapInFlight.userId === userId) return bootstrapInFlight.promise;
    await bootstrapInFlight.promise.catch(() => {});
  }
  const promise = bootstrapSyncInternal(userId);
  bootstrapInFlight = { userId, promise };
  try {
    await promise;
  } finally {
    if (bootstrapInFlight?.promise === promise) bootstrapInFlight = null;
  }
}

async function bootstrapSyncInternal(userId: string): Promise<void> {
  const progress = useSyncProgressStore.getState();

  const existingOwner = await getMeta('user_id');
  if (existingOwner && existingOwner !== userId) {
    await wipeDatabase();
  }
  await setMeta('user_id', userId);
  await setMeta('bootstrap_complete', 'in_progress');

  await repairOrphanedUserIds(userId);

  progress.reset();
  progress.setPhase('bootstrap');

  try {
    const response = await api.syncDelta();
    const delta = (response.data ?? {}) as unknown as DeltaResponse;

    for (const entity of ENTITY_KEYS) {
      const key = RESPONSE_KEY[entity];
      const section = delta[key];
      if (!section) continue;
      const upserted = Array.isArray((section as { upserted?: unknown[] }).upserted)
        ? ((section as { upserted: unknown[] }).upserted as Record<string, unknown>[])
        : [];
      const deletedIds = Array.isArray((section as { deleted_ids?: string[] }).deleted_ids)
        ? ((section as { deleted_ids: string[] }).deleted_ids as string[])
        : [];

      const { applied } = await applyUpserts(entity, upserted, userId);
      await applyDeletes(entity, deletedIds);
      progress.incrementEntity(entity, applied);
    }

    if (delta.synced_at) {
      await recordServerClock(delta.synced_at);
      await setMeta('last_sync_at', delta.synced_at);
    }
    await setMeta('bootstrap_complete', 'true');
    progress.setPhase('idle');
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    progress.setError(msg);
    progress.setPhase('idle');
    throw e;
  }
}
