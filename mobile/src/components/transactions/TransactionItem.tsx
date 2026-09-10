import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowDownLeft, ArrowUpRight, Repeat, Paperclip } from 'lucide-react-native';
import type { Transaction } from '../../api/client';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { formatCurrency } from '../../utils/currency';
import { formatDate } from '../../utils/dates';

interface TransactionItemProps {
  transaction: Transaction;
  onPress?: () => void;
}

// Transaction type schema is: 'income' | 'expense' | 'transfer'
function getTransactionKind(type?: string): 'income' | 'expense' | 'transfer' {
  if (type === 'income' || type === 'credit') return 'income';
  if (type === 'expense' || type === 'debit') return 'expense';
  return 'transfer';
}

/**
 * ZoraFund TransactionItem — aligned with the web's TransactionLedgerWidget row.
 * Style: mono uppercase type pill, mono amount, hard bottom border row.
 */
export function TransactionItem({ transaction, onPress }: TransactionItemProps) {
  const router = useRouter();
  const kind = getTransactionKind(transaction.type);

  const amountColor =
    kind === 'income' ? colors.income :
    kind === 'expense' ? colors.expense :
    colors.transfer;

  const prefix = kind === 'income' ? '+' : kind === 'expense' ? '-' : '';

  const pillStyle =
    kind === 'income' ? styles.pillIncome :
    kind === 'expense' ? styles.pillExpense :
    styles.pillTransfer;

  const pillTextStyle =
    kind === 'income' ? styles.pillTextIncome :
    kind === 'expense' ? styles.pillTextExpense :
    styles.pillTextTransfer;

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else if (transaction.id) {
      router.push({ pathname: '/modal/transaction-detail', params: { id: transaction.id } });
    }
  };

  const Icon =
    kind === 'income' ? ArrowDownLeft :
    kind === 'expense' ? ArrowUpRight :
    Repeat;

  return (
    <TouchableOpacity style={styles.row} onPress={handlePress} activeOpacity={0.7}>
      {/* Icon mark */}
      <View style={[styles.iconMark, { backgroundColor: `${amountColor}18` }]}>
        <Icon size={15} color={amountColor} />
      </View>

      {/* Description + meta */}
      <View style={styles.details}>
        <View style={styles.titleRow}>
          <Text style={styles.description} numberOfLines={1}>
            {transaction.description || transaction.category?.name || 'Transaction'}
          </Text>
          {(transaction.has_receipt || !!transaction.receipt_url) && (
            <Paperclip size={11} color={colors.textMuted} />
          )}
        </View>
        <View style={styles.metaRow}>
          {/* Type pill — matches web's StatusPill */}
          <View style={[styles.typePill, pillStyle]}>
            <Text style={[styles.typePillText, pillTextStyle]}>{kind}</Text>
          </View>
          {transaction.category?.name && (
            <Text style={styles.category} numberOfLines={1}>{transaction.category.name}</Text>
          )}
          <Text style={styles.date}>{formatDate(transaction.transaction_date || '')}</Text>
        </View>
      </View>

      {/* Amount + account */}
      <View style={styles.right}>
        <Text style={[styles.amount, { color: amountColor }]}>
          {prefix}{formatCurrency(transaction.amount || 0, transaction.currency || 'BDT')}
        </Text>
        {transaction.account?.name && (
          <Text style={styles.account} numberOfLines={1}>{transaction.account.name}</Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 12,
  },
  iconMark: {
    width: 34,
    height: 34,
    borderRadius: 2,
    justifyContent: 'center',
    alignItems: 'center',
    // Sharp square — matches web's hard-edged iconography
    borderWidth: 1,
    borderColor: colors.border,
  },
  details: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  description: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  // StatusPill — matches web's mono uppercase colored pill
  typePill: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderWidth: 1,
    borderRadius: 1,
  },
  typePillText: {
    ...typography.monoPrimary.tiny,
    letterSpacing: 0.8,
  },
  pillIncome:      { borderColor: colors.income,    backgroundColor: 'rgba(16,185,129,0.12)' },
  pillExpense:     { borderColor: colors.expense,   backgroundColor: 'rgba(244,63,94,0.12)' },
  pillTransfer:    { borderColor: colors.secondary, backgroundColor: 'rgba(56,189,248,0.12)' },
  pillTextIncome:  { color: colors.income },
  pillTextExpense: { color: colors.expense },
  pillTextTransfer:{ color: colors.secondary },

  category: {
    ...typography.body.sm,
    color: colors.textMuted,
  },
  date: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 10,
    letterSpacing: 0.5,
  },
  right: {
    alignItems: 'flex-end',
    gap: 2,
  },
  amount: {
    ...typography.monoPrimary.md,
  },
  account: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 10,
  },
});
