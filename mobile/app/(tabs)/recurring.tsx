import React, { useState } from "react";
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, Alert, RefreshControl, ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from "expo-router";
import { Plus, RefreshCw } from "lucide-react-native";
import { useRecurring, useDeleteRecurring } from "../../src/api/hooks/useRecurring";
import { RecurringItem } from "../../src/components/recurring/RecurringItem";
import { OfflineBanner } from "../../src/components/common/OfflineBanner";
import { colors } from "../../src/theme/colors";
import { formatCurrency } from "../../src/utils/currency";
import type { Recurring } from "../../src/api/client";

const MULTIPLIERS: Record<string, number> = {
  daily: 30, weekly: 4.33, biweekly: 2.17, monthly: 1, quarterly: 0.33, yearly: 0.083,
};

function monthlyAmount(item: Recurring): number {
  return Number(item.amount ?? 0) * (MULTIPLIERS[item.frequency ?? "monthly"] ?? 1);
}

export default function RecurringScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: items = [], isLoading, refetch, isRefetching } = useRecurring();
  const deleteMutation = useDeleteRecurring();

  const totalMonthly = items.filter((i) => i.is_active !== false).reduce((s, i) => s + monthlyAmount(i), 0);

  const handleDelete = (item: Recurring) => {
    Alert.alert("Delete Rule", "Remove " + ((item as any).name ?? item.title ?? "this rule") + "?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () =>
          deleteMutation.mutate(item.id!, {
            onError: (e: any) => Alert.alert("Error", e.message || "Failed to delete recurring rule."),
          }),
      },
    ]);
  };

  const handleEdit = (item: Recurring) => {
    router.push({ pathname: "/modal/recurring-form", params: { id: item.id } });
  };

  return (
    <View style={styles.container}>
      <OfflineBanner />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} />}
      >
        <View style={styles.headerRow}>
          <Text style={styles.title}>Recurring</Text>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => router.push("/modal/recurring-form")}
            accessibilityLabel="Add new recurring rule"
            accessibilityRole="button"
          >
            <Plus size={18} color="#090D16" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>

        <View style={styles.summaryRow}>
          <View>
            <Text style={styles.summaryLabel}>Active Rules</Text>
            <Text style={styles.summaryValue}>{items.filter((i) => i.is_active !== false).length}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View>
            <Text style={styles.summaryLabel}>Est. Monthly Total</Text>
            <Text style={[styles.summaryValue, { color: colors.expense }]}>{formatCurrency(totalMonthly)}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View>
            <Text style={styles.summaryLabel}>Paused</Text>
            <Text style={styles.summaryValue}>{items.filter((i) => i.is_active === false).length}</Text>
          </View>
        </View>

        {isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : items.length === 0 ? (
          <View style={styles.empty}>
            <RefreshCw size={48} color={colors.border} />
            <Text style={styles.emptyTitle}>No recurring rules</Text>
            <Text style={styles.emptyDesc}>
              Automate subscriptions, rent, salary and other repeating transactions.
            </Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push("/modal/recurring-form")}>
              <Text style={styles.emptyBtnText}>Add Rule</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.listCard}>
            {items.map((item) => (
              <RecurringItem key={item.id} item={item} onEdit={handleEdit} onDelete={handleDelete} />
            ))}
          </View>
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
  summaryRow: { flexDirection: "row", backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 20, alignItems: "center", justifyContent: "space-around" },
  summaryLabel: { fontSize: 10, color: colors.textMuted, marginBottom: 2, textAlign: "center" },
  summaryValue: { fontSize: 15, fontWeight: "700", color: colors.textPrimary, textAlign: "center" },
  summaryDivider: { width: 1, height: 30, backgroundColor: colors.border },
  listCard: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
  empty: { alignItems: "center", paddingVertical: 60, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: colors.textPrimary },
  emptyDesc: { fontSize: 14, color: colors.textMuted, textAlign: "center", maxWidth: 260 },
  emptyBtn: { backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, marginTop: 8 },
  emptyBtnText: { color: "#090D16", fontWeight: "700", fontSize: 15 },
});