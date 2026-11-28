import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { eq } from 'drizzle-orm';
import { api, type Lending } from '../client';
import { useAuthStore } from '../../store/authStore';
import { getDb } from '../../db/client';
import { lendings } from '../../db/schema';
import { listLendings, updateLendingOffline, type UpdateLendingInput } from '../../db/repos/lendingRepo';
import { runSync } from '../../sync/engine';
import { CONTACTS_KEY } from './useContacts';
import { ACCOUNTS_KEY } from './useAccounts';
import { TRANSACTIONS_KEY } from './useTransactions';

export const LENDINGS_KEY = ['lendings'] as const;

export function useLendings() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id) ?? '';

  return useQuery({
    queryKey: [...LENDINGS_KEY, userId],
    queryFn: async () => {
      const rows = await listLendings(userId);
      return rows as unknown as Lending[];
    },
    enabled: isAuthenticated && Boolean(userId),
    staleTime: 0,
  });
}

export function useLending(id?: string) {
  return useQuery({
    queryKey: [...LENDINGS_KEY, id],
    queryFn: async () => {
      if (!id) return null;
      const row = await getDb().select().from(lendings).where(eq(lendings.id, id)).get();
      return (row ?? null) as unknown as Lending | null;
    },
    enabled: !!id,
  });
}

export function useCreateLending() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await api.createLending(payload);
      await runSync();
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: LENDINGS_KEY });
      qc.invalidateQueries({ queryKey: CONTACTS_KEY });
      qc.invalidateQueries({ queryKey: ACCOUNTS_KEY });
      qc.invalidateQueries({ queryKey: TRANSACTIONS_KEY });
    },
  });
}

export function useUpdateLending() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: UpdateLendingInput }) => {
      await updateLendingOffline(id, payload);
      void runSync();
      return { id };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: LENDINGS_KEY });
      qc.invalidateQueries({ queryKey: CONTACTS_KEY });
    },
  });
}

export function useTopUpLending() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: { amount: number; account_id: string; date?: string; notes?: string } }) => {
      const res = await api.topUpLending(id, payload);
      await runSync();
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: LENDINGS_KEY });
      qc.invalidateQueries({ queryKey: ACCOUNTS_KEY });
      qc.invalidateQueries({ queryKey: TRANSACTIONS_KEY });
    },
  });
}

export function useRecordRepayment() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: { amount: number; account_id: string; date?: string } }) => {
      const res = await api.recordRepayment(id, payload);
      await runSync();
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: LENDINGS_KEY });
      qc.invalidateQueries({ queryKey: CONTACTS_KEY });
      qc.invalidateQueries({ queryKey: ACCOUNTS_KEY });
      qc.invalidateQueries({ queryKey: TRANSACTIONS_KEY });
    },
  });
}

export function useWriteOffLending() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason?: string }) => {
      const res = await api.writeOffLending(id, { reason });
      await runSync();
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: LENDINGS_KEY });
      qc.invalidateQueries({ queryKey: CONTACTS_KEY });
    },
  });
}

export function useDeleteLending() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await api.deleteLending(id);
      await runSync();
      return { id };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: LENDINGS_KEY });
      qc.invalidateQueries({ queryKey: CONTACTS_KEY });
      qc.invalidateQueries({ queryKey: ACCOUNTS_KEY });
      qc.invalidateQueries({ queryKey: TRANSACTIONS_KEY });
    },
  });
}
