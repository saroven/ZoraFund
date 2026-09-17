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
import { Plus, Target } from 'lucide-react-native';
import { useGoals, useDeleteGoal } from '../../src/api/hooks/useGoals';
import { GoalCard } from '../../src/components/goals/GoalCard';
import { OfflineBanner } from '../../src/components/common/OfflineBanner';
import { Card } from '../../src/components/ui/Card';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { Progress } from '../../src/components/ui/Progress';
import { LoadingState, ErrorState, EmptyState } from '../../src/components/ui/QueryState';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { TAB_SCROLL_PADDING_BOTTOM } from '../../src/theme/layout';
import { useCurrency } from '../../src/hooks/useCurrency';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';
import type { Goal } from '../../src/api/client';

export default function GoalsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { currency } = useCurrency();
  const { data: goals = [], isLoading, isError, error, refetch, isRefetching } = useGoals();
  const deleteMutation = useDeleteGoal();

  const totalTarget = goals.reduce((s, g) => s + Number(g.target_amount ?? 0), 0);
  const totalSaved = goals.reduce((s, g) => s + Number(g.current_amount ?? 0), 0);
  const overallPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;

  const completed = goals.filter((g) => {
    const cur = Number(g.current_amount ?? 0);
    const tgt = Number(g.target_amount ?? 1);
    return (cur / tgt) >= 1 || Number(g.progress_percentage ?? 0) >= 100;
  }).length;

  const handleDelete = (goal: Goal) => {
    if (!goal.id) return;
    useToastStore.getState().showConfirm({
      title: 'Delete Goal',
      message: 'Are you sure you want to remove ' + (goal.name ?? 'this goal') + '?',
      confirmText: 'Delete',
      isDestructive: true,
      onConfirm: () =>
        deleteMutation.mutate(goal.id!, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Goal Deleted',
              message: `"${goal.name || 'Goal'}" was deleted.`,
            });
          },
          onError: (e: unknown) =>
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Delete Failed',
              message: getErrorMessage(e, 'Failed to delete goal.'),
            }),
        }),
    });
  };

  const handleEdit = (goal: Goal) => {
    router.push({ pathname: '/modal/goal-form', params: { id: goal.id } });
  };

  const handlePress = (goal: Goal) => {
    router.push({ pathname: '/modal/goal-detail', params: { id: goal.id } });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <OfflineBanner />
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerLeft}>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>Savings Targets</Text>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Goals</Text>
        </View>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.brandPrimary }]}
          onPress={() => router.push('/modal/goal-form')}
          activeOpacity={0.8}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Add new savings goal"
          accessibilityRole="button"
        >
          <Plus size={14} color={colors.brandPrimaryText} strokeWidth={2.5} />
          <Text style={[styles.addBtnText, { color: colors.brandPrimaryText }]}>New Goal</Text>
        </TouchableOpacity>
      </View>
      <View style={[styles.headerRule, { backgroundColor: colors.borderSubtle }]} />

      {isLoading && goals.length === 0 ? (
        <LoadingState message="Loading goals..." />
      ) : isError && goals.length === 0 ? (
        <ErrorState
          message={getErrorMessage(error, 'Could not load your goals.')}
          onRetry={() => refetch()}
        />
      ) : (
        <FlatList
          data={goals}
          keyExtractor={(goal) => goal.id ?? `goal-${goal.name}`}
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
            goals && goals.length > 0 ? (
              <Card style={[styles.summaryCard, { borderColor: colors.borderSubtle }]}>
                <View style={styles.summaryTopRow}>
                  <View style={styles.summaryTitleGroup}>
                    <Target size={15} color={colors.primary} />
                    <Text style={[styles.summaryTitle, { color: colors.textPrimary }]}>
                      Total Savings Progress
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.summaryBadge,
                      { borderColor: `${colors.primary}40`, backgroundColor: `${colors.primary}15` },
                    ]}
                  >
                    <Text style={[styles.summaryBadgeText, { color: colors.primary }]}>
                      {overallPct}% Saved
                    </Text>
                  </View>
                </View>

                <Progress
                  value={totalSaved}
                  max={totalTarget}
                  tone="income"
                  height={6}
                  style={styles.poolProgress}
                />

                <View style={styles.summaryMetricsGrid}>
                  <View style={styles.metricCol}>
                    <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Current Saved</Text>
                    <MoneyText value={totalSaved} currency={currency} variant="sm" tone="income" />
                  </View>
                  <View style={[styles.metricDivider, { backgroundColor: colors.borderSubtle }]} />
                  <View style={styles.metricCol}>
                    <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Target Pool</Text>
                    <MoneyText value={totalTarget} currency={currency} variant="sm" tone="neutral" />
                  </View>
                  <View style={[styles.metricDivider, { backgroundColor: colors.borderSubtle }]} />
                  <View style={styles.metricCol}>
                    <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Completed</Text>
                    <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
                      {completed} / {goals.length}
                    </Text>
                  </View>
                </View>
              </Card>
            ) : null
          }
          renderItem={({ item: goal }) => (
            <GoalCard
              goal={goal}
              currency={currency}
              onPress={handlePress}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              title="No Savings Goals"
              message="Set up dedicated targets for emergency funds, big purchases, or long-term financial milestones."
              actionText="Create First Goal"
              onAction={() => router.push('/modal/goal-form')}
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
    marginBottom: 10,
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
  summaryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  summaryBadgeText: {
    ...typography.body.xs,
    fontWeight: '600',
  },
  poolProgress: {
    marginBottom: 12,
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
});