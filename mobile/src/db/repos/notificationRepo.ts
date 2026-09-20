import { and, desc, isNull } from 'drizzle-orm';
import { getDb } from '../client';
import { notifications } from '../schema';
import { enqueueMutation } from './base';
import { nowMs } from '../../sync/lww';

export function listNotifications() {
  return getDb()
    .select()
    .from(notifications)
    .where(isNull(notifications.deleted_at))
    .orderBy(desc(notifications.client_updated_at));
}

export function listUnreadNotifications() {
  return getDb()
    .select()
    .from(notifications)
    .where(and(isNull(notifications.deleted_at), isNull(notifications.read_at)))
    .orderBy(desc(notifications.client_updated_at));
}

export async function markNotificationRead(id: string): Promise<void> {
  await enqueueMutation({
    entity: 'notification',
    action: 'update',
    entityId: id,
    entityPayload: { read_at: nowMs() },
    serverPayload: { read_at: new Date().toISOString() },
    table: notifications,
    idColumn: notifications.id,
  });
}

export async function markAllNotificationsRead(): Promise<void> {
  const unread = await getDb()
    .select()
    .from(notifications)
    .where(and(isNull(notifications.deleted_at), isNull(notifications.read_at)))
    .all();
  for (const n of unread) {
    await markNotificationRead(n.id);
  }
}

export async function deleteNotification(id: string): Promise<void> {
  await enqueueMutation({
    entity: 'notification',
    action: 'delete',
    entityId: id,
    entityPayload: {},
    serverPayload: { id },
    table: notifications,
    idColumn: notifications.id,
  });
}
