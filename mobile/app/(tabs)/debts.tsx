import React from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Platform,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Plus, AlertTriangle, TrendingDown, Calculator } from 'lucide-react-native';
import { useDebts, useDeleteDebt } from '../../src/api/hooks/useDebts';
import { DebtCard } from '../../src/components/debts/DebtCard';
import { OfflineBanner } from '../../src/components/common/OfflineBanner';
import { Card } from '../../src/components/ui/Card';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { LoadingState, ErrorState, EmptyState } from '../../src/components/ui/QueryState';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { TAB_SCROLL_PADDING_BOTTOM } from '../../src/theme/layout';
import { useCurrency } from '../../src/hooks/useCurrency';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';
import type { Debt } from '../../src/api/client';

export default function DebtsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { currency } = useCurrency();
  const { data: debts = [], isLoading, isError, error, refetch, isRefetching } = useDebts();
  const deleteMutation = useDeleteDebt();

  const totalBalance = debts.reduce((s, d) => s + Number(d.current_balance ?? 0), 0);
  const highInterestCount = debts.filter((d) => Number(d.interest_rate ?? 0) >= 15).length;
  const avgRate = debts.length > 0
    ? debts.reduce((s, d) => s + Number(d.interest_rate ?? 0), 0) / debts.length
    : 0;

  const handleDelete = (debt: Debt) => {
    if (!debt.id) return;
    useToastStore.getState().showConfirm({
      title: 'Delete Debt',
      message: 'Are you sure you want to remove ' + (debt.name ?? 'this debt') + '?',
      confirmText: 'Delete',
      isDestructive: true,
      onConfirm: () =>
        deleteMutation.mutate(debt.id!, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Debt Deleted',
              message: `"${debt.name || 'Debt'}" was deleted.`,
            });
          },
          onError: (e: unknown) =>
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Delete Failed',
              message: getErrorMessage(e, 'Failed to delete debt.'),
            }),
        }),
    });
  };

  const handleEdit = (debt: Debt) => {
    router.push({ pathname: '/modal/debt-form', params: { id: debt.id } });
  };

  const handlePress = (debt: Debt) => {
    router.push({ pathname: '/modal/debt-detail', params: { id: debt.id } });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <OfflineBanner />
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerLeft}>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>Debt Obligations</Text>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Debts</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity
            style={[styles.simBtn, { borderColor: colors.borderSubtle, backgroundColor: colors.surface }]}
            onPress={() => router.push('/modal/debt-simulator')}
            activeOpacity={0.8}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Open payoff simulator"
            accessibilityRole="button"
          >
            <Calculator size={14} color={colors.primary} strokeWidth={2} />
            <Text style={[styles.simBtnText, { color: colors.primary }]}>Simulator</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: colors.brandPrimary }]}
            onPress={() => router.push('/modal/debt-form')}
            activeOpacity={0.8}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Add new debt"
            accessibilityRole="button"
          >
            <Plus size={14} color={colors.brandPrimaryText} strokeWidth={2.5} />
            <Text style={[styles.addBtnText, { color: colors.brandPrimaryText }]}>New Debt</Text>
          </TouchableOpacity>
        </View>
      </View>
      <View style={[styles.headerRule, { backgroundColor: colors.borderSubtle }]} />

      {isLoading && debts.length === 0 ? (
        <LoadingState message="Loading debts..." />
      ) : isError && debts.length === 0 ? (
        <ErrorState
          message={getErrorMessage(error, 'Could not load your debts.')}
          onRetry={() => refetch()}
        />
      ) : (
        <FlatList
          data={debts}
          keyExtractor={(debt) => debt.id ?? `debt-${debt.name}`}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListHeaderComponent={
            <>
              {debts && debts.length > 0 ? (
                <Card style={[styles.summaryCard, { borderColor: colors.borderSubtle }]}>
                  <View style={styles.summaryTopRow}>
                    <View style={styles.summaryTitleGroup}>
                      <TrendingDown size={15} color={colors.expense} />
                      <Text style={[styles.summaryTitle, { color: colors.textPrimary }]}>
                        Total Debt Outstanding
                      </Text>
                    </View>
                    <MoneyText
                      value={totalBalance}
                      currency={currency}
                      variant="md"
                      tone="expense"
                    />
                  </View>

                  <View style={styles.summaryMetricsGrid}>
                    <View style={styles.metricCol}>
                      <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Avg. APR</Text>
                      <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
                        {avgRate.toFixed(1)}%
                      </Text>
                    </View>
                    <View style={[styles.metricDivider, { backgroundColor: colors.borderSubtle }]} />
                    <View style={styles.metricCol}>
                      <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>High Interest</Text>
                      <Text
                        style={[
                          styles.metricValue,
                          { color: highInterestCount > 0 ? colors.warning : colors.textPrimary },
                        ]}
                      >
                        {highInterestCount}
                      </Text>
                    </View>
                    <View style={[styles.metricDivider, { backgroundColor: colors.borderSubtle }]} />
                    <View style={styles.metricCol}>
                      <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Total Debts</Text>
                      <Text style={[styles.metricValue, { color: colors.textPrimary }]}>{debts.length}</Text>
                    </View>
                  </View>
                </Card>
              ) : null}

              {highInterestCount > 0 && (
                <View
                  style={[
                    styles.warningBanner,
                    { backgroundColor: `${colors.warning}12`, borderColor: `${colors.warning}40` },
                  ]}
                >
                  <AlertTriangle size={14} color={colors.warning} />
                  <Text style={[styles.warningText, { color: colors.warning }]}>
                    {highInterestCount} debt{highInterestCount > 1 ? 's' : ''} with 15%+ interest — consider prioritizing payoff.
                  </Text>
                </View>
              )}
            </>
          }
          renderItem={({ item: debt }) => (
            <DebtCard
              debt={debt}
              currency={currency}
              onPress={handlePress}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              title="No Debts Tracked"
              message="Track loans, credit cards, and other obligations to plan your payoff strategy."
              actionText="Add First Debt"
              onAction={() => router.push('/modal/debt-form')}
            />
          }
          removeClippedSubviews={Platform.OS !== 'web'}
          initialNumToRender={12}
          maxToRenderPerBatch={15}
          windowSize={7}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerRule: {
    height: 1,
  },
  headerLeft: {
    flex: 1,
  },
  headerSubtitle: {
    ...typography.body.sm,
    fontSize: 12,
    marginBottom: 2,
  },
  title: {
    ...typography.display.lg,
    fontSize: 22,
    fontWeight: '700',
  },
  simBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 1,
  },
  simBtnText: {
    ...typography.body.sm,
    fontWeight: '600',
    fontSize: 12,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 6,
  },
  addBtnText: {
    ...typography.body.sm,
    fontWeight: '600',
    fontSize: 12,
  },
  content: {
    padding: 16,
    paddingBottom: TAB_SCROLL_PADDING_BOTTOM,
  },
  summaryCard: {
    padding: 14,
    marginBottom: 12,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summaryTitle: {
    ...typography.heading.sm,
    fontSize: 13,
  },
  summaryMetricsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  metricCol: {
    flex: 1,
    alignItems: 'center',
  },
  metricDivider: {
    width: 1,
    height: 24,
  },
  metricLabel: {
    ...typography.body.xs,
    fontSize: 11,
    marginBottom: 2,
  },
  metricValue: {
    ...typography.tabular.sm,
    fontWeight: '600',
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 6,
    borderWidth: 1,
    marginBottom: 12,
  },
  warningText: {
    ...typography.body.sm,
    flex: 1,
  },
});