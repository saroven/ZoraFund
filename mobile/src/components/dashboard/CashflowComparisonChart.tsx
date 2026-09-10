import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Rect, Line } from 'react-native-svg';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { formatCurrency } from '../../utils/currency';

interface CashflowComparisonChartProps {
  monthlyIncome: number;
  monthlyExpenses: number;
  currency?: string;
}

export function CashflowComparisonChart({
  monthlyIncome = 0,
  monthlyExpenses = 0,
  currency = 'BDT',
}: CashflowComparisonChartProps) {
  if (monthlyIncome <= 0 && monthlyExpenses <= 0) {
    return null;
  }

  const maxVal = Math.max(monthlyIncome, monthlyExpenses) * 1.15 || 1;
  const incomeHeightPct = Math.round((monthlyIncome / maxVal) * 100);
  const expenseHeightPct = Math.round((monthlyExpenses / maxVal) * 100);

  const net = monthlyIncome - monthlyExpenses;
  const isPositive = net >= 0;

  return (
    <View style={styles.container}>
      {/* ── Header ───────────────────────────────────────────── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.monoLabel}>CASHFLOW VELOCITY COMPARISON</Text>

          <Text style={styles.title}>Inflow vs Outflow</Text>
        </View>
        <View style={[styles.badge, isPositive ? styles.badgePositive : styles.badgeNegative]}>
          <Text style={[styles.badgeText, isPositive ? styles.badgeTextPositive : styles.badgeTextNegative]}>
            {isPositive ? 'SURPLUS' : 'DEFICIT'}
          </Text>
        </View>
      </View>

      {/* ── Dual Bar Chart Canvas ────────────────────────────── */}
      <View style={styles.barsContainer}>
        {/* Income Bar */}
        <View style={styles.barColumn}>
          <Text style={[styles.barAmount, { color: colors.income }]}>
            {formatCurrency(monthlyIncome, currency)}
          </Text>
          <View style={styles.track}>
            <View style={[styles.barFill, { height: `${incomeHeightPct}%`, backgroundColor: colors.income }]} />
          </View>
          <Text style={styles.barLabel}>INFLOW</Text>
        </View>

        {/* Expenses Bar */}
        <View style={styles.barColumn}>
          <Text style={[styles.barAmount, { color: colors.expense }]}>
            {formatCurrency(monthlyExpenses, currency)}
          </Text>
          <View style={styles.track}>
            <View style={[styles.barFill, { height: `${expenseHeightPct}%`, backgroundColor: colors.expense }]} />
          </View>
          <Text style={styles.barLabel}>OUTFLOW</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 16,
    borderRadius: 2,
    marginTop: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  monoLabel: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textMuted,
  },
  title: {
    ...typography.display.md,
    fontSize: 18,
    color: colors.textPrimary,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 2,
    borderWidth: 1,
  },
  badgePositive: {
    backgroundColor: `${colors.income}15`,
    borderColor: `${colors.income}50`,
  },
  badgeNegative: {
    backgroundColor: `${colors.expense}15`,
    borderColor: `${colors.expense}50`,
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
  barsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 140,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  barColumn: {
    alignItems: 'center',
    flex: 1,
  },
  barAmount: {
    ...typography.monoPrimary.sm,
    fontSize: 11,
    marginBottom: 6,
  },
  track: {
    width: 36,
    height: 90,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 2,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 1,
  },
  barLabel: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 8,
  },
});
