import React from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Bell, ChevronRight, Sparkles, Wallet, X } from 'lucide-react-native';
import { useDashboard } from '../../src/api/hooks/useDashboard';
import { useAccounts } from '../../src/api/hooks/useAccounts';
import { useTransactions } from '../../src/api/hooks/useTransactions';
import { useInsights } from '../../src/api/hooks/useInsights';
import { computeMonthlySpendingDelta } from '../../src/utils/spendingDelta';
import { hasSeenOnboardingTour } from '../../src/utils/onboardingTour';
import { runSync } from '../../src/sync/engine';
import { useAuthStore } from '../../src/store/authStore';
import { useCurrency } from '../../src/hooks/useCurrency';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { HeroBalanceCard } from '../../src/components/dashboard/HeroBalanceCard';
import { AnalyticsSegmentHub } from '../../src/components/dashboard/AnalyticsSegmentHub';
import { UpcomingCommitmentsWidget } from '../../src/components/dashboard/UpcomingCommitmentsWidget';
import { TransactionRow } from '../../src/components/ui/TransactionRow';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { ErrorState, EmptyState } from '../../src/components/ui/QueryState';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { typography } from '../../src/theme/typography';
import { TAB_SCROLL_PADDING_BOTTOM } from '../../src/theme/layout';

function formatFreshness(updatedAt: number): string {
  const diffMs = Date.now() - updatedAt;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(updatedAt).toLocaleString('en-US', { month: 'short', day: 'numeric' });
}

export default function DashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const { currency } = useCurrency();
  const { data: dashboard, isLoading, isError, error, refetch, isRefetching, dataUpdatedAt } = useDashboard();
  const { data: accountsData, isLoading: isAccountsLoading, isFetched: isAccountsFetched } = useAccounts();
  const { data: txData } = useTransactions();
  const spendingDelta = React.useMemo(() => {
    const txs = (txData?.pages ?? []).flatMap((p) => p.items ?? []);
    return computeMonthlySpendingDelta(txs);
  }, [txData?.pages]);
  const { data: insightsData } = useInsights();
  const unreadInsights = insightsData?.summary?.unread || 0;
  const [isSyncRefreshing, setIsSyncRefreshing] = React.useState(false);
  const [quickStartDismissed, setQuickStartDismissed] = React.useState(false);
  const tourCheckedRef = React.useRef(false);

  const accountsCount =
    !isAccountsLoading && isAccountsFetched && Array.isArray(accountsData?.accounts)
      ? accountsData.accounts.length
      : null;

  React.useEffect(() => {
    if (tourCheckedRef.current || isLoading || accountsCount === null || accountsCount > 0 || !user?.id) return;
    tourCheckedRef.current = true;
    void hasSeenOnboardingTour(user.id).then((seen) => {
      if (!seen) {
        router.push('/modal/onboarding');
      }
    });
  }, [isLoading, accountsCount, user?.id, router]);

  const handleRefresh = React.useCallback(async () => {
    setIsSyncRefreshing(true);
    try {
      await runSync();
      await refetch();
    } finally {
      setIsSyncRefreshing(false);
    }
  }, [refetch]);

  useFocusEffect(
    React.useCallback(() => {
      refetch();
    }, [refetch])
  );

  const periodLabel = React.useMemo(
    () => new Date().toLocaleString('en-US', { month: 'short', year: 'numeric' }),
    []
  );

  const openTransaction = React.useCallback(
    (tx: { id?: string }) => {
      if (!tx.id) return;
      router.push({ pathname: '/modal/transaction-detail', params: { id: tx.id } });
    },
    [router]
  );

  const recentTransactions = React.useMemo(() => {
    if (!dashboard?.recent_transactions || dashboard.recent_transactions.length === 0) {
      return (
        <EmptyState
          title={t('overview.emptyTitle')}
          message={t('overview.emptyMsg')}
        />
      );
    }
    return dashboard.recent_transactions.map((tx, index, transactions) => (
      <TransactionRow
        key={tx.id ?? `tx-${tx.created_at}`}
        transaction={tx}
        isLast={index === transactions.length - 1}
        onPress={openTransaction}
        currency={currency}
      />
    ));
  }, [dashboard?.recent_transactions, currency, openTransaction]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 14 }]}
        refreshControl={
          <RefreshControl
            refreshing={isSyncRefreshing || isRefetching}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Page Header */}
        <View style={styles.pageHeader}>
          <View style={styles.pageHeaderLeft}>
            <View style={[styles.logoMark, { backgroundColor: colors.brandPrimary }]}>
              <Text style={[styles.logoLetter, { color: colors.brandPrimaryText }]}>Z</Text>
            </View>
            <View>
              <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>{t('overview.title')}</Text>
              {dashboard && dataUpdatedAt > 0 ? (
                <Text style={[styles.freshnessText, { color: colors.textMuted }]}>
                  Synced {formatFreshness(dataUpdatedAt)}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[
                styles.bellButton,
                { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
              ]}
              onPress={() => router.push('/modal/insights')}
              hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
              accessibilityLabel="Open smart insights"
              accessibilityRole="button"
            >
              <Sparkles size={16} color={colors.textSecondary} />
              {unreadInsights > 0 && (
                <View style={[styles.notificationBadge, { backgroundColor: colors.primary, borderColor: colors.background }]}>
                  <Text style={styles.notificationBadgeText}>{unreadInsights}</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.bellButton,
                { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
              ]}
              onPress={() => router.push('/modal/notifications')}
              hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
              accessibilityLabel="Open notifications"
              accessibilityRole="button"
            >
              <Bell size={16} color={colors.textSecondary} />
              {(dashboard?.unread_notifications_count || 0) > 0 && (
                <View style={[styles.notificationBadge, { backgroundColor: colors.income, borderColor: colors.background }]}>
                  <Text style={styles.notificationBadgeText}>
                    {dashboard!.unread_notifications_count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.headerRule, { backgroundColor: colors.borderSubtle }]} />

        {((isLoading && !dashboard) || (isAccountsLoading && !accountsData)) ? (
          <View style={styles.skeletonContainer}>
            <Skeleton width="30%" height={16} style={{ marginBottom: 8 }} />
            <Skeleton width="60%" height={38} style={{ marginBottom: 16 }} />
            <SkeletonCard height={80} style={{ marginBottom: 16 }} />
            <SkeletonCard height={180} style={{ marginBottom: 16 }} />
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </View>
        ) : isError && !dashboard ? (
          <ErrorState
            message={getErrorMessage(error, 'Could not load your financial dashboard.')}
            onRetry={() => refetch()}
          />
        ) : (
          <>
            <HeroBalanceCard
              netWorth={dashboard?.net_worth ?? 0}
              liquidAssets={dashboard?.liquid_assets ?? 0}
              monthlyIncome={dashboard?.monthly_totals?.income ?? 0}
              monthlyExpenses={dashboard?.monthly_totals?.expense ?? 0}
              spendingDeltaPercent={spendingDelta.deltaPercent}
              currency={currency}
              userName={user?.name}
              healthScore={dashboard?.health_score}
            />

            {accountsCount === 0 && !quickStartDismissed && (
              <View
                style={[
                  styles.quickStartCard,
                  { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
                ]}
              >
                <View style={styles.quickStartTop}>
                  <View style={[styles.quickStartIcon, { backgroundColor: `${colors.primary}15` }]}>
                    <Wallet size={18} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.quickStartTitle, { color: colors.textPrimary }]}>
                      {t('overview.quickStartTitle')}
                    </Text>
                    <Text style={[styles.quickStartDesc, { color: colors.textSecondary }]}>
                      {t('overview.quickStartDesc')}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setQuickStartDismissed(true)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessibilityRole="button"
                    accessibilityLabel="Dismiss quick start"
                  >
                    <X size={16} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>
                <View style={styles.quickStartActions}>
                  <TouchableOpacity
                    style={[styles.quickStartPrimary, { backgroundColor: colors.brandPrimary }]}
                    onPress={() => router.push('/modal/account-form')}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={t('overview.addAccount')}
                  >
                    <Text style={[styles.quickStartPrimaryText, { color: colors.brandPrimaryText }]}>
                      {t('overview.addAccount')}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.quickStartSecondary, { borderColor: colors.borderSubtle }]}
                    onPress={() => router.push('/modal/onboarding')}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={t('overview.appTour')}
                  >
                    <Text style={[styles.quickStartSecondaryText, { color: colors.textSecondary }]}>
                      {t('overview.appTour')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <AnalyticsSegmentHub
              netWorth={dashboard?.net_worth ?? 0}
              monthlyIncome={dashboard?.monthly_totals?.income ?? 0}
              monthlyExpenses={dashboard?.monthly_totals?.expense ?? 0}
              categoryBreakdown={dashboard?.category_breakdown || []}
              monthlyTrend={dashboard?.monthly_trend || []}
              periodLabel={periodLabel}
              currency={currency}
            />

            <UpcomingCommitmentsWidget
              items={dashboard?.upcoming_recurring}
              debts={dashboard?.upcoming_debts}
            />

            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('overview.recentTransactions')}</Text>
              <TouchableOpacity
                style={styles.seeAllBtn}
                onPress={() => router.push('/(tabs)/transactions')}
              >
                <Text style={[styles.seeAllText, { color: colors.textSecondary }]}>{t('overview.viewAll')}</Text>
                <ChevronRight size={14} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.ledgerContainer,
                { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
              ]}
            >
              {recentTransactions}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function SkeletonCard({ height = 110, style }: { height?: number; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        {
          height,
          backgroundColor: colors.surface,
          borderColor: colors.borderSubtle,
          borderWidth: 1,
          borderRadius: 6,
          padding: 16,
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Skeleton width="40%" height={14} style={{ marginBottom: 8 }} />
      <Skeleton width="70%" height={24} />
    </View>
  );
}

function SkeletonRow() {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle, gap: 12 }}>
      <Skeleton width={32} height={32} borderRadius={16} />
      <View style={{ flex: 1, gap: 6 }}>
        <Skeleton width="50%" height={13} />
        <Skeleton width="30%" height={10} />
      </View>
      <Skeleton width={60} height={16} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: TAB_SCROLL_PADDING_BOTTOM,
  },
  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  pageHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quickStartCard: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    marginTop: 12,
    gap: 12,
  },
  quickStartTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  quickStartIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickStartTitle: {
    ...typography.heading.sm,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  quickStartDesc: {
    ...typography.body.xs,
    fontSize: 12,
    lineHeight: 17,
  },
  quickStartActions: {
    flexDirection: 'row',
    gap: 8,
  },
  quickStartPrimary: {
    flex: 1,
    minHeight: 38,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickStartPrimaryText: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '600',
  },
  quickStartSecondary: {
    paddingHorizontal: 14,
    minHeight: 38,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickStartSecondaryText: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '600',
  },
  logoMark: {
    width: 32,
    height: 32,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoLetter: {
    ...typography.display.md,
    fontSize: 16,
    fontWeight: '800',
  },
  pageTitle: {
    ...typography.display.md,
    fontSize: 18,
    fontWeight: '600',
  },
  bellButton: {
    width: 38,
    height: 38,
    borderRadius: 6,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
  },
  notificationBadgeText: {
    ...typography.body.sm,
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
  },
  headerRule: {
    height: 1,
    marginBottom: 12,
  },
  freshnessText: {
    ...typography.body.sm,
    fontSize: 11,
    marginTop: 1,
  },
  skeletonContainer: {
    paddingVertical: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 22,
    marginBottom: 10,
  },
  sectionTitle: {
    ...typography.display.md,
    fontSize: 16,
    fontWeight: '600',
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
  ledgerContainer: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
});
