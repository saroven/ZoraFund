import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type Schemas } from '../client';

export const RECURRING_KEY = ['recurring'] as const;

export function useRecurring() {
  return useQuery({
    queryKey: RECURRING_KEY,
    queryFn: () => api.getRecurring(),
    select: (res) => res.data ?? [],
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
