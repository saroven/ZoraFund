import React from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Bell } from 'lucide-react-native';
import { useDashboard } from '../../src/api/hooks/useDashboard';
import { useAuthStore } from '../../src/store/authStore';
import { useCurrency } from '../../src/hooks/useCurrency';
import { HeroBalanceCard } from '../../src/components/dashboard/HeroBalanceCard';
import { AnalyticsSegmentHub } from '../../src/components/dashboard/AnalyticsSegmentHub';
import { UpcomingCommitmentsWidget } from '../../src/components/dashboard/UpcomingCommitmentsWidget';
import { TransactionItem } from '../../src/components/transactions/TransactionItem';
import { LoadingState, ErrorState, EmptyState } from '../../src/components/ui/QueryState';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { colors } from '../../src/theme/colors';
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
  const user = useAuthStore((state) => state.user);
  const { currency } = useCurrency();
  const { data: dashboard, isLoading, isError, error, refetch, isRefetching, dataUpdatedAt } = useDashboard();
  const periodLabel = React.useMemo(
    () =>
      new Date().toLocaleString('en-US', { month: 'short', year: 'numeric' }),
    []
  );

  const recentTransactions = React.useMemo(() => {
    if (!dashboard?.recent_transactions || dashboard.recent_transactions.length === 0) {
      return (
        <EmptyState
          title="NO TRANSACTIONS YET"
          message="Tap Record Entry above to log your first transaction."
        />
      );
    }
    return dashboard.recent_transactions.map((tx, index, transactions) => (
      <TransactionItem
        key={tx.id ?? `tx-${tx.created_at}`}
        transaction={tx}
        isLast={index === transactions.length - 1}
        showActions={false}
      />
    ));
  }, [dashboard?.recent_transactions]);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 14 }]}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View style={styles.pageHeader}>
          <View style={styles.pageHeaderLeft}>
            <View style={styles.logoMark}>
              <Text style={styles.logoLetter}>Z</Text>
            </View>
            <View>
              <Text style={styles.pageTitle}>Financial Summary</Text>
              {dashboard && dataUpdatedAt > 0 ? (
                <Text style={styles.freshnessText}>
                  Synced {formatFreshness(dataUpdatedAt)}
                </Text>
              ) : null}
            </View>
          </View>
          <TouchableOpacity
            style={styles.bellButton}
            onPress={() => router.push('/modal/notifications')}
            accessibilityLabel="Open notifications"
            accessibilityRole="button"
          >
            <Bell size={16} color={colors.textSecondary} />
            {(dashboard?.unread_notifications_count || 0) > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>
                  {dashboard!.unread_notifications_count}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.headerRule} />

        {isLoading && !dashboard ? (
          <LoadingState message="LOADING DASHBOARD" />
        ) : isError && !dashboard ? (
          <ErrorState
            message={getErrorMessage(error, 'Could not load your dashboard.')}
            onRetry={() => refetch()}
          />
        ) : (
          <>
            <HeroBalanceCard
              netWorth={dashboard?.net_worth ?? 0}
              liquidAssets={dashboard?.liquid_assets ?? 0}
              monthlyIncome={dashboard?.monthly_totals?.income ?? 0}
              monthlyExpenses={dashboard?.monthly_totals?.expense ?? 0}
              currency={currency}
              userName={user?.name}
              healthScore={dashboard?.health_score}
            />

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
              <Text style={styles.sectionTitle}>Recent Transactions</Text>
              <TouchableOpacity
                style={styles.seeAllBtn}
                onPress={() => router.push('/(tabs)/transactions')}
              >
                <Text style={styles.seeAllText}>View all →</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.ledgerContainer}>
              {recentTransactions}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: TAB_SCROLL_PADDING_BOTTOM,
  },

  // ── Page Header ──────────────────────────────────────────────────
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
  logoMark: {
    width: 30,
    height: 30,
    backgroundColor: colors.brandPrimary,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoLetter: {
    ...typography.display.md,
    color: colors.brandPrimaryText,
    fontSize: 16,
    fontWeight: '800',
  },
  commandLabel: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 9,
    letterSpacing: 1.1,
  },
  pageTitle: {
    ...typography.display.md,
    fontSize: 18,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  bellButton: {
    width: 36,
    height: 36,
    borderRadius: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    backgroundColor: colors.income,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: colors.background,
  },
  notificationBadgeText: {
    ...typography.monoPrimary.tiny,
    color: colors.white,
    fontSize: 9,
    fontWeight: '700',
  },
  headerRule: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    marginBottom: 10,
  },
  freshnessText: {
    ...typography.body.sm,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 1,
  },

  // ── Loader ───────────────────────────────────────────────────────
  loaderContainer: {
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Section Header ───────────────────────────────────────────────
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
    color: colors.textPrimary,
    fontWeight: '600',
  },
  seeAllBtn: {
    paddingVertical: 2,
  },
  seeAllText: {
    ...typography.body.sm,
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },

  // ── Ledger container ─────────────────────────────────────────────
  ledgerContainer: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: 6,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
  emptyState: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyLabel: {
    ...typography.body.md,
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: '600',
    marginBottom: 4,
  },
  emptySubtext: {
    ...typography.body.sm,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
