import { and, desc, eq, isNull } from 'drizzle-orm';
import { getDb } from '../client';
import { insights } from '../schema';
import { enqueueMutation } from './base';

export function listInsights(userId: string) {
  return getDb()
    .select()
    .from(insights)
    .where(and(eq(insights.user_id, userId), isNull(insights.deleted_at)))
    .orderBy(desc(insights.client_updated_at));
}

export function listUnreadInsights(userId: string) {
  return getDb()
    .select()
    .from(insights)
    .where(and(eq(insights.user_id, userId), eq(insights.is_read, 0), isNull(insights.deleted_at)))
    .orderBy(desc(insights.client_updated_at));
}

export async function markInsightRead(id: string): Promise<void> {
  await enqueueMutation({
    entity: 'insight',
    action: 'update',
    entityId: id,
    entityPayload: { is_read: 1 },
    serverPayload: { is_read: true },
    table: insights,
    idColumn: insights.id,
  });
}

export async function markAllInsightsRead(userId: string): Promise<void> {
  const unread = await getDb()
    .select()
    .from(insights)
    .where(and(eq(insights.user_id, userId), eq(insights.is_read, 0), isNull(insights.deleted_at)))
    .all();
  for (const i of unread) {
    await markInsightRead(i.id);
  }
}

export async function deleteInsight(id: string): Promise<void> {
  await enqueueMutation({
    entity: 'insight',
    action: 'delete',
    entityId: id,
    entityPayload: {},
    serverPayload: { id },
    table: insights,
    idColumn: insights.id,
  });
}
