import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type Schemas, type Recurring, type SettlementSchedule, type SettlementTransaction } from '../client';

export const RECURRING_KEY = ['recurring'] as const;

export function useRecurring() {
  return useQuery({
    queryKey: RECURRING_KEY,
    queryFn: () => api.getRecurring(),
    select: (res): Recurring[] => {
      const raw = res.data as any;
      return Array.isArray(raw) ? raw : Array.isArray(raw?.recurring) ? raw.recurring : [];
    },
  });
}

export function useCreateRecurring() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Schemas['StoreRecurringRequest']) => api.createRecurring(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: RECURRING_KEY }),
  });
}

export function useUpdateRecurring() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Schemas['UpdateRecurringRequest'] }) =>
      api.updateRecurring(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: RECURRING_KEY }),
  });
}

export function useDeleteRecurring() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteRecurring(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: RECURRING_KEY }),
  });
}

export function useRecurringHistory(recurringId: string | null) {
  return useQuery({
    queryKey: ['recurring', recurringId, 'history'],
    queryFn: () => api.getRecurringHistory(recurringId!),
    enabled: !!recurringId,
    select: (res) => {
      const data = (res as any)?.data ?? res;
      return {
        schedule: (data?.schedule ?? null) as SettlementSchedule | null,
        transactions: (Array.isArray(data?.transactions) ? data.transactions : []) as SettlementTransaction[],
      };
    },
  });
}

export function useSettleRecurring() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload?: { settle_date?: string; account_id?: string; record_transaction?: boolean; amount?: number; notes?: string };
    }) => api.settleRecurring(id, payload),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: RECURRING_KEY });
      qc.invalidateQueries({ queryKey: ['recurring', variables.id, 'history'] });
      qc.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
}

export function useToggleRecurring() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.toggleRecurring(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: RECURRING_KEY });
      qc.invalidateQueries({ queryKey: ['recurring', id, 'history'] });
    },
  });
}
