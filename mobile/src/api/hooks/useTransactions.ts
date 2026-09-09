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
      return response.data || [];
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
