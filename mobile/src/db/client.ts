import { open, type DB } from '@op-engineering/op-sqlite';
import { drizzle } from 'drizzle-orm/op-sqlite';
import { migrate } from 'drizzle-orm/op-sqlite/migrator';
import migrations from './migrations/migrations';
import * as schema from './schema';

const DB_NAME = 'zorafund.db';

let rawDb: DB | null = null;
let drizzleDb: ReturnType<typeof drizzle<typeof schema>> | null = null;

/**
 * Open the SQLite file and configure WAL + foreign keys.
 * Idempotent — safe to call multiple times.
 */
export async function initDrizzle(): Promise<ReturnType<typeof drizzle<typeof schema>>> {
  if (drizzleDb) return drizzleDb;

  rawDb = open({ name: DB_NAME });

  // Pragmas — apply once per open. WAL journal + NORMAL sync trade a small
  // durability window for a large speedup on the initial bootstrap import.
  rawDb.execute('PRAGMA journal_mode = WAL;');
  rawDb.execute('PRAGMA synchronous = NORMAL;');
  rawDb.execute('PRAGMA foreign_keys = ON;');

  drizzleDb = drizzle(rawDb, { schema });

  await migrate(drizzleDb, migrations);

  return drizzleDb;
}

export function getDb(): ReturnType<typeof drizzle<typeof schema>> {
  if (!drizzleDb) {
    throw new Error('Drizzle DB not initialized — call initDrizzle() before getDb().');
  }
  return drizzleDb;
}

/**
 * Wipe every row in every entity + outbox + sync_meta table. Used on logout
 * and when a different user id boots up on the same device.
 */
export async function wipeDatabase(): Promise<void> {
  const db = getDb();
  // Keep in sync with entityTables in schema.ts.
  const tables = [
    'outbox_mutations',
    'sync_meta',
    'transactions',
    'accounts',
    'categories',
    'budgets',
    'goals',
    'debts',
    'contacts',
    'lendings',
    'recurring',
    'notifications',
    'insights',
  ];
  for (const table of tables) {
    await db.run(`DELETE FROM ${table};` as never);
  }
}

export { schema };
