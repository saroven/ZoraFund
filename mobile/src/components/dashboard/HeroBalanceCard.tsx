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

  return (
    <View style={styles.heroContainer}>
      <View style={styles.cardHeader}>
        <View style={styles.titleRow}>
          <Text style={styles.sectionLabel}>Net Worth</Text>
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
            style={styles.healthLink}
            onPress={() => router.push('/modal/health-diagnostics')}
            activeOpacity={0.7}
          >
            <ShieldCheck size={13} color={colors.income} />
            <Text style={styles.healthScoreText}>Health Score: {healthScore.score}</Text>
          </TouchableOpacity>
        ) : userName ? (
          <Text style={styles.greetingText}>
            Portfolio • <Text style={styles.userName}>{userName}</Text>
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
      </View>

      <View style={styles.cashflowBar}>
        <View style={styles.cashflowItem}>
          <Text style={styles.cashflowLabel}>Inflow</Text>
          <Text style={[styles.cashflowValue, { color: colors.income }]} numberOfLines={1}>
            {hideBalance ? '••••' : `+${formatCurrency(monthlyIncome, currency)}`}
          </Text>
        </View>

        <View style={styles.verticalDivider} />

        <View style={styles.cashflowItem}>
          <Text style={styles.cashflowLabel}>Outflow</Text>
          <Text style={[styles.cashflowValue, { color: colors.expense }]} numberOfLines={1}>
            {hideBalance ? '••••' : `-${formatCurrency(monthlyExpenses, currency)}`}
          </Text>
        </View>

        <View style={styles.verticalDivider} />

        <View style={styles.cashflowItem}>
          <Text style={styles.cashflowLabel}>Liquid Assets</Text>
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
          <TrendingUp size={14} color={colors.textSecondary} />
          <Text style={styles.actionBtnSecondaryText}>Insights</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heroContainer: {
    paddingVertical: 8,
    marginBottom: 4,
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
  sectionLabel: {
    ...typography.body.md,
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  eyeBtn: {
    padding: 2,
  },
  greetingText: {
    ...typography.body.sm,
    color: colors.textMuted,
    fontSize: 12,
  },
  userName: {
    color: colors.textSecondary,
    fontWeight: '600',
  },
  healthLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  healthScoreText: {
    ...typography.tabular.sm,
    fontSize: 11,
    color: colors.income,
    fontWeight: '600',
  },
  balanceContainer: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    marginBottom: 16,
    marginTop: 2,
  },
  netWorthText: {
    ...typography.display.hero,
    fontSize: 36,
    color: colors.textPrimary,
    fontWeight: '700',
    width: '100%',
  },
  cashflowBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 6,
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
    ...typography.body.sm,
    fontSize: 11,
    color: colors.textMuted,
    marginBottom: 3,
    fontWeight: '500',
  },
  cashflowValue: {
    ...typography.tabular.sm,
    fontSize: 13,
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
    letterSpacing: 0.5,
  },
  actionBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingVertical: 12,
    borderRadius: 4,
  },
  actionBtnSecondaryText: {
    ...typography.body.sm,
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
});
