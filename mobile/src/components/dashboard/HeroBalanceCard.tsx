import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Eye, EyeOff, Plus, TrendingUp, Shield } from 'lucide-react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { MoneyText } from '../ui/MoneyText';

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
  const { colors } = useTheme();
  const [hideBalance, setHideBalance] = useState(false);

  const hasScore = healthScore && typeof healthScore.score === 'number' && healthScore.grade;
  const isUnrated = !hasScore || healthScore.grade?.toLowerCase() === 'unrated';

  const scoreColor = (() => {
    if (!hasScore || isUnrated) return colors.textMuted;
    const s = healthScore.score ?? 0;
    if (s >= 80) return colors.primary;
    if (s >= 65) return colors.secondary;
    if (s >= 50) return colors.warning;
    return colors.danger;
  })();

  return (
    <View style={styles.heroContainer}>
      {/* Header Row */}
      <View style={styles.cardHeader}>
        <View style={styles.titleRow}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
            Net Worth
          </Text>
          <TouchableOpacity
            style={styles.eyeBtn}
            onPress={() => setHideBalance(!hideBalance)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel={hideBalance ? 'Reveal balance' : 'Hide balance'}
            accessibilityRole="button"
          >
            {hideBalance ? (
              <EyeOff size={15} color={colors.textMuted} />
            ) : (
              <Eye size={15} color={colors.textMuted} />
            )}
          </TouchableOpacity>
        </View>

        {userName ? (
          <Text style={[styles.greetingText, { color: colors.textMuted }]}>
            Portfolio •{' '}
            <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>{userName}</Text>
          </Text>
        ) : null}
      </View>

      {/* Hero Net Worth Balance */}
      <View style={styles.balanceContainer}>
        <MoneyText
          value={netWorth}
          currency={currency}
          variant="hero"
          privacy={hideBalance}
          style={styles.heroMoneyText}
        />

        {/* Health Score — quiet inline text link, not a neon game badge */}
        <TouchableOpacity
          style={styles.healthChip}
          onPress={() => router.push('/modal/health-diagnostics')}
          activeOpacity={0.6}
          accessibilityLabel="View financial health diagnostics"
        >
          <Shield size={11} color={scoreColor} />
          <Text style={[styles.healthChipText, { color: scoreColor }]}>
            {isUnrated
              ? 'Health: Unrated'
              : `Health: ${healthScore!.grade} · ${healthScore!.score}`}
          </Text>
          <Text style={styles.healthChipArrow}>→</Text>
        </TouchableOpacity>
      </View>

      {/* Cash Flow Shelf */}
      <View
        style={[
          styles.cashflowBar,
          {
            backgroundColor: colors.surface,
            borderColor: colors.borderSubtle,
          },
        ]}
      >
        <View style={styles.cashflowItem}>
          <Text style={[styles.cashflowLabel, { color: colors.textMuted }]}>
            Inflow
          </Text>
          <MoneyText
            value={monthlyIncome}
            currency={currency}
            variant="sm"
            tone="income"
            showSign={true}
            privacy={hideBalance}
          />
        </View>

        <View style={[styles.verticalDivider, { backgroundColor: colors.borderSubtle }]} />

        <View style={styles.cashflowItem}>
          <Text style={[styles.cashflowLabel, { color: colors.textMuted }]}>
            Outflow
          </Text>
          <MoneyText
            value={monthlyExpenses}
            currency={currency}
            variant="sm"
            tone="expense"
            showSign={true}
            privacy={hideBalance}
          />
        </View>

        <View style={[styles.verticalDivider, { backgroundColor: colors.borderSubtle }]} />

        <View style={styles.cashflowItem}>
          <Text style={[styles.cashflowLabel, { color: colors.textMuted }]}>
            Liquid Assets
          </Text>
          <MoneyText
            value={liquidAssets}
            currency={currency}
            variant="sm"
            tone="neutral"
            privacy={hideBalance}
          />
        </View>
      </View>

      {/* Action Row */}
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={[styles.actionBtnPrimary, { backgroundColor: colors.brandPrimary }]}
          onPress={() => router.push('/modal/add-transaction')}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Record transaction entry"
        >
          <Plus size={15} color={colors.brandPrimaryText} strokeWidth={2.5} />
          <Text style={[styles.actionBtnPrimaryText, { color: colors.brandPrimaryText }]}>
            Record Entry
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.actionBtnSecondary,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
          ]}
          onPress={() => router.push('/modal/insights')}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="View financial insights"
        >
          <TrendingUp size={14} color={colors.textSecondary} />
          <Text style={[styles.actionBtnSecondaryText, { color: colors.textSecondary }]}>
            Insights
          </Text>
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
    fontWeight: '500',
  },
  eyeBtn: {
    padding: 3,
  },
  greetingText: {
    ...typography.body.sm,
    fontSize: 12,
  },
  balanceContainer: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    marginBottom: 16,
    marginTop: 2,
    gap: 8,
  },
  heroMoneyText: {
    fontSize: 34,
    fontWeight: '700',
  },
  healthChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 2,
  },
  healthChipText: {
    ...typography.tabular.sm,
    fontSize: 11,
    fontWeight: '500',
  },
  healthChipArrow: {
    ...typography.body.sm,
    fontSize: 11,
    color: '#64748B', // textMuted — always muted, not scoreColor
  },
  cashflowBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 6,
    marginBottom: 16,
  },
  cashflowItem: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  verticalDivider: {
    width: 1,
    height: 26,
  },
  cashflowLabel: {
    ...typography.body.sm,
    fontSize: 11,
    fontWeight: '500',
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
    paddingVertical: 12,
    borderRadius: 6,
    minHeight: 44,
  },
  actionBtnPrimaryText: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '600',
  },
  actionBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    paddingVertical: 12,
    borderRadius: 6,
    minHeight: 44,
  },
  actionBtnSecondaryText: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '600',
  },
});
