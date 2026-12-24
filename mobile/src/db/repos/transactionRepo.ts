import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import { getDb } from '../client';
import { transactions } from '../schema';
import { generateUuid } from '../../utils/uuid';
import { enqueueMutation, enqueueReceiptUpload } from './base';
import { adjustAccountBalance } from './accountRepo';

type TxRow = typeof transactions.$inferSelect;
type TxInsert = typeof transactions.$inferInsert;

export interface CreateTransactionInput {
  id?: string;
  user_id: string;
  account_id: string;
  to_account_id?: string | null;
  category_id?: string | null;
  debt_id?: string | null;
  type: string;
  amount: number;
  transaction_date: string;
  description?: string | null;
  notes?: string | null;
  payee?: string | null;
  reference?: string | null;
  tags?: string[] | null;
  metadata?: Record<string, unknown> | null;
  receipt_local_uri?: string | null;
  fee_amount?: number | null;
}

export function listTransactions(userId: string) {
  return getDb()
    .select()
    .from(transactions)
    .where(and(eq(transactions.user_id, userId), isNull(transactions.deleted_at)))
    .orderBy(desc(transactions.transaction_date), desc(transactions.client_updated_at));
}

export async function getTransaction(id: string): Promise<TxRow | undefined> {
  return getDb().select().from(transactions).where(eq(transactions.id, id)).get();
}

export async function createTransaction(input: CreateTransactionInput): Promise<string> {
  const id = input.id ?? generateUuid();
  const receiptUri = input.receipt_local_uri ?? null;

  const row: TxInsert = {
    id,
    user_id: input.user_id,
    account_id: input.account_id,
    to_account_id: input.to_account_id ?? null,
    category_id: input.category_id ?? null,
    debt_id: input.debt_id ?? null,
    type: input.type,
    amount: input.amount,
    transaction_date: input.transaction_date,
    description: input.description ?? null,
    notes: input.notes ?? null,
    payee: input.payee ?? null,
    reference: input.reference ?? null,
    is_recurring: 0,
    tags: input.tags ? JSON.stringify(input.tags) : null,
    metadata: input.metadata ? JSON.stringify(input.metadata) : null,
    receipt_local_uri: receiptUri,
    receipt_remote_url: null,
    receipt_status: receiptUri ? 'local' : 'none',
  };

  await enqueueMutation({
    entity: 'transaction',
    action: 'create',
    entityId: id,
    entityPayload: row as unknown as Record<string, unknown>,
    serverPayload: serverPayloadFromInput(input),
    table: transactions,
    idColumn: transactions.id,
  });

  if (receiptUri) {
    await enqueueReceiptUpload(id, receiptUri);
  }

  await applyTransactionBalanceImpact(
    {
      account_id: input.account_id,
      to_account_id: input.to_account_id,
      type: input.type,
      amount: input.amount,
    },
    1
  );

  return id;
}

/**
 * Apply (+1) or reverse (-1) a transaction's local account balance delta.
 * Exported so online API paths can update cached SQLite balances immediately
 * alongside server responses.
 */
export async function applyTransactionBalanceImpact(
  tx: {
    account_id?: string | null;
    to_account_id?: string | null;
    type?: string | null;
    amount?: number | string | null;
  },
  sign: 1 | -1
): Promise<void> {
  if (!tx.account_id) return;
  const amount = Number(tx.amount ?? 0) * sign;
  if (!Number.isFinite(amount) || amount === 0) return;

  if (tx.type === 'credit') {
    await adjustAccountBalance(tx.account_id, amount);
  } else if (tx.type === 'debit') {
    await adjustAccountBalance(tx.account_id, -amount);
  } else if (tx.type === 'transfer') {
    await adjustAccountBalance(tx.account_id, -amount);
    if (tx.to_account_id) {
      await adjustAccountBalance(tx.to_account_id, amount);
    }
  }
}

async function findCompanionFeeTx(transferId: string): Promise<TxRow | undefined> {
  return getDb()
    .select()
    .from(transactions)
    .where(and(sql`json_extract(${transactions.metadata}, '$.transfer_id') = ${transferId}`, isNull(transactions.deleted_at)))
    .get();
}

export async function updateTransaction(
  id: string,
  patch: Partial<CreateTransactionInput>
): Promise<void> {
  const existing = await getTransaction(id);
  const feeTx = existing ? await findCompanionFeeTx(id) : undefined;
  const { fee_amount: feeAmountRaw, ...columnPatch } = patch;

  if (existing) {
    await applyTransactionBalanceImpact(existing, -1);
  }

  const targetAcc = columnPatch.account_id ?? existing?.account_id;
  const targetToAcc = columnPatch.to_account_id ?? existing?.to_account_id;
  const targetType = columnPatch.type ?? existing?.type;
  const targetAmount = columnPatch.amount !== undefined ? Number(columnPatch.amount) : Number(existing?.amount ?? 0);
  const targetDate = columnPatch.transaction_date ?? existing?.transaction_date;
  const targetDescription = columnPatch.description ?? existing?.description ?? null;
  await applyTransactionBalanceImpact(
    { account_id: targetAcc, to_account_id: targetToAcc, type: targetType, amount: targetAmount },
    1
  );

  const cleanPatch: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(columnPatch)) {
    if (v === undefined) continue;
    if (k === 'tags' && Array.isArray(v)) cleanPatch[k] = JSON.stringify(v);
    else if (k === 'metadata' && v && typeof v === 'object') cleanPatch[k] = JSON.stringify(v);
    else cleanPatch[k] = v;
  }

  await enqueueMutation({
    entity: 'transaction',
    action: 'update',
    entityId: id,
    entityPayload: cleanPatch,
    serverPayload: serverPayloadFromInput(columnPatch),
    table: transactions,
    idColumn: transactions.id,
  });

  // Keep the companion fee debit in sync with the updated transfer.
  const desiredFee =
    feeAmountRaw !== undefined
      ? Math.round(Number(feeAmountRaw ?? 0) * 100) / 100
      : targetType === 'transfer' && feeTx
        ? Number(feeTx.amount)
        : 0;
  if (feeTx) {
    await deleteTransaction(feeTx.id);
  }
  if (targetType === 'transfer' && desiredFee > 0 && targetAcc) {
    await createTransaction({
      user_id: existing?.user_id ?? patch.user_id ?? '',
      account_id: targetAcc,
      to_account_id: null,
      category_id: null,
      debt_id: null,
      type: 'debit',
      amount: desiredFee,
      transaction_date: targetDate ?? '',
      description: `Transfer Fee: ${targetDescription || 'Internal Transfer'}`,
      notes: null,
      payee: null,
      reference: null,
      tags: null,
      metadata: { transfer_id: id, is_fee: true },
      receipt_local_uri: null,
    });
  }
}

export async function deleteTransaction(id: string): Promise<void> {
  const existing = await getTransaction(id);
  if (existing) {
    await applyTransactionBalanceImpact(existing, -1);
  }

  await enqueueMutation({
    entity: 'transaction',
    action: 'delete',
    entityId: id,
    entityPayload: {},
    serverPayload: { id },
    table: transactions,
    idColumn: transactions.id,
  });
}

const FK_FIELDS = new Set<keyof CreateTransactionInput>([
  'account_id',
  'to_account_id',
  'category_id',
  'debt_id',
]);

function serverPayloadFromInput(input: Partial<CreateTransactionInput>): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  const fields: (keyof CreateTransactionInput)[] = [
    'account_id',
    'to_account_id',
    'category_id',
    'debt_id',
    'type',
    'amount',
    'transaction_date',
    'description',
    'notes',
    'payee',
    'reference',
    'tags',
    'metadata',
  ];
  for (const f of fields) {
    const val = input[f];
    if (val === undefined) continue;
    payload[f] = FK_FIELDS.has(f) && val === '' ? null : val;
  }
  return payload;
}
