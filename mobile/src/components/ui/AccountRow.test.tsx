import { describe, expect, it, vi } from 'vitest';
import { darkPalette } from '../../theme/colors';

vi.mock('lucide-react-native', () => ({
  Landmark: 'Landmark',
  PiggyBank: 'PiggyBank',
  CreditCard: 'CreditCard',
  TrendingUp: 'TrendingUp',
  Briefcase: 'Briefcase',
  Wallet: 'Wallet',
}));

vi.mock('../../theme/useTheme', () => ({
  useTheme: () => ({
    colors: darkPalette,
    isDark: true,
    themeMode: 'dark',
    setThemeMode: vi.fn(),
  }),
}));

import { AccountRowBase } from './AccountRow';
import type { Account } from '../../api/client';

describe('AccountRow — balance presentation semantics', () => {
  it('renders positive asset account balance in neutral primary tone', () => {
    const account: Account = {
      id: 'acc-1',
      name: 'Dutch Bangla Bank',
      type: 'bank',
      balance: 325285.0,
      currency: 'BDT',
    };

    const elem = AccountRowBase({ account, currency: 'BDT' });
    const trailingCol = elem.props.children[2];
    const moneyTextProps = trailingCol.props.children.props;
    expect(moneyTextProps.tone).toBe('neutral');
    expect(moneyTextProps.value).toBe(325285.0);
  });

  it('renders zero balance in neutral primary tone', () => {
    const account: Account = {
      id: 'acc-2',
      name: 'Test Account',
      type: 'bank',
      balance: 0,
      currency: 'BDT',
    };

    const elem = AccountRowBase({ account, currency: 'BDT' });
    const trailingCol = elem.props.children[2];
    const moneyTextProps = trailingCol.props.children.props;
    expect(moneyTextProps.tone).toBe('neutral');
    expect(moneyTextProps.value).toBe(0);
  });

  it('renders negative balance (overdrawn/liability) in expense tone', () => {
    // Screenshot 2 case: Cash Wallet -$23,691.00
    const account: Account = {
      id: 'acc-3',
      name: 'Cash Wallet',
      type: 'cash',
      balance: -23691.0,
      currency: 'BDT',
    };

    const elem = AccountRowBase({ account, currency: 'BDT' });
    const trailingCol = elem.props.children[2];
    const moneyTextProps = trailingCol.props.children.props;
    expect(moneyTextProps.tone).toBe('expense');
    expect(moneyTextProps.value).toBe(-23691.0);
  });

  it('renders credit card balance with outstanding liability in expense tone', () => {
    const account: Account = {
      id: 'acc-4',
      name: 'Platinum Credit Card',
      type: 'credit_card',
      balance: 1500.0, // amount owed on card
      currency: 'USD',
    };

    const elem = AccountRowBase({ account, currency: 'USD' });
    const trailingCol = elem.props.children[2];
    const moneyTextProps = trailingCol.props.children.props;
    expect(moneyTextProps.tone).toBe('expense');
  });
});
