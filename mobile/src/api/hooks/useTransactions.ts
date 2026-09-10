import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Schemas, type Transaction } from '../client';
import { useAuthStore } from '../../store/authStore';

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
      // Backend returns data as a direct array or nested under .categories
      const raw = response.data;
      if (Array.isArray(raw)) return raw;
      const nested = (raw as any)?.categories;
      return Array.isArray(nested) ? nested : [];
    },
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 10, // 10 minutes
  });
}

export function useCreateTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Schemas['StoreTransactionRequest']) => api.createTransaction(payload),
    onSuccess: () => {
      // Invalidate relevant queries to re-pull fresh calculations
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
    mutationFn: ({ id, payload }: { id: string; payload: Schemas['UpdateTransactionRequest'] }) =>
      api.updateTransaction(id, payload),
    onSuccess: (_, variables) => {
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
    mutationFn: (transactionId: string) => api.deleteTransaction(transactionId),
    onSuccess: () => {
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
