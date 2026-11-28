import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({
  Share: { share: vi.fn(async () => ({ action: 'sharedAction' })) },
}));

import { buildMonthlyStatementText } from './statementExport';

describe('buildMonthlyStatementText', () => {
  it('formats income, expense, net flow, and top categories', () => {
    const text = buildMonthlyStatementText({
      monthLabel: 'November 2026',
      currency: 'BDT',
      income: 50000,
      expense: 30000,
      netWorth: 120000,
      topCategories: [{ name: 'Groceries', amount: 12000 }],
    });

    expect(text).toContain('ZoraFund Monthly Statement — November 2026');
    expect(text).toContain('Money In:');
    expect(text).toContain('Money Out:');
    expect(text).toContain('Groceries');
  });
});
