import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ArrowDownLeft, ArrowUpRight, Repeat, Edit2, Trash2 } from 'lucide-react-native';
import type { Recurring } from '../../api/client';
import { colors } from '../../theme/colors';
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
  daily: 'daily',
  weekly: 'weekly',
  biweekly: 'biweekly',
  monthly: 'monthly',
  quarterly: 'quarterly',
  yearly: 'yearly',
};

export function RecurringItem({ item, currency, isLast, onEdit, onDelete, onHistory, onSettle }: RecurringItemProps) {
  const { formatWith, resolveCurrency } = useCurrency();
  const itemCurrency = resolveCurrency(currency || item.currency || item.account?.currency);
  const amount = Number(item.amount ?? 0);
  const type = item.type || 'expense';
  const kind = type === 'income' ? 'income' : type === 'transfer' ? 'transfer' : 'expense';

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
    <View style={[styles.row, isLast && { borderBottomWidth: 0 }]}>
      <TouchableOpacity
        style={styles.mainPressable}
        onPress={handleRowPress}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel={rowLabel}
        accessibilityHint="Opens settlement history"
      >
        <View style={[styles.iconMark, { backgroundColor: `${amountColor}18` }]}>
          <Icon size={14} color={amountColor} />
        </View>

        <View style={styles.details}>
          <View style={styles.titleRow}>
            <Text style={styles.description} numberOfLines={1}>
              {item.name}
            </Text>
          </View>
          <View style={styles.metaRow}>
            <View style={[styles.typePill, pillStyle]}>
              <Text style={[styles.typePillText, pillTextStyle]}>
                {FREQ_LABELS[item.frequency ?? 'monthly'] ?? item.frequency}
              </Text>
            </View>
            {item.next_due_date != null && (
              <Text style={styles.date}>Next: {formatDate(item.next_due_date)}</Text>
            )}
            {item.status === 'paused' ? (
              <View style={styles.pillPaused}>
                <Text style={styles.pillTextPaused}>PAUSED</Text>
              </View>
            ) : item.is_overdue ? (
              <View style={styles.pillOverdue}>
                <Text style={styles.pillTextOverdue}>OVERDUE</Text>
              </View>
            ) : item.days_until_due === 0 ? (
              <View style={styles.pillDueToday}>
                <Text style={styles.pillTextDueToday}>DUE TODAY</Text>
              </View>
            ) : item.is_due_soon ? (
              <View style={styles.pillDueSoon}>
                <Text style={styles.pillTextDueSoon}>DUE SOON</Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.rightInfo}>
          <Text style={[styles.amount, { color: amountColor }]}>
            {prefix}{formatWith(amount, itemCurrency)}
          </Text>
          {item.account?.name ? (
            <Text style={styles.account} numberOfLines={1}>{item.account.name}</Text>
          ) : (
            <Text style={styles.account}>{item.cycles_completed ?? 0} cycles</Text>
          )}
        </View>
      </TouchableOpacity>

      <View style={styles.actions}>
        {onEdit != null && (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={handleEditPress}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={`Edit ${rowLabel}`}
          >
            <Edit2 size={16} color={colors.textMuted} />
          </TouchableOpacity>
        )}
        {onDelete != null && (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={handleDeletePress}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={`Delete ${rowLabel}`}
            accessibilityHint="Asks for confirmation"
          >
            <Trash2 size={16} color={colors.danger} />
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
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderStrong,
    gap: 8,
  },
  mainPressable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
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
  },
  typePillText: {
    ...typography.monoPrimary.tiny,
    textTransform: 'uppercase',
  },
  pillIncome:      { borderColor: colors.income,    backgroundColor: 'rgba(16,185,129,0.12)' },
  pillExpense:     { borderColor: colors.expense,   backgroundColor: 'rgba(244,63,94,0.12)' },
  pillTransfer:    { borderColor: colors.secondary, backgroundColor: 'rgba(56,189,248,0.12)' },
  pillTextIncome:  { color: colors.income },
  pillTextExpense: { color: colors.expense },
  pillTextTransfer:{ color: colors.secondary },

  pillPaused: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderWidth: 1,
    borderRadius: 2,
    borderColor: colors.warning,
    backgroundColor: 'rgba(245,158,11,0.15)',
  },
  pillTextPaused: {
    ...typography.monoPrimary.tiny,
    color: colors.warning,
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
  account: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtn: {
    width: 28,
    height: 28,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});