import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { api, type QueryParams, type Schemas, type Transaction } from '../client';
import { isOnline, shouldFallbackToOutbox } from '../networkFallback';
import { generateUuid } from '../../utils/uuid';
import { useAuthStore } from '../../store/authStore';
import {
  applyTransactionBalanceImpact,
  createTransaction as repoCreate,
  deleteTransaction as repoDelete,
  getTransaction as repoGet,
  listTransactions,
  updateTransaction as repoUpdate,
} from '../../db/repos/transactionRepo';
import { listAccounts } from '../../db/repos/accountRepo';
import { listCategories } from '../../db/repos/categoryRepo';
import { createCategory as repoCreateCategory } from '../../db/repos/categoryRepo';
import { enqueueReceiptUpload } from '../../db/repos/base';
import { stageLocalReceipt } from '../../services/receiptStore';
import { applyDeletes, applyUpserts } from '../../sync/apply';
import { runSync } from '../../sync/engine';
import { localDateYmd } from '../../sync/time';

export interface TransactionPage {
  items: Transaction[];
  pagination?: {
    current_page?: number;
    per_page?: number;
    total?: number;
    has_more?: boolean;
  };
}

type TxPages = InfiniteData<TransactionPage>;

export interface TransactionDraft {
  amount?: unknown;
  type?: unknown;
  description?: unknown;
  transaction_date?: unknown;
  account_id?: unknown;
  to_account_id?: unknown;
  category_id?: unknown;
  payee?: unknown;
  tags?: unknown;
  receipt_url?: unknown;
  has_receipt?: unknown;
}

function draftNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
function draftString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}
function draftStringList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const tags = value.filter((t): t is string => typeof t === 'string');
  return tags.length > 0 ? tags : undefined;
}

export function buildOptimisticTransaction(draft: TransactionDraft, idPrefix = 'optimistic'): Transaction {
  const now = new Date().toISOString();
  return {
    id: `${idPrefix}-${generateUuid()}`,
    amount: draftNumber(draft.amount),
    type: draftString(draft.type, 'debit'),
    description: draftString(draft.description),
    payee: draftString(draft.payee) || undefined,
    transaction_date: draftString(draft.transaction_date, now),
    account_id: draftString(draft.account_id),
    to_account_id: draftString(draft.to_account_id) || undefined,
    category_id: draftString(draft.category_id) || undefined,
    tags: draftStringList(draft.tags),
    receipt_url: draftString(draft.receipt_url) || undefined,
    has_receipt: typeof draft.has_receipt === 'boolean' ? draft.has_receipt : undefined,
    created_at: now,
  };
}

export function toTransactionPatch(patch: TransactionDraft): Partial<Transaction> {
  const out: Partial<Transaction> = {};
  if (patch.amount !== undefined) out.amount = draftNumber(patch.amount);
  if (patch.type !== undefined) out.type = draftString(patch.type, 'debit');
  if (patch.description !== undefined) out.description = draftString(patch.description);
  if (patch.payee !== undefined) out.payee = draftString(patch.payee) || undefined;
  if (patch.transaction_date !== undefined) out.transaction_date = draftString(patch.transaction_date);
  if (patch.account_id !== undefined) out.account_id = draftString(patch.account_id);
  if (patch.to_account_id !== undefined) out.to_account_id = draftString(patch.to_account_id) || undefined;
  if (patch.category_id !== undefined) out.category_id = draftString(patch.category_id) || undefined;
  const tags = draftStringList(patch.tags);
  if (tags !== undefined) out.tags = tags;
  return out;
}

function rowToTransaction(row: Record<string, unknown>): Transaction {
  const tags = typeof row.tags === 'string' ? safeJson(row.tags) : row.tags;
  const metadata = typeof row.metadata === 'string' ? safeJson(row.metadata) : row.metadata;
  return {
    ...row,
    tags: Array.isArray(tags) ? (tags as string[]) : undefined,
    metadata: (metadata as Record<string, unknown>) ?? undefined,
    is_recurring: row.is_recurring === 1,
    receipt_url: (row.receipt_remote_url as string | null) ?? (row.receipt_local_uri as string | null) ?? undefined,
    has_receipt: Boolean(row.receipt_remote_url || row.receipt_local_uri),
  } as unknown as Transaction;
}

function safeJson(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function matchesFilters(row: Record<string, unknown>, params?: QueryParams): boolean {
  if (!params) return true;
  const p = params as Record<string, unknown>;
  if (p.type && row.type !== p.type) return false;
  if (p.account_id && row.account_id !== p.account_id) return false;
  if (p.category_id && row.category_id !== p.category_id) return false;
  if (p.date_from && typeof row.transaction_date === 'string' && row.transaction_date < String(p.date_from)) return false;
  if (p.date_to && typeof row.transaction_date === 'string' && row.transaction_date > String(p.date_to)) return false;
  if (p.search) {
    const q = String(p.search).toLowerCase();
    const hay = [row.description, row.payee, row.notes]
      .filter((v): v is string => typeof v === 'string')
      .map((v) => v.toLowerCase())
      .join(' ');
    if (!hay.includes(q)) return false;
  }
  if (p.tags) {
    const wanted = (Array.isArray(p.tags) ? p.tags : [p.tags])
      .map((t) => String(t).toLowerCase())
      .filter(Boolean);
    if (wanted.length > 0) {
      let rowTags: string[] = [];
      if (Array.isArray(row.tags)) rowTags = row.tags.map((t) => String(t).toLowerCase());
      else if (typeof row.tags === 'string') {
        try {
          const parsed = JSON.parse(row.tags);
          if (Array.isArray(parsed)) rowTags = parsed.map((t) => String(t).toLowerCase());
        } catch {
          rowTags = row.tags.toLowerCase().split(',').map((t) => t.trim()).filter(Boolean);
        }
      }
      if (!wanted.some((t) => rowTags.includes(t))) return false;
    }
  }
  return true;
}

export function useTransactions(params?: QueryParams) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id) ?? '';

  return useInfiniteQuery({
    queryKey: ['transactions', userId, params],
    queryFn: async ({ pageParam = 1 }): Promise<TransactionPage> => {
      const [rows, accountsList, categoriesList] = await Promise.all([
        listTransactions(userId),
        listAccounts(userId),
        listCategories(userId),
      ]);
      const accById = new Map(accountsList.map((a) => [a.id, a]));
      const catById = new Map(categoriesList.map((c) => [c.id, c]));

      const filtered = rows.filter((r) => matchesFilters(r as Record<string, unknown>, params));
      const perPage = 20;
      const start = ((pageParam as number) - 1) * perPage;
      const slice = filtered.slice(start, start + perPage);
      return {
        items: slice.map((r) => {
          const tx = rowToTransaction(r as Record<string, unknown>);
          const acc = r.account_id ? accById.get(r.account_id) : undefined;
          const cat = r.category_id ? catById.get(r.category_id) : undefined;
          return {
            ...tx,
            account: acc ? { id: acc.id, name: acc.name, type: acc.type, currency: acc.currency } : undefined,
            category: cat ? { id: cat.id, name: cat.name, color: cat.color } : undefined,
          } as Transaction;
        }),
        pagination: {
          current_page: pageParam as number,
          per_page: perPage,
          total: filtered.length,
          has_more: start + slice.length < filtered.length,
        },
      };
    },
    getNextPageParam: (lastPage) =>
      lastPage.pagination?.has_more ? (lastPage.pagination.current_page ?? 1) + 1 : undefined,
    initialPageParam: 1,
    enabled: isAuthenticated && Boolean(userId),
    staleTime: 0,
  });
}

export function useCategories() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id) ?? '';

  return useQuery({
    queryKey: ['categories', userId],
    queryFn: async () => {
      const rows = await listCategories(userId);
      return rows.map((r) => ({ ...r, is_system: r.is_system === 1 })) as unknown as Schemas['CategoryResource'][];
    },
    enabled: isAuthenticated && Boolean(userId),
    staleTime: 0,
  });
}

export type CreateTransactionInput =
  | Schemas['StoreTransactionRequest']
  | FormData
  | { payload: Schemas['StoreTransactionRequest'] | FormData; idempotencyKey?: string };

async function normalizeCreateInput(args: CreateTransactionInput): Promise<{
  fields: Record<string, unknown>;
  receiptUri: string | null;
}> {
  const isWrapped = typeof args === 'object' && args !== null && !(args instanceof FormData) && 'payload' in args;
  const payload = isWrapped ? args.payload : args;

  if (payload instanceof FormData) {
    const fields: Record<string, unknown> = {};
    let receiptUri: string | null = null;
    const fd = payload as unknown as {
      forEach?: (fn: (v: unknown, k: string) => void) => void;
      _parts?: Array<[string, unknown]>;
    };
    const visit = (v: unknown, k: string) => {
      if (k === 'receipt' && v && typeof v === 'object') {
        receiptUri = (v as { uri?: string }).uri ?? null;
      } else {
        fields[k] = v;
      }
    };
    if (typeof fd.forEach === 'function') {
      fd.forEach(visit);
    } else if (Array.isArray(fd._parts)) {
      for (const [k, v] of fd._parts) visit(v, k);
    }
    return { fields, receiptUri };
  }

  const plain = payload as Record<string, unknown>;
  const receipt = (plain as { __receipt?: { uri?: string } }).__receipt;
  const receiptUri = receipt?.uri ?? null;
  const { __receipt: _drop, ...rest } = plain as Record<string, unknown> & { __receipt?: unknown };
  void _drop;
  return { fields: rest, receiptUri };
}

export function useCreateTransaction() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id) ?? '';

  return useMutation({
    mutationFn: async (args: CreateTransactionInput) => {
      const isWrapped =
        typeof args === 'object' && args !== null && !(args instanceof FormData) && 'payload' in args;
      const rawPayload = isWrapped ? args.payload : args;
      const fallbackKey =
        isWrapped && args.idempotencyKey ? args.idempotencyKey : generateUuid();
      const fallbackEntityId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        fallbackKey
      )
        ? fallbackKey
        : generateUuid();

      // Online-first: persist directly to the remote API so the web & other
      // devices see the transaction immediately and server validation errors
      // surface right in the form. Fall back to the offline outbox only on
      // connectivity / 5xx transport failures.
      if (isOnline()) {
        try {
          let apiPayload: Schemas['StoreTransactionRequest'] | FormData;
          if (rawPayload instanceof FormData) {
            apiPayload = rawPayload;
          } else {
            const { __receipt: _drop, ...clean } = rawPayload as Record<string, unknown> & {
              __receipt?: unknown;
            };
            void _drop;
            apiPayload = clean as Schemas['StoreTransactionRequest'];
          }

          const res = await api.createTransaction(apiPayload, fallbackKey);
          const serverTx = (res as { data?: Record<string, unknown> })?.data;
          if (serverTx?.id) {
            await applyUpserts('transaction', [serverTx], userId);
            await applyTransactionBalanceImpact(
              {
                account_id: (serverTx.account_id as string) ?? null,
                to_account_id: (serverTx.to_account_id as string) ?? null,
                type: (serverTx.type as string) ?? null,
                amount: serverTx.amount as number | string | null,
              },
              1
            );
            void runSync();
            return { data: serverTx as unknown as Transaction };
          }
        } catch (err) {
          if (!shouldFallbackToOutbox(err)) {
            throw err;
          }
        }
      }

      const { fields, receiptUri } = await normalizeCreateInput(args);
      const staged = receiptUri
        ? await stageLocalReceipt(receiptUri, fallbackEntityId)
        : null;

      const id = await repoCreate({
        id: fallbackEntityId,
        user_id: userId,
        account_id: String(fields.account_id ?? ''),
        to_account_id: (fields.to_account_id as string) ?? null,
        category_id: (fields.category_id as string) ?? null,
        debt_id: (fields.debt_id as string) ?? null,
        type: String(fields.type ?? 'debit'),
        amount: Number(fields.amount ?? 0),
        transaction_date: String(fields.transaction_date ?? localDateYmd()),
        description: (fields.description as string) ?? null,
        notes: (fields.notes as string) ?? null,
        payee: (fields.payee as string) ?? null,
        reference: (fields.reference as string) ?? null,
        tags: Array.isArray(fields.tags) ? (fields.tags as string[]) : null,
        metadata: (fields.metadata as Record<string, unknown>) ?? null,
        receipt_local_uri: staged,
      });

      // Offline transfer fees need a companion debit, mirroring the server.
      const feeAmount = Number((fields as { fee_amount?: unknown }).fee_amount ?? 0);
      if (String(fields.type) === 'transfer' && feeAmount > 0) {
        await repoCreate({
          user_id: userId,
          account_id: String(fields.account_id ?? ''),
          to_account_id: null,
          category_id: null,
          debt_id: null,
          type: 'debit',
          amount: feeAmount,
          transaction_date: String(fields.transaction_date ?? localDateYmd()),
          description: `Transfer Fee: ${String(fields.description ?? 'Internal Transfer')}`,
          notes: null,
          payee: null,
          reference: null,
          tags: null,
          metadata: { transfer_id: id, is_fee: true },
          receipt_local_uri: null,
        });
      }

      void runSync();
      return { data: { id, ...fields } as unknown as Transaction };
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transaction-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
  });
}

export function useTransaction(id?: string) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id) ?? '';

  return useQuery({
    queryKey: ['transaction', id],
    queryFn: async () => {
      if (!id) return null;
      const row = await repoGet(id);
      if (!row) return null;
      const [accountsList, categoriesList] = await Promise.all([
        listAccounts(userId),
        listCategories(userId),
      ]);
      const acc = row.account_id ? accountsList.find((a) => a.id === row.account_id) : undefined;
      const cat = row.category_id ? categoriesList.find((c) => c.id === row.category_id) : undefined;
      const tx = rowToTransaction(row as unknown as Record<string, unknown>);
      return {
        ...tx,
        account: acc ? { id: acc.id, name: acc.name, type: acc.type, currency: acc.currency } : undefined,
        category: cat ? { id: cat.id, name: cat.name, color: cat.color } : undefined,
      } as Transaction;
    },
    enabled: isAuthenticated && Boolean(id),
    staleTime: 0,
  });
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id) ?? '';

  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Schemas['UpdateTransactionRequest'] | FormData }) => {
      if (isOnline()) {
        try {
          const existing = await repoGet(id);
          let apiPayload: Schemas['UpdateTransactionRequest'] | FormData;
          if (payload instanceof FormData) {
            apiPayload = payload;
          } else {
            const { __receipt: _drop, ...clean } = payload as Record<string, unknown> & {
              __receipt?: unknown;
            };
            void _drop;
            apiPayload = clean as Schemas['UpdateTransactionRequest'];
          }
          const res = await api.updateTransaction(id, apiPayload);
          const serverTx = (res as { data?: Record<string, unknown> })?.data;
          if (serverTx?.id) {
            if (existing) {
              await applyTransactionBalanceImpact(existing, -1);
            }
            await applyUpserts('transaction', [serverTx], userId);
            await applyTransactionBalanceImpact(
              {
                account_id: (serverTx.account_id as string) ?? null,
                to_account_id: (serverTx.to_account_id as string) ?? null,
                type: (serverTx.type as string) ?? null,
                amount: serverTx.amount as number | string | null,
              },
              1
            );
            void runSync();
            return { data: serverTx as unknown as Transaction };
          }
        } catch (err) {
          if (!shouldFallbackToOutbox(err)) {
            throw err;
          }
        }
      }

      const args: CreateTransactionInput = payload instanceof FormData ? payload : (payload as Schemas['StoreTransactionRequest']);
      const { fields, receiptUri } = await normalizeCreateInput(args);
      const staged = receiptUri ? await stageLocalReceipt(receiptUri, id) : null;
      const patch: Parameters<typeof repoUpdate>[1] = {
        account_id: (fields.account_id as string) ?? undefined,
        to_account_id: (fields.to_account_id as string) ?? undefined,
        category_id: (fields.category_id as string) ?? undefined,
        debt_id: (fields.debt_id as string) ?? undefined,
        type: fields.type == null ? undefined : String(fields.type),
        amount: fields.amount == null ? undefined : Number(fields.amount),
        transaction_date: (fields.transaction_date as string) ?? undefined,
        description: (fields.description as string) ?? undefined,
        notes: (fields.notes as string) ?? undefined,
        payee: (fields.payee as string) ?? undefined,
        reference: (fields.reference as string) ?? undefined,
        tags: Array.isArray(fields.tags) ? (fields.tags as string[]) : undefined,
        metadata: (fields.metadata as Record<string, unknown>) ?? undefined,
        fee_amount: (fields as { fee_amount?: unknown }).fee_amount == null ? undefined : Number((fields as { fee_amount?: unknown }).fee_amount),
      };
      if (staged) patch.receipt_local_uri = staged;
      await repoUpdate(id, patch);
      void runSync();
      return { data: { id, ...fields } as unknown as Transaction };
    },
    onSettled: (_, __, variables) => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transaction-summary'] });
      queryClient.invalidateQueries({ queryKey: ['transaction', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
  });
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (transactionId: string) => {
      if (isOnline()) {
        try {
          const existing = await repoGet(transactionId);
          await api.deleteTransaction(transactionId);
          if (existing) {
            await applyTransactionBalanceImpact(existing, -1);
          }
          await applyDeletes('transaction', [transactionId]);
          void runSync();
          return { success: true };
        } catch (err) {
          if (!shouldFallbackToOutbox(err)) {
            throw err;
          }
        }
      }
      await repoDelete(transactionId);
      void runSync();
      return { success: true };
    },
    onMutate: async (transactionId) => {
      await queryClient.cancelQueries({ queryKey: ['transactions'] });
      const previousEntries = queryClient.getQueriesData<TxPages>({ queryKey: ['transactions'] });
      queryClient.setQueriesData<TxPages>({ queryKey: ['transactions'] }, (old) =>
        old
          ? {
              ...old,
              pages: old.pages.map((page) => ({
                ...page,
                items: page.items.filter((item) => item.id !== transactionId),
              })),
            }
          : old
      );
      return { previousEntries };
    },
    onError: (_err, _variables, context) => {
      context?.previousEntries?.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transaction-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
  });
}

export function useUploadReceipt() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      transactionId,
      fileUri,
      filename,
      mimeType,
    }: {
      transactionId: string;
      fileUri: string;
      filename?: string;
      mimeType?: string;
    }) => {
      const staged = await stageLocalReceipt(fileUri, transactionId);
      await repoUpdate(transactionId, { receipt_local_uri: staged });
      await enqueueReceiptUpload(transactionId, staged);
      void runSync();
      // Preserve return shape for callers.
      return { data: { receipt_url: staged, filename, mimeType } };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transaction', variables.transactionId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteReceipt() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (transactionId: string) => {
      if (isOnline()) {
        try {
          await api.deleteReceipt(transactionId);
        } catch (err) {
          if (!shouldFallbackToOutbox(err)) {
            throw err;
          }
        }
      }
      const existing = await repoGet(transactionId);
      let existingMeta: Record<string, unknown> = {};
      if (existing?.metadata) {
        try {
          const parsed = JSON.parse(existing.metadata);
          if (parsed && typeof parsed === 'object') existingMeta = parsed as Record<string, unknown>;
        } catch {
          // ignore malformed metadata
        }
      }
      await repoUpdate(transactionId, {
        receipt_local_uri: null,
        metadata: { ...existingMeta, receipt_cleared: true },
      });
      void runSync();
      return { success: true };
    },
    onSuccess: (_, transactionId) => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transaction', transactionId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id) ?? '';
  return useMutation({
    mutationFn: async (payload: { name: string; type: string; color?: string; icon?: string }) => {
      if (isOnline()) {
        try {
          const res = await api.createCategory(payload);
          const serverCat = (res as { data?: Record<string, unknown> })?.data;
          if (serverCat?.id) {
            await applyUpserts('category', [serverCat], userId);
            return { data: serverCat };
          }
        } catch (err) {
          if (!shouldFallbackToOutbox(err)) {
            throw err;
          }
        }
      }

      const id = await repoCreateCategory({
        user_id: userId,
        name: payload.name,
        type: payload.type,
        color: payload.color ?? null,
        icon: payload.icon ?? null,
      });
      void runSync();
      return { data: { id, ...payload } };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  });
}

// Fully client-computed transaction summary from local SQLite.
export function useTransactionSummary(params?: QueryParams) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id) ?? '';

  return useQuery({
    queryKey: ['transaction-summary', userId, params],
    queryFn: async () => {
      const rows = await listTransactions(userId);
      const filtered = rows.filter((r) => matchesFilters(r as Record<string, unknown>, params));
      const inflow = filtered
        .filter((r) => r.type === 'credit')
        .reduce((sum, r) => sum + Number(r.amount || 0), 0);
      const outflow = filtered
        .filter((r) => r.type === 'debit')
        .reduce((sum, r) => sum + Number(r.amount || 0), 0);
      return {
        inflow,
        outflow,
        net: inflow - outflow,
        total_count: filtered.length,
      };
    },
    enabled: isAuthenticated && Boolean(userId),
    staleTime: 0,
  });
}

export function useTransactionTags() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id) ?? '';

  return useQuery({
    queryKey: ['transaction-tags', userId],
    queryFn: async () => {
      const rows = await listTransactions(userId);
      const set = new Set<string>();
      for (const r of rows) {
        const tags = typeof r.tags === 'string' ? safeJson(r.tags) : r.tags;
        if (Array.isArray(tags)) {
          for (const t of tags) if (typeof t === 'string') set.add(t);
        }
      }
      return Array.from(set).sort();
    },
    enabled: isAuthenticated && Boolean(userId),
    staleTime: 0,
  });
}
