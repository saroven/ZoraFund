import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type Schemas } from '../client';

export const DEBTS_KEY = ['debts'] as const;

export function useDebts() {
  return useQuery({
    queryKey: DEBTS_KEY,
    queryFn: () => api.getDebts(),
    select: (res) => res.data ?? [],
  });
}

export function useCreateDebt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Schemas['StoreDebtRequest']) => api.createDebt(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: DEBTS_KEY }),
  });
}

export function useUpdateDebt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Schemas['UpdateDebtRequest'] }) =>
      api.updateDebt(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: DEBTS_KEY }),
  });
}

export function useDeleteDebt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteDebt(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: DEBTS_KEY }),
  });
}
