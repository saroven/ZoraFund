import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type Schemas, type Debt } from '../client';

export const DEBTS_KEY = ['debts'] as const;

export function useDebts() {
  return useQuery({
    queryKey: DEBTS_KEY,
    queryFn: () => api.getDebts(),
    select: (res): Debt[] => {
      const raw = res.data as any;
      return Array.isArray(raw) ? raw : Array.isArray(raw?.debts) ? raw.debts : [];
    },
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
