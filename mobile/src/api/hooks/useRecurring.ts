import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type Schemas, type Recurring, type SettlementSchedule, type SettlementTransaction, type RecurringAuditData } from '../client';

export const RECURRING_KEY = ['recurring'] as const;

export interface RecurringSummary {
  active_count: number;
  overdue_count: number;
  due_soon_count: number;
  monthly_inflow: number;
  monthly_outflow: number;
  monthly_expense: number;
  monthly_transfer: number;
  net_monthly: number;
  total_count: number;
  expense_count: number;
  income_count: number;
  transfer_count: number;
  paused_count: number;
  completed_count: number;
}

export function useRecurringData() {
  return useQuery({
    queryKey: RECURRING_KEY,
    queryFn: () => api.getRecurring(),
    select: (res) => {
      return {
        recurring: (res.data?.recurring ?? []) as Recurring[],
        upcoming: (res.data?.upcoming ?? []) as Recurring[],
        summary: (res.data?.summary ?? null) as RecurringSummary | null,
      };
    },
  });
}

export function useRecurring() {
  const query = useQuery({
    queryKey: RECURRING_KEY,
    queryFn: () => api.getRecurring(),
    select: (res): Recurring[] => res.data?.recurring ?? [],
  });
  return query;
}

export function useRecurringItem(id?: string) {
  return useQuery({
    queryKey: [...RECURRING_KEY, id],
    queryFn: () => api.getRecurringItem(id!),
    enabled: !!id,
    select: (res): Recurring | null => (res.data as Recurring) || null,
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
      return {
        schedule: (res.data?.schedule ?? null) as SettlementSchedule | null,
        transactions: (res.data?.transactions ?? []) as SettlementTransaction[],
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
      payload?: { settle_date?: string; account_id?: string; to_account_id?: string; record_transaction?: boolean };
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

export function useUpcomingRecurring() {
  return useQuery({
    queryKey: RECURRING_KEY,
    queryFn: () => api.getRecurring(),
    select: (res): Recurring[] => res.data?.upcoming ?? [],
  });
}

export function useRecurringAudit() {
  return useQuery({
    queryKey: ['recurring', 'audit'],
    queryFn: () => api.getRecurringAudit(),
    select: (res) => (res.data ?? null) as RecurringAuditData | null,
  });
}

export function usePauseStaleRecurring() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.pauseStaleRecurring(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: RECURRING_KEY });
      qc.invalidateQueries({ queryKey: ['recurring', 'audit'] });
    },
  });
}


