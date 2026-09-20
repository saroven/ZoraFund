import { eq } from 'drizzle-orm';
import type { SQLiteTable } from 'drizzle-orm/sqlite-core';
import { getDb } from '../client';
import { outboxMutations, type EntityKind } from '../schema';
import { nowMs } from '../../sync/lww';
import { generateUuid } from '../../utils/uuid';

/**
 * Write an entity + its outbox row inside one transaction so the invariant
 * "every local mutation has a pending outbox row" is impossible to violate.
 */
export async function enqueueMutation<T extends Record<string, unknown>>(args: {
  entity: EntityKind;
  action: 'create' | 'update' | 'delete';
  entityId: string;
  entityPayload: T;
  serverPayload: Record<string, unknown>;
  receiptUri?: string | null;
  table: SQLiteTable;
  idColumn: unknown;
}): Promise<void> {
  const db = getDb();
  const clientUpdatedAt = nowMs();
  const now = Date.now();

  await db.transaction(async (tx) => {
    const table = args.table as never;
    const idCol = args.idColumn as never;

    if (args.action === 'create') {
      await tx
        .insert(table)
        .values({
          ...args.entityPayload,
          id: args.entityId,
          client_updated_at: clientUpdatedAt,
          dirty: 1,
          pending_op: 'create',
        } as never)
        .run();
    } else if (args.action === 'update') {
      await tx
        .update(table)
        .set({
          ...args.entityPayload,
          client_updated_at: clientUpdatedAt,
          dirty: 1,
          pending_op: 'update',
        } as never)
        .where(eq(idCol, args.entityId))
        .run();
    } else {
      // soft-delete locally; server confirms via LWW
      await tx
        .update(table)
        .set({
          deleted_at: clientUpdatedAt,
          client_updated_at: clientUpdatedAt,
          dirty: 1,
          pending_op: 'delete',
        } as never)
        .where(eq(idCol, args.entityId))
        .run();
    }

    await tx
      .insert(outboxMutations)
      .values({
        id: generateUuid(),
        entity: args.entity,
        action: args.action,
        entity_id: args.entityId,
        client_id: generateUuid(),
        payload: JSON.stringify(args.serverPayload),
        client_updated_at: clientUpdatedAt,
        receipt_uri: args.receiptUri ?? null,
        attempts: 0,
        next_retry_at: 0,
        last_error: null,
        created_at: now,
      })
      .run();
  });
}

/**
 * Enqueue a receipt upload outbox row without touching the entity table.
 * Used after a transaction create/update to fire the multipart POST separately.
 */
export async function enqueueReceiptUpload(entityId: string, receiptUri: string): Promise<void> {
  const db = getDb();
  await db
    .insert(outboxMutations)
    .values({
      id: generateUuid(),
      entity: 'transaction',
      action: 'upload_receipt',
      entity_id: entityId,
      client_id: generateUuid(),
      payload: JSON.stringify({}),
      client_updated_at: nowMs(),
      receipt_uri: receiptUri,
      attempts: 0,
      next_retry_at: 0,
      last_error: null,
      created_at: Date.now(),
    })
    .run();
}
