import { eq } from 'drizzle-orm';
import { getDb } from '../db/client';
import {
  accounts,
  budgets,
  categories,
  contacts,
  debts,
  goals,
  insights,
  lendings,
  outboxMutations,
  recurring,
  transactions,
} from '../db/schema';
import { flushOutbox } from './outbox';
import { bootstrapSync } from './bootstrap';
import { setMeta } from './meta';
import { runSync } from './engine';

export interface BindResult {
  pushed: number;
  failed: number;
  parked: number;
}

const PARKED_RETRY_AT = Number.MAX_SAFE_INTEGER;

async function countParked(): Promise<number> {
  const rows = await getDb()
    .select({ id: outboxMutations.id })
    .from(outboxMutations)
    .where(eq(outboxMutations.next_retry_at, PARKED_RETRY_AT))
    .all();
  return rows.length;
}

export async function countParkedMutations(): Promise<number> {
  return countParked();
}

/** Reset parked (retry-exhausted) mutations so the next sync retries them. */
export async function retryParkedMutations(): Promise<number> {
  const parked = await countParked();
  if (parked === 0) return 0;
  await getDb()
    .update(outboxMutations)
    .set({ attempts: 0, next_retry_at: 0 })
    .where(eq(outboxMutations.next_retry_at, PARKED_RETRY_AT))
    .run();
  return parked;
}

const RETAGGABLE_TABLES = [
  accounts,
  transactions,
  categories,
  budgets,
  goals,
  debts,
  contacts,
  lendings,
  recurring,
  insights,
] as const;

/**
 * Link the current device workspace to a freshly authenticated server
 * account. Local rows keep their workspace user_id until the final re-tag
 * step, so hooks (which query by server user id) see everything after bind.
 * Order matters: reset bootstrap meta, push guest mutations, pull-merge
 * server state, then re-tag whatever still carries the workspace id
 * (e.g. parked/rejected mutations) so no local row is stranded.
 * Throws on network/bootstrap failure so callers can retry; local data is
 * never touched destructively here.
 */
export async function bindGuestWorkspace(
  serverUserId: string,
  workspaceId: string,
): Promise<BindResult> {
  await setMeta('bootstrap_complete', null);
  await setMeta('last_sync_at', null);
  await setMeta('user_id', serverUserId);

  const flushed = await flushOutbox();
  await bootstrapSync(serverUserId);

  if (workspaceId && workspaceId !== serverUserId) {
    const db = getDb();
    await db.transaction(async (tx) => {
      for (const table of RETAGGABLE_TABLES) {
        await tx
          .update(table)
          .set({ user_id: serverUserId })
          .where(eq(table.user_id, workspaceId))
          .run();
      }
    });
  }

  void runSync();

  return {
    pushed: flushed.pushed,
    failed: flushed.failed,
    parked: await countParked(),
  };
}
