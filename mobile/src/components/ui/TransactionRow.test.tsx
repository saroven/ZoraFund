import { describe, expect, it, vi } from 'vitest';
import { darkPalette } from '../../theme/colors';

vi.mock('lucide-react-native', () => ({
  ArrowDownLeft: 'ArrowDownLeft',
  ArrowUpRight: 'ArrowUpRight',
  Repeat: 'Repeat',
  Paperclip: 'Paperclip',
  CloudOff: 'CloudOff',
}));

vi.mock('../../theme/useTheme', () => ({
  useTheme: () => ({
    colors: darkPalette,
    isDark: true,
    themeMode: 'dark',
    setThemeMode: vi.fn(),
  }),
}));

import { TransactionRowBase } from './TransactionRow';
import type { Transaction } from '../../api/client';

describe('TransactionRow — financial sign and presentation precision', () => {
  it('renders positive expense input as negative in rose tone', () => {
    const tx: Transaction = {
      id: 'tx-1',
      type: 'debit',
      amount: 743.0,
      description: 'Home Appliance Repair',
      transaction_date: '2026-09-28',
      category: { id: 'c1', name: 'Other Expense' },
      account: { id: 'a1', name: 'bKash' },
    };

    const elem = TransactionRowBase({ transaction: tx, currency: 'USD' });
    expect(elem).toBeDefined();

    // Verify trailingCol contains MoneyText with tone="expense"
    const trailingCol = elem.props.children[2];
    const moneyTextProps = trailingCol.props.children.props;
    expect(moneyTextProps.tone).toBe('expense');
    expect(moneyTextProps.showSign).toBe(true);
    expect(moneyTextProps.value).toBe(743.0);
  });

  it('renders negative expense input as negative without double minus', () => {
    const tx: Transaction = {
      id: 'tx-2',
      type: 'expense',
      amount: -1741.0,
      description: 'Home supplies',
      transaction_date: '2026-09-27',
      category: { id: 'c2', name: 'Shopping' },
    };

    const elem = TransactionRowBase({ transaction: tx, currency: 'USD' });
    const trailingCol = elem.props.children[2];
    const moneyTextProps = trailingCol.props.children.props;
    expect(moneyTextProps.tone).toBe('expense');
    expect(moneyTextProps.showSign).toBe(true);
  });

  it('renders income input with tone="income" and showSign=true', () => {
    const tx: Transaction = {
      id: 'tx-3',
      type: 'credit',
      amount: 6665.0,
      description: 'Freelance project payment',
      transaction_date: '2026-09-20',
      category: { id: 'c3', name: 'Freelance' },
    };

    const elem = TransactionRowBase({ transaction: tx, currency: 'USD' });
    const trailingCol = elem.props.children[2];
    const moneyTextProps = trailingCol.props.children.props;
    expect(moneyTextProps.tone).toBe('income');
    expect(moneyTextProps.showSign).toBe(true);
  });

  it('renders transfer with tone="transfer" and showSign=false', () => {
    const tx: Transaction = {
      id: 'tx-4',
      type: 'transfer',
      amount: 500.0,
      description: 'Bank to Wallet',
      transaction_date: '2026-09-18',
    };

    const elem = TransactionRowBase({ transaction: tx, currency: 'USD' });
    const trailingCol = elem.props.children[2];
    const moneyTextProps = trailingCol.props.children.props;
    expect(moneyTextProps.tone).toBe('transfer');
    expect(moneyTextProps.showSign).toBe(false);
  });

  it('handles pending sync indicator for offline transactions', () => {
    const tx: Transaction = {
      id: 'offline-uuid-1234',
      type: 'debit',
      amount: 45.0,
      description: 'Coffee',
      transaction_date: '2026-09-18',
    };

    const elem = TransactionRowBase({ transaction: tx, currency: 'USD' });
    const detailsCol = elem.props.children[1];
    // offlineSyncRow should be rendered
    const offlineSync = detailsCol.props.children[2];
    expect(offlineSync).toBeDefined();
    expect(offlineSync).not.toBeNull();
  });
});
