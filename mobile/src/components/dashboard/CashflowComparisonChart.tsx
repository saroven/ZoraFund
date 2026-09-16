import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { formatCurrency } from '../../utils/currency';

interface CashflowComparisonChartProps {
  monthlyIncome: number;
  monthlyExpenses: number;
  periodLabel?: string;
  currency?: string;
}

const SIZE = 168;
const STROKE = 24;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function CashflowComparisonChart({
  monthlyIncome = 0,
  monthlyExpenses = 0,
  periodLabel,
  currency = 'BDT',
}: CashflowComparisonChartProps) {
  const { width: windowWidth } = useWindowDimensions();
  const isCompact = windowWidth < 360;

  if (monthlyIncome <= 0 && monthlyExpenses <= 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.monoLabel}>
          CASHFLOW VELOCITY COMPARISON{periodLabel ? ` · ${periodLabel}` : ''}
        </Text>
        <Text style={styles.title}>Inflow vs Outflow</Text>
        <Text style={styles.emptyText}>
          No cashflow recorded{periodLabel ? ` for ${periodLabel}` : ' yet'}.
        </Text>
      </View>
    );
  }

  const total = monthlyIncome + monthlyExpenses;
  const incomeFrac = total > 0 ? monthlyIncome / total : 0;
  const expenseFrac = total > 0 ? monthlyExpenses / total : 0;
  const incomeArc = incomeFrac * CIRCUMFERENCE;
  const expenseArc = expenseFrac * CIRCUMFERENCE;

  const net = monthlyIncome - monthlyExpenses;
  const isPositive = net >= 0;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.monoLabel}>
            CASHFLOW VELOCITY COMPARISON{periodLabel ? ` · ${periodLabel}` : ''}
          </Text>
          <Text style={styles.title}>Inflow vs Outflow</Text>
        </View>
        <View style={[styles.badge, isPositive ? styles.badgePositive : styles.badgeNegative]}>
          <Text style={[styles.badgeText, isPositive ? styles.badgeTextPositive : styles.badgeTextNegative]}>
            {isPositive ? 'SURPLUS' : 'DEFICIT'}
          </Text>
        </View>
      </View>

      <View style={styles.donutRow}>
      <View style={[styles.donutRow, isCompact && styles.donutRowCompact]}>
        <View style={styles.donutWrap}>
          <Svg width={SIZE} height={SIZE}>
            <Circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              stroke={colors.background}
              strokeWidth={STROKE}
              fill="none"
            />
            {incomeArc > 0.5 && (
              <Circle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                stroke={colors.income}
                strokeWidth={STROKE}
                fill="none"
                strokeDasharray={`${incomeArc} ${CIRCUMFERENCE}`}
                strokeLinecap="butt"
                rotation={-90}
                origin={`${SIZE / 2}, ${SIZE / 2}`}
              />
            )}
            {expenseArc > 0.5 && (
              <Circle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                stroke={colors.expense}
                strokeWidth={STROKE}
                fill="none"
                strokeDasharray={`${expenseArc} ${CIRCUMFERENCE}`}
                strokeDashoffset={-incomeArc}
                strokeLinecap="butt"
                rotation={-90}
                origin={`${SIZE / 2}, ${SIZE / 2}`}
              />
            )}
          </Svg>
          <View style={styles.donutCenter}>
            <Text style={[styles.netAmount, { color: isPositive ? colors.income : colors.expense }]}>
            <Text
              style={[styles.netAmount, { color: isPositive ? colors.income : colors.expense }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatCurrency(Math.abs(net), currency)}
            </Text>
            <Text style={styles.netLabel}>NET {isPositive ? 'SURPLUS' : 'DEFICIT'}</Text>
            <Text style={styles.netLabel} numberOfLines={1}>
              NET {isPositive ? 'SURPLUS' : 'DEFICIT'}
            </Text>
          </View>
        </View>

        <View style={styles.legend}>
          <View style={styles.legendItem}>
        <View style={[styles.legend, isCompact && styles.legendCompact]}>
          <View style={[styles.legendItem, isCompact && styles.legendItemCompact]}>
            <View style={styles.legendDotRow}>
              <View style={[styles.dot, { backgroundColor: colors.income }]} />
              <Text style={styles.legendName}>INFLOW</Text>
            </View>
            <Text style={[styles.legendAmount, { color: colors.income }]}>
            <Text style={[styles.legendAmount, { color: colors.income }]} numberOfLines={1}>
              {formatCurrency(monthlyIncome, currency)}
            </Text>
            <Text style={styles.legendPct}>{Math.round(incomeFrac * 100)}% of flow</Text>
          </View>
          <View style={styles.legendItem}>
          <View style={[styles.legendItem, isCompact && styles.legendItemCompact]}>
            <View style={styles.legendDotRow}>
              <View style={[styles.dot, { backgroundColor: colors.expense }]} />
              <Text style={styles.legendName}>OUTFLOW</Text>
            </View>
            <Text style={[styles.legendAmount, { color: colors.expense }]}>
            <Text style={[styles.legendAmount, { color: colors.expense }]} numberOfLines={1}>
              {formatCurrency(monthlyExpenses, currency)}
            </Text>
            <Text style={styles.legendPct}>{Math.round(expenseFrac * 100)}% of flow</Text>
          </View>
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
  donutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 16,
  },
  donutRowCompact: {
    flexDirection: 'column',
    alignItems: 'center',
    gap: 16,
  },
  donutWrap: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutCenter: {
    position: 'absolute',
    alignItems: 'center',
    maxWidth: SIZE - STROKE * 2 - 8,
  },
  netAmount: {
    ...typography.monoPrimary.sm,
    fontSize: 13,
    textAlign: 'center',
  },
  netLabel: {
    ...typography.monoPrimary.tiny,
    fontSize: 8,
    color: colors.textMuted,
    marginTop: 2,
    letterSpacing: 1,
    textAlign: 'center',
  },
  legend: {
    flex: 1,
    gap: 12,
  },
  legendCompact: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  legendItem: {
    gap: 2,
  },
  legendItemCompact: {
    alignItems: 'center',
  },
  legendDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 1,
  },
  legendName: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textMuted,
  },
  legendAmount: {
    ...typography.monoPrimary.sm,
    fontSize: 12,
  },
  legendPct: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
  },
  emptyText: {
    ...typography.body.sm,
    color: colors.textMuted,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
  },
});
