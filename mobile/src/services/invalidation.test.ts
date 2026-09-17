import { describe, expect, it } from 'vitest';
import { resolveInvalidationQueryKeys } from './invalidation';

describe('resolveInvalidationQueryKeys', () => {
  it('returns empty array when no entities were synced', () => {
    expect(resolveInvalidationQueryKeys([])).toEqual([]);
  });

  it('correctly targets queries for transaction sync', () => {
    const keys = resolveInvalidationQueryKeys(['transaction']);
    expect(keys).toContain('transactions');
    expect(keys).toContain('transaction-tags');
    expect(keys).toContain('transaction-summary');
    expect(keys).toContain('dashboard');
    expect(keys).toContain('accounts');
    expect(keys).not.toContain('debts');
    expect(keys).not.toContain('goals');
    expect(keys).not.toContain('budgets');
  });

  it('correctly targets queries for budget sync', () => {
    const keys = resolveInvalidationQueryKeys(['budget']);
    expect(keys).toContain('budgets');
    expect(keys).toContain('dashboard');
    expect(keys).not.toContain('transactions');
  });

  it('correctly dedupes queries when multiple entities are synced', () => {
    const keys = resolveInvalidationQueryKeys(['transaction', 'account', 'debt']);
    expect(keys.filter((k) => k === 'dashboard')).toHaveLength(1);
    expect(keys.filter((k) => k === 'accounts')).toHaveLength(1);
    expect(keys).toContain('transactions');
    expect(keys).toContain('debts');
  });
});
