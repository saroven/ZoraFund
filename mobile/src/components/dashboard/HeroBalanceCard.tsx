import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Eye, EyeOff, Plus, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { formatCurrency } from '../../utils/currency';

interface HeroBalanceCardProps {
  netWorth: number;
  liquidAssets: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  currency?: string;
  userName?: string;
  healthScore?: {
    score?: number;
    grade?: string;
  };
}

export function HeroBalanceCard({
  netWorth = 0,
  liquidAssets = 0,
  monthlyIncome = 0,
  monthlyExpenses = 0,
  currency = 'BDT',
  userName,
  healthScore,
}: HeroBalanceCardProps) {
  const router = useRouter();
  const [hideBalance, setHideBalance] = useState(false);

  const netCashflow = monthlyIncome - monthlyExpenses;
  const isPositiveCashflow = netCashflow >= 0;

  return (
    <View style={styles.cardContainer}>
      {/* Glow background accent line */}
      <View style={styles.topAccentBar} />

      {/* Header Row */}
      <View style={styles.cardHeader}>
        <View style={styles.titleRow}>
          <Text style={styles.monoTag}>NET POSITION</Text>
          <TouchableOpacity
            style={styles.eyeBtn}
            onPress={() => setHideBalance(!hideBalance)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            {hideBalance ? (
              <EyeOff size={15} color={colors.textMuted} />
            ) : (
              <Eye size={15} color={colors.textMuted} />
            )}
          </TouchableOpacity>
        </View>

        {healthScore && healthScore.score != null ? (
          <TouchableOpacity
            style={styles.healthBadge}
            onPress={() => router.push('/modal/health-diagnostics')}
            activeOpacity={0.8}
          >
            <ShieldCheck size={12} color={colors.primary} />
            <Text style={styles.healthScoreText}>HEALTH: {healthScore.score}</Text>
            <Text style={styles.healthGradeText}>({healthScore.grade || 'GOOD'})</Text>
          </TouchableOpacity>
        ) : userName ? (
          <Text style={styles.greetingText}>
            PORTFOLIO • <Text style={styles.userName}>{userName.toUpperCase()}</Text>
          </Text>
        ) : null}
      </View>

      {/* Main Net Worth Amount Display */}
      <View style={styles.balanceContainer}>
        <Text
          style={styles.netWorthText}
          numberOfLines={1}
          adjustsFontSizeToFit={true}
          minimumFontScale={0.6}
        >
          {hideBalance ? '৳ ••••••••' : formatCurrency(netWorth, currency)}
        </Text>
        {!hideBalance && isPositiveCashflow && (
          <View style={styles.trendPill}>
            <TrendingUp size={12} color={colors.income} />
            <Text style={styles.trendPillText}>+POSITIVE</Text>
          </View>
        )}
      </View>

      {/* Quick Cashflow Mini Bar */}
      <View style={styles.cashflowBar}>
        <View style={styles.cashflowItem}>
          <Text style={styles.cashflowLabel}>INFLOW</Text>
          <Text style={[styles.cashflowValue, { color: colors.income }]} numberOfLines={1}>
            {hideBalance ? '••••' : formatCurrency(monthlyIncome, currency)}
          </Text>
        </View>

        <View style={styles.verticalDivider} />

        <View style={styles.cashflowItem}>
          <Text style={styles.cashflowLabel}>OUTFLOW</Text>
          <Text style={[styles.cashflowValue, { color: colors.expense }]} numberOfLines={1}>
            {hideBalance ? '••••' : formatCurrency(monthlyExpenses, currency)}
          </Text>
        </View>

        <View style={styles.verticalDivider} />

        <View style={styles.cashflowItem}>
          <Text style={styles.cashflowLabel}>LIQUID</Text>
          <Text style={styles.cashflowValue} numberOfLines={1}>
            {hideBalance ? '••••' : formatCurrency(liquidAssets, currency)}
          </Text>
        </View>
      </View>

      {/* Quick Action Buttons Row embedded inside Hero Card */}
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={styles.actionBtnPrimary}
          onPress={() => router.push('/modal/add-transaction')}
          activeOpacity={0.8}
        >
          <Plus size={15} color="#FFFFFF" />
          <Text style={styles.actionBtnPrimaryText}>RECORD ENTRY</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtnSecondary}
          onPress={() => router.push('/modal/insights')}
          activeOpacity={0.8}
        >
          <Sparkles size={14} color={colors.primary} />
          <Text style={styles.actionBtnSecondaryText}>INSIGHTS</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 8,
    padding: 18,
    position: 'relative',
    overflow: 'hidden',
  },
  topAccentBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: colors.primary,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  monoTag: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
    letterSpacing: 1.2,
  },
  eyeBtn: {
    padding: 2,
  },
  greetingText: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 9,
  },
  userName: {
    color: colors.textSecondary,
    fontWeight: '700',
  },
  healthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: `${colors.primary}20`,
    borderWidth: 1,
    borderColor: `${colors.primary}50`,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 2,
  },
  healthScoreText: {
    ...typography.monoPrimary.label,
    fontSize: 9,
    color: colors.primary,
    fontWeight: '700',
  },
  healthGradeText: {
    ...typography.monoPrimary.tiny,
    fontSize: 9,
    color: colors.textMuted,
  },
  balanceContainer: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 16,
  },
  netWorthText: {
    ...typography.monoPrimary.hero,
    fontSize: 32,
    color: colors.textPrimary,
    fontWeight: '800',
    width: '100%',
  },
  trendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: `${colors.income}20`,
    borderWidth: 1,
    borderColor: `${colors.income}50`,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 2,
  },
  trendPillText: {
    ...typography.monoPrimary.label,
    fontSize: 9,
    color: colors.income,
  },
  cashflowBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 2,
    marginBottom: 16,
  },
  cashflowItem: {
    flex: 1,
    alignItems: 'center',
  },
  verticalDivider: {
    width: 1,
    height: 24,
    backgroundColor: colors.border,
  },
  cashflowLabel: {
    ...typography.monoPrimary.tiny,
    fontSize: 9,
    color: colors.textMuted,
    marginBottom: 2,
  },
  cashflowValue: {
    ...typography.monoPrimary.sm,
    fontSize: 11,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtnPrimary: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: 4,
  },
  actionBtnPrimaryText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  actionBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: `${colors.primary}15`,
    borderWidth: 1,
    borderColor: `${colors.primary}40`,
    paddingVertical: 12,
    borderRadius: 4,
  },
  actionBtnSecondaryText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.primary,
    fontWeight: '700',
  },
});
