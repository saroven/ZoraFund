import { validateTransferAccounts } from './moneyValidation';
import type { Schemas } from '../api/client';

/** Sentinel key on the create/update payload that carries a picker-staged
 *  receipt through to the mutation layer. The mutation layer strips this key
 *  before writing to Drizzle / sending to the server. */
export const OFFLINE_RECEIPT_KEY = '__receipt' as const;

export type TransactionKind = 'expense' | 'income' | 'transfer';

/** Form payload: request schema plus fields the API accepts beyond it. */
export type TransactionFormPayload = Schemas['StoreTransactionRequest'] & {
  payee?: string;
  reference?: string;
  notes?: string;
  is_recurring?: boolean;
  [OFFLINE_RECEIPT_KEY]?: { uri: string; filename: string; mimeType: string };
};

export interface BuildTransactionPayloadInput {
  type: TransactionKind;
  /** Already validated/parsed by the caller — amount validity is a separate,
   *  earlier gate (the form also uses it to decide whether to prompt
   *  "create an account first" before ever reaching this function). */
  parsedAmount: number;
  accountId: string;
  toAccountId: string;
  categoryId: string;
  transactionDate: string;
  payee: string;
  description: string;
  reference: string;
  notes: string;
  /** Comma-separated, as typed in the tags input. */
  tags: string;
  isRecurring: boolean;
  categories: Array<{ id?: string; name?: string }>;
  accounts: Array<{ id?: string; name?: string }>;
}

export type BuildTransactionPayloadResult =
  | { ok: true; payload: TransactionFormPayload }
  | { ok: false; error: string };

/**
 * Builds the transaction request payload and runs the one validation that
 * genuinely depends on the assembled fields (transfer accounts must be
 * distinct). Pure and side-effect free — no store reads, no navigation, no
 * toasts — so it's testable without rendering add-transaction.tsx.
 */
export function buildTransactionPayload(
  input: BuildTransactionPayloadInput
): BuildTransactionPayloadResult {
  const catId = input.categoryId || undefined;
  const currentCat = input.categories.find((c) => c.id === catId);
  const destAccount = input.accounts.find((a) => a.id === input.toAccountId);

  const defaultTitle =
    input.type === 'transfer'
      ? destAccount
        ? `Transfer to ${destAccount.name}`
        : 'Transfer'
      : currentCat?.name || (input.type === 'income' ? 'Income' : 'Expense');

  const finalDescription = input.description.trim() || input.payee.trim() || defaultTitle;

  const payload: TransactionFormPayload = {
    type: input.type === 'income' ? 'credit' : input.type === 'expense' ? 'debit' : 'transfer',
    amount: input.parsedAmount,
    account_id: input.accountId,
    transaction_date: input.transactionDate,
    payee: input.payee.trim() || undefined,
    description: finalDescription,
    reference: input.reference.trim() || undefined,
    notes: input.notes.trim() || undefined,
    tags: input.tags.trim()
      ? [...new Set(input.tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 20)
      : undefined,
    is_recurring: input.isRecurring,
  };

  if (input.type === 'transfer') {
    const transferErr = validateTransferAccounts(input.accountId, input.toAccountId, true);
    if (transferErr) return { ok: false, error: transferErr };
    payload.to_account_id = input.toAccountId;
  } else if (catId) {
    payload.category_id = catId;
  }

  return { ok: true, payload };
}
