import React from "react";
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, Alert, RefreshControl, ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from "expo-router";
import { Plus, RefreshCw, Clock } from "lucide-react-native";
import { useRecurringData, useDeleteRecurring, useSettleRecurring } from "../../src/api/hooks/useRecurring";
import { RecurringItem } from "../../src/components/recurring/RecurringItem";
import { OfflineBanner } from "../../src/components/common/OfflineBanner";
import { Card } from "../../src/components/ui/Card";
import { HeaderTag } from "../../src/components/ui/HeaderTag";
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
  const [selectedFilter, setSelectedFilter] = React.useState<string>('all');
  const { data: recurringData, isLoading, refetch, isRefetching } = useRecurringData();
  const items = recurringData?.recurring || [];
  const summary = recurringData?.summary;

  const deleteMutation = useDeleteRecurring();
  const settleMutation = useSettleRecurring();

  const filterTabs = [
    { label: 'All', value: 'all' },
    { label: 'Active', value: 'active' },
    { label: 'Paused', value: 'paused' },
    { label: 'Expense', value: 'expense' },
    { label: 'Income', value: 'income' },
  ];

  const filteredItems = React.useMemo(() => {
    return items.filter((item) => {
      const isActive = item.is_active !== false && item.status !== 'paused';
      if (selectedFilter === 'active') return isActive;
      if (selectedFilter === 'paused') return !isActive;
      if (selectedFilter === 'expense') return item.type === 'expense';
      if (selectedFilter === 'income') return item.type === 'income';
      return true;
    });
  }, [items, selectedFilter]);

  const totalMonthly = summary?.monthly_outflow ?? summary?.monthly_expense ?? items.filter((i) => i.is_active !== false && i.status !== 'paused').reduce((s, i) => s + monthlyAmount(i), 0);
  const activeCount = summary?.active_count ?? items.filter((i) => i.is_active !== false && i.status !== 'paused').length;
  const pausedCount = summary?.paused_count ?? items.filter((i) => i.is_active === false || i.status === 'paused').length;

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

  const handleHistory = (item: Recurring) => {
    router.push({ pathname: "/modal/settlement-history", params: { id: item.id } });
  };

  const handleSettle = (item: Recurring) => {
    Alert.alert(
      "Settle Schedule",
      `Record settlement for ${(item as any).name ?? (item as any).title ?? "this schedule"}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Settle Now",
          onPress: () => {
            const accountId =
              (item as any).account_id || (item as any).account?.id || undefined;
            const toAccountId =
              (item as any).to_account_id || (item as any).to_account?.id || undefined;
            return settleMutation.mutate(
              {
                id: item.id!,
                payload: {
                  record_transaction: true,
                  ...(accountId ? { account_id: accountId } : {}),
                  ...(toAccountId ? { to_account_id: toAccountId } : {}),
                },
              },
              {
                onSuccess: () => Alert.alert("Success", "Settlement recorded successfully."),
                onError: (e: any) => Alert.alert("Error", e.message || "Failed to settle item."),
              }
            );
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <OfflineBanner />
      {/* Header — Identical layout to Transactions & Accounts page */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerTopRow}>
          <View>
            <HeaderTag label="AUTOMATED SCHEDULE" />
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

        {/* Filter tabs */}
        <View style={styles.filterRow}>
          {filterTabs.map((tab) => (
            <TouchableOpacity
              key={tab.value}
              style={[
                styles.filterPill,
                selectedFilter === tab.value ? styles.filterPillActive : null,
              ]}
              onPress={() => setSelectedFilter(tab.value)}
            >
              <Text
                style={[
                  styles.filterPillText,
                  selectedFilter === tab.value ? styles.filterPillTextActive : null,
                ]}
              >
                {tab.label.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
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
                <View style={styles.summaryTitleGroup}>
                  <Clock size={14} color={colors.primary} />
                  <Text style={styles.summaryTitle}>SCHEDULE SUMMARY</Text>
                </View>
                <View style={[styles.summaryBadge, { borderColor: `${colors.expense}60`, backgroundColor: `${colors.expense}15` }]}>
                  <Text style={[styles.summaryBadgeText, { color: colors.expense }]}>
                    {formatCurrency(totalMonthly)} / MO
                  </Text>
                </View>
              </View>

              <View style={styles.summaryMetricsGrid}>
                <View style={styles.metricCol}>
                  <Text style={styles.metricLabel}>EST. MONTHLY</Text>
                  <Text style={[styles.metricValue, { color: colors.expense }]}>{formatCurrency(totalMonthly)}</Text>
                </View>
                <View style={styles.metricDivider} />
                <View style={styles.metricCol}>
                  <Text style={styles.metricLabel}>ACTIVE</Text>
                  <Text style={[styles.metricValue, { color: colors.primary }]}>{activeCount}</Text>
                </View>
                <View style={styles.metricDivider} />
                <View style={styles.metricCol}>
                  <Text style={styles.metricLabel}>PAUSED</Text>
                  <Text style={[styles.metricValue, { color: pausedCount > 0 ? colors.warning : colors.textPrimary }]}>{pausedCount}</Text>
                </View>
              </View>
            </Card>
          )}

          {filteredItems.length > 0 ? (
            <View style={styles.ledgerContainer}>
              {filteredItems.map((item, index) => (
                <RecurringItem
                  key={item.id}
                  item={item}
                  isLast={index === filteredItems.length - 1}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onHistory={handleHistory}
                  onSettle={handleSettle}
                />
              ))}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyTitle}>No recurring rules found</Text>
              <Text style={styles.emptySubtitle}>
                {selectedFilter === 'all'
                  ? 'Automate subscriptions, rent, salary and other repeating transactions.'
                  : `No ${selectedFilter} recurring rules logged yet.`}
              </Text>
              {selectedFilter === 'all' && (
                <Button
                  title="ADD FIRST RULE"
                  onPress={() => router.push("/modal/recurring-form")}
                  style={styles.emptyButton}
                />
              )}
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
    marginBottom: 12,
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
  filterRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  filterPillActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  filterPillText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textMuted,
  },
  filterPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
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