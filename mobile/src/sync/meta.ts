import { eq } from 'drizzle-orm';
import { getDb } from '../db/client';
import { syncMeta } from '../db/schema';

export type MetaKey =
  | 'last_sync_at'
  | 'bootstrap_complete'
  | 'schema_version'
  | 'user_id'
  | 'clock_offset'
  | 'sync_in_progress';

export async function getMeta(key: MetaKey): Promise<string | null> {
  const db = getDb();
  const row = await db.select().from(syncMeta).where(eq(syncMeta.key, key)).get();
  return row?.value ?? null;
}

export async function setMeta(key: MetaKey, value: string | null): Promise<void> {
  const db = getDb();
  if (value === null) {
    await db.delete(syncMeta).where(eq(syncMeta.key, key)).run();
    return;
  }
  await db
    .insert(syncMeta)
    .values({ key, value })
    .onConflictDoUpdate({ target: syncMeta.key, set: { value } });
}

export async function isBootstrapComplete(): Promise<boolean> {
  return (await getMeta('bootstrap_complete')) === 'true';
}
