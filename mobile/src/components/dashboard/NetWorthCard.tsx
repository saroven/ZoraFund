import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react-native';
import { colors } from '../../theme/colors';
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

/**
 * ZoraFund NetWorthCard — aligned with the web's FinancialHero component.
 * Layout: mono label "CONSOLIDATED NET POSITION", large mono net worth,
 * hard-bordered card, income/expense split below a divider.
 */
export function NetWorthCard({
  netWorth,
  liquidAssets,
  monthlyIncome,
  monthlyExpenses,
  currency = 'BDT',
  userName,
}: NetWorthCardProps) {
  const net = monthlyIncome - monthlyExpenses;
  const netPositive = net >= 0;

  return (
    <View style={styles.card}>
      {/* ── Header Label ──────────────────────────────────────── */}
      <Text style={styles.commandLabel}>CONSOLIDATED NET POSITION</Text>

      {/* ── Hero Net Worth Number ──────────────────────────────── */}
      <Text style={styles.netWorthAmount}>{formatCurrency(netWorth, currency)}</Text>

      {userName && (
        <Text style={styles.subLabel}>
          Audited balance sheet for{' '}
          <Text style={styles.subLabelBold}>{userName}</Text>
        </Text>
      )}

      {/* ── Divider ───────────────────────────────────────────── */}
      <View style={styles.divider} />

      {/* ── Monthly Stats Row ─────────────────────────────────── */}
      <View style={styles.statsRow}>
        {/* Income */}
        <View style={styles.statBlock}>
          <Text style={styles.statLabel}>MONTHLY INFLOW</Text>
          <View style={styles.statValueRow}>
            <ArrowDownLeft size={13} color={colors.income} />
            <Text style={[styles.statValue, { color: colors.income }]}>
              {formatCurrency(monthlyIncome, currency)}
            </Text>
          </View>
        </View>

        {/* Vertical rule */}
        <View style={styles.verticalRule} />

        {/* Expenses */}
        <View style={styles.statBlock}>
          <Text style={styles.statLabel}>MONTHLY OUTFLOW</Text>
          <View style={styles.statValueRow}>
            <ArrowUpRight size={13} color={colors.expense} />
            <Text style={[styles.statValue, { color: colors.expense }]}>
              {formatCurrency(monthlyExpenses, currency)}
            </Text>
          </View>
        </View>

        {/* Vertical rule */}
        <View style={styles.verticalRule} />

        {/* Net */}
        <View style={styles.statBlock}>
          <Text style={styles.statLabel}>NET CASHFLOW</Text>
          <Text style={[styles.statValue, { color: netPositive ? colors.income : colors.expense }]}>
            {netPositive ? '+' : ''}{formatCurrency(net, currency)}
          </Text>
        </View>
      </View>

      {/* ── Liquid assets pill ────────────────────────────────── */}
      <View style={styles.liquidPill}>
        <Text style={styles.liquidLabel}>LIQUID</Text>
        <Text style={styles.liquidValue}>{formatCurrency(liquidAssets, currency)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.borderHard,
    borderRadius: 2,
    padding: 20,
  },
  commandLabel: {
    ...typography.monoPrimary.label,
    color: colors.textMuted,
    marginBottom: 6,
  },
  netWorthAmount: {
    ...typography.monoPrimary.hero,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  subLabel: {
    ...typography.body.sm,
    color: colors.textMuted,
    marginBottom: 2,
  },
  subLabelBold: {
    color: colors.textSecondary,
    fontWeight: '600',
  },
  divider: {
    height: 1.5,
    backgroundColor: colors.borderStrong,
    marginVertical: 16,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  statBlock: {
    flex: 1,
  },
  statLabel: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    marginBottom: 4,
  },
  statValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  statValue: {
    ...typography.monoPrimary.md,
    color: colors.textPrimary,
  },
  verticalRule: {
    width: 1.5,
    backgroundColor: colors.borderStrong,
    alignSelf: 'stretch',
    marginHorizontal: 12,
  },
  liquidPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  liquidLabel: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
  },
  liquidValue: {
    ...typography.monoPrimary.sm,
    color: colors.textSecondary,
  },
});
