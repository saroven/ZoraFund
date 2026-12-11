import { and, asc, eq, isNull, or } from 'drizzle-orm';
import { getDb } from '../client';
import { categories } from '../schema';
import { generateUuid } from '../../utils/uuid';
import { enqueueMutation } from './base';

type Row = typeof categories.$inferSelect;

export interface CreateCategoryInput {
  user_id: string;
  name: string;
  type?: string | null;
  color?: string | null;
  icon?: string | null;
}

export function listCategories(userId: string) {
  return getDb()
    .select()
    .from(categories)
    .where(or(eq(categories.user_id, userId), eq(categories.is_system, 1)))
    .orderBy(asc(categories.sort_order), asc(categories.name));
}

export async function getCategory(id: string): Promise<Row | undefined> {
  return getDb().select().from(categories).where(eq(categories.id, id)).get();
}

export async function createCategory(input: CreateCategoryInput): Promise<string> {
  const id = generateUuid();
  await enqueueMutation({
    entity: 'category',
    action: 'create',
    entityId: id,
    entityPayload: {
      id,
      user_id: input.user_id,
      name: input.name,
      type: input.type ?? null,
      color: input.color ?? null,
      icon: input.icon ?? null,
      is_system: 0,
      sort_order: 0,
    },
    serverPayload: {
      name: input.name,
      type: input.type,
      color: input.color,
      icon: input.icon,
    },
    table: categories,
    idColumn: categories.id,
  });
  return id;
}

export async function updateCategory(id: string, patch: Partial<CreateCategoryInput>): Promise<void> {
  await enqueueMutation({
    entity: 'category',
    action: 'update',
    entityId: id,
    entityPayload: patch as Record<string, unknown>,
    serverPayload: patch as Record<string, unknown>,
    table: categories,
    idColumn: categories.id,
  });
}

export async function deleteCategory(id: string): Promise<void> {
  await enqueueMutation({
    entity: 'category',
    action: 'delete',
    entityId: id,
    entityPayload: {},
    serverPayload: { id },
    table: categories,
    idColumn: categories.id,
  });
}

/**
 * Reads may need only non-deleted rows even though the schema has soft-delete.
 * Use this helper for pickers/dropdowns where the deleted rows would confuse users.
 */
export function listCategoriesActive(userId: string) {
  return getDb()
    .select()
    .from(categories)
    .where(and(or(eq(categories.user_id, userId), eq(categories.is_system, 1)), isNull(categories.deleted_at)))
    .orderBy(asc(categories.sort_order), asc(categories.name));
}

export { categories };
export type { Row as CategoryRow };
