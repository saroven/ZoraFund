import { and, asc, eq, isNull } from 'drizzle-orm';
import { getDb } from '../client';
import { recurring } from '../schema';
import { generateUuid } from '../../utils/uuid';
import { enqueueMutation } from './base';

export interface CreateRecurringInput {
  user_id: string;
  account_id?: string | null;
  to_account_id?: string | null;
  category_id?: string | null;
  name: string;
  description?: string | null;
  type: string;
  amount: number;
  frequency: string;
  billing_day?: number | null;
  next_due_date?: string | null;
  end_date?: string | null;
  total_cycles?: number | null;
  status?: string;
  auto_record?: boolean;
  reminder_days?: number;
  channels?: string[] | null;
  metadata?: Record<string, unknown> | null;
}

export function listRecurring(userId: string) {
  return getDb()
    .select()
    .from(recurring)
    .where(and(eq(recurring.user_id, userId), isNull(recurring.deleted_at)))
    .orderBy(asc(recurring.next_due_date));
}

export async function createRecurring(input: CreateRecurringInput): Promise<string> {
  const id = generateUuid();
  await enqueueMutation({
    entity: 'recurring',
    action: 'create',
    entityId: id,
    entityPayload: {
      id,
      user_id: input.user_id,
      account_id: input.account_id ?? null,
      to_account_id: input.to_account_id ?? null,
      category_id: input.category_id ?? null,
      name: input.name,
      description: input.description ?? null,
      type: input.type,
      amount: input.amount,
      frequency: input.frequency,
      billing_day: input.billing_day ?? null,
      next_due_date: input.next_due_date ?? null,
      end_date: input.end_date ?? null,
      total_cycles: input.total_cycles ?? null,
      status: input.status ?? 'active',
      auto_record: input.auto_record ? 1 : 0,
      reminder_days: input.reminder_days ?? 3,
      channels: input.channels ? JSON.stringify(input.channels) : null,
      metadata: input.metadata ? JSON.stringify(input.metadata) : null,
    },
    serverPayload: cleanPayload(input),
    table: recurring,
    idColumn: recurring.id,
  });
  return id;
}

export async function updateRecurring(id: string, patch: Partial<CreateRecurringInput>): Promise<void> {
  const rowPatch: Record<string, unknown> = { ...patch };
  if ('auto_record' in patch) rowPatch.auto_record = patch.auto_record ? 1 : 0;
  if (patch.channels !== undefined) rowPatch.channels = patch.channels ? JSON.stringify(patch.channels) : null;
  if (patch.metadata !== undefined) rowPatch.metadata = patch.metadata ? JSON.stringify(patch.metadata) : null;

  await enqueueMutation({
    entity: 'recurring',
    action: 'update',
    entityId: id,
    entityPayload: rowPatch,
    serverPayload: cleanPayload(patch),
    table: recurring,
    idColumn: recurring.id,
  });
}

export async function toggleRecurring(id: string, active: boolean): Promise<void> {
  await updateRecurring(id, { status: active ? 'active' : 'paused' });
}

export async function deleteRecurring(id: string): Promise<void> {
  await enqueueMutation({
    entity: 'recurring',
    action: 'delete',
    entityId: id,
    entityPayload: {},
    serverPayload: { id },
    table: recurring,
    idColumn: recurring.id,
  });
}

function cleanPayload(input: Partial<CreateRecurringInput>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}
