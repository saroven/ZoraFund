import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Schemas } from '../client';
import { useAuthStore } from '../../store/authStore';

export function useAccounts() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const response = await api.getAccounts();
      const raw = response.data as any;
      const accountsList: Schemas['AccountResource'][] = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.accounts)
        ? raw.accounts
        : [];

      return {
        accounts: accountsList,
        summary: raw?.summary || null,
        net_worth: raw?.net_worth ?? 0,
        liquid_assets: raw?.liquid_assets ?? 0,
        meta: response.meta || {
          total_accounts: accountsList.length,
          net_worth: raw?.net_worth ?? 0,
          liquid_balance: raw?.liquid_assets ?? 0,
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
        const data = response.data as any;
        return data?.account || data || null;
      } catch {
        const allRes = await api.getAccounts();
        const raw = allRes.data as any;
        const list: Schemas['AccountResource'][] = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.accounts)
          ? raw.accounts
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
