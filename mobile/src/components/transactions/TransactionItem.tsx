import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowDownLeft, ArrowUpRight, Repeat, Paperclip } from 'lucide-react-native';
import type { Transaction } from '../../api/client';
import { colors } from '../../theme/colors';
import { formatCurrency } from '../../utils/currency';
import { formatDate } from '../../utils/dates';

interface TransactionItemProps {
  transaction: Transaction;
  onPress?: () => void;
}

export function TransactionItem({ transaction, onPress }: TransactionItemProps) {
  const router = useRouter();
  const isIncome = transaction.type === 'income' || transaction.type === 'credit';
  const isExpense = transaction.type === 'expense' || transaction.type === 'debit';

  const getAmountColor = () => {
    if (isIncome) return colors.income;
    if (isExpense) return colors.expense;
    return colors.transfer;
  };

  const getIcon = () => {
    if (isIncome) return <ArrowDownLeft size={18} color={colors.income} />;
    if (isExpense) return <ArrowUpRight size={18} color={colors.expense} />;
    return <Repeat size={18} color={colors.transfer} />;
  };

  const prefix = isIncome ? '+' : isExpense ? '-' : '';

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else if (transaction.id) {
      router.push({
        pathname: '/modal/transaction-detail',
        params: { id: transaction.id },
      });
    }
  };

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <View style={[styles.iconPill, { backgroundColor: `${getAmountColor()}15` }]}>
        {getIcon()}
      </View>

      <View style={styles.details}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text style={styles.description} numberOfLines={1}>
            {transaction.description || transaction.category?.name || 'Transaction'}
          </Text>
          {(transaction.has_receipt || !!transaction.receipt_url) && (
            <Paperclip size={12} color={colors.secondary} />
          )}
        </View>
        <Text style={styles.subtext} numberOfLines={1}>
          {transaction.category?.name ? `${transaction.category.name} • ` : ''}
          {formatDate(transaction.transaction_date || '')}
        </Text>
      </View>

      <View style={styles.amountContainer}>
        <Text style={[styles.amount, { color: getAmountColor() }]}>
          {prefix}{formatCurrency(transaction.amount || 0, transaction.currency || 'BDT')}
        </Text>
        {transaction.account?.name ? (
          <Text style={styles.accountText} numberOfLines={1}>
            {transaction.account.name}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconPill: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  details: {
    flex: 1,
    marginRight: 10,
  },
  description: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 3,
  },
  subtext: {
    fontSize: 12,
    color: colors.textMuted,
  },
  amountContainer: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 3,
  },
  accountText: {
    fontSize: 11,
    color: colors.textMuted,
  },
});
