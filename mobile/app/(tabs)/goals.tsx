import React from "react";
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, Alert, RefreshControl, ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from "expo-router";
import { Plus, Target, TrendingUp } from "lucide-react-native";
import { useGoals, useDeleteGoal } from "../../src/api/hooks/useGoals";
import { GoalCard } from "../../src/components/goals/GoalCard";
import { OfflineBanner } from "../../src/components/common/OfflineBanner";
import { colors } from "../../src/theme/colors";
import { formatCurrency } from "../../src/utils/currency";
import type { Goal } from "../../src/api/client";

export default function GoalsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: goals = [], isLoading, refetch, isRefetching } = useGoals();
  const deleteMutation = useDeleteGoal();

  const totalTarget = goals.reduce((s, g) => s + Number(g.target_amount ?? 0), 0);
  const totalSaved = goals.reduce((s, g) => s + Number(g.current_amount ?? 0), 0);
  const completed = goals.filter((g) => Number((g as any).progress_percentage ?? g.percentage_completed ?? 0) >= 100).length;

  const handleDelete = (goal: Goal) => {
    Alert.alert("Delete Goal", "Remove " + ((goal as any).name ?? goal.title ?? "this goal") + "? This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () =>
          deleteMutation.mutate(goal.id!, {
            onError: (e: any) => Alert.alert("Error", e.message),
          }),
      },
    ]);
  };

  const handleEdit = (goal: Goal) => {
    router.push({ pathname: "/modal/goal-form", params: { id: goal.id } });
  };

  return (
    <View style={styles.container}>
      <OfflineBanner />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} />}
      >
        <View style={styles.headerRow}>
          <Text style={styles.title}>Savings Goals</Text>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => router.push("/modal/goal-form")}
            accessibilityLabel="Add new savings goal"
            accessibilityRole="button"
          >
            <Plus size={18} color="#090D16" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Target size={16} color={colors.primary} />
            <View>
              <Text style={styles.summaryLabel}>Total Target</Text>
              <Text style={styles.summaryValue}>{formatCurrency(totalTarget)}</Text>
            </View>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <TrendingUp size={16} color={colors.secondary} />
            <View>
              <Text style={styles.summaryLabel}>Total Saved</Text>
              <Text style={[styles.summaryValue, { color: colors.primary }]}>{formatCurrency(totalSaved)}</Text>
            </View>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <View>
              <Text style={styles.summaryLabel}>Completed</Text>
              <Text style={styles.summaryValue}>{completed} / {goals.length}</Text>
            </View>
          </View>
        </View>

        {isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : goals.length === 0 ? (
          <View style={styles.empty}>
            <Target size={48} color={colors.border} />
            <Text style={styles.emptyTitle}>No savings goals yet</Text>
            <Text style={styles.emptyDesc}>
              Set a goal and track your progress toward financial milestones.
            </Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push("/modal/goal-form")}>
              <Text style={styles.emptyBtnText}>Add First Goal</Text>
            </TouchableOpacity>
          </View>
        ) : (
          goals.map((goal) => (
            <GoalCard key={goal.id} goal={goal} onEdit={handleEdit} onDelete={handleDelete} />
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 100 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  title: { fontSize: 24, fontWeight: "800", color: colors.textPrimary },
  addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, justifyContent: "center", alignItems: "center" },
  summaryRow: { flexDirection: "row", backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 20, alignItems: "center" },
  summaryItem: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  summaryDivider: { width: 1, height: 30, backgroundColor: colors.border, marginHorizontal: 8 },
  summaryLabel: { fontSize: 10, color: colors.textMuted, marginBottom: 2 },
  summaryValue: { fontSize: 13, fontWeight: "700", color: colors.textPrimary },
  empty: { alignItems: "center", paddingVertical: 60, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: colors.textPrimary },
  emptyDesc: { fontSize: 14, color: colors.textMuted, textAlign: "center", maxWidth: 260 },
  emptyBtn: { backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, marginTop: 8 },
  emptyBtnText: { color: "#090D16", fontWeight: "700", fontSize: 15 },
});