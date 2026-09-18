import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { MoneyText } from '../ui/MoneyText';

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
  const { colors } = useTheme();

  if (monthlyIncome <= 0 && monthlyExpenses <= 0) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.chartTitle, { color: colors.textSecondary }]}>
          Cash Flow{periodLabel ? ` · ${periodLabel}` : ''}
        </Text>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Inflow vs Outflow</Text>
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
          No cash flow recorded{periodLabel ? ` for ${periodLabel}` : ' yet'}.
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
    <View
      style={[
        styles.container,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.chartTitle, { color: colors.textSecondary }]}>
            Cash Flow{periodLabel ? ` · ${periodLabel}` : ''}
          </Text>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Inflow vs Outflow</Text>
        </View>
        <View
          style={[
            styles.badge,
            {
              backgroundColor: isPositive ? colors.incomeMuted : colors.expenseMuted,
              borderColor: isPositive ? colors.income : colors.expense,
            },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: isPositive ? colors.income : colors.expense },
            ]}
          >
            {isPositive ? 'Surplus' : 'Deficit'}
          </Text>
        </View>
      </View>

      {/* Net Velocity Callout */}
      <View style={styles.netRow}>
        <Text style={[styles.netCalloutLabel, { color: colors.textSecondary }]}>
          Net Margin
        </Text>
        <MoneyText
          value={net}
          currency={currency}
          tone="auto"
          showSign={true}
          variant="lg"
        />
      </View>

      {/* Dual Velocity Ratio Bar */}
      <View style={[styles.ratioBarContainer, { backgroundColor: colors.surfaceElevated }]}>
        <View
          style={[
            styles.ratioSegment,
            { flex: Math.max(1, incomePct), backgroundColor: colors.income },
          ]}
        />
        <View style={[styles.ratioDivider, { backgroundColor: colors.surface }]} />
        <View
          style={[
            styles.ratioSegment,
            { flex: Math.max(1, expensePct), backgroundColor: colors.expense },
          ]}
        />
      </View>

      {/* Metrics Row */}
      <View style={styles.metricsRow}>
        <View style={styles.metricItem}>
          <View style={styles.metricLabelGroup}>
            <View style={[styles.dot, { backgroundColor: colors.income }]} />
            <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
              Inflow ({incomePct}%)
            </Text>
          </View>
          <MoneyText
            value={monthlyIncome}
            currency={currency}
            tone="income"
            showSign={true}
            variant="sm"
          />
        </View>

        <View style={styles.metricItemRight}>
          <View style={styles.metricLabelGroup}>
            <View style={[styles.dot, { backgroundColor: colors.expense }]} />
            <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
              Outflow ({expensePct}%)
            </Text>
          </View>
          <MoneyText
            value={monthlyExpenses}
            currency={currency}
            tone="expense"
            showSign={true}
            variant="sm"
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    padding: 16,
    borderRadius: 6,
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  chartTitle: {
    ...typography.body.md,
    fontSize: 13,
    fontWeight: '500',
  },
  title: {
    ...typography.display.md,
    fontSize: 18,
    marginTop: 2,
    fontWeight: '600',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
  },
  badgeText: {
    ...typography.tabular.sm,
    fontSize: 11,
    fontWeight: '600',
  },
  netRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  netCalloutLabel: {
    ...typography.body.md,
    fontSize: 13,
    fontWeight: '500',
  },
  ratioBarContainer: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 16,
  },
  ratioSegment: {
    height: '100%',
  },
  ratioDivider: {
    width: 2,
    height: '100%',
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricItem: {
    alignItems: 'flex-start',
    gap: 3,
  },
  metricItemRight: {
    alignItems: 'flex-end',
    gap: 3,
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
    ...typography.body.sm,
    fontSize: 11,
  },
  emptyText: {
    ...typography.body.md,
    fontSize: 13,
    marginTop: 8,
  },
});
