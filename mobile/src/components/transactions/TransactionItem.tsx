import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowDownLeft, ArrowUpRight, Repeat, Paperclip, Edit2, Trash2 } from 'lucide-react-native';
import type { Transaction } from '../../api/client';
import { useDeleteTransaction } from '../../api/hooks/useTransactions';
import { useToastStore } from '../../store/toastStore';
import { getErrorMessage } from '../../utils/errorMessage';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { formatCurrency } from '../../utils/currency';
import { formatDate } from '../../utils/dates';
import { useCurrency } from '../../hooks/useCurrency';

interface TransactionItemProps {
  transaction: Transaction;
  isLast?: boolean;
  onPress?: () => void;
  onEdit?: (transaction: Transaction) => void;
  onDelete?: (transaction: Transaction) => void;
  showActions?: boolean;
  currency?: string;
}

function getTransactionKind(type?: string): 'income' | 'expense' | 'transfer' {
  if (type === 'income' || type === 'credit') return 'income';
  if (type === 'expense' || type === 'debit') return 'expense';
  return 'transfer';
}

export function TransactionItem({
  transaction,
  isLast,
  onPress,
  onEdit,
  onDelete,
  showActions = false,
  currency,
}: TransactionItemProps) {
  const router = useRouter();
  const deleteMutation = useDeleteTransaction();
  const kind = getTransactionKind(transaction.type);
  const { colors } = useTheme();

  const amountColor =
    kind === 'income' ? colors.income :
    kind === 'expense' ? colors.expense :
    colors.transfer;

  const prefix = kind === 'income' ? '+' : kind === 'expense' ? '-' : '';

  const handleEditPress = () => {
    if (onEdit) {
      onEdit(transaction);
    } else if (transaction.id) {
      router.push({ pathname: '/modal/add-transaction', params: { id: transaction.id } });
    }
  };

  const handleDeletePress = () => {
    if (onDelete) {
      onDelete(transaction);
    } else if (transaction.id) {
      useToastStore.getState().showConfirm({
        title: 'Delete Transaction',
        message: 'Are you sure you want to delete this transaction record?',
        confirmText: 'Delete',
        cancelText: 'Cancel',
        isDestructive: true,
        onConfirm: () => {
          deleteMutation.mutate(transaction.id!, {
            onSuccess: () => {
              useToastStore.getState().showToast({
                type: 'success',
                title: 'Transaction Deleted',
                message: 'Transaction deleted.',
              });
            },
            onError: (err: unknown) => {
              useToastStore.getState().showToast({
                type: 'error',
                title: 'Error',
                message: getErrorMessage(err, 'Could not delete transaction.'),
              });
            },
          });
        },
      });
    }
  };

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

  const { resolveCurrency } = useCurrency();
  const itemCurrency = resolveCurrency(currency || transaction.currency || transaction.account?.currency);
  const rowLabel = `${kind} ${transaction.description || transaction.category?.name || 'transaction'} ${formatCurrency(transaction.amount || 0, itemCurrency)}`;

  return (
    <View style={[styles.row, { borderBottomColor: colors.borderSubtle }, isLast && { borderBottomWidth: 0 }]}>
      <TouchableOpacity
        style={styles.mainPressable}
        onPress={handlePress}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel={rowLabel}
        accessibilityHint="Opens transaction details"
      >
        <View style={[styles.iconMark, { backgroundColor: `${amountColor}18` }]} accessible={false}>
          <Icon size={14} color={amountColor} />
        </View>

        <View style={styles.details}>
          <View style={styles.titleRow}>
            <Text style={[styles.description, { color: colors.textPrimary }]} numberOfLines={1}>
              {transaction.description || transaction.category?.name || 'Transaction'}
            </Text>
            {(transaction.has_receipt || !!transaction.receipt_url) && (
              <View accessible={false}>
                <Paperclip size={11} color={colors.textMuted} />
              </View>
            )}
          </View>
          <View style={styles.metaRow}>
            <Text style={[styles.category, { color: colors.textSecondary }]} numberOfLines={1}>
              {transaction.category?.name || (kind === 'income' ? 'Income' : kind === 'expense' ? 'Expense' : 'Transfer')}
            </Text>
            <Text style={[styles.metaDot, { color: colors.textMuted }]}>·</Text>
            <Text style={[styles.date, { color: colors.textMuted }]}>{formatDate(transaction.transaction_date || '')}</Text>
          </View>
          {Array.isArray(transaction.tags) && transaction.tags.length > 0 ? (
            <View style={styles.tagRow}>
              {transaction.tags.map((t) => (
                <Text
                  key={t}
                  style={[
                    styles.tagPill,
                    {
                      color: colors.textMuted,
                      borderColor: colors.borderSubtle,
                      backgroundColor: colors.surfaceElevated,
                    },
                  ]}
                >
                  #{String(t)}
                </Text>
              ))}
            </View>
          ) : null}
        </View>

        <View style={styles.rightInfo}>
          <Text style={[styles.amount, { color: amountColor }]}>
            {prefix}{formatCurrency(transaction.amount || 0, itemCurrency)}
          </Text>
          {transaction.account?.name && (
            <Text style={[styles.account, { color: colors.textMuted }]} numberOfLines={1}>{transaction.account.name}</Text>
          )}
        </View>
      </TouchableOpacity>

      {showActions && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionBtn, { borderColor: colors.borderSubtle, backgroundColor: colors.surfaceElevated }]}
            onPress={handleEditPress}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={`Edit ${rowLabel}`}
          >
            <Edit2 size={16} color={colors.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, { borderColor: colors.borderSubtle, backgroundColor: colors.surfaceElevated }, deleteMutation.isPending && { opacity: 0.5 }]}
            onPress={handleDeletePress}
            disabled={deleteMutation.isPending}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={`Delete ${rowLabel}`}
            accessibilityHint="Asks for confirmation"
          >
            <Trash2 size={16} color={colors.danger} />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  mainPressable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  iconMark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  details: {
    flex: 1,
    gap: 3,
    paddingRight: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  description: {
    flex: 1,
    ...typography.heading.card,
    fontSize: 14,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  category: {
    fontFamily: typography.sans,
    fontSize: 11,
    fontWeight: '500',
    maxWidth: 140,
  },
  metaDot: {
    fontFamily: typography.sans,
    fontSize: 11,
  },
  date: {
    fontFamily: typography.sans,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 4,
  },
  tagPill: {
    ...typography.monoScale.tag,
    fontSize: 9,
    borderWidth: 1,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 3,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rightInfo: {
    alignItems: 'flex-end',
    gap: 2,
  },
  amount: {
    ...typography.tabular.sm,
    fontSize: 14,
    fontWeight: '700',
  },
  account: {
    ...typography.body.sm,
    fontSize: 10,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionBtn: {
    width: 28,
    height: 28,
    borderRadius: 4,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
