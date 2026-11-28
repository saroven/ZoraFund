import { useQuery } from '@tanstack/react-query';
import type { DashboardData } from '../client';
import { useAuthStore } from '../../store/authStore';
import { listAccounts } from '../../db/repos/accountRepo';
import { listCategories } from '../../db/repos/categoryRepo';
import { listDebts } from '../../db/repos/debtRepo';
import { listRecurring } from '../../db/repos/recurringRepo';
import { listTransactions } from '../../db/repos/transactionRepo';
import { localDateYmd } from '../../sync/time';

/**
 * Fully client-computed dashboard from local Drizzle. Server dashboard is
 * bypassed — every metric here is derivable from the entity tables.
 */
async function computeDashboard(userId: string): Promise<DashboardData | null> {
  if (!userId) return null;
  const [accounts, txRows, categories, debts, recurringRows] = await Promise.all([
    listAccounts(userId),
    listTransactions(userId),
    listCategories(userId),
    listDebts(userId),
    listRecurring(userId),
  ]);

  const today = localDateYmd();
  const now = new Date();
  const monthPrefix = today.slice(0, 7);

  const netWorth = accounts.reduce((sum, a) => {
    return a.include_in_net_worth === 1 && a.is_active !== 0 ? sum + Number(a.balance) : sum;
  }, 0);

  const monthTx = txRows.filter((t) => typeof t.transaction_date === 'string' && t.transaction_date.startsWith(monthPrefix));
  const income = monthTx.filter((t) => t.type === 'credit').reduce((s, t) => s + Number(t.amount), 0);
  const expense = monthTx.filter((t) => t.type === 'debit').reduce((s, t) => s + Number(t.amount), 0);

  const catById = new Map(categories.map((c) => [c.id, c]));
  const breakdown = new Map<string, { amount: number; name: string; color: string | null }>();
  for (const t of monthTx) {
    if (t.type !== 'debit' || !t.category_id) continue;
    const cat = catById.get(t.category_id);
    const key = t.category_id;
    const prev = breakdown.get(key);
    breakdown.set(key, {
      amount: (prev?.amount ?? 0) + Number(t.amount),
      name: prev?.name ?? cat?.name ?? 'Uncategorized',
      color: prev?.color ?? cat?.color ?? null,
    });
  }
  const category_breakdown = Array.from(breakdown.entries())
    .sort((a, b) => b[1].amount - a[1].amount)
    .slice(0, 5)
    .map(([category_id, v]) => ({ category_id, category_name: v.name, color: v.color, amount: v.amount, total: v.amount }));

  // 12-month trend by YYYY-MM.
  const trend: { month: string; income: number; expense: number }[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    trend.push({ month: key, income: 0, expense: 0 });
  }
  const trendIdx = new Map(trend.map((t, i) => [t.month, i]));
  for (const t of txRows) {
    const key = typeof t.transaction_date === 'string' ? t.transaction_date.slice(0, 7) : '';
    const i = trendIdx.get(key);
    if (i === undefined) continue;
    if (t.type === 'credit') trend[i].income += Number(t.amount);
    if (t.type === 'debit') trend[i].expense += Number(t.amount);
  }

  const upcomingSoon = new Date(); upcomingSoon.setDate(upcomingSoon.getDate() + 7);
  const soonYmd = upcomingSoon.toISOString().slice(0, 10);

  const upcoming_recurring = recurringRows
    .filter((r) => r.status === 'active' && r.next_due_date && r.next_due_date <= soonYmd)
    .sort((a, b) => (a.next_due_date ?? '').localeCompare(b.next_due_date ?? ''))
    .slice(0, 5);

  const upcoming_debts = debts
    .filter((d) => d.next_payment_date && d.next_payment_date <= soonYmd)
    .sort((a, b) => (a.next_payment_date ?? '').localeCompare(b.next_payment_date ?? ''))
    .slice(0, 5);

  const accById = new Map(accounts.map((a) => [a.id, a]));

  const liquidAssets = accounts
    .filter(
      (a) =>
        a.include_in_net_worth === 1 &&
        a.is_active !== 0 &&
        (a.type === 'bank' ||
          a.type === 'checking' ||
          a.type === 'cash' ||
          a.type === 'savings' ||
          a.type === 'wallet' ||
          !a.type)
    )
    .reduce((sum, a) => sum + Number(a.balance || 0), 0);

  const recent_transactions = [...txRows]
    .sort((a, b) => (b.transaction_date ?? '').localeCompare(a.transaction_date ?? ''))
    .slice(0, 10)
    .map((r) => {
      const cat = r.category_id ? catById.get(r.category_id) : undefined;
      const acc = r.account_id ? accById.get(r.account_id) : undefined;
      return {
        ...r,
        category: cat ? { id: cat.id, name: cat.name, color: cat.color } : undefined,
        account: acc ? { id: acc.id, name: acc.name, type: acc.type, currency: acc.currency } : undefined,
        is_recurring: r.is_recurring === 1,
        receipt_url: (r.receipt_remote_url as string | null) ?? (r.receipt_local_uri as string | null) ?? undefined,
        has_receipt: Boolean(r.receipt_remote_url || r.receipt_local_uri),
      };
    });

  return {
    net_worth: netWorth,
    liquid_assets: liquidAssets,
    monthly_totals: {
      income,
      expense,
      net: income - expense,
    },
    monthly_income: income,
    monthly_expense: expense,
    monthly_savings: income - expense,
    category_breakdown,
    monthly_trend: trend,
    upcoming_recurring,
    upcoming_debts,
    recent_transactions,
    accounts_count: accounts.length,
  } as unknown as DashboardData;
}

export function useDashboard() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id) ?? '';

  return useQuery({
    queryKey: ['dashboard', userId],
    queryFn: () => computeDashboard(userId),
    enabled: isAuthenticated && Boolean(userId),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
}
