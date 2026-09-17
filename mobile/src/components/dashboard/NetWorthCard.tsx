import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ArrowDownLeft, ArrowUpRight, Minus } from 'lucide-react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { formatCurrency } from '../../utils/currency';

interface NetWorthCardProps {
  netWorth: number;
  liquidAssets: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  currency?: string;
  userName?: string;
}

export function NetWorthCard({
  netWorth,
  liquidAssets,
  monthlyIncome,
  monthlyExpenses,
  currency = 'BDT',
  userName,
}: NetWorthCardProps) {
  const { colors } = useTheme();
  const net = monthlyIncome - monthlyExpenses;
  const netPositive = net >= 0;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
      ]}
    >
      {/* ── Header ──────────────────────────────────────── */}
      <View style={styles.cardHeader}>
        <Text style={[styles.cardLabel, { color: colors.textMuted }]}>Consolidated Position</Text>
        {userName ? (
          <Text style={[styles.userName, { color: colors.textMuted }]}>
            <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>{userName}</Text>
          </Text>
        ) : null}
      </View>

      {/* ── Hero Net Worth ───────────────────────────────── */}
      <Text style={[styles.netWorthAmount, { color: colors.textPrimary }]}>
        {formatCurrency(netWorth, currency)}
      </Text>

      {/* ── Divider ──────────────────────────────────────── */}
      <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

      {/* ── Monthly Stats Row ──────────────────────────── */}
      <View style={styles.statsRow}>
        {/* Income */}
        <View style={styles.statBlock}>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Monthly inflow</Text>
          <View style={styles.statValueRow}>
            <ArrowDownLeft size={12} color={colors.income} />
            <Text style={[styles.statValue, { color: colors.income }]}>
              {formatCurrency(monthlyIncome, currency)}
            </Text>
          </View>
        </View>

        <View style={[styles.verticalRule, { backgroundColor: colors.borderSubtle }]} />

        {/* Expenses */}
        <View style={styles.statBlock}>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Monthly outflow</Text>
          <View style={styles.statValueRow}>
            <ArrowUpRight size={12} color={colors.expense} />
            <Text style={[styles.statValue, { color: colors.expense }]}>
              {formatCurrency(monthlyExpenses, currency)}
            </Text>
          </View>
        </View>

        <View style={[styles.verticalRule, { backgroundColor: colors.borderSubtle }]} />

        {/* Net */}
        <View style={styles.statBlock}>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Net cash flow</Text>
          <View style={styles.statValueRow}>
            {net === 0 ? (
              <Minus size={12} color={colors.textMuted} />
            ) : netPositive ? (
              <ArrowDownLeft size={12} color={colors.income} />
            ) : (
              <ArrowUpRight size={12} color={colors.expense} />
            )}
            <Text
              style={[
                styles.statValue,
                { color: netPositive ? colors.income : colors.expense },
              ]}
            >
              {net === 0 ? '—' : (netPositive ? '+' : '') + formatCurrency(net, currency)}
            </Text>
          </View>
        </View>
      </View>

      {/* ── Liquid Assets footer ─────────────────────────── */}
      <View style={[styles.liquidRow, { borderTopColor: colors.borderSubtle }]}>
        <Text style={[styles.liquidLabel, { color: colors.textMuted }]}>Liquid assets</Text>
        <Text style={[styles.liquidValue, { color: colors.textSecondary }]}>
          {formatCurrency(liquidAssets, currency)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 18,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  cardLabel: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '500',
  },
  userName: {
    ...typography.body.sm,
    fontSize: 12,
  },
  netWorthAmount: {
    ...typography.display.lg,
    fontWeight: '700',
    marginBottom: 16,
  },
  divider: {
    height: 1,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  statBlock: {
    flex: 1,
    gap: 4,
  },
  statLabel: {
    ...typography.body.sm,
    fontSize: 10,
    fontWeight: '500',
  },
  statValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  statValue: {
    ...typography.tabular.sm,
    fontSize: 12,
    fontWeight: '600',
  },
  verticalRule: {
    width: 1,
    alignSelf: 'stretch',
    marginHorizontal: 10,
  },
  liquidRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
  },
  liquidLabel: {
    ...typography.body.sm,
    fontSize: 11,
    fontWeight: '500',
  },
  liquidValue: {
    ...typography.tabular.sm,
    fontSize: 13,
    fontWeight: '600',
  },
});
