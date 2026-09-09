import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Schemas } from '../client';
import { useAuthStore } from '../../store/authStore';

export function useBudgets(month?: number, year?: number) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['budgets', month, year],
    queryFn: async () => {
      const response = await api.getBudgets(month, year);
      const raw = response.data as any;
      const categoriesList = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.categories)
        ? raw.categories.map((c: any) => ({
            ...c,
            amount: c.budget_amount ?? c.amount ?? 0,
            spent: c.spent_amount ?? c.spent ?? 0,
            percentage_used: c.percentage ?? c.percentage_used ?? 0,
            is_over_budget: c.status === 'exceeded' || c.status === 'danger' || (c.percentage ?? 0) > 100,
          }))
        : [];
      return categoriesList;
    },
    enabled: isAuthenticated,
  });
}

export function useSetBudget() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Schemas['SetBudgetRequest']) => api.setBudget(payload),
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
