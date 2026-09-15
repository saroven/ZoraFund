import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ArrowUpRight } from 'lucide-react-native';
import type { Debt } from '../../api/client';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { formatCurrency } from '../../utils/currency';
import { formatDate } from '../../utils/dates';

interface DebtItemProps {
  item: Debt & {
    is_overdue?: boolean;
    days_until_due?: number | null;
    next_payment_date?: string | null;
    lender?: string | null;
  };
  isLast?: boolean;
  onPress?: (item: Debt) => void;
}

/**
 * Ledger-style debt row — mirrors RecurringItem / TransactionItem geometry:
 * 32px icon mark, title + pill meta row, right-aligned amount + lender.
 */
export function DebtItem({ item, isLast, onPress }: DebtItemProps) {
  const amount = Number(item.minimum_payment ?? 0);
  const days = item.days_until_due;
  const dueSoon = !item.is_overdue && days != null && days > 0 && days <= 7;

  return (
    <TouchableOpacity
      style={[styles.row, isLast && { borderBottomWidth: 0 }]}
      onPress={() => onPress?.(item)}
      activeOpacity={0.75}
    >
      {/* Icon mark — identical to RecurringItem */}
      <View style={[styles.iconMark, { backgroundColor: `${colors.expense}18` }]}>
        <ArrowUpRight size={14} color={colors.expense} />
      </View>

      {/* Name + meta details */}
      <View style={styles.details}>
        <View style={styles.titleRow}>
          <Text style={styles.description} numberOfLines={1}>
            {item.name ?? 'Debt'}
          </Text>
        </View>
        <View style={styles.metaRow}>
          <View style={styles.typePill}>
            <Text style={styles.typePillText}>
              {(item.type ?? 'liability').replace(/_/g, ' ')}
            </Text>
          </View>
          {item.next_payment_date != null && (
            <Text style={styles.date}>Due: {formatDate(item.next_payment_date)}</Text>
          )}
          {item.is_overdue ? (
            <View style={styles.pillOverdue}>
              <Text style={styles.pillTextOverdue}>OVERDUE</Text>
            </View>
          ) : days === 0 ? (
            <View style={styles.pillDueToday}>
              <Text style={styles.pillTextDueToday}>DUE TODAY</Text>
            </View>
          ) : dueSoon ? (
            <View style={styles.pillDueSoon}>
              <Text style={styles.pillTextDueSoon}>DUE SOON</Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Right group: min-due amount + lender */}
      <View style={styles.rightGroup}>
        <View style={styles.rightInfo}>
          <Text style={[styles.amount, { color: colors.expense }]}>
            -{formatCurrency(amount)}
          </Text>
          {item.lender ? (
            <Text style={styles.lender} numberOfLines={1}>{item.lender}</Text>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderStrong,
    gap: 8,
  },
  iconMark: {
    width: 32,
    height: 32,
    borderRadius: 2,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderStrong,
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
    color: colors.textPrimary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  typePill: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderWidth: 1,
    borderRadius: 2,
    borderColor: colors.secondary,
    backgroundColor: 'rgba(56,189,248,0.12)',
  },
  typePillText: {
    ...typography.monoPrimary.tiny,
    textTransform: 'uppercase',
    color: colors.secondary,
  },
  pillOverdue: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderWidth: 1,
    borderRadius: 2,
    borderColor: colors.danger,
    backgroundColor: 'rgba(244,63,94,0.15)',
  },
  pillTextOverdue: {
    ...typography.monoPrimary.tiny,
    color: colors.danger,
    fontWeight: '700',
  },
  pillDueToday: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderWidth: 1,
    borderRadius: 2,
    borderColor: colors.warning,
    backgroundColor: 'rgba(245,158,11,0.15)',
  },
  pillTextDueToday: {
    ...typography.monoPrimary.tiny,
    color: colors.warning,
    fontWeight: '700',
  },
  pillDueSoon: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderWidth: 1,
    borderRadius: 2,
    borderColor: colors.secondary,
    backgroundColor: 'rgba(56,189,248,0.15)',
  },
  pillTextDueSoon: {
    ...typography.monoPrimary.tiny,
    color: colors.secondary,
    fontWeight: '700',
  },
  date: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rightInfo: {
    alignItems: 'flex-end',
    gap: 2,
  },
  amount: {
    ...typography.monoPrimary.sm,
  },
  lender: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
  },
});
