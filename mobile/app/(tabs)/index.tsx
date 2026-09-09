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
import { useRouter } from 'expo-router';
import { Sparkles, Bell, ArrowRight } from 'lucide-react-native';
import { useDashboard } from '../../src/api/hooks/useDashboard';
import { useAuthStore } from '../../src/store/authStore';
import { NetWorthCard } from '../../src/components/dashboard/NetWorthCard';
import { HealthScoreBadge } from '../../src/components/dashboard/HealthScoreBadge';
import { TransactionItem } from '../../src/components/transactions/TransactionItem';
import { colors } from '../../src/theme/colors';

export default function DashboardScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const { data: dashboard, isLoading, refetch, isRefetching } = useDashboard();

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Header greeting */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greeting}>Good day,</Text>
            <Text style={styles.userName}>{user?.name || 'Explorer'} 👋</Text>
          </View>
          <TouchableOpacity style={styles.bellButton} onPress={() => router.push('/modal/notifications')}>
            <Bell size={20} color={colors.textPrimary} />
            {(dashboard?.unread_notifications_count || 0) > 0 && (
              <View style={styles.notificationBadge} />
            )}
          </TouchableOpacity>
        </View>

        {isLoading && !dashboard ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <>
            {/* Net Worth Summary */}
            <NetWorthCard
              netWorth={dashboard?.net_worth || 0}
              liquidAssets={dashboard?.liquid_assets || 0}
              monthlyIncome={dashboard?.monthly_income || 0}
              monthlyExpenses={dashboard?.monthly_expenses || 0}
              currency={user?.currency || 'BDT'}
            />

            {/* Health Score Component */}
            {dashboard?.health_score && (
              <HealthScoreBadge
                score={dashboard.health_score.score || 0}
                grade={dashboard.health_score.grade || 'N/A'}
              />
            )}

            {/* Recent Transactions Feed */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Transactions</Text>
              <TouchableOpacity
                style={styles.seeAllButton}
                onPress={() => router.push('/(tabs)/transactions')}
              >
                <Text style={styles.seeAllText}>See All</Text>
                <ArrowRight size={14} color={colors.secondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.transactionsContainer}>
              {dashboard?.recent_transactions && dashboard.recent_transactions.length > 0 ? (
                dashboard.recent_transactions.map((tx) => (
                  <TransactionItem key={tx.id || Math.random().toString()} transaction={tx} />
                ))
              ) : (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyStateText}>No recent transactions found.</Text>
                  <Text style={styles.emptyStateSubtext}>
                    Tap the + button below to log your first transaction!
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
    padding: 20,
    paddingTop: 54,
    paddingBottom: 100,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  greeting: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  userName: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  bellButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.danger,
  },
  loaderContainer: {
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.secondary,
  },
  transactionsContainer: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  emptyState: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  emptyStateSubtext: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
  },
});
