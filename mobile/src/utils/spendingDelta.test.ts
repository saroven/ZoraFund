import { describe, expect, it } from 'vitest';
import { computeMonthlySpendingDelta } from './spendingDelta';

describe('computeMonthlySpendingDelta', () => {
  const now = new Date('2026-11-28T12:00:00Z');

  it('computes upward spending delta percentage', () => {
    const res = computeMonthlySpendingDelta(
      [
        { type: 'debit', amount: 1200, transaction_date: '2026-11-10' },
        { type: 'debit', amount: 1000, transaction_date: '2026-10-15' },
        { type: 'credit', amount: 5000, transaction_date: '2026-11-01' },
      ],
      now
    );

    expect(res.currentMonthSpent).toBe(1200);
    expect(res.previousMonthSpent).toBe(1000);
    expect(res.deltaPercent).toBe(20);
    expect(res.direction).toBe('up');
  });

  it('computes downward spending delta percentage', () => {
    const res = computeMonthlySpendingDelta(
      [
        { type: 'expense', amount: 750, transaction_date: '2026-11-05' },
        { type: 'expense', amount: 1000, transaction_date: '2026-10-20' },
      ],
      now
    );

    expect(res.deltaPercent).toBe(-25);
    expect(res.direction).toBe('down');
  });

  it('returns null deltaPercent when previous month had zero spend', () => {
    const res = computeMonthlySpendingDelta(
      [{ type: 'debit', amount: 500, transaction_date: '2026-11-02' }],
      now
    );

    expect(res.previousMonthSpent).toBe(0);
    expect(res.deltaPercent).toBeNull();
    expect(res.direction).toBe('up');
  });
});
