import React from "react";
import {
  View, Text, FlatList, StyleSheet, Platform,
  TouchableOpacity, RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from "expo-router";
import { Plus, Clock, Flame, AlertTriangle, ChevronDown, ChevronUp } from "lucide-react-native";
import { useRecurringData, useDeleteRecurring, useSettleRecurring, useRecurringAudit, usePauseStaleRecurring } from "../../src/api/hooks/useRecurring";
import { RecurringItem } from "../../src/components/recurring/RecurringItem";
import { OfflineBanner } from "../../src/components/common/OfflineBanner";
import { Card } from "../../src/components/ui/Card";
import { HeaderTag } from "../../src/components/ui/HeaderTag";
import { LoadingState, ErrorState, EmptyState } from "../../src/components/ui/QueryState";
import { colors } from "../../src/theme/colors";
import { typography } from "../../src/theme/typography";
import { TAB_SCROLL_PADDING_BOTTOM } from "../../src/theme/layout";
import { useCurrency } from "../../src/hooks/useCurrency";
import { useToastStore } from "../../src/store/toastStore";
import { getErrorMessage } from "../../src/utils/errorMessage";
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
  const { format, currency } = useCurrency();
  const [selectedFilter, setSelectedFilter] = React.useState<string>('all');
  const { data: recurringData, isLoading, isError, error, refetch, isRefetching } = useRecurringData();
  const { data: audit, refetch: refetchAudit, isRefetching: isRefetchingAudit } = useRecurringAudit();
  const [isAuditExpanded, setIsAuditExpanded] = React.useState(false);
  const items = recurringData?.recurring || [];
  const summary = recurringData?.summary;

  const deleteMutation = useDeleteRecurring();
  const settleMutation = useSettleRecurring();
  const pauseStaleMutation = usePauseStaleRecurring();

  const staleSubIds = React.useMemo(
    () => new Set(audit?.subscriptions?.filter((s) => s.stale).map((s) => s.id) ?? []),
    [audit]
  );

  const handlePauseAllStale = () => {
    if (!audit?.stale_count) return;
    useToastStore.getState().showConfirm({
      title: "Pause Stale Subscriptions",
      message: `Pause all ${audit.stale_count} dormant subscription(s)? You can resume any rule later.`,
      confirmText: "Pause All",
      cancelText: "Cancel",
      onConfirm: () => {
        pauseStaleMutation.mutate(undefined, {
          onSuccess: (res) => {
            const count = res?.data?.paused_count ?? audit.stale_count;
            useToastStore.getState().showToast({
              type: "success",
              title: "Subscriptions Paused",
              message: `Paused ${count} dormant subscription(s).`,
            });
          },
          onError: (e: unknown) => {
            useToastStore.getState().showToast({
              type: "error",
              title: "Error",
              message: getErrorMessage(e, "Failed to pause stale subscriptions."),
            });
          },
        });
      },
    });
  };

  const filterTabs = [
    { label: 'All', value: 'all' },
    { label: 'Active', value: 'active' },
    { label: 'Expense', value: 'expense' },
    ...(audit?.stale_count ? [{ label: `Stale (${audit.stale_count})`, value: 'stale' }] : []),
    { label: 'Paused', value: 'paused' },
    { label: 'Income', value: 'income' },
  ];

  const filteredItems = React.useMemo(() => {
    return items.filter((item) => {
      const isActive = item.status !== 'paused';
      if (selectedFilter === 'active') return isActive;
      if (selectedFilter === 'paused') return !isActive;
      if (selectedFilter === 'expense') return item.type === 'expense';
      if (selectedFilter === 'income') return item.type === 'income';
      if (selectedFilter === 'stale') return Boolean(item.id && staleSubIds.has(item.id));
      return true;
    });
  }, [items, selectedFilter, staleSubIds]);

  const totalMonthly = summary?.monthly_outflow ?? items.filter((i) => i.status !== 'paused').reduce((s, i) => s + monthlyAmount(i), 0);
  const activeCount = summary?.active_count ?? items.filter((i) => i.status !== 'paused').length;
  const pausedCount = summary?.paused_count ?? items.filter((i) => i.status === 'paused').length;

  const handleDelete = (item: Recurring) => {
    if (!item.id) return;
    useToastStore.getState().showConfirm({
      title: "Delete Rule",
      message: "Remove " + (item.name ?? "this rule") + "?",
      confirmText: "DELETE",
      isDestructive: true,
      onConfirm: () =>
        deleteMutation.mutate(item.id!, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: "success",
              title: "Rule Deleted",
              message: `"${item.name || 'Rule'}" was removed.`,
            });
          },
          onError: (e: unknown) =>
            useToastStore.getState().showToast({
              type: "error",
              title: "Delete Failed",
              message: getErrorMessage(e, "Failed to delete recurring rule."),
            }),
        }),
    });
  };

  const handleEdit = (item: Recurring) => {
    router.push({ pathname: "/modal/recurring-form", params: { id: item.id } });
  };

  const handleHistory = (item: Recurring) => {
    router.push({ pathname: "/modal/settlement-history", params: { id: item.id } });
  };

  const handleSettle = (item: Recurring) => {
    useToastStore.getState().showConfirm({
      title: "Settle Schedule",
      message: `Record settlement for ${item.name ?? "this schedule"}?`,
      confirmText: "Settle Now",
      cancelText: "Cancel",
      onConfirm: () => {
        const accountId = item.account?.id || undefined;
        settleMutation.mutate(
          {
            id: item.id!,
            payload: {
              record_transaction: true,
              ...(accountId ? { account_id: accountId } : {}),
            },
          },
          {
            onSuccess: () =>
              useToastStore.getState().showToast({
                type: "success",
                title: "Settlement Recorded",
                message: "Settlement recorded successfully.",
              }),
            onError: (e: unknown) =>
              useToastStore.getState().showToast({
                type: "error",
                title: "Error",
                message: getErrorMessage(e, "Failed to settle item."),
              }),
          }
        );
      },
    });
  };

  return (
    <View style={styles.container}>
      <OfflineBanner />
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

      <View style={styles.headerRule} />

      {isLoading && items.length === 0 ? (
        <LoadingState message="LOADING RECURRING RULES" />
      ) : isError && items.length === 0 ? (
        <ErrorState
          message={getErrorMessage(error, "Could not load recurring rules.")}
          onRetry={() => refetch()}
        />
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item.id ?? `recurring-${item.name}`}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching || isRefetchingAudit}
              onRefresh={() => {
                refetch();
                refetchAudit();
              }}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListHeaderComponent={
            <>
              {items.length > 0 && (
                <Card style={styles.summaryCard}>
                  <View style={styles.summaryTopRow}>
                    <View style={styles.summaryTitleGroup}>
                      <Clock size={14} color={colors.primary} />
                      <Text style={styles.summaryTitle}>SCHEDULE SUMMARY</Text>
                    </View>
                    <View style={[styles.summaryBadge, { borderColor: `${colors.expense}60`, backgroundColor: `${colors.expense}15` }]}>
                      <Text style={[styles.summaryBadgeText, { color: colors.expense }]}>
                        {format(totalMonthly)} / MO
                      </Text>
                    </View>
                  </View>

                  <View style={styles.summaryMetricsGrid}>
                    <View style={styles.metricCol}>
                      <Text style={styles.metricLabel}>EST. MONTHLY</Text>
                      <Text style={[styles.metricValue, { color: colors.expense }]}>{format(totalMonthly)}</Text>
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

              {audit && audit.subscription_count > 0 && (
                <Card style={styles.auditCard}>
                  <View style={styles.summaryTopRow}>
                    <View style={styles.summaryTitleGroup}>
                      <Flame size={14} color={colors.warning} />
                      <Text style={styles.summaryTitle}>SUBSCRIPTION AUDIT</Text>
                      {audit.stale_count > 0 && (
                        <View style={styles.staleIndicatorBadge}>
                          <AlertTriangle size={10} color={colors.warning} />
                          <Text style={styles.staleIndicatorText}>{audit.stale_count} STALE</Text>
                        </View>
                      )}
                    </View>
                    <TouchableOpacity
                      onPress={() => setIsAuditExpanded(!isAuditExpanded)}
                      style={styles.expandAuditButton}
                      activeOpacity={0.7}
                      accessibilityLabel={isAuditExpanded ? "Collapse audit details" : "Expand audit details"}
                    >
                      <Text style={styles.expandAuditText}>
                        {isAuditExpanded ? 'LESS' : 'DETAILS'}
                      </Text>
                      {isAuditExpanded ? (
                        <ChevronUp size={12} color={colors.textSecondary} />
                      ) : (
                        <ChevronDown size={12} color={colors.textSecondary} />
                      )}
                    </TouchableOpacity>
                  </View>

                  <View style={styles.summaryMetricsGrid}>
                    <View style={styles.metricCol}>
                      <Text style={styles.metricLabel}>EST. ANNUAL BURN</Text>
                      <Text style={[styles.metricValue, { color: colors.expense }]}>
                        {format(audit.annual_burn)}
                      </Text>
                    </View>
                    <View style={styles.metricDivider} />
                    <View style={styles.metricCol}>
                      <Text style={styles.metricLabel}>PAID (90D)</Text>
                      <Text style={[styles.metricValue, { color: colors.income }]}>
                        {format(audit.paid_last_90d)}
                      </Text>
                    </View>
                    <View style={styles.metricDivider} />
                    <View style={styles.metricCol}>
                      <Text style={styles.metricLabel}>STALE RULES</Text>
                      <Text style={[styles.metricValue, { color: audit.stale_count > 0 ? colors.warning : colors.primary }]}>
                        {audit.stale_count}
                      </Text>
                    </View>
                  </View>

                  {audit.stale_count > 0 && (
                    <View style={styles.auditStaleAlert}>
                      <TouchableOpacity
                        style={styles.auditStaleAlertLeft}
                        onPress={() => setSelectedFilter('stale')}
                        activeOpacity={0.8}
                      >
                        <AlertTriangle size={12} color={colors.warning} />
                        <Text style={styles.auditStaleAlertText}>
                          {audit.stale_count} rule(s) without payment in 90d.
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.pauseAllStaleBtn}
                        onPress={handlePauseAllStale}
                        disabled={pauseStaleMutation.isPending}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.pauseAllStaleBtnText}>
                          {pauseStaleMutation.isPending ? "PAUSING..." : "PAUSE ALL"}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {isAuditExpanded && (
                    <View style={styles.auditExpandedContent}>
                      <Text style={styles.auditExpandedHeader}>TOP ANNUAL COMMITMENTS</Text>
                      {audit.subscriptions.slice(0, 3).map((sub) => (
                        <View key={sub.id} style={styles.auditSubRow}>
                          <View style={styles.auditSubInfo}>
                            <View style={styles.auditSubNameRow}>
                              <Text style={styles.auditSubName} numberOfLines={1}>{sub.name}</Text>
                              {sub.top_spend && (
                                <View style={styles.topSpendBadge}>
                                   <Text style={styles.topSpendBadgeText}>TOP</Text>
                                </View>
                              )}
                              {sub.stale && (
                                <View style={styles.staleBadge}>
                                  <Text style={styles.staleBadgeText}>STALE</Text>
                                </View>
                              )}
                            </View>
                            <Text style={styles.auditSubMeta}>
                              {format(sub.amount)} / {sub.frequency}
                            </Text>
                          </View>
                          <View style={styles.auditSubAmountCol}>
                            <Text style={styles.auditSubBurn}>
                              {format(sub.yearly_amount)}/yr
                            </Text>
                            <Text style={styles.auditSubPaid}>
                              {format(sub.paid_90d)} (90d)
                            </Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  )}
                </Card>
              )}
            </>
          }
          renderItem={({ item, index }) => (
            <View
              style={[
                styles.ledgerRow,
                index === 0 && styles.ledgerRowFirst,
                index === filteredItems.length - 1 && styles.ledgerRowLast,
              ]}
            >
              <RecurringItem
                item={item}
                currency={currency}
                isLast={index === filteredItems.length - 1}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onHistory={handleHistory}
                onSettle={handleSettle}
              />
            </View>
          )}
          ListEmptyComponent={
            <EmptyState
              title="NO RECURRING RULES"
              message={
                selectedFilter === 'all'
                  ? 'Automate subscriptions, rent, salary and other repeating transactions.'
                  : `No ${selectedFilter} recurring rules logged yet.`
              }
              actionText={selectedFilter === 'all' ? 'ADD FIRST RULE' : 'CLEAR FILTER'}
              onAction={
                selectedFilter === 'all'
                  ? () => router.push("/modal/recurring-form")
                  : () => setSelectedFilter('all')
              }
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
    minHeight: 44,
    justifyContent: 'center',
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
    color: colors.white,
    fontWeight: '700',
  },

  listContent: { padding: 16, paddingBottom: TAB_SCROLL_PADDING_BOTTOM },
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

  // ── Ledger rows — segments join into one bordered container ──
  ledgerRow: {
    backgroundColor: colors.surface,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: colors.borderStrong,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
  ledgerRowFirst: {
    borderTopWidth: 1.5,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  ledgerRowLast: {
    borderBottomWidth: 1.5,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },

  emptyContainer: { paddingVertical: 60, alignItems: 'center' },
  emptyTitle: { ...typography.heading.md, fontSize: 16, color: colors.textPrimary },
  emptySubtitle: { ...typography.body.sm, color: colors.textMuted, marginTop: 4, textAlign: 'center', marginBottom: 14 },
  emptyButton: { minWidth: 200 },

  // ── Audit Card Styles ──────────────────────────────────────────────
  auditCard: {
    padding: 12,
    marginBottom: 12,
    borderColor: colors.borderHard,
  },
  staleIndicatorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 5,
    paddingVertical: 1,
    backgroundColor: `${colors.warning}20`,
    borderWidth: 1,
    borderColor: colors.warning,
    borderRadius: 2,
    marginLeft: 4,
  },
  staleIndicatorText: {
    ...typography.monoPrimary.tiny,
    fontSize: 8.5,
    color: colors.warning,
    fontWeight: '700',
  },
  expandAuditButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 2,
    backgroundColor: colors.surfaceElevated,
  },
  expandAuditText: {
    ...typography.monoPrimary.label,
    fontSize: 9,
    color: colors.textSecondary,
    fontWeight: '700',
  },
  auditStaleAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 10,
    padding: 8,
    backgroundColor: `${colors.warning}15`,
    borderWidth: 1,
    borderColor: `${colors.warning}50`,
    borderRadius: 2,
  },
  auditStaleAlertLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  auditStaleAlertText: {
    ...typography.monoPrimary.tiny,
    fontSize: 9.5,
    color: colors.warning,
    fontWeight: '600',
    flex: 1,
  },
  pauseAllStaleBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: colors.warning,
    borderRadius: 2,
  },
  pauseAllStaleBtnText: {
    ...typography.monoPrimary.tiny,
    fontSize: 8.5,
    color: colors.textInverse,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  auditExpandedContent: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderStrong,
  },
  auditExpandedHeader: {
    ...typography.monoPrimary.label,
    fontSize: 9,
    color: colors.textMuted,
    marginBottom: 6,
    letterSpacing: 0.8,
  },
  auditSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
  },
  auditSubInfo: {
    flex: 1,
    marginRight: 8,
  },
  auditSubNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  auditSubName: {
    ...typography.body.sm,
    fontSize: 12,
    color: colors.textPrimary,
    fontWeight: '600',
    flexShrink: 1,
  },
  topSpendBadge: {
    paddingHorizontal: 4,
    paddingVertical: 0.5,
    backgroundColor: colors.slate900,
    borderWidth: 1,
    borderColor: colors.warning,
    borderRadius: 2,
  },
  topSpendBadgeText: {
    ...typography.monoPrimary.tiny,
    fontSize: 8,
    color: colors.warning,
    fontWeight: '700',
  },
  staleBadge: {
    paddingHorizontal: 4,
    paddingVertical: 0.5,
    backgroundColor: `${colors.warning}20`,
    borderWidth: 1,
    borderColor: colors.warning,
    borderRadius: 2,
  },
  staleBadgeText: {
    ...typography.monoPrimary.tiny,
    fontSize: 8,
    color: colors.warning,
    fontWeight: '700',
  },
  auditSubMeta: {
    ...typography.monoPrimary.tiny,
    fontSize: 9,
    color: colors.textMuted,
    marginTop: 1,
  },
  auditSubAmountCol: {
    alignItems: 'flex-end',
  },
  auditSubBurn: {
    ...typography.monoPrimary.sm,
    fontSize: 11,
    color: colors.expense,
    fontWeight: '700',
  },
  auditSubPaid: {
    ...typography.monoPrimary.tiny,
    fontSize: 8.5,
    color: colors.textMuted,
    marginTop: 1,
  },
});