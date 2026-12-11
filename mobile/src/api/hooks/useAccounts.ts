import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Account, type Schemas } from '../client';
import { isOnline, shouldFallbackToOutbox } from '../networkFallback';
import { useAuthStore } from '../../store/authStore';
import {
  createAccount as repoCreate,
  deleteAccount as repoDelete,
  getAccount as repoGet,
  listAccounts,
  updateAccount as repoUpdate,
} from '../../db/repos/accountRepo';
import { applyDeletes, applyUpserts } from '../../sync/apply';
import { runSync } from '../../sync/engine';
import { listDebts } from '../../db/repos/debtRepo';
import { listLendings } from '../../db/repos/lendingRepo';

/** Map a Drizzle row to the loose `Account` shape screens consume. */
function toAccount(row: Record<string, unknown>): Account {
  return {
    ...row,
    is_active: row.is_active === 1,
    include_in_net_worth: row.include_in_net_worth === 1,
  } as unknown as Account;
}

async function fetchAccounts(userId: string) {
  const [rows, debtRows, lendingRows] = await Promise.all([
    listAccounts(userId),
    listDebts(userId),
    listLendings(userId),
  ]);
  const accounts = rows.map(toAccount);
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const isCounted = (a: Account) =>
    (a as unknown as { is_active?: boolean }).is_active !== false &&
    (a as unknown as { include_in_net_worth?: boolean }).include_in_net_worth !== false;

  const counted = accounts.filter(isCounted);
  const assets = counted.reduce((sum, a) => sum + Number(a.balance ?? 0), 0);
  const lendingAssets = lendingRows.reduce(
    (sum, l) =>
      l.status === 'active' && l.include_in_net_worth === 1 ? sum + Number(l.outstanding_balance || 0) : sum,
    0,
  );
  const liabilities = debtRows.reduce(
    (sum, d) => (d.status !== 'paid_off' ? sum + Number(d.current_balance || 0) : sum),
    0,
  );
  const netWorth = round2(assets + lendingAssets - liabilities);
  const liquid = round2(
    counted
      .filter((a) => a.type === 'cash' || a.type === 'bank' || a.type === 'wallet')
      .reduce((sum, a) => sum + Number(a.balance || 0), 0),
  );

  const summaryByType = new Map<string, { type: string; count: number; total_balance: number }>();
  for (const a of accounts) {
    if ((a as unknown as { is_active?: boolean }).is_active === false) continue;
    const type = String(a.type ?? 'other');
    const entry = summaryByType.get(type) ?? { type, count: 0, total_balance: 0 };
    entry.count += 1;
    entry.total_balance = round2(entry.total_balance + Number(a.balance || 0));
    summaryByType.set(type, entry);
  }

  return {
    accounts,
    summary: [...summaryByType.values()],
    net_worth: netWorth,
    liquid_assets: liquid,
    meta: { total_accounts: accounts.length, net_worth: netWorth, liquid_balance: liquid },
  };
}

export function useAccounts() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id) ?? '';

  return useQuery({
    queryKey: ['accounts', userId],
    queryFn: () => fetchAccounts(userId),
    enabled: isAuthenticated && Boolean(userId),
    staleTime: 0,
  });
}

export function useAccount(id?: string) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return useQuery({
    queryKey: ['account', id],
    queryFn: async () => {
      if (!id) return null;
      const row = await repoGet(id);
      return row ? toAccount(row as unknown as Record<string, unknown>) : null;
    },
    enabled: isAuthenticated && Boolean(id),
  });
}

export function useCreateAccount() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id) ?? '';

  return useMutation({
    mutationFn: async (payload: Schemas['StoreAccountRequest']) => {
      if (isOnline()) {
        try {
          const res = await api.createAccount(payload);
          const serverAccount = (res as { data?: Record<string, unknown> })?.data;
          if (serverAccount?.id) {
            await applyUpserts('account', [serverAccount], userId);
            void runSync();
            return { id: String(serverAccount.id), data: serverAccount };
          }
        } catch (err) {
          if (!shouldFallbackToOutbox(err)) {
            throw err;
          }
        }
      }

      const id = await repoCreate({
        user_id: userId,
        name: (payload as unknown as { name: string }).name,
        type: (payload as unknown as { type?: string }).type ?? null,
        provider: (payload as unknown as { provider?: string }).provider ?? null,
        account_number: (payload as unknown as { account_number?: string }).account_number ?? null,
        balance: Number((payload as unknown as { balance?: number }).balance ?? 0),
        initial_balance: Number((payload as unknown as { initial_balance?: number }).initial_balance ?? (payload as unknown as { balance?: number }).balance ?? 0),
        currency: (payload as unknown as { currency?: string }).currency ?? 'BDT',
        is_active: (payload as unknown as { is_active?: boolean }).is_active,
        include_in_net_worth: (payload as unknown as { include_in_net_worth?: boolean }).include_in_net_worth,
        notes: (payload as unknown as { notes?: string }).notes ?? null,
      });
      void runSync();
      return { id, data: { id } };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateAccount() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id) ?? '';
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Schemas['UpdateAccountRequest'] }) => {
      if (isOnline()) {
        try {
          const res = await api.updateAccount(id, payload);
          const serverAccount = (res as { data?: Record<string, unknown> })?.data;
          if (serverAccount?.id) {
            await applyUpserts('account', [serverAccount], userId);
            void runSync();
            return { id, data: serverAccount };
          }
        } catch (err) {
          if (!shouldFallbackToOutbox(err)) {
            throw err;
          }
        }
      }

      await repoUpdate(id, payload as unknown as Parameters<typeof repoUpdate>[1]);
      void runSync();
      return { id };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['account'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (isOnline()) {
        try {
          await api.deleteAccountEntity(id);
          await applyDeletes('account', [id]);
          void runSync();
          return { id };
        } catch (err) {
          if (!shouldFallbackToOutbox(err)) {
            throw err;
          }
        }
      }

      await repoDelete(id);
      void runSync();
      return { id };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useRestoreAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await api.restoreAccount(id);
      const restored = (res as unknown as { data?: unknown })?.data;
      if (restored && typeof restored === 'object') {
        await applyUpserts('account', [restored as Record<string, unknown>], '');
      }
      void runSync();
      return { restored: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['trashed-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useTrashedAccounts(enabled = false) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['trashed-accounts'],
    queryFn: async (): Promise<Account[]> => {
      const res = await api.getTrashedAccounts();
      const data = (res as unknown as { data?: { accounts?: unknown } })?.data;
      const rows = Array.isArray(data?.accounts) ? data.accounts : [];
      return rows as unknown as Account[];
    },
    enabled: isAuthenticated && enabled,
    staleTime: 0,
  });
}
