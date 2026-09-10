import React from "react";
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, Alert, RefreshControl, ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from "expo-router";
import { Plus, Scale, AlertTriangle, TrendingDown } from "lucide-react-native";
import { useDebts, useDeleteDebt } from "../../src/api/hooks/useDebts";
import { DebtCard } from "../../src/components/debts/DebtCard";
import { OfflineBanner } from "../../src/components/common/OfflineBanner";
import { colors } from "../../src/theme/colors";
import { formatCurrency } from "../../src/utils/currency";
import type { Debt } from "../../src/api/client";

export default function DebtsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: debts = [], isLoading, refetch, isRefetching } = useDebts();
  const deleteMutation = useDeleteDebt();

  const totalBalance = debts.reduce((s, d) => s + Number(d.current_balance ?? 0), 0);
  const highInterestCount = debts.filter((d) => Number(d.interest_rate ?? 0) >= 15).length;
  const avgRate = debts.length > 0
    ? debts.reduce((s, d) => s + Number(d.interest_rate ?? 0), 0) / debts.length
    : 0;

  const handleDelete = (debt: Debt) => {
    Alert.alert("Delete Debt", "Remove " + debt.name + "?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () =>
          deleteMutation.mutate(debt.id!, {
            onError: (e: any) => Alert.alert("Error", e.message),
          }),
      },
    ]);
  };

  const handleEdit = (debt: Debt) => {
    router.push({ pathname: "/modal/debt-form", params: { id: debt.id } });
  };

  return (
    <View style={styles.container}>
      <OfflineBanner />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} />}
      >
        <View style={styles.headerRow}>
          <Text style={styles.title}>Debt Tracker</Text>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => router.push("/modal/debt-form")}
            accessibilityLabel="Add new debt"
            accessibilityRole="button"
          >
            <Plus size={18} color="#090D16" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <TrendingDown size={16} color={colors.expense} />
            <View>
              <Text style={styles.summaryLabel}>Total Owed</Text>
              <Text style={[styles.summaryValue, { color: colors.expense }]}>{formatCurrency(totalBalance)}</Text>
            </View>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <View>
              <Text style={styles.summaryLabel}>Avg. Rate</Text>
              <Text style={styles.summaryValue}>{avgRate.toFixed(1)}%</Text>
            </View>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            {highInterestCount > 0 && <AlertTriangle size={14} color={colors.warning} />}
            <View>
              <Text style={styles.summaryLabel}>High Interest</Text>
              <Text style={[styles.summaryValue, highInterestCount > 0 ? { color: colors.warning } : {}]}>
                {highInterestCount}
              </Text>
            </View>
          </View>
        </View>

        {highInterestCount > 0 && (
          <View style={styles.warningBanner}>
            <AlertTriangle size={14} color={colors.warning} />
            <Text style={styles.warningText}>
              {highInterestCount} debt{highInterestCount > 1 ? "s" : ""} with 15%+ interest - consider prioritizing payoff.
            </Text>
          </View>
        )}

        {isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : debts.length === 0 ? (
          <View style={styles.empty}>
            <Scale size={48} color={colors.border} />
            <Text style={styles.emptyTitle}>No debts tracked</Text>
            <Text style={styles.emptyDesc}>
              Track loans, credit cards, and other obligations to plan your payoff strategy.
            </Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push("/modal/debt-form")}>
              <Text style={styles.emptyBtnText}>Add Debt</Text>
            </TouchableOpacity>
          </View>
        ) : (
          debts.map((debt) => (
            <DebtCard key={debt.id} debt={debt} onEdit={handleEdit} onDelete={handleDelete} />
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
  summaryRow: { flexDirection: "row", backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 16, alignItems: "center" },
  summaryItem: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  summaryDivider: { width: 1, height: 30, backgroundColor: colors.border, marginHorizontal: 8 },
  summaryLabel: { fontSize: 10, color: colors.textMuted, marginBottom: 2 },
  summaryValue: { fontSize: 13, fontWeight: "700", color: colors.textPrimary },
  warningBanner: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "rgba(245,158,11,0.12)", borderWidth: 1, borderColor: "rgba(245,158,11,0.3)", borderRadius: 10, padding: 10, marginBottom: 16 },
  warningText: { fontSize: 12, color: colors.warning, flex: 1, lineHeight: 17 },
  empty: { alignItems: "center", paddingVertical: 60, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: colors.textPrimary },
  emptyDesc: { fontSize: 14, color: colors.textMuted, textAlign: "center", maxWidth: 260 },
  emptyBtn: { backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, marginTop: 8 },
  emptyBtnText: { color: "#090D16", fontWeight: "700", fontSize: 15 },
});