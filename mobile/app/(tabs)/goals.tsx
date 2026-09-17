import React from "react";
import {
  View, Text, FlatList, StyleSheet, Platform,
  TouchableOpacity, RefreshControl, ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from "expo-router";
import { Plus, Target } from "lucide-react-native";
import { useGoals, useDeleteGoal } from "../../src/api/hooks/useGoals";
import { GoalCard } from "../../src/components/goals/GoalCard";
import { OfflineBanner } from "../../src/components/common/OfflineBanner";
import { Card } from "../../src/components/ui/Card";
import { HeaderTag } from "../../src/components/ui/HeaderTag";
import { Button } from "../../src/components/ui/Button";
import { colors } from "../../src/theme/colors";
import { typography } from "../../src/theme/typography";
import { TAB_SCROLL_PADDING_BOTTOM } from "../../src/theme/layout";
import { useCurrency } from "../../src/hooks/useCurrency";
import { useToastStore } from "../../src/store/toastStore";
import { getErrorMessage } from "../../src/utils/errorMessage";
import type { Goal } from "../../src/api/client";

export default function GoalsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { format, currency } = useCurrency();
  const { data: goals = [], isLoading, refetch, isRefetching } = useGoals();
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
      title: "Delete Goal",
      message: "Are you sure you want to remove " + (goal.name ?? "this goal") + "?",
      confirmText: "DELETE",
      isDestructive: true,
      onConfirm: () =>
        deleteMutation.mutate(goal.id!, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: "success",
              title: "Goal Deleted",
              message: `"${goal.name || 'Goal'}" was deleted.`,
            });
          },
          onError: (e: unknown) =>
            useToastStore.getState().showToast({
              type: "error",
              title: "Delete Failed",
              message: getErrorMessage(e, "Failed to delete goal."),
            }),
        }),
    });
  };

  const handleEdit = (goal: Goal) => {
    router.push({ pathname: "/modal/goal-form", params: { id: goal.id } });
  };

  const handlePress = (goal: Goal) => {
    router.push({ pathname: '/modal/goal-detail', params: { id: goal.id } });
  };

  return (
    <View style={styles.container}>
      <OfflineBanner />
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerLeft}>
          <HeaderTag label="SAVINGS TARGETS" />
          <Text style={styles.title}>Goal Trackers</Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push("/modal/goal-form")}
          activeOpacity={0.8}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Add new savings goal"
          accessibilityRole="button"
        >
          <Plus size={14} color={colors.textInverse} strokeWidth={2.5} />
          <Text style={styles.addBtnText}>ADD GOAL</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.headerRule} />

      {isLoading && goals.length === 0 ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={goals}
          keyExtractor={(goal) => goal.id ?? `goal-${goal.name}`}
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} colors={[colors.primary]} />}
          ListHeaderComponent={
            goals && goals.length > 0 ? (
              <Card style={styles.summaryCard}>
                <View style={styles.summaryTopRow}>
                  <View style={styles.summaryTitleGroup}>
                    <Target size={14} color={colors.primary} />
                    <Text style={styles.summaryTitle}>TOTAL SAVINGS PROGRESS</Text>
                  </View>
                  <View style={[styles.summaryBadge, { borderColor: `${colors.primary}60`, backgroundColor: `${colors.primary}15` }]}>
                    <Text style={[styles.summaryBadgeText, { color: colors.primary }]}>
                      {overallPct}% SAVED
                    </Text>
                  </View>
                </View>

                <View style={styles.poolTrack}>
                  <View
                    style={[
                      styles.poolFill,
                      {
                        width: `${overallPct}%`,
                      },
                    ]}
                  />
                </View>

                <View style={styles.summaryMetricsGrid}>
                  <View style={styles.metricCol}>
                    <Text style={styles.metricLabel}>CURRENT SAVED</Text>
                    <Text style={[styles.metricValue, { color: colors.primary }]}>{format(totalSaved)}</Text>
                  </View>
                  <View style={styles.metricDivider} />
                  <View style={styles.metricCol}>
                    <Text style={styles.metricLabel}>TARGET POOL</Text>
                    <Text style={styles.metricValue}>{format(totalTarget)}</Text>
                  </View>
                  <View style={styles.metricDivider} />
                  <View style={styles.metricCol}>
                    <Text style={styles.metricLabel}>COMPLETED</Text>
                    <Text style={styles.metricValue}>{completed}/{goals.length}</Text>
                  </View>
                </View>
              </Card>
            ) : null
          }
          renderItem={({ item: goal }) => (
            <GoalCard goal={goal} currency={currency} onPress={handlePress} onEdit={handleEdit} onDelete={handleDelete} />
          )}
          ListEmptyComponent={
            <Card style={styles.emptyCard}>
              <View style={styles.emptyIconBox}>
                <Target size={36} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>No Savings Goals Created</Text>
              <Text style={styles.emptyDesc}>
                Set up dedicated targets for your emergency funds, big purchases, or long-term financial milestones.
              </Text>
              <Button
                title="SET FIRST SAVINGS GOAL"
                onPress={() => router.push("/modal/goal-form")}
                style={{ marginTop: 12 }}
              />
            </Card>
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
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerRule: {
    height: 2,
    backgroundColor: colors.borderStrong,
  },
  headerLeft: {
    flex: 1,
  },
  headerSubtitle: {
    ...typography.monoPrimary.label,
    fontSize: 9,
    color: colors.textMuted,
    marginBottom: 2,
  },
  title: {
    ...typography.display.lg,
    fontSize: 22,
    color: colors.textPrimary,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 2,
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: colors.primaryDark,
  },
  addBtnText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textInverse,
  },
  content: {
    padding: 16,
    paddingBottom: TAB_SCROLL_PADDING_BOTTOM,
  },
  summaryCard: {
    padding: 12,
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
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textPrimary,
  },
  summaryBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 2,
    borderWidth: 1,
  },
  summaryBadgeText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    fontWeight: '700',
  },
  poolTrack: {
    height: 6,
    backgroundColor: colors.background,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: 'hidden',
    marginBottom: 10,
  },
  poolFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 1,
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
    height: 22,
    backgroundColor: colors.borderStrong,
  },
  metricLabel: {
    ...typography.monoPrimary.tiny,
    fontSize: 8.5,
    color: colors.textMuted,
    marginBottom: 2,
  },
  metricValue: {
    ...typography.monoPrimary.sm,
    fontSize: 11.5,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  summaryMetricText: {
    ...typography.monoPrimary.label,
    fontSize: 9,
    color: colors.textMuted,
  },
  emptyCard: {
    alignItems: "center",
    padding: 32,
    marginTop: 10,
  },
  emptyIconBox: {
    width: 56,
    height: 56,
    borderRadius: 2,
    backgroundColor: `${colors.primary}15`,
    borderWidth: 1,
    borderColor: `${colors.primary}40`,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyTitle: {
    ...typography.heading.md,
    fontSize: 16,
    color: colors.textPrimary,
    marginBottom: 6,
    textAlign: "center",
  },
  emptyDesc: {
    ...typography.body.sm,
    color: colors.textMuted,
    textAlign: "center",
    maxWidth: 260,
    marginBottom: 12,
  },
});