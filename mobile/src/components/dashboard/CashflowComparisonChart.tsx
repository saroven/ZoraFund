import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { formatCurrency } from '../../utils/currency';

interface CashflowComparisonChartProps {
  monthlyIncome: number;
  monthlyExpenses: number;
  periodLabel?: string;
  currency?: string;
}

export function CashflowComparisonChart({
  monthlyIncome = 0,
  monthlyExpenses = 0,
  periodLabel,
  currency = 'BDT',
}: CashflowComparisonChartProps) {
  if (monthlyIncome <= 0 && monthlyExpenses <= 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.monoLabel}>
          CASHFLOW VELOCITY{periodLabel ? ` · ${periodLabel}` : ''}
        </Text>
        <Text style={styles.title}>Inflow vs Outflow</Text>
        <Text style={styles.emptyText}>
          No cashflow recorded{periodLabel ? ` for ${periodLabel}` : ' yet'}.
        </Text>
      </View>
    );
  }

  const total = monthlyIncome + monthlyExpenses;
  const incomePct = total > 0 ? Math.round((monthlyIncome / total) * 100) : 0;
  const expensePct = total > 0 ? Math.round((monthlyExpenses / total) * 100) : 0;

  const net = monthlyIncome - monthlyExpenses;
  const isPositive = net >= 0;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.monoLabel}>
            CASHFLOW VELOCITY{periodLabel ? ` · ${periodLabel}` : ''}
          </Text>
          <Text style={styles.title}>Inflow vs Outflow</Text>
        </View>
        <View style={[styles.badge, isPositive ? styles.badgePositive : styles.badgeNegative]}>
          <Text style={[styles.badgeText, isPositive ? styles.badgeTextPositive : styles.badgeTextNegative]}>
            {isPositive ? '+SURPLUS' : '-DEFICIT'}
          </Text>
        </View>
      </View>

      {/* Net Velocity Callout */}
      <View style={styles.netRow}>
        <Text style={styles.netCalloutLabel}>NET MONTHLY VELOCITY</Text>
        <Text style={[styles.netCalloutAmount, { color: isPositive ? colors.income : colors.expense }]}>
          {isPositive ? '+' : '-'}{formatCurrency(Math.abs(net), currency)}
        </Text>
      </View>

      {/* Dual Velocity Ratio Bar */}
      <View style={styles.ratioBarContainer}>
        <View style={[styles.ratioSegment, { flex: Math.max(1, incomePct), backgroundColor: colors.income }]} />
        <View style={styles.ratioDivider} />
        <View style={[styles.ratioSegment, { flex: Math.max(1, expensePct), backgroundColor: colors.expense }]} />
      </View>

      {/* Metrics Row */}
      <View style={styles.metricsRow}>
        <View style={styles.metricItem}>
          <View style={styles.metricLabelGroup}>
            <View style={[styles.dot, { backgroundColor: colors.income }]} />
            <Text style={styles.metricLabel}>TOTAL INFLOW ({incomePct}%)</Text>
          </View>
          <Text style={[styles.metricValue, { color: colors.income }]}>
            +{formatCurrency(monthlyIncome, currency)}
          </Text>
        </View>

        <View style={styles.metricItemRight}>
          <View style={styles.metricLabelGroup}>
            <View style={[styles.dot, { backgroundColor: colors.expense }]} />
            <Text style={styles.metricLabel}>TOTAL OUTFLOW ({expensePct}%)</Text>
          </View>
          <Text style={[styles.metricValue, { color: colors.expense }]}>
            -{formatCurrency(monthlyExpenses, currency)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 16,
    borderRadius: 4,
    marginTop: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  monoLabel: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textMuted,
    letterSpacing: 0.8,
  },
  title: {
    ...typography.display.md,
    fontSize: 17,
    color: colors.textPrimary,
    marginTop: 2,
    fontWeight: '600',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
  },
  badgePositive: {
    backgroundColor: colors.incomeMuted,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  badgeNegative: {
    backgroundColor: colors.expenseMuted,
    borderColor: 'rgba(244, 63, 94, 0.3)',
  },
  badgeText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
  },
  badgeTextPositive: {
    color: colors.income,
  },
  badgeTextNegative: {
    color: colors.expense,
  },
  netRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  netCalloutLabel: {
    ...typography.monoPrimary.tiny,
    fontSize: 9,
    color: colors.textMuted,
    letterSpacing: 0.8,
  },
  netCalloutAmount: {
    ...typography.tabular.md,
    fontSize: 16,
    fontWeight: '700',
  },
  ratioBarContainer: {
    height: 8,
    flexDirection: 'row',
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: colors.surfaceElevated,
    marginBottom: 14,
  },
  ratioSegment: {
    height: '100%',
  },
  ratioDivider: {
    width: 2,
    height: '100%',
    backgroundColor: colors.background,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingTop: 12,
  },
  metricItem: {
    flex: 1,
    gap: 4,
  },
  metricItemRight: {
    flex: 1,
    gap: 4,
    alignItems: 'flex-end',
  },
  metricLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  metricLabel: {
    ...typography.monoPrimary.tiny,
    fontSize: 9,
    color: colors.textMuted,
    letterSpacing: 0.6,
  },
  metricValue: {
    ...typography.tabular.sm,
    fontSize: 13,
    fontWeight: '600',
  },
  emptyText: {
    ...typography.body.sm,
    color: colors.textMuted,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingTop: 12,
  },
});
