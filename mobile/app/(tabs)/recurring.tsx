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
import { typography } from "../../src/theme/typography";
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
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerSubtitle}>[ AUTOMATED SCHEDULE ]</Text>
          <Text style={styles.title}>Recurring Rules</Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push("/modal/recurring-form")}
          accessibilityLabel="Add new recurring rule"
          accessibilityRole="button"
        >
          <Plus size={14} color="#090D16" strokeWidth={2.5} />
          <Text style={styles.addBtnText}>ADD RULE</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.headerRule} />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} />}
      >
        <View style={styles.summaryRow}>
          <View style={{ alignItems: "center" }}>
            <Text style={styles.summaryLabel}>ACTIVE RULES</Text>
            <Text style={styles.summaryValue}>{items.filter((i) => i.is_active !== false).length}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={{ alignItems: "center" }}>
            <Text style={styles.summaryLabel}>EST. MONTHLY</Text>
            <Text style={[styles.summaryValue, { color: colors.expense }]}>{formatCurrency(totalMonthly)}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={{ alignItems: "center" }}>
            <Text style={styles.summaryLabel}>PAUSED</Text>
            <Text style={styles.summaryValue}>{items.filter((i) => i.is_active === false).length}</Text>
          </View>
        </View>

        {isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : items.length === 0 ? (
          <View style={styles.empty}>
            <RefreshCw size={36} color={colors.borderStrong} />
            <Text style={styles.emptyTitle}>No recurring rules</Text>
            <Text style={styles.emptyDesc}>
              Automate subscriptions, rent, salary and other repeating transactions.
            </Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push("/modal/recurring-form")}>
              <Text style={styles.emptyBtnText}>ADD RULE</Text>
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
    marginBottom: 14,
    alignItems: "center",
    justifyContent: "space-around",
  },
  summaryLabel: { ...typography.monoPrimary.label, fontSize: 8, color: colors.textMuted, marginBottom: 1 },
  summaryValue: { ...typography.monoPrimary.sm, color: colors.textPrimary },
  summaryDivider: { width: 1, height: 24, backgroundColor: colors.borderStrong },
  listCard: { backgroundColor: colors.surface, borderRadius: 2, borderWidth: 1.5, borderColor: colors.borderStrong, overflow: "hidden" },
  empty: { alignItems: "center", paddingVertical: 40, gap: 8 },
  emptyTitle: { ...typography.heading.md, fontSize: 16, color: colors.textPrimary },
  emptyDesc: { ...typography.body.sm, color: colors.textMuted, textAlign: "center", maxWidth: 260 },
  emptyBtn: { backgroundColor: colors.primary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 2, marginTop: 4 },
  emptyBtnText: { ...typography.monoPrimary.label, color: "#090D16", fontSize: 10 },
});