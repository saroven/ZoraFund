import React from "react";
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, Alert, RefreshControl, ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from "expo-router";
import { Plus, RefreshCw, Clock } from "lucide-react-native";
import { useRecurring, useDeleteRecurring } from "../../src/api/hooks/useRecurring";
import { RecurringItem } from "../../src/components/recurring/RecurringItem";
import { OfflineBanner } from "../../src/components/common/OfflineBanner";
import { Card } from "../../src/components/ui/Card";
import { Button } from "../../src/components/ui/Button";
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
  const activeCount = items.filter((i) => i.is_active !== false).length;
  const pausedCount = items.filter((i) => i.is_active === false).length;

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
      {/* Header — Identical layout to Transactions & Accounts page */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerTopRow}>
          <View>
            <Text style={styles.headerSubtitle}>[ AUTOMATED SCHEDULE ]</Text>
            <Text style={styles.title}>Recurring Rules</Text>
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => router.push("/modal/recurring-form")}
            activeOpacity={0.8}
            accessibilityLabel="Add new recurring rule"
            accessibilityRole="button"
          >
            <Plus size={15} color={colors.textInverse} />
            <Text style={styles.addButtonText}>ADD RULE</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Hard bottom rule */}
      <View style={styles.headerRule} />

      {isLoading && items.length === 0 ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} colors={[colors.primary]} />}
        >
          {items.length > 0 && (
            <Card style={styles.summaryCard}>
              <View style={styles.summaryTopRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Clock size={14} color={colors.primary} />
                  <Text style={styles.summaryTitle}>SCHEDULE SUMMARY</Text>
                </View>
                <Text style={styles.summaryPercent}>
                  {activeCount} ACTIVE
                </Text>
              </View>

              <View style={styles.summaryMetricsRow}>
                <Text style={styles.summaryMetricText}>
                  Est. Monthly: <Text style={{ color: colors.expense, fontWeight: '700' }}>{formatCurrency(totalMonthly)}</Text>
                </Text>
                <Text style={styles.summaryMetricText}>
                  Active: <Text style={{ color: colors.primary, fontWeight: '700' }}>{activeCount}</Text>
                </Text>
                <Text style={styles.summaryMetricText}>
                  Paused: <Text style={{ color: colors.warning, fontWeight: '700' }}>{pausedCount}</Text>
                </Text>
              </View>
            </Card>
          )}

          {items.length > 0 ? (
            <View style={styles.ledgerContainer}>
              {items.map((item) => (
                <RecurringItem key={item.id} item={item} onEdit={handleEdit} onDelete={handleDelete} />
              ))}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyTitle}>No recurring rules logged</Text>
              <Text style={styles.emptySubtitle}>
                Automate subscriptions, rent, salary and other repeating transactions.
              </Text>
              <Button
                title="ADD FIRST RULE"
                onPress={() => router.push("/modal/recurring-form")}
                style={styles.emptyButton}
              />
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  // ── Header — Identical to Transactions & Accounts screen ──────────
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: colors.background,
  },
  headerRule: {
    height: 2,
    backgroundColor: colors.borderStrong,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  headerSubtitle: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    marginBottom: 2,
  },
  title: {
    ...typography.display.lg,
    fontSize: 22,
    color: colors.textPrimary,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.primary,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: colors.primaryDark,
  },
  addButtonText: {
    ...typography.monoPrimary.label,
    color: colors.textInverse,
    fontSize: 10,
    letterSpacing: 1.2,
  },

  listContent: { padding: 16, paddingBottom: 110 },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // ── Summary Card — Identical to Transactions & Accounts page ──────
  summaryCard: {
    padding: 12,
    marginBottom: 12,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  summaryTitle: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textPrimary,
  },
  summaryPercent: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
  },
  summaryMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryMetricText: {
    ...typography.monoPrimary.label,
    fontSize: 9,
    color: colors.textMuted,
  },

  // ── Ledger Container — Identical to Transactions & Accounts page ──
  ledgerContainer: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 2,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },

  emptyContainer: { paddingVertical: 60, alignItems: 'center' },
  emptyTitle: { ...typography.heading.md, fontSize: 16, color: colors.textPrimary },
  emptySubtitle: { ...typography.body.sm, color: colors.textMuted, marginTop: 4, textAlign: 'center', marginBottom: 14 },
  emptyButton: { minWidth: 200 },
});