import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { BudgetDetailData, BudgetOverview, SetBudgetPayload } from '../client';
import { useAuthStore } from '../../store/authStore';
import { deleteBudget as repoDelete, listBudgets, upsertBudget } from '../../db/repos/budgetRepo';
import { listCategories } from '../../db/repos/categoryRepo';
import { listTransactions } from '../../db/repos/transactionRepo';
import { runSync } from '../../sync/engine';

function monthKey(month?: number, year?: number): string | undefined {
  if (!month || !year) return undefined;
  return `${year}-${String(month).padStart(2, '0')}`;
}

async function buildOverview(userId: string, month?: number, year?: number): Promise<BudgetOverview> {
  const key = monthKey(month, year);
  const [budgetRows, categoryRows, transactionRows] = await Promise.all([
    listBudgets(userId, key),
    listCategories(userId),
    listTransactions(userId),
  ]);

  const catById = new Map(categoryRows.map((c) => [c.id, c]));
  const spentByCat = new Map<string, number>();
  for (const tx of transactionRows) {
    if (!tx.category_id) continue;
    if (tx.type !== 'debit') continue;
    if (key && typeof tx.transaction_date === 'string' && !tx.transaction_date.startsWith(key)) continue;
    spentByCat.set(tx.category_id, (spentByCat.get(tx.category_id) ?? 0) + Number(tx.amount));
  }

  let totalBudget = 0;
  let totalSpent = 0;
  const categories = budgetRows.map((b) => {
    const cat = catById.get(b.category_id ?? '');
    const spent = spentByCat.get(b.category_id ?? '') ?? 0;
    totalBudget += Number(b.amount);
    totalSpent += spent;
    return {
      id: b.id,
      category_id: b.category_id,
      category_name: cat?.name ?? 'Uncategorized',
      category_color: cat?.color ?? null,
      budget_amount: Number(b.amount),
      spent_amount: spent,
      remaining_amount: Number(b.amount) - spent,
      percentage: b.amount > 0 ? Math.min(100, Math.round((spent / Number(b.amount)) * 100)) : 0,
      month: b.month,
    };
  });

  return {
    month: key,
    total_budget: totalBudget,
    total_spent: totalSpent,
    remaining: totalBudget - totalSpent,
    categories,
  } as unknown as BudgetOverview;
}

export function useBudgets(month?: number, year?: number, options?: { enabled?: boolean }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id) ?? '';

  return useQuery({
    queryKey: ['budgets', userId, month, year],
    queryFn: () => buildOverview(userId, month, year),
    enabled: isAuthenticated && Boolean(userId) && (options?.enabled ?? true),
    staleTime: 0,
  });
}

export function useBudgetDetail(idOrCategoryId?: string, month?: string) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id) ?? '';

  return useQuery({
    queryKey: ['budget-detail', idOrCategoryId, month],
    queryFn: async (): Promise<BudgetDetailData | null> => {
      if (!idOrCategoryId) return null;
      const [budgetRows, txRows, catRows] = await Promise.all([
        listBudgets(userId, month),
        listTransactions(userId),
        listCategories(userId),
      ]);
      const budget =
        budgetRows.find((b) => b.id === idOrCategoryId) ??
        budgetRows.find((b) => b.category_id === idOrCategoryId);
      if (!budget) return null;
      const cat = catRows.find((c) => c.id === budget.category_id);
      const monthPrefix = budget.month;
      const relevant = txRows.filter(
        (t) => t.category_id === budget.category_id && typeof t.transaction_date === 'string' && t.transaction_date.startsWith(monthPrefix)
      );
      const spent = relevant.filter((t) => t.type === 'debit').reduce((s, t) => s + Number(t.amount), 0);
      return {
        id: budget.id,
        category_id: budget.category_id,
        category: cat ? { id: cat.id, name: cat.name, color: cat.color } : null,
        month: budget.month,
        amount: Number(budget.amount),
        spent,
        remaining: Number(budget.amount) - spent,
        transactions: relevant,
      } as unknown as BudgetDetailData;
    },
    enabled: isAuthenticated && Boolean(idOrCategoryId),
  });
}

export function useSetBudget() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id) ?? '';

  return useMutation({
    mutationFn: async (payload: SetBudgetPayload) => {
      const month = String((payload as unknown as { month?: string }).month ?? '');
      const category_id = String((payload as unknown as { category_id?: string }).category_id ?? '');
      const amount = Number((payload as unknown as { amount?: number }).amount ?? 0);
      const notes = (payload as unknown as { notes?: string }).notes ?? null;
      const id = await upsertBudget({ user_id: userId, category_id, amount, month, notes });
      void runSync();
      return { id };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      queryClient.invalidateQueries({ queryKey: ['budget-detail'] });
    },
  });
}

export function useDeleteBudget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (budgetId: string | number) => {
      await repoDelete(String(budgetId));
      void runSync();
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      queryClient.invalidateQueries({ queryKey: ['budget-detail'] });
    },
  });
}
