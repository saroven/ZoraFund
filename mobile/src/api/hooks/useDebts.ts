import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type Schemas, type Debt } from '../client';
import { unwrapList } from '../../utils/lists';

export const DEBTS_KEY = ['debts'] as const;

export function useDebts() {
  return useQuery({
    queryKey: DEBTS_KEY,
    queryFn: () => api.getDebts(),
    select: (res): Debt[] => {
      const raw = res.data as unknown;
      if (Array.isArray(raw)) return raw;
      if (raw && Array.isArray((raw as { debts?: unknown }).debts)) {
        return (raw as { debts: Debt[] }).debts;
      }
      return [];
    },
  });
}

export function useDebt(id?: string) {
  return useQuery({
    queryKey: [...DEBTS_KEY, id],
    queryFn: () => api.getDebt(id!),
    enabled: !!id,
    select: (res): Debt | null => (res.data as Debt) || null,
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

export function useRecordDebtPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { amount: number; account_id: string } }) =>
      api.recordDebtPayment(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: DEBTS_KEY });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['accounts'] });
      qc.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
}

export function useDebtSimulation(extra = 0) {
  return useQuery({
    queryKey: ['debts', 'simulation', extra],
    queryFn: () => api.getDebtSimulation(extra),
    staleTime: 1000 * 60 * 5,
  });
}
