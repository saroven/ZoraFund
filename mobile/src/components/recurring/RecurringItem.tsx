import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ArrowDownLeft, ArrowUpRight, Repeat } from 'lucide-react-native';
import type { Recurring } from '../../api/client';
import { MoneyText } from '../ui/MoneyText';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { useCurrency } from '../../hooks/useCurrency';
import { formatDate } from '../../utils/dates';

interface RecurringItemProps {
  item: Recurring;
  currency?: string;
  isLast?: boolean;
  onHistory?: (item: Recurring) => void;
}

const FREQ_LABELS: Record<string, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  biweekly: 'Bi-weekly',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  yearly: 'Yearly',
};

export function RecurringItem({
  item,
  currency,
  isLast,
  onHistory,
}: RecurringItemProps) {
  const { colors } = useTheme();
  const { resolveCurrency } = useCurrency();
  const itemCurrency = resolveCurrency(currency || item.currency || item.account?.currency);
  const amount = Number(item.amount ?? 0);
  const type = item.type || 'expense';
  const kind = type === 'income' ? 'income' : type === 'transfer' ? 'transfer' : 'expense';

  const tone = kind === 'income' ? 'income' : kind === 'expense' ? 'expense' : 'transfer';
  const Icon = kind === 'income' ? ArrowDownLeft : kind === 'expense' ? ArrowUpRight : Repeat;

  const handleRowPress = () => {
    if (onHistory) {
      onHistory(item);
    }
  };

  const rowLabel = `recurring rule ${item.name ?? ''}`.trim();

  return (
    <TouchableOpacity
      style={[
        styles.row,
        { borderBottomColor: colors.borderSubtle },
        isLast && { borderBottomWidth: 0 },
      ]}
      onPress={handleRowPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={rowLabel}
      accessibilityHint="Opens schedule details and actions"
    >
      <View
        style={[
          styles.iconMark,
          {
            backgroundColor: `${colors[tone]}15`,
          },
        ]}
      >
        <Icon size={14} color={colors[tone]} />
      </View>

      <View style={styles.details}>
        <View style={styles.titleRow}>
          <Text style={[styles.description, { color: colors.textPrimary }]} numberOfLines={1}>
            {item.name}
          </Text>
        </View>
        <View style={styles.metaRow}>
          {/* Frequency and date as plain inline text — no bordered pill container needed */}
          <Text style={[styles.metaText, { color: colors.textMuted }]} numberOfLines={1}>
            {FREQ_LABELS[item.frequency ?? 'monthly'] ?? item.frequency}
            {item.next_due_date != null ? ` · Next: ${formatDate(item.next_due_date)}` : ''}
          </Text>

          {/* Only semantic status tags that require user attention get a pill */}
          {item.status === 'paused' ? (
            <View style={[styles.statusPill, { borderColor: colors.borderSubtle, backgroundColor: colors.surfaceDeep }]}>
              <Text style={[styles.statusPillText, { color: colors.textMuted }]}>Paused</Text>
            </View>
          ) : item.is_overdue ? (
            <View style={[styles.statusPill, { borderColor: 'rgba(244, 63, 94, 0.35)', backgroundColor: `${colors.danger}15` }]}>
              <Text style={[styles.statusPillText, { color: colors.danger }]}>Overdue</Text>
            </View>
          ) : item.days_until_due === 0 ? (
            <View style={[styles.statusPill, { borderColor: `${colors.warning}50`, backgroundColor: `${colors.warning}15` }]}>
              <Text style={[styles.statusPillText, { color: colors.warning }]}>Due today</Text>
            </View>
          ) : item.is_due_soon ? (
            <View style={[styles.statusPill, { borderColor: `${colors.secondary}50`, backgroundColor: `${colors.secondary}15` }]}>
              <Text style={[styles.statusPillText, { color: colors.secondary }]}>Due soon</Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.rightInfo}>
        <MoneyText value={amount} currency={itemCurrency} variant="sm" tone={tone} />
        {item.account?.name ? (
          <Text style={[styles.account, { color: colors.textMuted }]} numberOfLines={1}>
            {item.account.name}
          </Text>
        ) : (
          <Text style={[styles.account, { color: colors.textMuted }]}>
            {item.cycles_completed ?? 0} cycles
          </Text>
        )}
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
  mainPressable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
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
    gap: 4,
    paddingRight: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  description: {
    flex: 1,
    ...typography.body.md,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  metaText: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '500',
    flexShrink: 1,
  },
  statusPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderRadius: 4,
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
  account: {
    ...typography.body.xs,
  },
});