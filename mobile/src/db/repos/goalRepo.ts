import { and, asc, eq, isNull } from 'drizzle-orm';
import { getDb } from '../client';
import { goals } from '../schema';
import { generateUuid } from '../../utils/uuid';
import { enqueueMutation } from './base';

export interface CreateGoalInput {
  user_id: string;
  name: string;
  description?: string | null;
  target_amount: number;
  current_amount?: number;
  currency?: string;
  target_date?: string | null;
  status?: string;
  priority?: string;
  notes?: string | null;
  metadata?: Record<string, unknown> | null;
}

export function listGoals(userId: string) {
  return getDb()
    .select()
    .from(goals)
    .where(and(eq(goals.user_id, userId), isNull(goals.deleted_at)))
    .orderBy(asc(goals.priority), asc(goals.name));
}

export async function createGoal(input: CreateGoalInput): Promise<string> {
  const id = generateUuid();
  await enqueueMutation({
    entity: 'goal',
    action: 'create',
    entityId: id,
    entityPayload: {
      id,
      user_id: input.user_id,
      name: input.name,
      description: input.description ?? null,
      target_amount: input.target_amount,
      current_amount: input.current_amount ?? 0,
      currency: input.currency ?? 'BDT',
      target_date: input.target_date ?? null,
      status: input.status ?? 'active',
      priority: input.priority ?? 'medium',
      notes: input.notes ?? null,
      metadata: input.metadata ? JSON.stringify(input.metadata) : null,
    },
    serverPayload: cleanPayload(input),
    table: goals,
    idColumn: goals.id,
  });
  return id;
}

export async function updateGoal(id: string, patch: Partial<CreateGoalInput>): Promise<void> {
  const rowPatch: Record<string, unknown> = { ...patch };
  if (patch.metadata !== undefined) {
    rowPatch.metadata = patch.metadata ? JSON.stringify(patch.metadata) : null;
  }
  await enqueueMutation({
    entity: 'goal',
    action: 'update',
    entityId: id,
    entityPayload: rowPatch,
    serverPayload: cleanPayload(patch),
    table: goals,
    idColumn: goals.id,
  });
}

export async function depositGoal(id: string, amount: number): Promise<void> {
  const row = await getDb().select().from(goals).where(eq(goals.id, id)).get();
  if (!row) return;
  const next = row.current_amount + amount;
  await updateGoal(id, { current_amount: next });
}

export async function withdrawGoal(id: string, amount: number): Promise<void> {
  const row = await getDb().select().from(goals).where(eq(goals.id, id)).get();
  if (!row) return;
  const next = Math.max(0, row.current_amount - amount);
  await updateGoal(id, { current_amount: next });
}

export async function deleteGoal(id: string): Promise<void> {
  await enqueueMutation({
    entity: 'goal',
    action: 'delete',
    entityId: id,
    entityPayload: {},
    serverPayload: { id },
    table: goals,
    idColumn: goals.id,
  });
}

function cleanPayload(input: Partial<CreateGoalInput>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}
