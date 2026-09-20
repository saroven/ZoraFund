import { and, eq, isNull } from 'drizzle-orm';
import { getDb } from '../client';
import { budgets } from '../schema';
import { generateUuid } from '../../utils/uuid';
import { enqueueMutation } from './base';

export interface UpsertBudgetInput {
  user_id: string;
  category_id: string;
  amount: number;
  month: string; // YYYY-MM
  notes?: string | null;
}

export function listBudgets(userId: string, month?: string) {
  const conditions = [eq(budgets.user_id, userId), isNull(budgets.deleted_at)];
  if (month) conditions.push(eq(budgets.month, month));
  return getDb()
    .select()
    .from(budgets)
    .where(and(...conditions));
}

export async function upsertBudget(input: UpsertBudgetInput): Promise<string> {
  const existing = await getDb()
    .select()
    .from(budgets)
    .where(
      and(
        eq(budgets.user_id, input.user_id),
        eq(budgets.category_id, input.category_id),
        eq(budgets.month, input.month)
      )
    )
    .get();

  if (existing) {
    await enqueueMutation({
      entity: 'budget',
      action: 'update',
      entityId: existing.id,
      entityPayload: { amount: input.amount, notes: input.notes ?? null },
      serverPayload: { amount: input.amount, notes: input.notes },
      table: budgets,
      idColumn: budgets.id,
    });
    return existing.id;
  }

  const id = generateUuid();
  await enqueueMutation({
    entity: 'budget',
    action: 'create',
    entityId: id,
    entityPayload: {
      id,
      user_id: input.user_id,
      category_id: input.category_id,
      amount: input.amount,
      month: input.month,
      notes: input.notes ?? null,
    },
    serverPayload: {
      category_id: input.category_id,
      amount: input.amount,
      month: input.month,
      notes: input.notes,
    },
    table: budgets,
    idColumn: budgets.id,
  });
  return id;
}

export async function deleteBudget(id: string): Promise<void> {
  await enqueueMutation({
    entity: 'budget',
    action: 'delete',
    entityId: id,
    entityPayload: {},
    serverPayload: { id },
    table: budgets,
    idColumn: budgets.id,
  });
}
