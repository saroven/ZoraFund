import { and, desc, eq, isNull } from 'drizzle-orm';
import { getDb } from '../client';
import { transactions } from '../schema';
import { generateUuid } from '../../utils/uuid';
import { enqueueMutation, enqueueReceiptUpload } from './base';
import { adjustAccountBalance } from './accountRepo';

type TxRow = typeof transactions.$inferSelect;
type TxInsert = typeof transactions.$inferInsert;

export interface CreateTransactionInput {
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
  const id = generateUuid();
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

  if (input.account_id) {
    if (input.type === 'credit') {
      await adjustAccountBalance(input.account_id, Number(input.amount));
    } else if (input.type === 'debit') {
      await adjustAccountBalance(input.account_id, -Number(input.amount));
    } else if (input.type === 'transfer') {
      await adjustAccountBalance(input.account_id, -Number(input.amount));
      if (input.to_account_id) {
        await adjustAccountBalance(input.to_account_id, Number(input.amount));
      }
    }
  }

  return id;
}

export async function updateTransaction(
  id: string,
  patch: Partial<CreateTransactionInput>
): Promise<void> {
  const existing = await getTransaction(id);
  if (existing && existing.account_id) {
    if (existing.type === 'credit') {
      await adjustAccountBalance(existing.account_id, -Number(existing.amount));
    } else if (existing.type === 'debit') {
      await adjustAccountBalance(existing.account_id, Number(existing.amount));
    } else if (existing.type === 'transfer') {
      await adjustAccountBalance(existing.account_id, Number(existing.amount));
      if (existing.to_account_id) {
        await adjustAccountBalance(existing.to_account_id, -Number(existing.amount));
      }
    }
  }

  const targetAcc = patch.account_id ?? existing?.account_id;
  const targetToAcc = patch.to_account_id ?? existing?.to_account_id;
  const targetType = patch.type ?? existing?.type;
  const targetAmount = patch.amount !== undefined ? Number(patch.amount) : Number(existing?.amount ?? 0);
  if (targetAcc) {
    if (targetType === 'credit') {
      await adjustAccountBalance(targetAcc, targetAmount);
    } else if (targetType === 'debit') {
      await adjustAccountBalance(targetAcc, -targetAmount);
    } else if (targetType === 'transfer') {
      await adjustAccountBalance(targetAcc, -targetAmount);
      if (targetToAcc) {
        await adjustAccountBalance(targetToAcc, targetAmount);
      }
    }
  }

  const cleanPatch: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(patch)) {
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
    serverPayload: serverPayloadFromInput(patch),
    table: transactions,
    idColumn: transactions.id,
  });
}

export async function deleteTransaction(id: string): Promise<void> {
  const existing = await getTransaction(id);
  if (existing && existing.account_id) {
    if (existing.type === 'credit') {
      await adjustAccountBalance(existing.account_id, -Number(existing.amount));
    } else if (existing.type === 'debit') {
      await adjustAccountBalance(existing.account_id, Number(existing.amount));
    } else if (existing.type === 'transfer') {
      await adjustAccountBalance(existing.account_id, Number(existing.amount));
      if (existing.to_account_id) {
        await adjustAccountBalance(existing.to_account_id, -Number(existing.amount));
      }
    }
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
    if (input[f] !== undefined) payload[f] = input[f];
  }
  return payload;
}
