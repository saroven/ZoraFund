import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Debt, type Schemas } from '../client';
import { useAuthStore } from '../../store/authStore';
import {
  createDebt as repoCreate,
  deleteDebt as repoDelete,
  listDebts,
  recordDebtPayment as repoPayment,
  updateDebt as repoUpdate,
} from '../../db/repos/debtRepo';
import { getDb } from '../../db/client';
import { debts } from '../../db/schema';
import { eq } from 'drizzle-orm';
import { runSync } from '../../sync/engine';

export const DEBTS_KEY = ['debts'] as const;

export function useDebts() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id) ?? '';

  return useQuery({
    queryKey: [...DEBTS_KEY, userId],
    queryFn: async () => {
      const rows = await listDebts(userId);
      return rows as unknown as Debt[];
    },
    enabled: isAuthenticated && Boolean(userId),
    staleTime: 0,
  });
}

export function useDebt(id?: string) {
  return useQuery({
    queryKey: [...DEBTS_KEY, id],
    queryFn: async () => {
      if (!id) return null;
      const row = await getDb().select().from(debts).where(eq(debts.id, id)).get();
      return (row ?? null) as unknown as Debt | null;
    },
    enabled: !!id,
  });
}

export function useCreateDebt() {
  const qc = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id) ?? '';
  return useMutation({
    mutationFn: async (payload: Schemas['StoreDebtRequest']) => {
      const p = payload as unknown as Record<string, unknown>;
      const id = await repoCreate({
        user_id: userId,
        linked_account_id: (p.linked_account_id as string) ?? null,
        name: String(p.name ?? ''),
        type: (p.type as string) ?? null,
        lender_name: (p.lender_name as string) ?? (p.lender as string) ?? null,
        total_amount: Number(p.total_amount ?? 0),
        current_balance: Number(p.current_balance ?? p.total_amount ?? 0),
        interest_rate: Number(p.interest_rate ?? 0),
        minimum_payment: Number(p.minimum_payment ?? 0),
        next_payment_date: (p.next_payment_date as string) ?? null,
        start_date: (p.start_date as string) ?? null,
        tenure_months: p.tenure_months == null ? null : Number(p.tenure_months),
        status: (p.status as string) ?? 'active',
        color: (p.color as string) ?? null,
        notes: (p.notes as string) ?? null,
      });
      void runSync();
      return { id };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: DEBTS_KEY });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}

export function useUpdateDebt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Schemas['UpdateDebtRequest'] }) => {
      await repoUpdate(id, payload as unknown as Parameters<typeof repoUpdate>[1]);
      void runSync();
      return { id };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: DEBTS_KEY });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}

export function useDeleteDebt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await repoDelete(id);
      void runSync();
      return { id };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: DEBTS_KEY });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}

export function useRecordDebtPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: { amount: number; account_id: string } }) => {
      await repoPayment(id, payload.amount);
      void runSync();
      return { id };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: DEBTS_KEY });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['accounts'] });
      qc.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
}

// Server-side simulation kept as network call; no offline recompute for now.
export function useDebtSimulation(extra = 0) {
  return useQuery({
    queryKey: ['debts', 'simulation', extra],
    queryFn: () => api.getDebtSimulation(extra),
    staleTime: 1000 * 60 * 5,
  });
}
