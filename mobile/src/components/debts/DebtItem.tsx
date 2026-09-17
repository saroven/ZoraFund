import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ArrowUpRight } from 'lucide-react-native';
import type { Debt } from '../../api/client';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { useCurrency } from '../../hooks/useCurrency';
import { formatDate } from '../../utils/dates';

interface DebtItemProps {
  item: Debt;
  currency?: string;
  isLast?: boolean;
  onPress?: (item: Debt) => void;
}

export function DebtItem({ item, currency, isLast, onPress }: DebtItemProps) {
  const { format, resolveCurrency } = useCurrency();
  const { colors } = useTheme();
  const debtCurrency = resolveCurrency(currency || item.currency || item.account?.currency);
  const amount = Number(item.minimum_payment ?? 0);
  const days = item.days_until_due;
  const dueSoon = !item.is_overdue && days != null && days > 0 && days <= 7;

  return (
    <TouchableOpacity
      style={[styles.row, { borderBottomColor: colors.borderSubtle }, isLast && { borderBottomWidth: 0 }]}
      onPress={() => onPress?.(item)}
      activeOpacity={0.75}
    >
      <View style={[styles.iconMark, { backgroundColor: `${colors.expense}18`, borderColor: colors.borderSubtle }]}>
        <ArrowUpRight size={14} color={colors.expense} />
      </View>

      <View style={styles.details}>
        <View style={styles.titleRow}>
          <Text style={[styles.description, { color: colors.textPrimary }]} numberOfLines={1}>
            {item.name ?? 'Debt'}
          </Text>
        </View>
        <View style={styles.metaRow}>
          <View style={[styles.typePill, { borderColor: colors.secondary, backgroundColor: 'rgba(56,189,248,0.12)' }]}>
            <Text style={[styles.typePillText, { color: colors.secondary }]}>
              {(item.type ?? 'liability').replace(/_/g, ' ')}
            </Text>
          </View>
          {item.next_payment_date != null && (
            <Text style={[styles.date, { color: colors.textMuted }]}>Due: {formatDate(item.next_payment_date)}</Text>
          )}
          {item.is_overdue ? (
            <View style={[styles.pillOverdue, { borderColor: colors.danger, backgroundColor: 'rgba(244,63,94,0.15)' }]}>
              <Text style={[styles.pillTextOverdue, { color: colors.danger }]}>Overdue</Text>
            </View>
          ) : days === 0 ? (
            <View style={[styles.pillDueToday, { borderColor: colors.warning, backgroundColor: 'rgba(245,158,11,0.15)' }]}>
              <Text style={[styles.pillTextDueToday, { color: colors.warning }]}>Due today</Text>
            </View>
          ) : dueSoon ? (
            <View style={[styles.pillDueSoon, { borderColor: colors.secondary, backgroundColor: 'rgba(56,189,248,0.15)' }]}>
              <Text style={[styles.pillTextDueSoon, { color: colors.secondary }]}>Due soon</Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.rightGroup}>
        <View style={styles.rightInfo}>
          <Text style={[styles.amount, { color: colors.expense }]}>
            -{format(amount, debtCurrency)}
          </Text>
          {item.lender ? (
            <Text style={[styles.lender, { color: colors.textMuted }]} numberOfLines={1}>{item.lender}</Text>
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
    gap: 8,
  },
  iconMark: {
    width: 32,
    height: 32,
    borderRadius: 2,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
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
  },
  typePillText: {
    ...typography.body.sm,
    fontSize: 10,
  },
  pillOverdue: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderWidth: 1,
    borderRadius: 2,
  },
  pillTextOverdue: {
    ...typography.body.sm,
    fontSize: 10,
    fontWeight: '700',
  },
  pillDueToday: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderWidth: 1,
    borderRadius: 2,
  },
  pillTextDueToday: {
    ...typography.body.sm,
    fontSize: 10,
    fontWeight: '700',
  },
  pillDueSoon: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderWidth: 1,
    borderRadius: 2,
  },
  pillTextDueSoon: {
    ...typography.body.sm,
    fontSize: 10,
    fontWeight: '700',
  },
  date: {
    ...typography.body.sm,
    fontSize: 10,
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
    ...typography.tabular.sm,
  },
  lender: {
    ...typography.body.sm,
    fontSize: 10,
  },
});
