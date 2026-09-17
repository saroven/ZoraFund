import { describe, expect, it } from 'vitest';
import {
  Routes,
  goAccountForm,
  goAddTransaction,
  goDebtForm,
  goGoalForm,
  goRecurringForm,
  goSettlementHistory,
  goTransactionDetail,
} from './routes';

const id = '11111111-2222-4333-8333-444444444444';

const optionalRoutes = [
  { build: goAccountForm, pathname: Routes.modalAccountForm },
  { build: goDebtForm, pathname: Routes.modalDebtForm },
  { build: goGoalForm, pathname: Routes.modalGoalForm },
  { build: goRecurringForm, pathname: Routes.modalRecurringForm },
  { build: goSettlementHistory, pathname: Routes.modalSettlementHistory },
];

describe('route helpers', () => {
  it('uses the canonical dashboard and transaction entry paths', () => {
    expect(Routes.index).toBe('/(tabs)');
    expect(goAddTransaction()).toBe('/modal/add-transaction');
  });

  it.each(optionalRoutes)('builds $pathname with and without an ID', ({ build, pathname }) => {
    expect(build()).toEqual({ pathname, params: { id: undefined } });
    expect(build(id)).toEqual({ pathname, params: { id } });
  });

  it.each(optionalRoutes)('preserves UUID validation for $pathname', ({ build }) => {
    expect(() => build('invalid-id')).toThrow('Invalid UUID');
  });

  it('requires a valid transaction ID for transaction details', () => {
    expect(goTransactionDetail(id)).toEqual({
      pathname: '/modal/transaction-detail',
      params: { id },
    });
    expect(() => goTransactionDetail('')).toThrow('Invalid UUID');
    expect(() => goTransactionDetail('invalid-id')).toThrow('Invalid UUID');
  });
});
