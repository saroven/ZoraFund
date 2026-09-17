import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Eye, EyeOff, Plus, ShieldCheck, TrendingUp } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { formatCurrency, getCurrencySymbol } from '../../utils/currency';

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
      <View style={styles.cardHeader}>
        <View style={styles.titleRow}>
          <Text style={styles.monoTag}>TOTAL NET POSITION</Text>
          <TouchableOpacity
            style={styles.eyeBtn}
            onPress={() => setHideBalance(!hideBalance)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel={hideBalance ? "Reveal balance" : "Hide balance"}
            accessibilityRole="button"
          >
            {hideBalance ? (
              <EyeOff size={14} color={colors.textMuted} />
            ) : (
              <Eye size={14} color={colors.textMuted} />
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
            <Text style={styles.healthScoreText}>SCORE {healthScore.score}</Text>
          </TouchableOpacity>
        ) : userName ? (
          <Text style={styles.greetingText}>
            PORTFOLIO • <Text style={styles.userName}>{userName.toUpperCase()}</Text>
          </Text>
        ) : null}
      </View>

      <View style={styles.balanceContainer}>
        <Text
          style={styles.netWorthText}
          numberOfLines={1}
          adjustsFontSizeToFit={true}
          minimumFontScale={0.6}
        >
          {hideBalance ? `${getCurrencySymbol(currency)} ••••••••` : formatCurrency(netWorth, currency)}
        </Text>
        {!hideBalance && isPositiveCashflow && (
          <View style={styles.trendPill}>
            <TrendingUp size={11} color={colors.income} />
            <Text style={styles.trendPillText}>+SURPLUS POSITION</Text>
          </View>
        )}
      </View>

      <View style={styles.cashflowBar}>
        <View style={styles.cashflowItem}>
          <Text style={styles.cashflowLabel}>INFLOW</Text>
          <Text style={[styles.cashflowValue, { color: colors.income }]} numberOfLines={1}>
            {hideBalance ? '••••' : `+${formatCurrency(monthlyIncome, currency)}`}
          </Text>
        </View>

        <View style={styles.verticalDivider} />

        <View style={styles.cashflowItem}>
          <Text style={styles.cashflowLabel}>OUTFLOW</Text>
          <Text style={[styles.cashflowValue, { color: colors.expense }]} numberOfLines={1}>
            {hideBalance ? '••••' : `-${formatCurrency(monthlyExpenses, currency)}`}
          </Text>
        </View>

        <View style={styles.verticalDivider} />

        <View style={styles.cashflowItem}>
          <Text style={styles.cashflowLabel}>LIQUID ASSETS</Text>
          <Text style={styles.cashflowValue} numberOfLines={1}>
            {hideBalance ? '••••' : formatCurrency(liquidAssets, currency)}
          </Text>
        </View>
      </View>

      <View style={styles.actionRow}>
        <TouchableOpacity
          style={styles.actionBtnPrimary}
          onPress={() => router.push('/modal/add-transaction')}
          activeOpacity={0.8}
        >
          <Plus size={15} color={colors.brandPrimaryText} strokeWidth={2.5} />
          <Text style={styles.actionBtnPrimaryText}>RECORD ENTRY</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtnSecondary}
          onPress={() => router.push('/modal/insights')}
          activeOpacity={0.8}
        >
          <TrendingUp size={13} color={colors.textSecondary} />
          <Text style={styles.actionBtnSecondaryText}>INTELLIGENCE</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: 6,
    padding: 18,
    position: 'relative',
    overflow: 'hidden',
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
    color: colors.textSecondary,
    letterSpacing: 1.1,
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
    backgroundColor: colors.incomeMuted,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  healthScoreText: {
    ...typography.monoPrimary.label,
    fontSize: 9,
    color: colors.income,
    fontWeight: '700',
  },
  balanceContainer: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 6,
    marginBottom: 16,
  },
  netWorthText: {
    ...typography.display.hero,
    fontSize: 34,
    color: colors.textPrimary,
    fontWeight: '700',
    width: '100%',
  },
  trendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.incomeMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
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
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 4,
    marginBottom: 16,
  },
  cashflowItem: {
    flex: 1,
    alignItems: 'center',
  },
  verticalDivider: {
    width: 1,
    height: 24,
    backgroundColor: colors.borderSubtle,
  },
  cashflowLabel: {
    ...typography.monoPrimary.tiny,
    fontSize: 9,
    color: colors.textMuted,
    marginBottom: 3,
    letterSpacing: 0.8,
  },
  cashflowValue: {
    ...typography.tabular.sm,
    fontSize: 12,
    color: colors.textPrimary,
    fontWeight: '600',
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
    backgroundColor: colors.brandPrimary,
    paddingVertical: 12,
    borderRadius: 4,
  },
  actionBtnPrimaryText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.brandPrimaryText,
    fontWeight: '700',
  },
  actionBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingVertical: 12,
    borderRadius: 4,
  },
  actionBtnSecondaryText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
});
