import { and, desc, eq, isNull } from 'drizzle-orm';
import { getDb } from '../client';
import { lendings } from '../schema';
import { enqueueMutation } from './base';

export interface UpdateLendingInput {
  contact_id?: string | null;
  borrower_name?: string;
  borrower_contact?: string | null;
  purpose?: string | null;
  lent_on?: string;
  due_date?: string | null;
  include_in_net_worth?: boolean;
  notes?: string | null;
}

export function listLendings(userId: string) {
  return getDb()
    .select()
    .from(lendings)
    .where(and(eq(lendings.user_id, userId), isNull(lendings.deleted_at)))
    .orderBy(desc(lendings.lent_on));
}

export async function updateLendingOffline(id: string, patch: UpdateLendingInput): Promise<void> {
  const rowPatch: Record<string, unknown> = { ...patch };
  if ('include_in_net_worth' in patch) {
    rowPatch.include_in_net_worth = patch.include_in_net_worth ? 1 : 0;
  }

  await enqueueMutation({
    entity: 'lending',
    action: 'update',
    entityId: id,
    entityPayload: rowPatch,
    serverPayload: cleanPayload(patch),
    table: lendings,
    idColumn: lendings.id,
  });
}

function cleanPayload(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}
