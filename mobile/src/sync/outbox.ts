import { asc, eq, lte } from 'drizzle-orm';
import { getDb } from '../db/client';
import { outboxMutations, type EntityKind } from '../db/schema';
import { api } from '../api/client';
import type { BatchMutation, BatchMutationResult, OutboxRow } from './types';
import { applyUpserts } from './apply';
import { uploadReceipt } from '../services/receiptStore';

const BATCH_SIZE = 100;
const MAX_ATTEMPTS = 5;

// Topological order: parents (accounts, categories, contacts) → children → receipt uploads → misc.
export const ENTITY_ORDER: EntityKind[] = [
  'account',
  'category',
  'contact',
  'budget',
  'debt',
  'lending',
  'recurring',
  'goal',
  'transaction',
  'notification',
  'insight',
];

function backoffMs(attempts: number): number {
  const capped = Math.min(60 * 60 * 1000, 30 * 1000 * Math.pow(2, attempts));
  return capped + Math.floor(Math.random() * 30 * 1000);
}

export async function countPendingOutbox(): Promise<number> {
  const rows = await getDb().select({ id: outboxMutations.id }).from(outboxMutations).all();
  return rows.length;
}

/**
 * Push queued mutations to the server. Handles success/stale/not_found and
 * validation/network errors with exponential backoff. Receipt uploads use
 * the multipart endpoint separately from the batch call.
 */
export async function flushOutbox(): Promise<{ pushed: number; failed: number }> {
  const db = getDb();
  const now = Date.now();

  const ready = (await db
    .select()
    .from(outboxMutations)
    .where(lte(outboxMutations.next_retry_at, now))
    .orderBy(asc(outboxMutations.created_at))
    .all()) as OutboxRow[];

  if (ready.length === 0) return { pushed: 0, failed: 0 };

  let pushed = 0;
  let failed = 0;

  const grouped: Record<EntityKind, OutboxRow[]> = {
    account: [],
    transaction: [],
    category: [],
    budget: [],
    goal: [],
    debt: [],
    contact: [],
    lending: [],
    recurring: [],
    notification: [],
    insight: [],
  };
  const receiptUploads: OutboxRow[] = [];

  for (const row of ready) {
    if (row.action === 'upload_receipt') {
      receiptUploads.push(row);
      continue;
    }
    grouped[row.entity].push(row);
  }

  for (const entity of ENTITY_ORDER) {
    const rows = grouped[entity];
    if (rows.length === 0) continue;

    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
      const slice = rows.slice(i, i + BATCH_SIZE);
      const result = await pushBatch(slice);
      pushed += result.pushed;
      failed += result.failed;
    }
  }

  for (const row of receiptUploads) {
    const ok = await pushReceipt(row);
    if (ok) pushed++;
    else failed++;
  }

  return { pushed, failed };
}

async function pushBatch(rows: OutboxRow[]): Promise<{ pushed: number; failed: number }> {
  const db = getDb();
  const mutations: BatchMutation[] = rows.map((r) => ({
    client_id: r.client_id,
    entity: r.entity,
    action: r.action as BatchMutation['action'],
    entity_id: r.entity_id,
    client_updated_at: new Date(r.client_updated_at).toISOString(),
    payload: JSON.parse(r.payload) as Record<string, unknown>,
  }));

  let response;
  try {
    response = await api.syncBatch({ mutations } as never);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    for (const row of rows) {
      await markRetry(row.id, row.attempts + 1, msg);
    }
    return { pushed: 0, failed: rows.length };
  }

  const results = ((response.data as { results?: BatchMutationResult[] })?.results ?? []) as BatchMutationResult[];
  const byClient = new Map<string, BatchMutationResult>();
  for (const r of results) byClient.set(r.client_id, r);

  let pushed = 0;
  let failed = 0;

  await db.transaction(async (tx) => {
    for (const row of rows) {
      const res = byClient.get(row.client_id);
      if (!res) {
        // Server dropped this item without reporting — retry.
        await tx
          .update(outboxMutations)
          .set({ attempts: row.attempts + 1, next_retry_at: Date.now() + backoffMs(row.attempts + 1), last_error: 'no result from server' })
          .where(eq(outboxMutations.id, row.id))
          .run();
        failed++;
        continue;
      }

      if (res.status === 'success') {
        if (res.entity_snapshot) {
          // Apply outside the outer tx? applyUpserts uses its own tx; call
          // after the outer transaction resolves via the deferred queue below.
          deferredSnapshots.push({ entity: row.entity, row: res.entity_snapshot as Record<string, unknown> });
        }
        await tx.delete(outboxMutations).where(eq(outboxMutations.id, row.id)).run();
        pushed++;
      } else if (res.status === 'stale' || res.status === 'not_found') {
        if (res.status === 'stale' && res.entity_snapshot) {
          deferredSnapshots.push({ entity: row.entity, row: res.entity_snapshot as Record<string, unknown> });
        }
        console.warn(`[outbox] Mutation ${row.entity}:${row.entity_id} resolved as ${res.status}`);
        await tx.delete(outboxMutations).where(eq(outboxMutations.id, row.id)).run();
        pushed++;
      } else {
        const attempts = row.attempts + 1;
        if (attempts >= MAX_ATTEMPTS) {
          await tx
            .update(outboxMutations)
            .set({ attempts, next_retry_at: Number.MAX_SAFE_INTEGER, last_error: res.error ?? res.status })
            .where(eq(outboxMutations.id, row.id))
            .run();
        } else {
          await tx
            .update(outboxMutations)
            .set({ attempts, next_retry_at: Date.now() + backoffMs(attempts), last_error: res.error ?? res.status })
            .where(eq(outboxMutations.id, row.id))
            .run();
        }
        failed++;
      }
    }
  });

  // Drain deferred snapshots outside the transaction so applyUpserts can
  // open its own without deadlocking.
  const snaps = deferredSnapshots.splice(0, deferredSnapshots.length);
  for (const s of snaps) {
    await applyUpserts(s.entity, [s.row as never]);
  }

  return { pushed, failed };
}

const deferredSnapshots: { entity: EntityKind; row: Record<string, unknown> }[] = [];

async function markRetry(id: string, attempts: number, message: string): Promise<void> {
  const db = getDb();
  const nextRetry = attempts >= MAX_ATTEMPTS ? Number.MAX_SAFE_INTEGER : Date.now() + backoffMs(attempts);
  await db
    .update(outboxMutations)
    .set({ attempts, next_retry_at: nextRetry, last_error: message })
    .where(eq(outboxMutations.id, id))
    .run();
}

async function pushReceipt(row: OutboxRow): Promise<boolean> {
  if (!row.receipt_uri) {
    await getDb().delete(outboxMutations).where(eq(outboxMutations.id, row.id)).run();
    return true;
  }
  try {
    await uploadReceipt(row.entity_id, row.receipt_uri);
    await getDb().delete(outboxMutations).where(eq(outboxMutations.id, row.id)).run();
    return true;
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    await markRetry(row.id, row.attempts + 1, msg);
    return false;
  }
}
