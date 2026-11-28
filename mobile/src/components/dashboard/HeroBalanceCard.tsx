import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Eye, EyeOff, Plus, FileText, Shield, ChevronRight } from 'lucide-react-native';
import { useTheme } from '../../theme/useTheme';
import { useSecurityStore } from '../../store/securityStore';
import { useTranslation } from '../../store/languageStore';
import { typography } from '../../theme/typography';
import { MoneyText } from '../ui/MoneyText';

interface HeroBalanceCardProps {
  netWorth: number;
  liquidAssets: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  spendingDeltaPercent?: number | null;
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
  spendingDeltaPercent = null,
  currency = 'BDT',
  userName,
  healthScore,
}: HeroBalanceCardProps) {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const isMasked = useSecurityStore((state) => state.isMasked);
  const togglePrivacyMask = useSecurityStore((state) => state.togglePrivacyMask);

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
            {t('overview.netWorth')}
          </Text>
          <TouchableOpacity
            style={styles.eyeBtn}
            onPress={togglePrivacyMask}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel={isMasked ? 'Reveal balance' : 'Hide balance'}
            accessibilityRole="button"
          >
            {isMasked ? (
              <EyeOff size={15} color={colors.textMuted} />
            ) : (
              <Eye size={15} color={colors.textMuted} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Hero Net Worth Balance */}
      <View style={styles.balanceContainer}>
        <MoneyText
          value={netWorth}
          currency={currency}
          variant="hero"
          adjustsFontSizeToFit={true}
          style={styles.heroMoneyText}
        />

        {/* Health Score — tappable diagnostics pill */}
        <TouchableOpacity
          style={[
            styles.healthChip,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
          ]}
          onPress={() => router.push('/modal/health-diagnostics')}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="View financial health diagnostics"
        >
          <Shield size={12} color={scoreColor} />
          <Text style={[styles.healthChipText, { color: scoreColor }]}>
            {isUnrated
              ? t('overview.healthUnrated')
              : `${t('overview.health')}: ${healthScore!.grade} · ${healthScore!.score}`}
          </Text>
          <ChevronRight size={12} color={colors.textMuted} />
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
            {t('overview.moneyIn')}
          </Text>
          <MoneyText
            value={monthlyIncome}
            currency={currency}
            variant="sm"
            tone="income"
            showSign={true}
            adjustsFontSizeToFit={true}
          />
        </View>

        <View style={[styles.verticalDivider, { backgroundColor: colors.borderSubtle }]} />

        <View style={styles.cashflowItem}>
          <Text style={[styles.cashflowLabel, { color: colors.textMuted }]}>
            {t('overview.moneyOut')}
          </Text>
          <MoneyText
            value={monthlyExpenses}
            currency={currency}
            variant="sm"
            tone="expense"
            showSign={true}
            adjustsFontSizeToFit={true}
          />
          {typeof spendingDeltaPercent === 'number' && spendingDeltaPercent !== 0 && (
            <Text
              style={{
                fontSize: 9,
                fontWeight: '600',
                color: spendingDeltaPercent > 0 ? colors.expense : colors.income,
                marginTop: 2,
              }}
              numberOfLines={1}
            >
              {spendingDeltaPercent > 0 ? `↑ ${spendingDeltaPercent}%` : `↓ ${Math.abs(spendingDeltaPercent)}%`} {t('overview.vsLastMonth')}
            </Text>
          )}
        </View>

        <View style={[styles.verticalDivider, { backgroundColor: colors.borderSubtle }]} />

        <View style={styles.cashflowItem}>
          <Text style={[styles.cashflowLabel, { color: colors.textMuted }]}>
            {t('overview.availableCash')}
          </Text>
          <MoneyText
            value={liquidAssets}
            currency={currency}
            variant="sm"
            tone="neutral"
            adjustsFontSizeToFit={true}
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
          accessibilityLabel={t('overview.addTransaction')}
        >
          <Plus size={15} color={colors.brandPrimaryText} strokeWidth={2.5} />
          <Text style={[styles.actionBtnPrimaryText, { color: colors.brandPrimaryText }]}>
            {t('overview.addTransaction')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.actionBtnSecondary,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
          ]}
          onPress={() => router.push('/modal/reports-launcher')}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={t('overview.reports')}
        >
          <FileText size={14} color={colors.textSecondary} />
          <Text style={[styles.actionBtnSecondaryText, { color: colors.textSecondary }]}>
            {t('overview.reports')}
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
    width: '100%',
  },
  heroMoneyText: {
    fontSize: 32,
    fontWeight: '700',
    maxWidth: '100%',
  },
  healthChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  healthChipText: {
    ...typography.tabular.sm,
    fontSize: 11,
    fontWeight: '500',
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
