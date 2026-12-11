import { and, asc, eq, isNull } from 'drizzle-orm';
import { getDb } from '../client';
import { accounts } from '../schema';
import { generateUuid } from '../../utils/uuid';
import { enqueueMutation } from './base';

type Row = typeof accounts.$inferSelect;
type Insert = typeof accounts.$inferInsert;

export interface CreateAccountInput {
  user_id: string;
  name: string;
  type?: string | null;
  provider?: string | null;
  account_number?: string | null;
  balance?: number;
  initial_balance?: number;
  currency?: string;
  is_active?: boolean;
  include_in_net_worth?: boolean;
  notes?: string | null;
}

export function listAccounts(userId: string) {
  return getDb()
    .select()
    .from(accounts)
    .where(and(eq(accounts.user_id, userId), isNull(accounts.deleted_at)))
    .orderBy(asc(accounts.name));
}

export async function getAccount(id: string): Promise<Row | undefined> {
  return getDb().select().from(accounts).where(eq(accounts.id, id)).get();
}

export async function createAccount(input: CreateAccountInput): Promise<string> {
  const id = generateUuid();
  const row: Insert = {
    id,
    user_id: input.user_id,
    name: input.name,
    type: input.type ?? null,
    provider: input.provider ?? null,
    account_number: input.account_number ?? null,
    balance: input.balance ?? 0,
    initial_balance: input.initial_balance ?? input.balance ?? 0,
    currency: input.currency ?? 'BDT',
    is_active: input.is_active === false ? 0 : 1,
    include_in_net_worth: input.include_in_net_worth === false ? 0 : 1,
    notes: input.notes ?? null,
  };

  await enqueueMutation({
    entity: 'account',
    action: 'create',
    entityId: id,
    entityPayload: row as unknown as Record<string, unknown>,
    serverPayload: cleanPayload(input),
    table: accounts,
    idColumn: accounts.id,
  });
  return id;
}

export async function updateAccount(id: string, patch: Partial<CreateAccountInput>): Promise<void> {
  const rowPatch: Record<string, unknown> = { ...patch };
  if ('is_active' in patch) rowPatch.is_active = patch.is_active === false ? 0 : 1;
  if ('include_in_net_worth' in patch) rowPatch.include_in_net_worth = patch.include_in_net_worth === false ? 0 : 1;

  await enqueueMutation({
    entity: 'account',
    action: 'update',
    entityId: id,
    entityPayload: rowPatch,
    serverPayload: cleanPayload(patch),
    table: accounts,
    idColumn: accounts.id,
  });
}

export async function deleteAccount(id: string): Promise<void> {
  await enqueueMutation({
    entity: 'account',
    action: 'delete',
    entityId: id,
    entityPayload: {},
    serverPayload: { id },
    table: accounts,
    idColumn: accounts.id,
  });
}

/**
 * Adjust account balance locally in SQLite when transactions are recorded,
 * updated, or deleted offline. Does NOT enqueue an outbox mutation because
 * server ledger handles balance recalculation upon receiving the transaction.
 */
export async function adjustAccountBalance(accountId: string, delta: number): Promise<void> {
  if (!accountId || !delta) return;
  const db = getDb();
  const acc = await getAccount(accountId);
  if (!acc) return;
  const newBalance = Math.round((Number(acc.balance || 0) + delta) * 100) / 100;
  await db
    .update(accounts)
    .set({ balance: newBalance })
    .where(eq(accounts.id, accountId))
    .run();
}

function cleanPayload(input: Partial<CreateAccountInput>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}
