import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Schemas } from '../client';
import { useAuthStore } from '../../store/authStore';

interface AccountResponseContainer {
  accounts?: Schemas['AccountResource'][];
  account?: Schemas['AccountResource'];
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
      const raw = response.data as Schemas['AccountResource'][] | AccountResponseContainer | undefined;
      const accountsList: Schemas['AccountResource'][] = Array.isArray(raw)
        ? raw
        : Array.isArray((raw as AccountResponseContainer)?.accounts)
        ? ((raw as AccountResponseContainer).accounts as Schemas['AccountResource'][])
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
        const data = response.data as Schemas['AccountResource'] | AccountResponseContainer | undefined;
        if (!data) return null;
        if ('account' in data && data.account) return data.account;
        return data as Schemas['AccountResource'];
      } catch {
        const allRes = await api.getAccounts();
        const raw = allRes.data as Schemas['AccountResource'][] | AccountResponseContainer | undefined;
        const list: Schemas['AccountResource'][] = Array.isArray(raw)
          ? raw
          : Array.isArray((raw as AccountResponseContainer)?.accounts)
          ? ((raw as AccountResponseContainer).accounts as Schemas['AccountResource'][])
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
    queryFn: async () => {
      const response = await api.getTrashedAccounts();
      const raw = response.data as any;
      if (Array.isArray(raw)) return raw;
      if (Array.isArray(raw?.accounts)) return raw.accounts;
      return [];
    },
    enabled: isAuthenticated && enabled,
  });
}
