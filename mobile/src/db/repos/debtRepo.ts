import { and, asc, eq, isNull } from 'drizzle-orm';
import { getDb } from '../client';
import { debts } from '../schema';
import { generateUuid } from '../../utils/uuid';
import { enqueueMutation } from './base';
import { localDateYmd } from '../../sync/time';

export interface CreateDebtInput {
  user_id: string;
  linked_account_id?: string | null;
  name: string;
  type?: string | null;
  lender_name?: string | null;
  contact_id?: string | null;
  total_amount: number;
  current_balance: number;
  interest_rate?: number;
  minimum_payment?: number;
  next_payment_date?: string | null;
  start_date?: string | null;
  tenure_months?: number | null;
  status?: string;
  color?: string | null;
  notes?: string | null;
}

export function listDebts(userId: string) {
  return getDb()
    .select()
    .from(debts)
    .where(and(eq(debts.user_id, userId), isNull(debts.deleted_at)))
    .orderBy(asc(debts.next_payment_date));
}

export async function createDebt(input: CreateDebtInput): Promise<string> {
  const id = generateUuid();
  await enqueueMutation({
    entity: 'debt',
    action: 'create',
    entityId: id,
    entityPayload: {
      id,
      user_id: input.user_id,
      linked_account_id: input.linked_account_id ?? null,
      name: input.name,
      type: input.type ?? null,
      lender_name: input.lender_name ?? null,
      contact_id: input.contact_id ?? null,
      total_amount: input.total_amount,
      current_balance: input.current_balance,
      interest_rate: input.interest_rate ?? 0,
      minimum_payment: input.minimum_payment ?? 0,
      next_payment_date: input.next_payment_date ?? null,
      start_date: input.start_date ?? null,
      tenure_months: input.tenure_months ?? null,
      status: input.status ?? 'active',
      color: input.color ?? null,
      notes: input.notes ?? null,
    },
    serverPayload: cleanPayload(input),
    table: debts,
    idColumn: debts.id,
  });
  return id;
}

export async function updateDebt(id: string, patch: Partial<CreateDebtInput>): Promise<void> {
  await enqueueMutation({
    entity: 'debt',
    action: 'update',
    entityId: id,
    entityPayload: patch as Record<string, unknown>,
    serverPayload: cleanPayload(patch),
    table: debts,
    idColumn: debts.id,
  });
}

export async function recordDebtPayment(id: string, amount: number, accountId?: string | null): Promise<void> {
  const row = await getDb().select().from(debts).where(eq(debts.id, id)).get();
  if (!row) return;
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const applied = round2(Math.min(Math.max(0, amount), Math.max(0, Number(row.current_balance || 0))));
  const nextBalance = round2(Math.max(0, Number(row.current_balance || 0) - applied));
  // Local row only stores the balance; payment fields ride the server
  // payload so SyncService can route through DebtService (account debit).
  await enqueueMutation({
    entity: 'debt',
    action: 'update',
    entityId: id,
    entityPayload: { current_balance: nextBalance },
    serverPayload: {
      current_balance: nextBalance,
      payment_amount: applied,
      payment_account_id: accountId ?? null,
    },
    table: debts,
    idColumn: debts.id,
  });
  await getDb()
    .update(debts)
    .set({ last_paid_at: localDateYmd() })
    .where(eq(debts.id, id))
    .run();
}

export async function deleteDebt(id: string): Promise<void> {
  await enqueueMutation({
    entity: 'debt',
    action: 'delete',
    entityId: id,
    entityPayload: {},
    serverPayload: { id },
    table: debts,
    idColumn: debts.id,
  });
}

function cleanPayload(input: Partial<CreateDebtInput>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}
