import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { eq } from 'drizzle-orm';
import type { Contact } from '../client';
import { useAuthStore } from '../../store/authStore';
import { getDb } from '../../db/client';
import { contacts } from '../../db/schema';
import {
  createContact as repoCreate,
  deleteContact as repoDelete,
  listContacts,
  updateContact as repoUpdate,
  type CreateContactInput,
} from '../../db/repos/contactRepo';
import { runSync } from '../../sync/engine';

export const CONTACTS_KEY = ['contacts'] as const;

export function useContacts() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id) ?? '';

  return useQuery({
    queryKey: [...CONTACTS_KEY, userId],
    queryFn: async () => {
      const rows = await listContacts(userId);
      return rows as unknown as Contact[];
    },
    enabled: isAuthenticated && Boolean(userId),
    staleTime: 0,
  });
}

export function useContact(id?: string) {
  return useQuery({
    queryKey: [...CONTACTS_KEY, id],
    queryFn: async () => {
      if (!id) return null;
      const row = await getDb().select().from(contacts).where(eq(contacts.id, id)).get();
      return (row ?? null) as unknown as Contact | null;
    },
    enabled: !!id,
  });
}

export function useCreateContact() {
  const qc = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id) ?? '';

  return useMutation({
    mutationFn: async (payload: Omit<CreateContactInput, 'user_id'>) => {
      const id = await repoCreate({ ...payload, user_id: userId });
      await runSync();
      return { id };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: CONTACTS_KEY }),
  });
}

export function useUpdateContact() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Partial<CreateContactInput> }) => {
      await repoUpdate(id, payload);
      await runSync();
      return { id };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: CONTACTS_KEY }),
  });
}

export function useDeleteContact() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await repoDelete(id);
      await runSync();
      return { id };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: CONTACTS_KEY }),
  });
}
