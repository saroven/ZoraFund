import { describe, expect, it } from 'vitest';
import { buildTransactionPayload, type BuildTransactionPayloadInput } from './transactionPayload';

const BASE: BuildTransactionPayloadInput = {
  type: 'expense',
  parsedAmount: 100,
  accountId: 'acc-1',
  toAccountId: '',
  categoryId: '',
  transactionDate: '2026-09-18',
  payee: '',
  description: '',
  reference: '',
  notes: '',
  tags: '',
  isRecurring: false,
  categories: [],
  accounts: [{ id: 'acc-1', name: 'Checking' }],
};

describe('buildTransactionPayload', () => {
  it('maps expense/income to debit/credit and passes transfer through unchanged', () => {
    expect(buildTransactionPayload({ ...BASE, type: 'expense' })).toMatchObject({
      ok: true,
      payload: { type: 'debit' },
    });
    expect(buildTransactionPayload({ ...BASE, type: 'income' })).toMatchObject({
      ok: true,
      payload: { type: 'credit' },
    });
    expect(
      buildTransactionPayload({
        ...BASE,
        type: 'transfer',
        toAccountId: 'acc-2',
        accounts: [...BASE.accounts, { id: 'acc-2', name: 'Savings' }],
      })
    ).toMatchObject({ ok: true, payload: { type: 'transfer' } });
  });

  it('prefers description, then payee, then a type-derived default title', () => {
    const withDescription = buildTransactionPayload({ ...BASE, description: ' Coffee ', payee: 'Cafe' });
    expect(withDescription).toMatchObject({ ok: true, payload: { description: 'Coffee' } });

    const withPayeeOnly = buildTransactionPayload({ ...BASE, payee: ' Cafe ' });
    expect(withPayeeOnly).toMatchObject({ ok: true, payload: { description: 'Cafe' } });

    const withNeither = buildTransactionPayload({ ...BASE, type: 'income' });
    expect(withNeither).toMatchObject({ ok: true, payload: { description: 'Income' } });
  });

  it('uses the matched category name as the default title over the generic fallback', () => {
    const result = buildTransactionPayload({
      ...BASE,
      categoryId: 'cat-1',
      categories: [{ id: 'cat-1', name: 'Groceries' }],
    });
    expect(result).toMatchObject({ ok: true, payload: { description: 'Groceries', category_id: 'cat-1' } });
  });

  it('names a transfer after its destination account when no description is given', () => {
    const result = buildTransactionPayload({
      ...BASE,
      type: 'transfer',
      toAccountId: 'acc-2',
      accounts: [...BASE.accounts, { id: 'acc-2', name: 'Savings' }],
    });
    expect(result).toMatchObject({ ok: true, payload: { description: 'Transfer to Savings' } });
  });

  it('falls back to a bare "Transfer" title when the destination account is unresolved', () => {
    const result = buildTransactionPayload({ ...BASE, type: 'transfer', toAccountId: 'missing-acc' });
    expect(result).toMatchObject({ ok: true, payload: { description: 'Transfer' } });
  });

  it('rejects a transfer with no destination account', () => {
    const result = buildTransactionPayload({ ...BASE, type: 'transfer', toAccountId: '' });
    expect(result).toEqual({ ok: false, error: expect.stringContaining('destination') });
  });

  it('rejects a transfer to the same account as the source', () => {
    const result = buildTransactionPayload({ ...BASE, type: 'transfer', toAccountId: 'acc-1' });
    expect(result).toEqual({ ok: false, error: expect.stringContaining('different') });
  });

  it('never attaches to_account_id or category_id to a non-transfer payload', () => {
    const result = buildTransactionPayload({ ...BASE, categoryId: 'cat-1', toAccountId: 'acc-2' });
    expect(result).toMatchObject({ ok: true });
    if (result.ok) {
      expect(result.payload).not.toHaveProperty('to_account_id');
    }
  });

  it('omits category_id from a transfer payload even if one was selected', () => {
    const result = buildTransactionPayload({
      ...BASE,
      type: 'transfer',
      toAccountId: 'acc-2',
      categoryId: 'cat-1',
      accounts: [...BASE.accounts, { id: 'acc-2', name: 'Savings' }],
    });
    expect(result).toMatchObject({ ok: true });
    if (result.ok) {
      expect(result.payload).not.toHaveProperty('category_id');
      expect(result.payload.to_account_id).toBe('acc-2');
    }
  });

  it('trims, lowercases, dedupes, and caps tags at 20', () => {
    const manyTags = Array.from({ length: 25 }, (_, i) => ` Tag${i} `).join(',');
    const result = buildTransactionPayload({ ...BASE, tags: `Food, FOOD ,  Grocery ,${manyTags}` });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.payload.tags).toHaveLength(20);
      expect(result.payload.tags).toContain('food');
      expect(result.payload.tags).toContain('grocery');
      // 'FOOD' and 'Food' collapse to the same lowercase tag.
      expect(result.payload.tags?.filter((t) => t === 'food')).toHaveLength(1);
    }
  });

  it('omits tags entirely when the input is blank', () => {
    const result = buildTransactionPayload({ ...BASE, tags: '   ' });
    expect(result).toMatchObject({ ok: true, payload: { tags: undefined } });
  });

  it('trims optional text fields and omits them when empty', () => {
    const result = buildTransactionPayload({
      ...BASE,
      payee: '  ',
      reference: '  REF-1  ',
      notes: '   ',
    });
    expect(result).toMatchObject({
      ok: true,
      payload: { payee: undefined, reference: 'REF-1', notes: undefined },
    });
  });

  it('carries the recurring flag and transaction date straight through', () => {
    const result = buildTransactionPayload({ ...BASE, isRecurring: true, transactionDate: '2026-01-05' });
    expect(result).toMatchObject({
      ok: true,
      payload: { is_recurring: true, transaction_date: '2026-01-05' },
    });
  });
});
