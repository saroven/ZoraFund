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
import { typography } from "../../src/theme/typography";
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
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerSubtitle}>[ DEBT MANAGEMENT ]</Text>
          <Text style={styles.title}>Debt Tracker</Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push("/modal/debt-form")}
          accessibilityLabel="Add new debt"
          accessibilityRole="button"
        >
          <Plus size={14} color="#090D16" strokeWidth={2.5} />
          <Text style={styles.addBtnText}>ADD DEBT</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.headerRule} />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} />}
      >
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <TrendingDown size={14} color={colors.expense} />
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
            {highInterestCount > 0 && <AlertTriangle size={12} color={colors.warning} />}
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
            <AlertTriangle size={12} color={colors.warning} />
            <Text style={styles.warningText}>
              {highInterestCount} debt{highInterestCount > 1 ? "s" : ""} with 15%+ interest - consider prioritizing payoff.
            </Text>
          </View>
        )}

        {isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : debts.length === 0 ? (
          <View style={styles.empty}>
            <Scale size={36} color={colors.borderStrong} />
            <Text style={styles.emptyTitle}>No debts tracked</Text>
            <Text style={styles.emptyDesc}>
              Track loans, credit cards, and other obligations to plan your payoff strategy.
            </Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push("/modal/debt-form")}>
              <Text style={styles.emptyBtnText}>ADD DEBT</Text>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: colors.primary,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: colors.primaryDark,
  },
  addBtnText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: '#090D16',
  },
  content: { padding: 16, paddingBottom: 80 },
  summaryRow: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    padding: 12,
    marginBottom: 12,
    alignItems: "center",
  },
  summaryItem: { flex: 1, flexDirection: "row", alignItems: "center", gap: 6 },
  summaryDivider: { width: 1, height: 24, backgroundColor: colors.borderStrong, marginHorizontal: 6 },
  summaryLabel: { ...typography.monoPrimary.label, fontSize: 8, color: colors.textMuted, marginBottom: 1 },
  summaryValue: { ...typography.monoPrimary.sm, color: colors.textPrimary },
  warningBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(245,158,11,0.12)",
    borderWidth: 1,
    borderColor: colors.warning,
    borderRadius: 2,
    padding: 8,
    marginBottom: 12,
  },
  warningText: { ...typography.monoPrimary.tiny, color: colors.warning, flex: 1 },
  empty: { alignItems: "center", paddingVertical: 40, gap: 8 },
  emptyTitle: { ...typography.heading.md, fontSize: 16, color: colors.textPrimary },
  emptyDesc: { ...typography.body.sm, color: colors.textMuted, textAlign: "center", maxWidth: 260 },
  emptyBtn: { backgroundColor: colors.primary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 2, marginTop: 4 },
  emptyBtnText: { ...typography.monoPrimary.label, color: "#090D16", fontSize: 10 },
});