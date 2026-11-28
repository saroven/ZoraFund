import type { EntityKind } from '../db/schema';

export type MutationAction = 'create' | 'update' | 'delete' | 'upload_receipt';

export interface OutboxRow {
  id: string;
  entity: EntityKind;
  action: MutationAction;
  entity_id: string;
  client_id: string;
  payload: string; // JSON string of BatchMutationPayload
  client_updated_at: number;
  receipt_uri: string | null;
  attempts: number;
  next_retry_at: number;
  last_error: string | null;
  created_at: number;
}

export interface BatchMutation {
  client_id: string;
  entity: EntityKind;
  action: 'create' | 'update' | 'delete';
  entity_id: string;
  client_updated_at: string;
  payload: Record<string, unknown>;
}

export interface BatchMutationResult {
  client_id: string;
  status: 'success' | 'stale' | 'not_found' | 'validation_error';
  entity_snapshot?: Record<string, unknown>;
  entity_id?: string;
  deleted_at?: string | null;
  error?: string;
  idempotent?: boolean;
}

export interface DeltaEntitySection<T = Record<string, unknown>> {
  upserted: T[];
  deleted_ids: string[];
}

export interface DeltaResponse {
  synced_at: string;
  current_sequence: number;
  accounts: DeltaEntitySection;
  transactions: DeltaEntitySection;
  categories: DeltaEntitySection;
  goals: DeltaEntitySection;
  debts: DeltaEntitySection;
  contacts: DeltaEntitySection;
  lendings: DeltaEntitySection;
  budgets: DeltaEntitySection;
  recurring: DeltaEntitySection;
  insights: DeltaEntitySection;
  notifications: DeltaEntitySection;
}
