import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Recurring, type RecurringAuditData, type Schemas, type SettlementSchedule, type SettlementTransaction } from '../client';
import { useAuthStore } from '../../store/authStore';
import {
  createRecurring as repoCreate,
  deleteRecurring as repoDelete,
  listRecurring,
  toggleRecurring as repoToggle,
  updateRecurring as repoUpdate,
} from '../../db/repos/recurringRepo';
import { getDb } from '../../db/client';
import { recurring } from '../../db/schema';
import { eq } from 'drizzle-orm';
import { runSync } from '../../sync/engine';
import { localDateYmd } from '../../sync/time';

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

function rowToRecurring(row: Record<string, unknown>): Recurring {
  return {
    ...row,
    channels: typeof row.channels === 'string' ? safeJson(row.channels) : row.channels,
    metadata: typeof row.metadata === 'string' ? safeJson(row.metadata) : row.metadata,
    auto_record: row.auto_record === 1,
  } as unknown as Recurring;
}
function safeJson(v: string): unknown { try { return JSON.parse(v); } catch { return null; } }

function computeSummary(rows: Recurring[]): RecurringSummary {
  const today = localDateYmd();
  const soonLimit = new Date(); soonLimit.setDate(soonLimit.getDate() + 7);
  const soonYmd = localDateYmd(soonLimit);

  const summary: RecurringSummary = {
    active_count: 0, overdue_count: 0, due_soon_count: 0,
    monthly_inflow: 0, monthly_outflow: 0, monthly_expense: 0,
    monthly_transfer: 0, net_monthly: 0,
    total_count: rows.length, expense_count: 0, income_count: 0,
    transfer_count: 0, paused_count: 0, completed_count: 0,
  };

  for (const r of rows) {
    const amt = Number((r as unknown as { amount?: number }).amount ?? 0);
    const status = (r as unknown as { status?: string }).status;
    const type = (r as unknown as { type?: string }).type;
    const nextDue = (r as unknown as { next_due_date?: string | null }).next_due_date ?? null;

    if (status === 'active') summary.active_count++;
    if (status === 'paused') summary.paused_count++;
    if (status === 'completed') summary.completed_count++;
    if (type === 'income' || type === 'credit') { summary.income_count++; summary.monthly_inflow += amt; }
    if (type === 'expense' || type === 'debit') { summary.expense_count++; summary.monthly_outflow += amt; summary.monthly_expense += amt; }
    if (type === 'transfer') { summary.transfer_count++; summary.monthly_transfer += amt; }
    if (nextDue) {
      if (nextDue < today) summary.overdue_count++;
      else if (nextDue <= soonYmd) summary.due_soon_count++;
    }
  }
  summary.net_monthly = summary.monthly_inflow - summary.monthly_outflow;
  return summary;
}

export function useRecurringData() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id) ?? '';

  return useQuery({
    queryKey: [...RECURRING_KEY, userId],
    queryFn: async () => {
      const rows = (await listRecurring(userId)).map((r) => rowToRecurring(r as unknown as Record<string, unknown>));
      const today = localDateYmd();
      const soon = new Date(); soon.setDate(soon.getDate() + 7);
      const soonYmd = localDateYmd(soon);
      const upcoming = rows.filter((r) => {
        const d = (r as unknown as { next_due_date?: string | null }).next_due_date;
        return d && d >= today && d <= soonYmd;
      });
      return {
        recurring: rows,
        upcoming,
        summary: computeSummary(rows),
      };
    },
    enabled: isAuthenticated && Boolean(userId),
    staleTime: 0,
  });
}

export function useRecurring() {
  const q = useRecurringData();
  return { ...q, data: q.data?.recurring ?? [] };
}

export function useRecurringItem(id?: string) {
  return useQuery({
    queryKey: [...RECURRING_KEY, id],
    queryFn: async () => {
      if (!id) return null;
      const row = await getDb().select().from(recurring).where(eq(recurring.id, id)).get();
      return row ? rowToRecurring(row as unknown as Record<string, unknown>) : null;
    },
    enabled: !!id,
  });
}

export function useCreateRecurring() {
  const qc = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id) ?? '';
  return useMutation({
    mutationFn: async (payload: Schemas['StoreRecurringRequest']) => {
      const p = payload as unknown as Record<string, unknown>;
      const id = await repoCreate({
        user_id: userId,
        account_id: (p.account_id as string) ?? null,
        to_account_id: (p.to_account_id as string) ?? null,
        category_id: (p.category_id as string) ?? null,
        name: String(p.name ?? ''),
        description: (p.description as string) ?? null,
        type: String(p.type ?? 'expense'),
        amount: Number(p.amount ?? 0),
        frequency: String(p.frequency ?? 'monthly'),
        billing_day: p.billing_day == null ? null : Number(p.billing_day),
        next_due_date: (p.next_due_date as string) ?? null,
        end_date: (p.end_date as string) ?? null,
        total_cycles: p.total_cycles == null ? null : Number(p.total_cycles),
        status: (p.status as string) ?? 'active',
        auto_record: Boolean(p.auto_record),
        reminder_days: Number(p.reminder_days ?? 3),
        channels: Array.isArray(p.channels) ? (p.channels as string[]) : null,
      });
      void runSync();
      return { id };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: RECURRING_KEY }),
  });
}

export function useUpdateRecurring() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Schemas['UpdateRecurringRequest'] }) => {
      await repoUpdate(id, payload as unknown as Parameters<typeof repoUpdate>[1]);
      void runSync();
      return { id };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: RECURRING_KEY }),
  });
}

export function useDeleteRecurring() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await repoDelete(id);
      void runSync();
      return { id };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: RECURRING_KEY }),
  });
}

export function useRecurringHistory(recurringId: string | null) {
  return useQuery({
    queryKey: ['recurring', recurringId, 'history'],
    queryFn: () => api.getRecurringHistory(recurringId!),
    enabled: !!recurringId,
    select: (res) => ({
      schedule: (res.data?.schedule ?? null) as SettlementSchedule | null,
      transactions: (res.data?.transactions ?? []) as SettlementTransaction[],
    }),
  });
}

export function useSettleRecurring() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload?: { settle_date?: string; account_id?: string; to_account_id?: string; record_transaction?: boolean } }) => api.settleRecurring(id, payload),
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
    mutationFn: async (id: string) => {
      const row = await getDb().select().from(recurring).where(eq(recurring.id, id)).get();
      const nextActive = row?.status !== 'active';
      await repoToggle(id, nextActive);
      void runSync();
      return { id };
    },
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: RECURRING_KEY });
      qc.invalidateQueries({ queryKey: ['recurring', id, 'history'] });
    },
  });
}

export function useUpcomingRecurring() {
  const q = useRecurringData();
  return { ...q, data: q.data?.upcoming ?? [] };
}

// Server-computed audit — kept as network call for now.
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
