import { describe, expect, it, vi } from 'vitest';

vi.mock('../db/client', () => ({ getDb: vi.fn() }));
vi.mock('../api/client', () => ({ api: {} }));
vi.mock('./apply', () => ({ applyUpserts: vi.fn() }));
vi.mock('../services/receiptStore', () => ({ uploadReceipt: vi.fn() }));

import { ENTITY_ORDER } from './outbox';

describe('outbox ENTITY_ORDER', () => {
  it('includes contacts before debts and lendings so foreign keys exist on push', () => {
    const contactIdx = ENTITY_ORDER.indexOf('contact');
    const debtIdx = ENTITY_ORDER.indexOf('debt');
    const lendingIdx = ENTITY_ORDER.indexOf('lending');
    const txIdx = ENTITY_ORDER.indexOf('transaction');

    expect(contactIdx).toBeGreaterThanOrEqual(0);
    expect(debtIdx).toBeGreaterThan(contactIdx);
    expect(lendingIdx).toBeGreaterThan(contactIdx);
    expect(txIdx).toBeGreaterThan(debtIdx);
    expect(txIdx).toBeGreaterThan(lendingIdx);
  });
});
