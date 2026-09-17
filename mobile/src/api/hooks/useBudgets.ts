import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type BudgetOverview, type BudgetDetailData, type SetBudgetPayload } from '../client';
import { useAuthStore } from '../../store/authStore';

export function useBudgets(
  month?: number,
  year?: number,
  /** `enabled: false` lets callers use the overview purely as a fallback
   *  instead of always paying for the full list. */
  options?: { enabled?: boolean }
) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['budgets', month, year],
    queryFn: async (): Promise<BudgetOverview | null> => {
      const response = await api.getBudgets(month, year);
      return response.data ?? null;
    },
    enabled: isAuthenticated && (options?.enabled ?? true),
  });
}

export function useBudgetDetail(idOrCategoryId?: string, month?: string) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['budget-detail', idOrCategoryId, month],
    queryFn: async (): Promise<BudgetDetailData | null> => {
      if (!idOrCategoryId) return null;
      const response = await api.getBudgetDetail(idOrCategoryId, month);
      return response.data ?? null;
    },
    enabled: isAuthenticated && Boolean(idOrCategoryId),
  });
}

export function useSetBudget() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SetBudgetPayload) => api.setBudget(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      queryClient.invalidateQueries({ queryKey: ['budget-detail'] });
    },
  });
}

export function useDeleteBudget() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (budgetId: string | number) => api.deleteBudget(budgetId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      queryClient.invalidateQueries({ queryKey: ['budget-detail'] });
    },
  });
}
