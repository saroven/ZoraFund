import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type Schemas, type Goal } from '../client';

export const GOALS_KEY = ['goals'] as const;

export function useGoals() {
  return useQuery({
    queryKey: GOALS_KEY,
    queryFn: () => api.getGoals(),
    select: (res): Goal[] => {
      const raw = res.data as unknown;
      if (Array.isArray(raw)) return raw;
      if (raw && Array.isArray((raw as { goals?: unknown }).goals)) {
        return (raw as { goals: Goal[] }).goals;
      }
      return [];
    },
  });
}

export function useGoal(id?: string) {
  return useQuery({
    queryKey: [...GOALS_KEY, id],
    queryFn: () => api.getGoal(id!),
    enabled: !!id,
    select: (res): Goal | null => (res.data as Goal) || null,
  });
}

export function useCreateGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Schemas['StoreGoalRequest']) => api.createGoal(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: GOALS_KEY }),
  });
}

export function useUpdateGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Schemas['UpdateGoalRequest'] }) =>
      api.updateGoal(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: GOALS_KEY }),
  });
}

export function useDeleteGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteGoal(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: GOALS_KEY }),
  });
}

export function useDepositGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { amount: number; account_id: string } }) =>
      api.depositGoal(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: GOALS_KEY });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
}
