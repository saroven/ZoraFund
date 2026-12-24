import { eq, sql } from 'drizzle-orm';
import type { SQLiteTable } from 'drizzle-orm/sqlite-core';
import { getDb } from '../db/client';
import {
  accounts,
  budgets,
  categories,
  contacts,
  debts,
  entityTables,
  goals,
  insights,
  lendings,
  notifications,
  recurring,
  transactions,
  type EntityKind,
} from '../db/schema';
import { parseIsoMs, serverShouldWin } from './lww';
import { getMeta } from './meta';
import { useAuthStore } from '../store/authStore';

type ServerRow = Record<string, unknown> & {
  id?: string;
  updated_at?: string | null;
  deleted_at?: string | null;
};

interface Mapping {
  table: SQLiteTable;
  idColumn: unknown;
  map: (row: ServerRow, fallbackUserId?: string) => Record<string, unknown>;
}

const bool = (v: unknown, fallback = 0): number => (v === true || v === 1 || v === '1' ? 1 : v === false || v === 0 || v === '0' ? 0 : fallback);
const jsonOrNull = (v: unknown): string | null =>
  v == null ? null : typeof v === 'string' ? v : JSON.stringify(v);

const mappings: Record<EntityKind, Mapping> = {
  account: {
    table: accounts,
    idColumn: accounts.id,
    map: (r, fallbackUserId) => ({
      id: r.id as string,
      user_id: (r.user_id as string) || (r as { user?: { id?: string } }).user?.id || fallbackUserId || '',
      name: r.name as string,
      type: (r.type as string) ?? null,
      provider: (r.provider as string) ?? null,
      account_number: (r.account_number as string) ?? null,
      balance: Number(r.balance ?? 0),
      initial_balance: Number(r.initial_balance ?? 0),
      currency: (r.currency as string) ?? 'BDT',
      is_active: bool(r.is_active, 1),
      include_in_net_worth: bool(r.include_in_net_worth, 1),
      notes: (r.notes as string) ?? null,
    }),
  },
  transaction: {
    table: transactions,
    idColumn: transactions.id,
    map: (r, fallbackUserId) => ({
      id: r.id as string,
      user_id: (r.user_id as string) || (r as { user?: { id?: string } }).user?.id || fallbackUserId || '',
      account_id: (r.account_id as string) ?? '',
      to_account_id: (r.to_account_id as string) ?? null,
      category_id: (r.category_id as string) ?? null,
      debt_id: (r.debt_id as string) ?? null,
      lending_id: (r.lending_id as string) ?? null,
      type: (r.type as string) ?? 'debit',
      amount: Number(r.amount ?? 0),
      transaction_date: (r.transaction_date as string) ?? '',
      description: (r.description as string) ?? null,
      notes: (r.notes as string) ?? null,
      payee: (r.payee as string) ?? null,
      reference: (r.reference as string) ?? null,
      is_recurring: bool(r.is_recurring, 0),
      tags: jsonOrNull(r.tags),
      metadata: jsonOrNull(r.metadata),
      receipt_remote_url: (r.receipt_url as string) ?? null,
      receipt_status: r.receipt_url ? 'uploaded' : 'none',
    }),
  },
  category: {
    table: categories,
    idColumn: categories.id,
    map: (r, fallbackUserId) => ({
      id: r.id as string,
      user_id: (r.user_id as string) || (bool(r.is_system, 0) ? null : fallbackUserId) || null,
      name: r.name as string,
      type: (r.type as string) ?? null,
      color: (r.color as string) ?? null,
      icon: (r.icon as string) ?? null,
      is_system: bool(r.is_system, 0),
      sort_order: Number(r.sort_order ?? 0),
    }),
  },
  budget: {
    table: budgets,
    idColumn: budgets.id,
    map: (r, fallbackUserId) => ({
      id: r.id as string,
      user_id: (r.user_id as string) || fallbackUserId || '',
      category_id: (r.category_id as string) ?? null,
      amount: Number(r.amount ?? 0),
      month: (r.month as string) ?? '',
      notes: (r.notes as string) ?? null,
    }),
  },
  goal: {
    table: goals,
    idColumn: goals.id,
    map: (r, fallbackUserId) => ({
      id: r.id as string,
      user_id: (r.user_id as string) || fallbackUserId || '',
      name: r.name as string,
      description: (r.description as string) ?? null,
      target_amount: Number(r.target_amount ?? 0),
      current_amount: Number(r.current_amount ?? 0),
      currency: (r.currency as string) ?? 'BDT',
      target_date: (r.target_date as string) ?? null,
      status: (r.status as string) ?? 'active',
      priority: (r.priority as string) ?? 'medium',
      notes: (r.notes as string) ?? null,
      metadata: jsonOrNull(r.metadata),
    }),
  },
  debt: {
    table: debts,
    idColumn: debts.id,
    map: (r, fallbackUserId) => ({
      id: r.id as string,
      user_id: (r.user_id as string) || fallbackUserId || '',
      linked_account_id: (r.linked_account_id as string) ?? null,
      name: r.name as string,
      type: (r.type as string) ?? null,
      lender_name: (r.lender_name as string) ?? (r.lender as string) ?? null,
      contact_id: (r.contact_id as string) ?? null,
      total_amount: Number(r.total_amount ?? 0),
      current_balance: Number(r.current_balance ?? 0),
      interest_rate: Number(r.interest_rate ?? 0),
      minimum_payment: Number(r.minimum_payment ?? 0),
      next_payment_date: (r.next_payment_date as string) ?? null,
      start_date: (r.start_date as string) ?? null,
      tenure_months: r.tenure_months == null ? null : Number(r.tenure_months),
      last_paid_at: (r.last_paid_at as string) ?? null,
      status: (r.status as string) ?? 'active',
      color: (r.color as string) ?? null,
      notes: (r.notes as string) ?? null,
    }),
  },
  contact: {
    table: contacts,
    idColumn: contacts.id,
    map: (r, fallbackUserId) => ({
      id: r.id as string,
      user_id: (r.user_id as string) || fallbackUserId || '',
      name: (r.name as string) ?? '',
      phone: (r.phone as string) ?? null,
      email: (r.email as string) ?? null,
      relationship: (r.relationship as string) ?? null,
      notes: (r.notes as string) ?? null,
    }),
  },
  lending: {
    table: lendings,
    idColumn: lendings.id,
    map: (r, fallbackUserId) => ({
      id: r.id as string,
      user_id: (r.user_id as string) || fallbackUserId || '',
      contact_id: (r.contact_id as string) ?? null,
      linked_account_id: (r.linked_account_id as string) ?? null,
      borrower_name: (r.borrower_name as string) ?? '',
      borrower_contact: (r.borrower_contact as string) ?? null,
      purpose: (r.purpose as string) ?? null,
      principal_amount: Number(r.principal_amount ?? 0),
      outstanding_balance: Number(r.outstanding_balance ?? 0),
      lent_on: (r.lent_on as string) ?? '',
      due_date: (r.due_date as string) ?? null,
      last_repaid_at: (r.last_repaid_at as string) ?? null,
      last_disbursed_at: (r.last_disbursed_at as string) ?? null,
      status: (r.status as string) ?? 'active',
      include_in_net_worth: bool(r.include_in_net_worth, 0),
      color: (r.color as string) ?? null,
      notes: (r.notes as string) ?? null,
    }),
  },
  recurring: {
    table: recurring,
    idColumn: recurring.id,
    map: (r, fallbackUserId) => ({
      id: r.id as string,
      user_id: (r.user_id as string) || fallbackUserId || '',
      account_id: (r.account_id as string) ?? null,
      to_account_id: (r.to_account_id as string) ?? null,
      category_id: (r.category_id as string) ?? null,
      name: r.name as string,
      description: (r.description as string) ?? null,
      type: (r.type as string) ?? 'expense',
      amount: Number(r.amount ?? 0),
      frequency: (r.frequency as string) ?? 'monthly',
      billing_day: r.billing_day == null ? null : Number(r.billing_day),
      next_due_date: (r.next_due_date as string) ?? '',
      last_paid_date: (r.last_paid_date as string) ?? null,
      end_date: (r.end_date as string) ?? null,
      total_cycles: r.total_cycles == null ? null : Number(r.total_cycles),
      cycles_completed: Number(r.cycles_completed ?? 0),
      status: (r.status as string) ?? 'active',
      auto_record: bool(r.auto_record, 0),
      reminder_days: Number(r.reminder_days ?? 3),
      channels: jsonOrNull(r.channels),
      metadata: jsonOrNull(r.metadata),
    }),
  },
  notification: {
    table: notifications,
    idColumn: notifications.id,
    map: (r) => ({
      id: r.id as string,
      type: (r.type as string) ?? '',
      notifiable_type: (r.notifiable_type as string) ?? null,
      notifiable_id: (r.notifiable_id as string) ?? null,
      data: jsonOrNull(r.data),
      read_at: r.read_at ? parseIsoMs(r.read_at as string) : null,
    }),
  },
  insight: {
    table: insights,
    idColumn: insights.id,
    map: (r, fallbackUserId) => ({
      id: r.id as string,
      user_id: (r.user_id as string) || fallbackUserId || '',
      type: (r.type as string) ?? 'general',
      title: (r.title as string) ?? '',
      description: (r.description as string) ?? '',
      severity: (r.severity as string) ?? 'info',
      data: jsonOrNull(r.data),
      is_read: bool(r.is_read, 0),
      is_actionable: bool(r.is_actionable, 0),
      action_url: (r.action_url as string) ?? null,
      expires_at: r.expires_at ? parseIsoMs(r.expires_at as string) : null,
    }),
  },
};

/**
 * Repair any SQLite rows whose `user_id` was left empty or NULL due to older API
 * serializers omitting `user_id`. Associates them with the active authenticated user.
 */
export async function repairOrphanedUserIds(userId: string): Promise<void> {
  if (!userId) return;
  const db = getDb();
  await db.run(sql`UPDATE accounts SET user_id = ${userId} WHERE user_id = '' OR user_id IS NULL;`);
  await db.run(sql`UPDATE transactions SET user_id = ${userId} WHERE user_id = '' OR user_id IS NULL;`);
  await db.run(sql`UPDATE budgets SET user_id = ${userId} WHERE user_id = '' OR user_id IS NULL;`);
  await db.run(sql`UPDATE debts SET user_id = ${userId} WHERE user_id = '' OR user_id IS NULL;`);
  await db.run(sql`UPDATE contacts SET user_id = ${userId} WHERE user_id = '' OR user_id IS NULL;`);
  await db.run(sql`UPDATE lendings SET user_id = ${userId} WHERE user_id = '' OR user_id IS NULL;`);
  await db.run(sql`UPDATE goals SET user_id = ${userId} WHERE user_id = '' OR user_id IS NULL;`);
  await db.run(sql`UPDATE recurring SET user_id = ${userId} WHERE user_id = '' OR user_id IS NULL;`);
  await db.run(sql`UPDATE insights SET user_id = ${userId} WHERE user_id = '' OR user_id IS NULL;`);
  await db.run(sql`UPDATE categories SET user_id = ${userId} WHERE (user_id = '' OR user_id IS NULL) AND is_system = 0;`);
}

/**
 * Apply a bag of server rows to local, honoring LWW: dirty local rows newer
 * than the server payload are preserved.
 */
export async function applyUpserts(
  entity: EntityKind,
  rows: ServerRow[],
  fallbackUserId?: string
): Promise<{ applied: number; skippedByLww: number }> {
  if (rows.length === 0) return { applied: 0, skippedByLww: 0 };
  const mapping = mappings[entity];
  const db = getDb();
  let applied = 0;
  let skipped = 0;

  const resolvedUserId =
    fallbackUserId ||
    (await getMeta('user_id')) ||
    useAuthStore.getState().user?.id ||
    '';

  await db.transaction(async (tx) => {
    for (const raw of rows) {
      const id = raw.id;
      if (!id) continue;

      const serverUpdatedAt = (raw.updated_at as string) ?? new Date().toISOString();
      const serverMs = parseIsoMs(serverUpdatedAt);

      const local = await tx
        .select({
          id: sql`id`.as('id'),
          dirty: sql`dirty`.as('dirty'),
          client_updated_at: sql`client_updated_at`.as('client_updated_at'),
        })
        .from(mapping.table as never)
        .where(eq(mapping.idColumn as never, id as never))
        .get();

      const localCmp = local
        ? { dirty: Number((local as { dirty: number }).dirty), client_updated_at: Number((local as { client_updated_at: number }).client_updated_at) }
        : null;

      if (!serverShouldWin(localCmp, serverUpdatedAt)) {
        skipped++;
        continue;
      }

      const mapped = mapping.map(raw, resolvedUserId);
      const values = {
        ...mapped,
        server_updated_at: serverMs,
        client_updated_at: serverMs,
        deleted_at: null,
        dirty: 0,
        pending_op: null,
      };

      await tx
        .insert(mapping.table as never)
        .values(values as never)
        .onConflictDoUpdate({
          target: mapping.idColumn as never,
          set: values as never,
        })
        .run();
      applied++;
    }
  });

  return { applied, skippedByLww: skipped };
}

export async function applyDeletes(entity: EntityKind, ids: string[]): Promise<number> {
  if (ids.length === 0) return 0;
  const mapping = mappings[entity];
  const db = getDb();
  const stamp = Date.now();
  let applied = 0;

  await db.transaction(async (tx) => {
    for (const id of ids) {
      const local = await tx
        .select({
          dirty: sql`dirty`.as('dirty'),
          client_updated_at: sql`client_updated_at`.as('client_updated_at'),
        })
        .from(mapping.table as never)
        .where(eq(mapping.idColumn as never, id as never))
        .get();

      const localCmp = local
        ? { dirty: Number((local as { dirty: number }).dirty), client_updated_at: Number((local as { client_updated_at: number }).client_updated_at) }
        : null;
      // Server delete wins unless a local dirty update is strictly newer.
      if (localCmp && localCmp.dirty === 1 && localCmp.client_updated_at > stamp) {
        continue;
      }

      await tx
        .update(mapping.table as never)
        .set({ deleted_at: stamp, dirty: 0, pending_op: null } as never)
        .where(eq(mapping.idColumn as never, id as never))
        .run();
      applied++;
    }
  });

  return applied;
}

export { mappings, entityTables };
