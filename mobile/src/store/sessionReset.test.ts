import { describe, expect, it, vi } from 'vitest';
import { registerSessionResetter, runSessionResetters } from './sessionReset';
import { buildBatchSyncPayload, splitOfflineReceipt, type QueuedMutation } from '../api/batchSync';

describe('sessionReset registry', () => {
  it('runs all registered resetters and unregisters cleanly', async () => {
    const calls: string[] = [];
    const unregisterA = registerSessionResetter(() => {
      calls.push('a');
    });
    registerSessionResetter(async () => {
      calls.push('b');
    });
    await runSessionResetters();
    expect(calls).toEqual(['a', 'b']);
    unregisterA();
    await runSessionResetters();
    expect(calls).toEqual(['a', 'b', 'b']);
  });

  it('tolerates a failing resetter without blocking others', async () => {
    const ok = vi.fn();
    registerSessionResetter(() => {
      throw new Error('boom');
    });
    registerSessionResetter(ok);
    await runSessionResetters();
    expect(ok).toHaveBeenCalled();
  });
});

describe('batchSync payload', () => {
  it('strips client-only fields (receipt, retryCount) from the wire payload', () => {
    const queue: QueuedMutation[] = [
      {
        client_id: 'c1',
        entity: 'transaction',
        action: 'create',
        payload: { amount: 10 },
        receipt: { uri: 'file://r.jpg' },
        createdAt: new Date().toISOString(),
        retryCount: 3,
      },
    ];
    const payload = buildBatchSyncPayload(queue);
    expect(payload.mutations).toHaveLength(1);
    expect(payload.mutations[0]).toEqual({
      client_id: 'c1',
      entity: 'transaction',
      action: 'create',
      payload: { amount: 10 },
    });
  });

  it('splits the receipt descriptor from the mutation payload', () => {
    const { rest, receipt } = splitOfflineReceipt({
      amount: 5,
      __receipt: { uri: 'file://r.jpg' },
    });
    expect(rest).toEqual({ amount: 5 });
    expect(receipt).toEqual({ uri: 'file://r.jpg' });
  });
});
