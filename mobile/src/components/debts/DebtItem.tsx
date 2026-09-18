import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ArrowUpRight } from 'lucide-react-native';
import type { Debt } from '../../api/client';
import { MoneyText } from '../ui/MoneyText';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { formatDate } from '../../utils/dates';

interface DebtItemProps {
  item: Debt;
  currency?: string;
  isLast?: boolean;
  onPress?: (item: Debt) => void;
}

export function DebtItem({ item, currency, isLast, onPress }: DebtItemProps) {
  const { colors } = useTheme();
  const amount = Number(item.minimum_payment ?? 0);
  const days = item.days_until_due;
  const dueSoon = !item.is_overdue && days != null && days > 0 && days <= 7;

  return (
    <TouchableOpacity
      style={[
        styles.row,
        { borderBottomColor: colors.borderSubtle },
        isLast && { borderBottomWidth: 0 },
      ]}
      onPress={() => onPress?.(item)}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`Debt ${item.name ?? ''}`}
      accessibilityHint="Opens debt details"
    >
      {/* Icon — squircle, no border, matches TransactionRow anatomy */}
      <View style={[styles.iconMark, { backgroundColor: colors.expenseMuted }]}>
        <ArrowUpRight size={14} color={colors.expense} />
      </View>

      <View style={styles.details}>
        <Text style={[styles.description, { color: colors.textPrimary }]} numberOfLines={1}>
          {item.name ?? 'Debt'}
        </Text>

        {/* Single clean meta line: type · due date — same pattern as RecurringItem */}
        <View style={styles.metaRow}>
          <Text style={[styles.metaText, { color: colors.textMuted }]} numberOfLines={1}>
            {(item.type ?? 'liability').replace(/_/g, ' ')}
            {item.next_payment_date != null ? ` · Due: ${formatDate(item.next_payment_date)}` : ''}
          </Text>

          {/* Single consolidated statusPill — only semantic status gets a pill */}
          {item.is_overdue ? (
            <View style={[styles.statusPill, { borderColor: 'rgba(244, 63, 94, 0.35)', backgroundColor: `${colors.danger}15` }]}>
              <Text style={[styles.statusPillText, { color: colors.danger }]}>Overdue</Text>
            </View>
          ) : days === 0 ? (
            <View style={[styles.statusPill, { borderColor: `${colors.warning}50`, backgroundColor: `${colors.warning}15` }]}>
              <Text style={[styles.statusPillText, { color: colors.warning }]}>Due today</Text>
            </View>
          ) : dueSoon ? (
            <View style={[styles.statusPill, { borderColor: `${colors.secondary}50`, backgroundColor: `${colors.secondary}15` }]}>
              <Text style={[styles.statusPillText, { color: colors.secondary }]}>Due soon</Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Trailing — MoneyText instead of raw format() */}
      <View style={styles.rightInfo}>
        <MoneyText value={amount} currency={currency} variant="sm" tone="expense" showSign />
        {item.lender ? (
          <Text style={[styles.lender, { color: colors.textMuted }]} numberOfLines={1}>
            {item.lender}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,   // unified: matches TransactionRow
    borderBottomWidth: 1,
    minHeight: 52,         // unified: matches TransactionRow
    gap: 12,               // unified: matches TransactionRow
  },
  iconMark: {
    width: 32,
    height: 32,
    borderRadius: 8,       // unified squircle — no borderWidth
    justifyContent: 'center',
    alignItems: 'center',
  },
  details: {
    flex: 1,
    gap: 3,
    minWidth: 0,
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
    gap: 6,
  },
  metaText: {
    ...typography.body.sm,
    fontSize: 12,          // unified: matches TransactionRow metaText
    flexShrink: 1,
  },
  // Single consolidated pill style — no more pillOverdue / pillDueToday / pillDueSoon
  statusPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderRadius: 4,       // unified: matches RecurringItem
  },
  statusPillText: {
    ...typography.body.xs,
    fontSize: 10.5,
    fontWeight: '600',
  },
  rightInfo: {
    alignItems: 'flex-end',
    gap: 2,
  },
  lender: {
    ...typography.body.xs,
    fontSize: 11,
  },
});
