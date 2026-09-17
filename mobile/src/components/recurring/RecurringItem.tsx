import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ArrowDownLeft, ArrowUpRight, Repeat, Edit2, Trash2 } from 'lucide-react-native';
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
  onEdit?: (item: Recurring) => void;
  onDelete?: (item: Recurring) => void;
  onHistory?: (item: Recurring) => void;
  onSettle?: (item: Recurring) => void;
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
  onEdit,
  onDelete,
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

  const handleEditPress = () => {
    if (onEdit) onEdit(item);
  };

  const handleDeletePress = () => {
    if (onDelete) onDelete(item);
  };

  const rowLabel = `recurring rule ${item.name ?? ''}`.trim();

  return (
    <View
      style={[
        styles.row,
        { borderBottomColor: colors.borderSubtle },
        isLast && { borderBottomWidth: 0 },
      ]}
    >
      <TouchableOpacity
        style={styles.mainPressable}
        onPress={handleRowPress}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel={rowLabel}
        accessibilityHint="Opens settlement history"
      >
        <View
          style={[
            styles.iconMark,
            {
              backgroundColor: `${colors[tone]}15`,
              borderColor: `${colors[tone]}30`,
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
            <View
              style={[
                styles.typePill,
                {
                  borderColor: colors.borderSubtle,
                  backgroundColor: colors.surfaceElevated,
                },
              ]}
            >
              <Text style={[styles.typePillText, { color: colors.textSecondary }]}>
                {FREQ_LABELS[item.frequency ?? 'monthly'] ?? item.frequency}
              </Text>
            </View>

            {item.next_due_date != null && (
              <Text style={[styles.date, { color: colors.textMuted }]}>
                Next: {formatDate(item.next_due_date)}
              </Text>
            )}

            {item.status === 'paused' ? (
              <View style={[styles.statusPill, { borderColor: colors.borderSubtle, backgroundColor: colors.surfaceDeep }]}>
                <Text style={[styles.statusPillText, { color: colors.textMuted }]}>Paused</Text>
              </View>
            ) : item.is_overdue ? (
              <View style={[styles.statusPill, { borderColor: colors.danger, backgroundColor: `${colors.danger}15` }]}>
                <Text style={[styles.statusPillText, { color: colors.danger }]}>Overdue</Text>
              </View>
            ) : item.days_until_due === 0 ? (
              <View style={[styles.statusPill, { borderColor: colors.warning, backgroundColor: `${colors.warning}15` }]}>
                <Text style={[styles.statusPillText, { color: colors.warning }]}>Due today</Text>
              </View>
            ) : item.is_due_soon ? (
              <View style={[styles.statusPill, { borderColor: colors.secondary, backgroundColor: `${colors.secondary}15` }]}>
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

      <View style={styles.actions}>
        {onEdit != null && (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={handleEditPress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel={`Edit ${rowLabel}`}
          >
            <Edit2 size={13} color={colors.textMuted} />
          </TouchableOpacity>
        )}
        {onDelete != null && (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={handleDeletePress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel={`Delete ${rowLabel}`}
            accessibilityHint="Asks for confirmation"
          >
            <Trash2 size={13} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 8,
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
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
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
  typePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderRadius: 4,
  },
  typePillText: {
    ...typography.body.xs,
    fontSize: 10.5,
    fontWeight: '500',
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
  date: {
    ...typography.body.xs,
  },
  rightInfo: {
    alignItems: 'flex-end',
    gap: 2,
  },
  account: {
    ...typography.body.xs,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});