import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Landmark, PiggyBank, CreditCard, Briefcase, Wallet, TrendingUp } from 'lucide-react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { MoneyText } from './MoneyText';
import type { Account } from '../../api/client';

export interface AccountRowProps {
  account: Account;
  isLast?: boolean;
  /**
   * Receives the row's account so screens can pass one stable handler for the
   * whole list — an inline `() => ...` per row would defeat the memo below.
   */
  onPress?: (account: Account) => void;
  currency?: string;
}

export function AccountRowBase({
  account,
  isLast = false,
  onPress,
  currency,
}: AccountRowProps) {
  const { colors } = useTheme();

  const getAccountIcon = (type?: string) => {
    switch (type) {
      case 'bank':
        return <Landmark size={15} color={colors.primary} />;
      case 'wallet':
        return <PiggyBank size={15} color={colors.secondary} />;
      case 'credit_card':
        return <CreditCard size={15} color={colors.expense} />;
      case 'investment':
        return <TrendingUp size={15} color={colors.income} />;
      case 'cash':
        return <Briefcase size={15} color={colors.textSecondary} />;
      default:
        return <Wallet size={15} color={colors.textSecondary} />;
    }
  };

  const getAccountIconBg = (type?: string) => {
    switch (type) {
      case 'bank':
        return colors.incomeMuted;
      case 'wallet':
        return colors.transferMuted;
      case 'credit_card':
        return colors.expenseMuted;
      case 'investment':
        return colors.incomeMuted;
      default:
        return colors.surfaceElevated;
    }
  };

  const accountType = (account.type || 'account').replace('_', ' ');
  const providerOrType = account.institution_name || account.provider || accountType.toUpperCase();
  const balanceNum = typeof account.balance === 'number' ? account.balance : Number(account.balance || 0);

  return (
    <TouchableOpacity
      style={[
        styles.container,
        { borderBottomColor: colors.borderSubtle },
        isLast && { borderBottomWidth: 0 },
      ]}
      onPress={onPress ? () => onPress(account) : undefined}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`${account.name || 'Account'}, ${providerOrType}`}
      accessibilityHint="Opens account details"
    >
      <View
        style={[styles.iconCircle, { backgroundColor: getAccountIconBg(account.type) }]}
        accessible={false}
      >
        {getAccountIcon(account.type)}
      </View>

      <View style={styles.detailsCol}>
        <Text
          style={[styles.accountName, { color: colors.textPrimary }]}
          numberOfLines={1}
        >
          {account.name || 'Unnamed Account'}
        </Text>
        <Text
          style={[styles.accountMeta, { color: colors.textSecondary }]}
          numberOfLines={1}
        >
          {providerOrType}
          {account.account_number ? ` •••• ${account.account_number.slice(-4)}` : ''}
        </Text>
      </View>

      <View style={styles.trailingCol}>
        <MoneyText
          value={balanceNum}
          currency={currency || account.currency || 'BDT'}
          variant="md"
          tone={balanceNum < 0 || (account.type === 'credit_card' && balanceNum > 0) ? 'expense' : 'neutral'}
        />
      </View>
    </TouchableOpacity>
  );
}

/** See `TransactionRow` — same memo rationale. `AccountRowBase` is exported
 *  for unit tests, which invoke the component directly rather than mounting it. */
export const AccountRow = React.memo(AccountRowBase);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    minHeight: 52,
    gap: 12,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsCol: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  accountName: {
    ...typography.body.bold,
    fontSize: 14,
    fontWeight: '600',
  },
  accountMeta: {
    ...typography.body.sm,
    fontSize: 12,
  },
  trailingCol: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});

