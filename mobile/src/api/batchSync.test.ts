import { describe, expect, it } from 'vitest';
import {
  buildBatchSyncPayload,
  splitOfflineReceipt,
  OFFLINE_RECEIPT_KEY,
  type QueuedMutation,
} from './batchSync';

const item = (overrides: Partial<QueuedMutation> = {}): QueuedMutation => ({
  client_id: '11111111-2222-4333-8333-444444444444',
  entity: 'transaction',
  action: 'create',
  payload: { amount: 100 },
  createdAt: new Date(0).toISOString(),
  ...overrides,
});

describe('buildBatchSyncPayload', () => {
  it('matches the BatchSyncRequest contract', () => {
    const payload = buildBatchSyncPayload([
      item(),
      item({
        client_id: '55555555-6666-4777-8666-888888888888',
        entity: 'goal',
        action: 'delete',
        payload: { id: 'abc' },
      }),
    ]);

    expect(Object.keys(payload).sort()).toEqual(['mutations']);
    expect(payload.mutations).toHaveLength(2);
    expect(payload.mutations[0]).toEqual({
      client_id: '11111111-2222-4333-8333-444444444444',
      entity: 'transaction',
      action: 'create',
      payload: { amount: 100 },
    });
    expect(payload.mutations[1]?.entity).toBe('goal');
  });

  it('never sends the legacy transactions shape', () => {
    const payload = buildBatchSyncPayload([item()]);
    expect(payload).not.toHaveProperty('transactions');
    expect(payload.mutations[0]).not.toHaveProperty('client_tx_id');
    expect(payload.mutations[0]).not.toHaveProperty('endpoint');
  });

  it('handles an empty queue', () => {
    expect(buildBatchSyncPayload([])).toEqual({ mutations: [] });
  });

  it('splits an attached offline receipt off the payload', () => {
    const receipt = { uri: 'file:///receipt.jpg', filename: 'r.jpg', mimeType: 'image/jpeg' };
    const { rest, receipt: extracted } = splitOfflineReceipt({
      amount: 100,
      [OFFLINE_RECEIPT_KEY]: receipt,
    });
    expect(extracted).toEqual(receipt);
    expect(rest).toEqual({ amount: 100 });
  });

  it('keeps the receipt off the wire payload', () => {
    const payload = buildBatchSyncPayload([
      item({ receipt: { uri: 'file:///receipt.jpg' } }),
    ]);
    expect(payload.mutations[0]).not.toHaveProperty('receipt');
    expect(payload.mutations[0]?.payload).toEqual({ amount: 100 });
  });
});
