import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ArrowDownLeft, ArrowUpRight, Wallet } from 'lucide-react-native';
import { Card } from '../ui/Card';
import { colors } from '../../theme/colors';
import { formatCurrency } from '../../utils/currency';

interface NetWorthCardProps {
  netWorth: number;
  liquidAssets: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  currency?: string;
}

export function NetWorthCard({
  netWorth,
  liquidAssets,
  monthlyIncome,
  monthlyExpenses,
  currency = 'BDT',
}: NetWorthCardProps) {
  return (
    <Card elevated style={styles.container}>
      <View style={styles.topRow}>
        <View>
          <Text style={styles.subtitle}>TOTAL NET WORTH</Text>
          <Text style={styles.amount}>{formatCurrency(netWorth, currency)}</Text>
        </View>
        <View style={styles.liquidBadge}>
          <Wallet size={14} color={colors.secondary} />
          <Text style={styles.liquidText}>
            Liquid: {formatCurrency(liquidAssets, currency)}
          </Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.cashFlowRow}>
        <View style={styles.flowItem}>
          <View style={[styles.iconPill, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
            <ArrowDownLeft size={16} color={colors.income} />
          </View>
          <View>
            <Text style={styles.flowLabel}>Income this month</Text>
            <Text style={[styles.flowValue, { color: colors.income }]}>
              +{formatCurrency(monthlyIncome, currency)}
            </Text>
          </View>
        </View>

        <View style={styles.flowItem}>
          <View style={[styles.iconPill, { backgroundColor: 'rgba(244, 63, 94, 0.15)' }]}>
            <ArrowUpRight size={16} color={colors.expense} />
          </View>
          <View>
            <Text style={styles.flowLabel}>Spent this month</Text>
            <Text style={[styles.flowValue, { color: colors.expense }]}>
              -{formatCurrency(monthlyExpenses, currency)}
            </Text>
          </View>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#1E293B',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  amount: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  liquidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 20,
  },
  liquidText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.secondary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: 16,
  },
  cashFlowRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  flowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconPill: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  flowLabel: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '500',
  },
  flowValue: {
    fontSize: 14,
    fontWeight: '700',
  },
});
