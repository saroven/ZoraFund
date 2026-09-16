import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Schemas, type Transaction } from '../client';
import { useAuthStore } from '../../store/authStore';
import { useNetworkStore } from '../../store/networkStore';
import { useOfflineQueueStore } from '../../store/offlineQueueStore';

export function useTransactions(params?: Record<string, string | number>) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['transactions', params],
    queryFn: async () => {
      const response = await api.getTransactions(params);
      return {
        items: response.data || [],
        pagination: response.meta?.pagination,
      };
    },
    enabled: isAuthenticated,
  });
}

export function useCategories() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const response = await api.getCategories();
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 10,
  });
}

export function useCreateTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Schemas['StoreTransactionRequest'] | FormData) => {
      const isOnline = useNetworkStore.getState().isConnected;
      if (!isOnline) {
        await useOfflineQueueStore.getState().enqueueMutation({
          entity: 'transaction',
          action: 'create',
          payload: payload as any,
        });
        return {
          data: {
            id: `offline-tx-${Date.now()}`,
            ...(payload instanceof FormData ? {} : payload),
            created_at: new Date().toISOString(),
          } as unknown as Transaction,
        };
      }
      return api.createTransaction(payload);
    },
    onMutate: async (newPayload) => {
      await queryClient.cancelQueries({ queryKey: ['transactions'] });
      type TxList = { items: Transaction[]; pagination?: unknown };
      const previousEntries = queryClient.getQueriesData<TxList>({ queryKey: ['transactions'] });

      const payloadObj = newPayload instanceof FormData ? {} : (newPayload as any);
      const optimisticTx: Transaction = {
        id: `optimistic-${Date.now()}`,
        amount: payloadObj.amount || 0,
        type: (payloadObj.type || 'debit') as Transaction['type'],
        description: payloadObj.description || '',
        transaction_date: payloadObj.transaction_date || new Date().toISOString(),
        account_id: payloadObj.account_id || '',
        category_id: payloadObj.category_id || '',
        created_at: new Date().toISOString(),
      } as unknown as Transaction;

      queryClient.setQueriesData<TxList>({ queryKey: ['transactions'] }, (old) =>
        old ? { ...old, items: [optimisticTx, ...(old.items || [])] } : old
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
        await useOfflineQueueStore.getState().enqueueMutation({
          entity: 'transaction',
          action: 'update',
          payload: { id, ...(payload instanceof FormData ? {} : payload) } as any,
        });
        return { data: { id, ...(payload instanceof FormData ? {} : payload) } as unknown as Transaction };
      }
      return api.updateTransaction(id, payload);
    },
    onMutate: async ({ id, payload }) => {
      await queryClient.cancelQueries({ queryKey: ['transactions'] });
      type TxList = { items: Transaction[]; pagination?: unknown };
      const previousEntries = queryClient.getQueriesData<TxList>({ queryKey: ['transactions'] });

      const patch = payload instanceof FormData ? {} : payload;
      queryClient.setQueriesData<TxList>({ queryKey: ['transactions'] }, (old) =>
        old
          ? {
              ...old,
              items: old.items.map((item) =>
                item.id === id ? ({ ...item, ...patch } as unknown as Transaction) : item
              ),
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
      type TxList = { items: Transaction[]; pagination?: unknown };
      const previousEntries = queryClient.getQueriesData<TxList>({ queryKey: ['transactions'] });

      queryClient.setQueriesData<TxList>({ queryKey: ['transactions'] }, (old) =>
        old ? { ...old, items: old.items.filter((item) => item.id !== transactionId) } : old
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

export function useTransactionSummary(params?: Record<string, string | number>) {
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
      const raw = response.data;
      return Array.isArray(raw) ? (raw as string[]) : [];
    },
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 5,
  });
}

