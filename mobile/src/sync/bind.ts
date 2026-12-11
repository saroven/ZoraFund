import { eq } from 'drizzle-orm';
import { getDb } from '../db/client';
import { outboxMutations } from '../db/schema';
import { flushOutbox } from './outbox';
import { bootstrapSync } from './bootstrap';
import { setMeta } from './meta';
import { runSync } from './engine';

export interface BindResult {
  pushed: number;
  failed: number;
  parked: number;
}

async function countParked(): Promise<number> {
  const rows = await getDb()
    .select({ id: outboxMutations.id })
    .from(outboxMutations)
    .where(eq(outboxMutations.next_retry_at, Number.MAX_SAFE_INTEGER))
    .all();
  return rows.length;
}

/**
 * Link the current device workspace to a freshly authenticated server
 * account. Local rows keep their workspace user_id at all times (the
 * server stamps its own user_id on sync create), so binding only needs:
 *   1. reset bootstrap meta so the pull merges server-side data,
 *   2. push everything queued while offline,
 *   3. pull the full server state and merge (LWW in applyUpserts),
 *   4. run a normal sync cycle for receipts and anything generated meanwhile.
 * Throws on network/bootstrap failure so callers can keep the pending-bind
 * flag and retry; local data is never touched destructively here.
 */
export async function bindGuestWorkspace(serverUserId: string): Promise<BindResult> {
  await setMeta('bootstrap_complete', null);
  await setMeta('last_sync_at', null);
  await setMeta('user_id', serverUserId);

  const flushed = await flushOutbox();
  await bootstrapSync(serverUserId);

  void runSync();

  return {
    pushed: flushed.pushed,
    failed: flushed.failed,
    parked: await countParked(),
  };
}
