import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { api, type QueryParams, type Schemas, type Transaction } from '../client';
import { splitOfflineReceipt } from '../batchSync';
import { generateUuid } from '../../utils/uuid';
import { useAuthStore } from '../../store/authStore';
import { useNetworkStore } from '../../store/networkStore';
import { useOfflineQueueStore } from '../../store/offlineQueueStore';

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

/**
 * Unvalidated mutation input (offline queue payloads, form drafts).
 * Values are narrowed — never asserted — into a renderable Transaction.
 */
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

/**
 * Builds a renderable Transaction from unvalidated input without type
 * assertions. Every field of the generated schema type is optional, so a
 * fully-narrowed literal satisfies it directly. Missing server-owned
 * fields (relations, timestamps) fall back to local placeholders until
 * the server response replaces this row via invalidation.
 */
export function buildOptimisticTransaction(draft: TransactionDraft, idPrefix = 'optimistic'): Transaction {
  const now = new Date().toISOString();
  const type = draftString(draft.type, 'debit');
  return {
    id: `${idPrefix}-${generateUuid()}`,
    amount: draftNumber(draft.amount),
    type,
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

/**
 * Narrows a mutation patch to fields the Transaction type actually carries,
 * so optimistic cache updates never need `as unknown as Transaction`.
 */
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

export function useTransactions(params?: QueryParams) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useInfiniteQuery({
    queryKey: ['transactions', params],
    queryFn: async ({ pageParam = 1 }): Promise<TransactionPage> => {
      const response = await api.getTransactions({ ...params, page: pageParam, per_page: 20 });
      return {
        items: response.data || [],
        pagination: response.meta?.pagination,
      };
    },
    getNextPageParam: (lastPage) =>
      lastPage.pagination?.has_more ? (lastPage.pagination.current_page ?? 1) + 1 : undefined,
    initialPageParam: 1,
    enabled: isAuthenticated,
  });
}

export function useCategories() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const response = await api.getCategories();
      const raw = response.data as unknown;
      if (Array.isArray(raw)) return raw;
      if (raw && typeof raw === 'object' && Array.isArray((raw as { categories?: unknown }).categories)) {
        return (raw as { categories: Schemas['CategoryResource'][] }).categories;
      }
      return [];
    },
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 10,
  });
}

export type CreateTransactionInput =
  | Schemas['StoreTransactionRequest']
  | FormData
  | { payload: Schemas['StoreTransactionRequest'] | FormData; idempotencyKey?: string };

export function useCreateTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (args: CreateTransactionInput) => {
      const isWrapped = typeof args === 'object' && args !== null && !(args instanceof FormData) && 'payload' in args;
      const payload = isWrapped ? args.payload : args;
      const idempotencyKey = isWrapped ? args.idempotencyKey : undefined;

      const isOnline = useNetworkStore.getState().isConnected;
      if (!isOnline) {
        // FormData (receipt upload) cannot be serialized into the offline
        // queue — queuing `{}` would silently drop the transaction. Block
        // explicitly instead of losing user data (decision: receipts require
        // connectivity; metadata-only payloads queue normally).
        if (payload instanceof FormData) {
          throw new Error(
            'You are offline. Receipt attachments need a connection — reconnect to save this transaction with its receipt.'
          );
        }
        const plain = payload as Record<string, unknown>;
        const { rest, receipt } = splitOfflineReceipt(plain);
        await useOfflineQueueStore.getState().enqueueMutation({
          entity: 'transaction',
          action: 'create',
          payload: rest,
          ...(receipt ? { receipt } : {}),
        });
        return {
          data: buildOptimisticTransaction(rest, 'offline-tx'),
        };
      }
      return api.createTransaction(payload, idempotencyKey);
    },
    onMutate: async (args) => {
      await queryClient.cancelQueries({ queryKey: ['transactions'] });
      const previousEntries = queryClient.getQueriesData<TxPages>({ queryKey: ['transactions'] });

      const isWrapped = typeof args === 'object' && args !== null && !(args instanceof FormData) && 'payload' in args;
      const newPayload = isWrapped ? args.payload : args;
      const draft: TransactionDraft =
        newPayload instanceof FormData ? {} : newPayload;
      const optimisticTx: Transaction = buildOptimisticTransaction(draft);

      queryClient.setQueriesData<TxPages>({ queryKey: ['transactions'] }, (old) => {
        if (!old || old.pages.length === 0) return old;
        const [first, ...rest] = old.pages;
        return { ...old, pages: [{ ...first, items: [optimisticTx, ...first.items] }, ...rest] };
      });

      return { previousEntries };
    },
    onError: (_err, _variables, context) => {
      context?.previousEntries?.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['transaction-tags'] });
      queryClient.invalidateQueries({ queryKey: ['transaction-summary'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
  });
}

export function useTransaction(id?: string) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['transaction', id],
    queryFn: async () => {
      if (!id) return null;
      const response = await api.getTransaction(id);
      return response.data;
    },
    enabled: isAuthenticated && Boolean(id),
  });
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Schemas['UpdateTransactionRequest'] | FormData }) => {
      const isOnline = useNetworkStore.getState().isConnected;
      if (!isOnline) {
        if (payload instanceof FormData) {
          throw new Error(
            'You are offline. Receipt changes need a connection — reconnect to update this transaction.'
          );
        }
        const { rest, receipt } = splitOfflineReceipt(payload);
        await useOfflineQueueStore.getState().enqueueMutation({
          entity: 'transaction',
          action: 'update',
          payload: { id, ...rest },
          ...(receipt ? { receipt } : {}),
        });
        return { data: { ...buildOptimisticTransaction(rest), id } };
      }
      return api.updateTransaction(id, payload);
    },
    onMutate: async ({ id, payload }) => {
      await queryClient.cancelQueries({ queryKey: ['transactions'] });
      const previousEntries = queryClient.getQueriesData<TxPages>({ queryKey: ['transactions'] });

      const patch = payload instanceof FormData ? {} : toTransactionPatch(payload);
      queryClient.setQueriesData<TxPages>({ queryKey: ['transactions'] }, (old) =>
        old
          ? {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              items: page.items.map((item) =>
                item.id === id ? { ...item, ...patch } : item
              ),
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
    onSettled: (_, __, variables) => {
      queryClient.invalidateQueries({ queryKey: ['transaction-tags'] });
      queryClient.invalidateQueries({ queryKey: ['transaction-summary'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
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
      const isOnline = useNetworkStore.getState().isConnected;
      if (!isOnline) {
        await useOfflineQueueStore.getState().enqueueMutation({
          entity: 'transaction',
          action: 'delete',
          payload: { id: transactionId },
        });
        return { success: true };
      }
      return api.deleteTransaction(transactionId);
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
      queryClient.invalidateQueries({ queryKey: ['transaction-tags'] });
      queryClient.invalidateQueries({ queryKey: ['transaction-summary'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
  });
}

export function useUploadReceipt() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      transactionId,
      fileUri,
      filename,
      mimeType,
    }: {
      transactionId: string;
      fileUri: string;
      filename?: string;
      mimeType?: string;
    }) => api.uploadReceipt(transactionId, fileUri, filename, mimeType),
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
    mutationFn: (transactionId: string) => api.deleteReceipt(transactionId),
    onSuccess: (_, transactionId) => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transaction', transactionId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string; type: string; color?: string; icon?: string }) =>
      api.createCategory(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  });
}

export function useTransactionSummary(params?: QueryParams) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['transaction-summary', params],
    queryFn: async () => {
      const response = await api.getTransactionSummary(params);
      return response.data || null;
    },
    enabled: isAuthenticated,
  });
}

export function useTransactionTags() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['transaction-tags'],
    queryFn: async () => {
      const response = await api.getTransactionTags();
      const raw = response.data as unknown;
      const tags = raw && typeof raw === 'object' && 'tags' in raw ? raw.tags : raw;
      return Array.isArray(tags) ? tags.filter((tag): tag is string => typeof tag === 'string') : [];
    },
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 5,
  });
}

