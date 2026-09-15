import React from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Bell, Activity } from 'lucide-react-native';
import { useDashboard } from '../../src/api/hooks/useDashboard';
import { useAuthStore } from '../../src/store/authStore';
import { HeroBalanceCard } from '../../src/components/dashboard/HeroBalanceCard';
import { AnalyticsSegmentHub } from '../../src/components/dashboard/AnalyticsSegmentHub';
import { UpcomingCommitmentsWidget } from '../../src/components/dashboard/UpcomingCommitmentsWidget';
import { TransactionItem } from '../../src/components/transactions/TransactionItem';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';

function formatFreshness(updatedAt: number): string {
  const secs = Math.max(0, Math.floor((Date.now() - updatedAt) / 1000));
  if (secs < 60) return 'JUST NOW';
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins} MIN AGO`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} HR AGO`;
  return new Date(updatedAt)
    .toLocaleString('en-US', { month: 'short', day: 'numeric' })
    .toUpperCase();
}

export default function DashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((state) => state.user);
  const { data: dashboard, isLoading, refetch, isRefetching, dataUpdatedAt } = useDashboard();
  const periodLabel = React.useMemo(
    () =>
      new Date()
        .toLocaleString('en-US', { month: 'short', year: 'numeric' })
        .toUpperCase(),
    []
  );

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
        {/* ── Page Header ───────────────────────────────────────────── */}
        <View style={styles.pageHeader}>
          <View style={styles.pageHeaderLeft}>
            <View style={styles.logoMark}>
              <Text style={styles.logoLetter}>Z</Text>
            </View>
            <View>
              <Text style={styles.commandLabel}>FINANCIAL COMMAND</Text>
              <Text style={styles.pageTitle}>Overview & Velocity</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.bellButton}
            onPress={() => router.push('/modal/notifications')}
            accessibilityLabel="Open notifications"
            accessibilityRole="button"
          >
            <Bell size={17} color={colors.textSecondary} />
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

        {dashboard && dataUpdatedAt > 0 ? (
          <Text style={styles.freshnessText}>
            SYNCED {formatFreshness(dataUpdatedAt)} · PULL TO REFRESH
          </Text>
        ) : null}

        {isLoading && !dashboard ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <>
            {/* ── Modern Hero Balance & Quick Action Card ───────────── */}
            <HeroBalanceCard
              netWorth={dashboard?.net_worth || 0}
              liquidAssets={dashboard?.liquid_assets || 0}
              monthlyIncome={dashboard?.monthly_income || 0}
              monthlyExpenses={dashboard?.monthly_expenses || 0}
              currency={user?.currency || 'BDT'}
              userName={user?.name}
              healthScore={dashboard?.health_score}
            />

            {/* ── Segmented Visual Analytics Hub (Trajectory / Cashflow / Breakdown) ── */}
            <AnalyticsSegmentHub
              netWorth={dashboard?.net_worth || 0}
              monthlyIncome={dashboard?.monthly_income || 0}
              monthlyExpenses={dashboard?.monthly_expenses || 0}
              categoryBreakdown={dashboard?.category_breakdown || []}
              monthlyTrend={dashboard?.monthly_trend || []}
              periodLabel={periodLabel}
              currency={user?.currency || 'BDT'}
            />

            {/* ── Upcoming & Due Soon Commitments Widget ────────────── */}
            <UpcomingCommitmentsWidget
              items={dashboard?.upcoming_recurring}
              debts={dashboard?.upcoming_debts}
            />

            {/* ── Recent Transactions Ledger ───────────────────────── */}
            <View style={styles.sectionHeader}>
              <View>
                <View style={styles.labelRow}>
                  <Activity size={12} color={colors.primary} />
                  <Text style={styles.sectionLabel}>ACTIVITY LEDGER</Text>
                </View>
                <Text style={styles.sectionTitle}>Recent Transactions</Text>
              </View>
              <TouchableOpacity
                style={styles.seeAllBtn}
                onPress={() => router.push('/(tabs)/transactions')}
              >
                <Text style={styles.seeAllText}>VIEW ALL →</Text>
              </TouchableOpacity>
            </View>

            {/* Hard-bordered ledger container — matches web's ledger widget */}
            <View style={styles.ledgerContainer}>
              {dashboard?.recent_transactions && dashboard.recent_transactions.length > 0 ? (
                dashboard.recent_transactions.map((tx, index) => (
                  <TransactionItem
                    key={tx.id ?? `tx-${tx.created_at}`}
                    transaction={tx}
                    isLast={index === (dashboard.recent_transactions?.length ?? 0) - 1}
                    showActions={false}
                  />
                ))
              ) : (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyLabel}>NO TRANSACTIONS YET</Text>
                  <Text style={styles.emptySubtext}>
                    Tap ENTRY below to log your first transaction.
                  </Text>
                </View>
              )}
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
    paddingBottom: 110,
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
    backgroundColor: colors.textPrimary,
    borderRadius: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoLetter: {
    ...typography.display.md,
    color: colors.background,
    fontSize: 16,
  },
  commandLabel: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 9,
    letterSpacing: 1.2,
  },
  pageTitle: {
    ...typography.display.md,
    fontSize: 18,
    color: colors.textPrimary,
  },
  bellButton: {
    width: 36,
    height: 36,
    borderRadius: 2,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 16,
    height: 16,
    backgroundColor: colors.textPrimary,
    borderRadius: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: colors.background,
  },
  notificationBadgeText: {
    ...typography.monoPrimary.tiny,
    color: colors.background,
    fontSize: 9,
  },
  headerRule: {
    height: 2,
    backgroundColor: colors.borderStrong,
    marginBottom: 8,
  },
  freshnessText: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 8,
    letterSpacing: 1.2,
    marginBottom: 12,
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
    alignItems: 'flex-end',
    marginTop: 24,
    marginBottom: 10,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  sectionLabel: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 9,
    letterSpacing: 1.2,
  },
  sectionTitle: {
    ...typography.display.md,
    fontSize: 17,
    color: colors.textPrimary,
  },
  seeAllBtn: {},
  seeAllText: {
    ...typography.monoPrimary.tiny,
    color: colors.secondary,
    letterSpacing: 1,
  },

  // ── Ledger container ─────────────────────────────────────────────
  ledgerContainer: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 2,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
  emptyState: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyLabel: {
    ...typography.monoPrimary.label,
    color: colors.textMuted,
    marginBottom: 6,
  },
  emptySubtext: {
    ...typography.body.sm,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
