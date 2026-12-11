import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Goal, Schemas } from '../client';
import { useAuthStore } from '../../store/authStore';
import {
  createGoal as repoCreate,
  deleteGoal as repoDelete,
  depositGoal as repoDeposit,
  withdrawGoal as repoWithdraw,
  listGoals,
  updateGoal as repoUpdate,
} from '../../db/repos/goalRepo';
import { getDb } from '../../db/client';
import { goals } from '../../db/schema';
import { eq } from 'drizzle-orm';
import { runSync } from '../../sync/engine';

export const GOALS_KEY = ['goals'] as const;

function rowToGoal(row: Record<string, unknown>): Goal {
  const metadata = typeof row.metadata === 'string' ? safeJson(row.metadata) : row.metadata;
  return {
    ...row,
    metadata: metadata as Record<string, unknown> | null,
  } as unknown as Goal;
}

function safeJson(v: string): unknown {
  try { return JSON.parse(v); } catch { return null; }
}

export function useGoals() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id) ?? '';

  return useQuery({
    queryKey: [...GOALS_KEY, userId],
    queryFn: async () => {
      const rows = await listGoals(userId);
      return rows.map((r) => rowToGoal(r as unknown as Record<string, unknown>));
    },
    enabled: isAuthenticated && Boolean(userId),
    staleTime: 0,
  });
}

export function useGoal(id?: string) {
  return useQuery({
    queryKey: [...GOALS_KEY, id],
    queryFn: async () => {
      if (!id) return null;
      const row = await getDb().select().from(goals).where(eq(goals.id, id)).get();
      return row ? rowToGoal(row as unknown as Record<string, unknown>) : null;
    },
    enabled: !!id,
  });
}

export function useCreateGoal() {
  const qc = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id) ?? '';
  return useMutation({
    mutationFn: async (payload: Schemas['StoreGoalRequest']) => {
      const p = payload as unknown as Record<string, unknown>;
      const id = await repoCreate({
        user_id: userId,
        name: String(p.name ?? ''),
        description: (p.description as string) ?? null,
        target_amount: Number(p.target_amount ?? 0),
        current_amount: Number(p.current_amount ?? 0),
        currency: (p.currency as string) ?? 'BDT',
        target_date: (p.target_date as string) ?? null,
        status: (p.status as string) ?? 'active',
        priority: (p.priority as string) ?? 'medium',
        notes: (p.notes as string) ?? null,
      });
      void runSync();
      return { id };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: GOALS_KEY }),
  });
}

export function useUpdateGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Schemas['UpdateGoalRequest'] }) => {
      await repoUpdate(id, payload as unknown as Parameters<typeof repoUpdate>[1]);
      void runSync();
      return { id };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: GOALS_KEY }),
  });
}

export function useDeleteGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await repoDelete(id);
      void runSync();
      return { id };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: GOALS_KEY }),
  });
}

export function useDepositGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: { amount: number; account_id?: string | null } }) => {
      await repoDeposit(id, payload.amount, payload.account_id ?? null);
      void runSync();
      return { id };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: GOALS_KEY });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
}

export function useWithdrawGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: { amount: number; account_id?: string | null } }) => {
      await repoWithdraw(id, payload.amount, payload.account_id ?? null);
      void runSync();
      return { id };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: GOALS_KEY });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
}
