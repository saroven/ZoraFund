import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { AlertTriangle, ChevronRight } from 'lucide-react-native';
import { RecurringItem } from '../recurring/RecurringItem';
import { DebtItem } from '../debts/DebtItem';
import { useTheme } from '../../theme/useTheme';
import { useTranslation } from '../../store/languageStore';
import { typography } from '../../theme/typography';
import { useCurrency } from '../../hooks/useCurrency';
import { useAccounts } from '../../api/hooks/useAccounts';
import type { Recurring, Debt } from '../../api/client';

interface UpcomingCommitmentsWidgetProps {
  items?: Recurring[];
  debts?: Debt[];
}

export function UpcomingCommitmentsWidget({ items = [], debts = [] }: UpcomingCommitmentsWidgetProps) {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { format } = useCurrency();
  const { data: accountsData } = useAccounts();
  const accounts = Array.isArray(accountsData?.accounts) ? accountsData.accounts : [];
  const upcomingItems = items;
  const upcomingDebts = debts;

  if (upcomingItems.length === 0 && upcomingDebts.length === 0) {
    return null;
  }

  const availableCash = accounts
    .filter((a) => a.type !== 'credit_card')
    .reduce((sum, a) => sum + Number(a.balance ?? 0), 0);
  const upcomingBillsTotal = upcomingItems
    .filter((i) => i.type !== 'income')
    .reduce((sum, i) => sum + Number(i.amount ?? 0), 0);

  const attentionCount =
    upcomingItems.filter((i) => i.is_overdue).length +
    upcomingDebts.filter((d) => d.is_overdue).length;
  const debtMinDueTotal = upcomingDebts.reduce(
    (sum, d) => sum + Number(d.minimum_payment ?? 0),
    0
  );
  const projectedFreeCash = availableCash - upcomingBillsTotal - debtMinDueTotal;

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          {t('overview.upcoming')}
        </Text>
        <TouchableOpacity
          style={styles.seeAllBtn}
          onPress={() => router.push('/(tabs)/plan?segment=recurring')}
          activeOpacity={0.7}
        >
          <Text style={[styles.seeAllText, { color: colors.textSecondary }]}>{t('overview.viewAll')}</Text>
          <ChevronRight size={14} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      {attentionCount > 0 && (
        <View
          style={[
            styles.overdueBanner,
            { backgroundColor: colors.expenseMuted, borderColor: 'rgba(244, 63, 94, 0.25)' },
          ]}
        >
          <AlertTriangle size={14} color={colors.danger} />
          <Text style={[styles.overdueBannerText, { color: colors.danger }]}>
            {attentionCount === 1
              ? '1 payment requires attention'
              : `${attentionCount} payments require attention`}
          </Text>
        </View>
      )}

      {upcomingItems.length > 0 && (
        <View
          style={[
            styles.ledgerContainer,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
          ]}
        >
          {upcomingItems.map((item, index) => (
            <RecurringItem
              key={item.id}
              item={item}
              isLast={index === upcomingItems.length - 1}
              onHistory={() => router.push({ pathname: '/modal/settlement-history', params: { id: item.id } })}
            />
          ))}
        </View>
      )}

      {upcomingDebts.length > 0 && (
        <>
          <View style={styles.debtSubHeader}>
            <View style={styles.headerTitleGroup}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                {t('overview.debtDue')}
              </Text>
              <Text style={[styles.debtSummary, { color: colors.textMuted }]}>
                {upcomingDebts.length} active · {format(debtMinDueTotal)} minimum due
              </Text>
            </View>
            <TouchableOpacity
              style={styles.seeAllBtn}
              onPress={() => router.push('/(tabs)/plan?segment=debts')}
              activeOpacity={0.7}
            >
              <Text style={[styles.seeAllText, { color: colors.textSecondary }]}>{t('overview.viewDebts')}</Text>
              <ChevronRight size={14} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
          <View
            style={[
              styles.ledgerContainer,
              { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
            ]}
          >
            {upcomingDebts.map((debt, index) => (
              <DebtItem
                key={debt.id}
                item={debt}
                isLast={index === upcomingDebts.length - 1}
                onPress={(d) => router.push({ pathname: '/modal/debt-detail', params: { id: d.id } })}
              />
            ))}
          </View>
        </>
      )}

      {accounts.length > 0 && (
        <View
          style={{
            marginTop: 12,
            paddingHorizontal: 12,
            paddingVertical: 10,
            borderRadius: 6,
            borderWidth: 1,
            borderColor: colors.borderSubtle,
            backgroundColor: colors.surface,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <View>
            <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textMuted, textTransform: 'uppercase' }}>
              {t('overview.forecast30d')}
            </Text>
            <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
              {t('overview.projectedFreeCash')}
            </Text>
          </View>
          <Text
            style={{
              fontSize: 15,
              fontWeight: '700',
              fontVariant: ['tabular-nums'],
              color: projectedFreeCash >= 0 ? colors.income : colors.expense,
            }}
          >
            {format(projectedFreeCash)}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  debtSubHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 10,
  },
  headerTitleGroup: {
    gap: 2,
  },
  sectionTitle: {
    ...typography.display.md,
    fontSize: 16,
    fontWeight: '600',
  },
  debtSummary: {
    ...typography.body.sm,
    fontSize: 11,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
  },
  seeAllText: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '500',
  },
  overdueBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 10,
  },
  overdueBannerText: {
    ...typography.body.sm,
    fontWeight: '600',
    fontSize: 11,
  },
  ledgerContainer: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
});
