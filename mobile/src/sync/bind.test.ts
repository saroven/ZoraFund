import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  order: [] as string[],
  updates: [] as unknown[],
  setValues: [] as Record<string, unknown>[],
  setMeta: vi.fn(async () => {}),
}));

vi.mock('../db/client', () => ({
  getDb: () => ({
    transaction: async (cb: (tx: unknown) => Promise<void>) =>
      cb({
        update: (table: unknown) => ({
          set: (value: Record<string, unknown>) => ({
            where: () => ({
              run: async () => {
                mocks.updates.push(table);
                mocks.setValues.push(value);
              },
            }),
          }),
        }),
      }),
    select: () => ({
      from: () => ({
        where: () => ({
          all: async () => [{ id: 'p1' }, { id: 'p2' }],
        }),
      }),
    }),
    update: () => ({
      set: (value: Record<string, unknown>) => ({
        where: () => ({
          run: async () => {
            mocks.setValues.push(value);
          },
        }),
      }),
    }),
  }),
}));

vi.mock('./outbox', () => ({
  flushOutbox: async () => {
    mocks.order.push('flush');
    return { pushed: 5, failed: 1 };
  },
}));
vi.mock('./bootstrap', () => ({
  bootstrapSync: async () => {
    mocks.order.push('bootstrap');
  },
}));
vi.mock('./meta', () => ({
  setMeta: mocks.setMeta,
}));
vi.mock('./engine', () => ({
  runSync: async () => {
    mocks.order.push('runSync');
  },
}));

import * as schema from '../db/schema';
import { bindGuestWorkspace, retryParkedMutations } from './bind';

function tableName(table: unknown): string {
  const entry = Object.entries(schema).find(([, value]) => value === table);
  return entry ? entry[0] : 'unknown';
}

describe('bindGuestWorkspace', () => {
  beforeEach(() => {
    mocks.order = [];
    mocks.updates = [];
    mocks.setValues = [];
    mocks.setMeta.mockClear();
  });

  it('resets bootstrap meta, flushes, bootstraps, then re-tags workspace rows', async () => {
    const result = await bindGuestWorkspace('server-1', 'guest-1');

    expect(mocks.order).toEqual(['flush', 'bootstrap', 'runSync']);
    expect(mocks.setMeta).toHaveBeenCalledWith('user_id', 'server-1');
    expect(mocks.setMeta).toHaveBeenCalledWith('bootstrap_complete', null);

    // One UPDATE per retaggable table, all stamping the server user id.
    expect(mocks.updates).toHaveLength(10);
    expect(mocks.updates.map((t) => tableName(t as never))).toEqual(
      expect.arrayContaining([
        'accounts',
        'transactions',
        'categories',
        'budgets',
        'goals',
        'debts',
        'contacts',
        'lendings',
        'recurring',
        'insights',
      ]),
    );
    expect(mocks.setValues.every((v) => v.user_id === 'server-1')).toBe(true);

    expect(result).toEqual({ pushed: 5, failed: 1, parked: 2 });
  });

  it('retryParkedMutations resets retry state and reports the count', async () => {
    const count = await retryParkedMutations();
    expect(count).toBe(2);
    expect(mocks.setValues).toContainEqual({ attempts: 0, next_retry_at: 0 });
  });
});
