import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ArrowDownLeft, ArrowUpRight, Repeat, Paperclip, CloudOff } from 'lucide-react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { MoneyText } from './MoneyText';
import { formatDate } from '../../utils/dates';
import type { Transaction } from '../../api/client';

export interface TransactionRowProps {
  transaction: Transaction;
  isLast?: boolean;
  /**
   * Receives the row's transaction so screens can pass one stable handler for
   * the whole list — an inline `() => ...` per row would defeat the memo below.
   */
  onPress?: (transaction: Transaction) => void;
  currency?: string;
}

function getTransactionKind(type?: string): 'income' | 'expense' | 'transfer' {
  if (type === 'income' || type === 'credit') return 'income';
  if (type === 'expense' || type === 'debit') return 'expense';
  return 'transfer';
}

/**
 * Standardized institutional ledger transaction row.
 * Displays tabular figures, clean categorization, receipt indicators, and explicit offline sync status.
 */
export function TransactionRowBase({
  transaction,
  isLast = false,
  onPress,
  currency,
}: TransactionRowProps) {
  const { colors } = useTheme();
  const kind = getTransactionKind(transaction.type);
  const isPendingSync = typeof transaction.id === 'string' && transaction.id.startsWith('offline-');

  const Icon =
    kind === 'income' ? ArrowDownLeft :
    kind === 'expense' ? ArrowUpRight :
    Repeat;

  const iconBg =
    kind === 'income' ? colors.incomeMuted :
    kind === 'expense' ? colors.expenseMuted :
    colors.transferMuted;

  const iconColor =
    kind === 'income' ? colors.income :
    kind === 'expense' ? colors.expense :
    colors.transfer;

  const itemCurrency = currency || transaction.currency || transaction.account?.currency || 'BDT';
  const description = transaction.description || transaction.category?.name || 'Transaction';
  const categoryName = transaction.category?.name || (kind === 'income' ? 'Income' : kind === 'expense' ? 'Expense' : 'Transfer');
  const dateStr = formatDate(transaction.transaction_date || '');

  return (
    <TouchableOpacity
      style={[
        styles.container,
        { borderBottomColor: colors.borderSubtle },
        isLast && { borderBottomWidth: 0 },
      ]}
      onPress={onPress ? () => onPress(transaction) : undefined}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`${kind} transaction: ${description}, ${dateStr}`}
      accessibilityHint="Opens transaction details"
    >
      {/* Semantic Icon Circle */}
      <View style={[styles.iconCircle, { backgroundColor: iconBg }]} accessible={false}>
        <Icon size={14} color={iconColor} strokeWidth={2.2} />
      </View>

      {/* Main Details */}
      <View style={styles.detailsCol}>
        <View style={styles.titleRow}>
          <Text
            style={[styles.description, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {description}
          </Text>
          {transaction.has_receipt || !!transaction.receipt_url ? (
            <Paperclip size={12} color={colors.textMuted} />
          ) : null}
        </View>

        <Text style={[styles.metaText, { color: colors.textSecondary }]} numberOfLines={1}>
          {categoryName}
          <Text style={{ color: colors.textMuted }}> · {dateStr}</Text>
          {transaction.account?.name ? (
            <Text style={{ color: colors.textMuted }}> · {transaction.account.name}</Text>
          ) : null}
        </Text>

        {isPendingSync ? (
          <View style={styles.offlineSyncRow}>
            <CloudOff size={10} color={colors.warning} />
            <Text style={[styles.offlineSyncText, { color: colors.warning }]}>
              Pending sync
            </Text>
          </View>
        ) : null}
      </View>

      {/* Trailing Amount */}
      <View style={styles.trailingCol}>
        <MoneyText
          value={transaction.amount}
          currency={itemCurrency}
          tone={kind}
          showSign={kind !== 'transfer'}
          variant="md"
          adjustsFontSizeToFit={true}
        />
      </View>
    </TouchableOpacity>
  );
}

/**
 * Ledger lists re-render on every parent keystroke/filter change while the
 * underlying rows are unchanged; memo keeps that off the rows themselves.
 * `TransactionRowBase` stays exported for unit tests, which invoke the
 * component directly rather than mounting it.
 */
export const TransactionRow = React.memo(TransactionRowBase);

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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  description: {
    ...typography.body.bold,
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    ...typography.body.sm,
    fontSize: 12,
  },
  metaDot: {
    fontSize: 10,
  },
  offlineSyncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  offlineSyncText: {
    ...typography.body.sm,
    fontSize: 10,
    fontWeight: '500',
  },
  trailingCol: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});

