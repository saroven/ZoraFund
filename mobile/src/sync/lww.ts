import { eq } from 'drizzle-orm';
import { getDb } from '../db/client';
import { syncMeta } from '../db/schema';
import { parseIsoMs, serverShouldWin } from './lwwPure';

export { parseIsoMs, serverShouldWin } from './lwwPure';

const CLOCK_OFFSET_KEY = 'clock_offset';

let cachedOffset: number | null = null;

/**
 * Skew-corrected wall clock: server epoch ≈ local Date.now() + offset.
 * Refreshed on every successful delta sync via {@link recordServerClock}.
 */
export function nowMs(): number {
  return Date.now() + (cachedOffset ?? 0);
}

export async function loadClockOffset(): Promise<number> {
  const db = getDb();
  const row = await db.select().from(syncMeta).where(eq(syncMeta.key, CLOCK_OFFSET_KEY)).get();
  const parsed = row?.value ? Number(row.value) : 0;
  cachedOffset = Number.isFinite(parsed) ? parsed : 0;
  return cachedOffset;
}

export async function recordServerClock(serverSyncedAt: string): Promise<void> {
  const serverMs = parseIsoMs(serverSyncedAt);
  const offset = serverMs - Date.now();
  cachedOffset = offset;
  const db = getDb();
  await db
    .insert(syncMeta)
    .values({ key: CLOCK_OFFSET_KEY, value: String(offset) })
    .onConflictDoUpdate({ target: syncMeta.key, set: { value: String(offset) } });
}

