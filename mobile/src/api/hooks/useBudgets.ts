import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type BudgetOverview, type SetBudgetPayload } from '../client';
import { useAuthStore } from '../../store/authStore';

export function useBudgets(month?: number, year?: number) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['budgets', month, year],
    queryFn: async (): Promise<BudgetOverview | null> => {
      const response = await api.getBudgets(month, year);
      return response.data ?? null;
    },
    enabled: isAuthenticated,
  });
}

export function useSetBudget() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SetBudgetPayload) => api.setBudget(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
  });
}

export function useDeleteBudget() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (budgetId: string | number) => api.deleteBudget(budgetId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
  });
}
