import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Account, type ApiError, type Schemas } from '../client';
import { useAuthStore } from '../../store/authStore';

interface AccountResponseContainer {
  accounts?: Account[];
  account?: Account;
  summary?: Record<string, unknown>;
  net_worth?: number;
  liquid_assets?: number;
}

export function useAccounts() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const response = await api.getAccounts();
      const raw = response.data as Account[] | AccountResponseContainer | undefined;
      const accountsList: Account[] = Array.isArray(raw)
        ? raw
        : Array.isArray((raw as AccountResponseContainer)?.accounts)
        ? ((raw as AccountResponseContainer).accounts as Account[])
        : [];

      const container = Array.isArray(raw) ? null : raw;

      return {
        accounts: accountsList,
        summary: container?.summary || null,
        net_worth: container?.net_worth ?? 0,
        liquid_assets: container?.liquid_assets ?? 0,
        meta: response.meta || {
          total_accounts: accountsList.length,
          net_worth: container?.net_worth ?? 0,
          liquid_balance: container?.liquid_assets ?? 0,
        },
      };
    },
    enabled: isAuthenticated,
  });
}

export function useAccount(id?: string) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['account', id],
    queryFn: async () => {
      if (!id) return null;
      try {
        const response = await api.getAccount(id);
        const data = response.data as Account | AccountResponseContainer | undefined;
        if (!data) return null;
        if ('account' in data && data.account) return data.account;
        return data as Account;
      } catch (err) {
        // Only a genuine 404 falls back to searching the full list — a 401,
        // 500, or network timeout must surface as a real error instead of
        // silently masquerading as "not found" (or as a false success, if
        // the fallback list happens to still contain the account).
        if ((err as ApiError)?.status !== 404) throw err;
        const allRes = await api.getAccounts();
        const raw = allRes.data as Account[] | AccountResponseContainer | undefined;
        const list: Account[] = Array.isArray(raw)
          ? raw
          : Array.isArray((raw as AccountResponseContainer)?.accounts)
          ? ((raw as AccountResponseContainer).accounts as Account[])
          : [];
        return list.find((a) => a.id === id) || null;
      }
    },
    enabled: isAuthenticated && Boolean(id),
  });
}

export function useCreateAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Schemas['StoreAccountRequest']) => api.createAccount(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Schemas['UpdateAccountRequest'] }) =>
      api.updateAccount(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.deleteAccountEntity(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useRestoreAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.restoreAccount(id),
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
    queryFn: async (): Promise<Schemas['AccountResource'][]> => {
      const response = await api.getTrashedAccounts();
      const raw: unknown = response.data;
      if (Array.isArray(raw)) return raw as Schemas['AccountResource'][];
      if (raw && typeof raw === 'object' && Array.isArray((raw as { accounts?: unknown }).accounts)) {
        return (raw as { accounts: Schemas['AccountResource'][] }).accounts;
      }
      return [];
    },
    enabled: isAuthenticated && enabled,
  });
}
