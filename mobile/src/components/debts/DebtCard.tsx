import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Scale, Trash2, Edit2, AlertTriangle } from 'lucide-react-native';
import { Card } from '../ui/Card';
import { MoneyText } from '../ui/MoneyText';
import { Progress } from '../ui/Progress';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import type { Debt } from '../../api/client';
import { useCurrency } from '../../hooks/useCurrency';

interface DebtCardProps {
  debt: Debt;
  onPress?: (debt: Debt) => void;
  onEdit?: (debt: Debt) => void;
  onDelete?: (debt: Debt) => void;
  currency?: string;
}

export function DebtCard({ debt, onPress, onEdit, onDelete, currency }: DebtCardProps) {
  const { colors } = useTheme();
  const { resolveCurrency } = useCurrency();
  const debtCurrency = resolveCurrency(currency || debt.currency || debt.account?.currency);
  const balance = Number(debt.current_balance ?? 0);
  const original = Number(debt.total_amount ?? debt.original_balance ?? balance);

  const paid = original - balance;
  const progress = original > 0 ? Math.min(paid / original, 1) : 0;
  const pct = Math.round(progress * 100);
  const pctStr = `${pct}%`;
  const interestRate = Number(debt.interest_rate ?? 0);
  const isHighInterest = interestRate >= 15;

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => onPress?.(debt)}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={`Debt ${debt.name ?? ''}, Balance ${balance}`}
    >
      <Card
        style={[
          styles.card,
          { borderColor: isHighInterest ? colors.warning : colors.borderSubtle },
          isHighInterest && { backgroundColor: `${colors.warning}08` },
        ]}
      >
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Scale size={16} color={isHighInterest ? colors.warning : colors.secondary} />
            <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
              {debt.name}
            </Text>
            {isHighInterest && <AlertTriangle size={14} color={colors.warning} />}
          </View>
          <View style={styles.actions}>
            {onEdit != null && (
              <TouchableOpacity
                style={[styles.actionBtn, { borderColor: colors.borderSubtle, backgroundColor: colors.surface }]}
                onPress={() => onEdit!(debt)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${debt.name ?? 'debt'}`}
              >
                <Edit2 size={15} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
            {onDelete != null && (
              <TouchableOpacity
                style={[styles.actionBtn, { borderColor: colors.borderSubtle, backgroundColor: colors.surface }]}
                onPress={() => onDelete!(debt)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${debt.name ?? 'debt'}`}
                accessibilityHint="Asks for confirmation"
              >
                <Trash2 size={15} color={colors.danger} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Balance</Text>
            <MoneyText value={balance} currency={debtCurrency} variant="sm" tone="expense" />
          </View>
          <View style={styles.stat}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>APR</Text>
            <Text style={[styles.statValue, { color: isHighInterest ? colors.warning : colors.textPrimary }]}>
              {interestRate.toFixed(1)}%
            </Text>
          </View>
          {debt.minimum_payment != null && (
            <View style={styles.stat}>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Min. Pay</Text>
              <MoneyText
                value={Number(debt.minimum_payment)}
                currency={debtCurrency}
                variant="sm"
                tone="neutral"
              />
            </View>
          )}
          <View style={styles.stat}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Paid Off</Text>
            <Text style={[styles.statValue, { color: colors.income }]}>{pctStr}</Text>
          </View>
        </View>

        <Progress
          value={paid}
          max={original}
          tone="income"
          height={5}
          style={styles.progressBar}
        />

        <View style={styles.footerRow}>
          <Text style={[styles.paidLabel, { color: colors.textMuted }]}>
            <MoneyText value={paid} currency={debtCurrency} variant="sm" tone="muted" /> paid of{' '}
            <MoneyText value={original} currency={debtCurrency} variant="sm" tone="muted" />
          </Text>
        </View>
      </Card>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 14,
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  name: {
    ...typography.heading.sm,
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionBtn: {
    width: 30,
    height: 30,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  stat: {
    alignItems: 'center',
  },
  statLabel: {
    ...typography.body.xs,
    fontSize: 11,
    marginBottom: 2,
  },
  statValue: {
    ...typography.tabular.sm,
    fontWeight: '600',
  },
  progressBar: {
    marginBottom: 8,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  paidLabel: {
    ...typography.body.xs,
  },
});