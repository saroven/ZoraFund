import { and, asc, eq, isNull } from 'drizzle-orm';
import { getDb } from '../client';
import { contacts } from '../schema';
import { generateUuid } from '../../utils/uuid';
import { enqueueMutation } from './base';

export interface CreateContactInput {
  user_id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  relationship?: string | null;
  notes?: string | null;
}

export function listContacts(userId: string) {
  return getDb()
    .select()
    .from(contacts)
    .where(and(eq(contacts.user_id, userId), isNull(contacts.deleted_at)))
    .orderBy(asc(contacts.name));
}

export async function createContact(input: CreateContactInput): Promise<string> {
  const id = generateUuid();
  await enqueueMutation({
    entity: 'contact',
    action: 'create',
    entityId: id,
    entityPayload: {
      id,
      user_id: input.user_id,
      name: input.name,
      phone: input.phone ?? null,
      email: input.email ?? null,
      relationship: input.relationship ?? null,
      notes: input.notes ?? null,
    },
    serverPayload: cleanPayload(input),
    table: contacts,
    idColumn: contacts.id,
  });
  return id;
}

export async function updateContact(id: string, patch: Partial<CreateContactInput>): Promise<void> {
  await enqueueMutation({
    entity: 'contact',
    action: 'update',
    entityId: id,
    entityPayload: patch as Record<string, unknown>,
    serverPayload: cleanPayload(patch),
    table: contacts,
    idColumn: contacts.id,
  });
}

export async function deleteContact(id: string): Promise<void> {
  await enqueueMutation({
    entity: 'contact',
    action: 'delete',
    entityId: id,
    entityPayload: {},
    serverPayload: { id },
    table: contacts,
    idColumn: contacts.id,
  });
}

function cleanPayload(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}
