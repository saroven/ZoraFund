import React, { useCallback } from 'react';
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
import { useRouter, useFocusEffect } from 'expo-router';
import { Plus, Clock, Flame, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react-native';
import {
  useRecurringData,
  useRecurringAudit,
  usePauseStaleRecurring,
} from '../../api/hooks/useRecurring';
import { useNetworkStore } from '../../store/networkStore';
import { RecurringItem } from '../recurring/RecurringItem';
import { Card } from '../ui/Card';
import { MoneyText } from '../ui/MoneyText';
import { ErrorState, EmptyState } from '../ui/QueryState';
import { Skeleton } from '../ui/Skeleton';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { TAB_SCROLL_PADDING_BOTTOM } from '../../theme/layout';
import { useCurrency } from '../../hooks/useCurrency';
import { useToastStore } from '../../store/toastStore';
import { getErrorMessage } from '../../utils/errorMessage';
import type { Recurring } from '../../api/client';

const MULTIPLIERS: Record<string, number> = {
  daily: 30,
  weekly: 4.33,
  biweekly: 2.17,
  monthly: 1,
  quarterly: 0.33,
  yearly: 0.083,
};

function monthlyAmount(item: Recurring): number {
  return Number(item.amount ?? 0) * (MULTIPLIERS[item.frequency ?? 'monthly'] ?? 1);
}

export function RecurringView({ hideHeader = true }: { hideHeader?: boolean } = {}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { currency } = useCurrency();
  const [selectedFilter, setSelectedFilter] = React.useState<string>('all');
  const { data: recurringData, isLoading, isError, error, refetch, isRefetching } = useRecurringData();
  const { data: audit, refetch: refetchAudit, isRefetching: isRefetchingAudit } = useRecurringAudit();

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );
  const [isAuditExpanded, setIsAuditExpanded] = React.useState(false);
  const items = recurringData?.recurring || [];
  const summary = recurringData?.summary;

  const pauseStaleMutation = usePauseStaleRecurring();
  const isOffline = useNetworkStore((state) => !state.isConnected);

  const staleSubIds = React.useMemo(
    () => new Set(audit?.subscriptions?.filter((s) => s.stale).map((s) => s.id) ?? []),
    [audit]
  );

  const handlePauseAllStale = () => {
    if (!audit?.stale_count) return;
    useToastStore.getState().showConfirm({
      title: 'Pause Stale Subscriptions',
      message: `Pause all ${audit.stale_count} dormant subscription(s)? You can resume any rule later.`,
      confirmText: 'Pause All',
      cancelText: 'Cancel',
      tone: 'warning',
      onConfirm: () => {
        pauseStaleMutation.mutate(undefined, {
          onSuccess: (res) => {
            const count = res?.data?.paused_count ?? audit.stale_count;
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Subscriptions Paused',
              message: `Paused ${count} dormant subscription(s).`,
            });
          },
          onError: (e: unknown) => {
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Error',
              message: getErrorMessage(e, 'Failed to pause stale subscriptions.'),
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

  const totalMonthly =
    summary?.monthly_outflow ??
    items.filter((i) => i.status !== 'paused').reduce((s, i) => s + monthlyAmount(i), 0);
  const activeCount = summary?.active_count ?? items.filter((i) => i.status !== 'paused').length;
  const pausedCount = summary?.paused_count ?? items.filter((i) => i.status === 'paused').length;

  const handleHistory = (item: Recurring) => {
    router.push({ pathname: '/modal/settlement-history', params: { id: item.id } });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {!hideHeader ? (
        <>
          <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
            <View style={styles.headerTopRow}>
              <View>
                <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>Automated Schedules</Text>
                <Text style={[styles.title, { color: colors.textPrimary }]}>Recurring</Text>
              </View>
              <TouchableOpacity
                style={[styles.addButton, { backgroundColor: colors.brandPrimary }]}
                onPress={() => router.push('/modal/recurring-form')}
                activeOpacity={0.8}
                accessibilityLabel="Add new recurring rule"
                accessibilityRole="button"
              >
                <Plus size={15} color={colors.brandPrimaryText} />
                <Text style={[styles.addButtonText, { color: colors.brandPrimaryText }]}>New Rule</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.filterRow}>
              {filterTabs.map((tab) => {
                const isActive = selectedFilter === tab.value;
                return (
                  <TouchableOpacity
                    key={tab.value}
                    style={[
                      styles.filterPill,
                      {
                        backgroundColor: isActive ? colors.surfaceElevated : colors.surface,
                        borderColor: isActive ? colors.primary : colors.borderSubtle,
                      },
                    ]}
                    onPress={() => setSelectedFilter(tab.value)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        { color: isActive ? colors.textPrimary : colors.textMuted },
                        isActive && { fontWeight: '600' },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={[styles.headerRule, { backgroundColor: colors.borderSubtle }]} />
        </>
      ) : null}

      {isLoading && items.length === 0 ? (
        <View style={styles.listContent}>
          <Skeleton.Card height={100} style={{ marginBottom: 12 }} />
          <Skeleton.Row />
          <Skeleton.Row />
          <Skeleton.Row />
        </View>
      ) : isError && items.length === 0 ? (
        <ErrorState
          message={getErrorMessage(error, 'Could not load recurring rules.')}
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
                <Card
                  style={[
                    styles.summaryCard,
                    {
                      borderColor: colors.border,
                      elevation: 1,
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 1 },
                      shadowOpacity: 0.06,
                      shadowRadius: 2,
                    },
                  ]}
                >
                  <View style={styles.summaryTopRow}>
                    <View style={styles.summaryTitleGroup}>
                      <Clock size={15} color={colors.primary} />
                      <Text style={[styles.summaryTitle, { color: colors.textPrimary }]}>Schedule Summary</Text>
                    </View>
                    <View
                      style={[
                        styles.summaryBadge,
                        { borderColor: `${colors.expense}40`, backgroundColor: `${colors.expense}15` },
                      ]}
                    >
                      <MoneyText value={totalMonthly} currency={currency} variant="sm" tone="expense" />
                      <Text style={[styles.summaryBadgeSub, { color: colors.expense }]}> / mo</Text>
                    </View>
                  </View>

                  <View style={styles.summaryMetricsGrid}>
                    <View style={styles.metricCol}>
                      <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Est. Monthly</Text>
                      <MoneyText value={totalMonthly} currency={currency} variant="sm" tone="expense" />
                    </View>
                    <View style={[styles.metricDivider, { backgroundColor: colors.borderSubtle }]} />
                    <View style={styles.metricCol}>
                      <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Active</Text>
                      <Text style={[styles.metricValue, { color: colors.primary }]}>{activeCount}</Text>
                    </View>
                    <View style={[styles.metricDivider, { backgroundColor: colors.borderSubtle }]} />
                    <View style={styles.metricCol}>
                      <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Paused</Text>
                      <Text
                        style={[
                          styles.metricValue,
                          { color: pausedCount > 0 ? colors.warning : colors.textPrimary },
                        ]}
                      >
                        {pausedCount}
                      </Text>
                    </View>
                  </View>
                </Card>
              )}

              {audit && audit.subscription_count > 0 && (
                <Card
                  style={[
                    styles.auditCard,
                    {
                      borderColor: colors.border,
                      elevation: 1,
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 1 },
                      shadowOpacity: 0.06,
                      shadowRadius: 2,
                    },
                  ]}
                >
                  <View style={styles.summaryTopRow}>
                    <View style={styles.summaryTitleGroup}>
                      <Flame size={15} color={colors.warning} />
                      <Text style={[styles.summaryTitle, { color: colors.textPrimary }]}>Subscription Audit</Text>
                      {audit.stale_count > 0 && (
                        <View style={[styles.staleIndicatorBadge, { borderColor: colors.warning, backgroundColor: `${colors.warning}15` }]}>
                          <AlertTriangle size={10} color={colors.warning} />
                          <Text style={[styles.staleIndicatorText, { color: colors.warning }]}>
                            {audit.stale_count} stale
                          </Text>
                        </View>
                      )}
                    </View>
                    <TouchableOpacity
                      onPress={() => setIsAuditExpanded(!isAuditExpanded)}
                      style={styles.expandAuditButton}
                      activeOpacity={0.7}
                      accessibilityLabel={isAuditExpanded ? 'Collapse audit details' : 'Expand audit details'}
                    >
                      <Text style={[styles.expandAuditText, { color: colors.textSecondary }]}>
                        {isAuditExpanded ? 'Less' : 'Details'}
                      </Text>
                      {isAuditExpanded ? (
                        <ChevronUp size={14} color={colors.textSecondary} />
                      ) : (
                        <ChevronDown size={14} color={colors.textSecondary} />
                      )}
                    </TouchableOpacity>
                  </View>

                  <View style={styles.summaryMetricsGrid}>
                    <View style={styles.metricCol}>
                      <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Annual Burn</Text>
                      <MoneyText value={Number(audit.annual_burn)} currency={currency} variant="sm" tone="expense" />
                    </View>
                    <View style={[styles.metricDivider, { backgroundColor: colors.borderSubtle }]} />
                    <View style={styles.metricCol}>
                      <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Paid (90d)</Text>
                      <MoneyText value={Number(audit.paid_last_90d)} currency={currency} variant="sm" tone="income" />
                    </View>
                    <View style={[styles.metricDivider, { backgroundColor: colors.borderSubtle }]} />
                    <View style={styles.metricCol}>
                      <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Stale Rules</Text>
                      <Text
                        style={[
                          styles.metricValue,
                          { color: audit.stale_count > 0 ? colors.warning : colors.primary },
                        ]}
                      >
                        {audit.stale_count}
                      </Text>
                    </View>
                  </View>

                  {audit.stale_count > 0 && (
                    <View style={[styles.auditStaleAlert, { backgroundColor: `${colors.warning}10`, borderColor: `${colors.warning}40` }]}>
                      <TouchableOpacity
                        style={styles.auditStaleAlertLeft}
                        onPress={() => setSelectedFilter('stale')}
                        activeOpacity={0.8}
                      >
                        <AlertTriangle size={14} color={colors.warning} />
                        <Text style={[styles.auditStaleAlertText, { color: colors.warning }]}>
                          {audit.stale_count} rule(s) without payment in 90d.
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.pauseAllStaleBtn,
                          { backgroundColor: colors.warning },
                          (pauseStaleMutation.isPending || isOffline) && { opacity: 0.5 },
                        ]}
                        onPress={handlePauseAllStale}
                        disabled={pauseStaleMutation.isPending || isOffline}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.pauseAllStaleBtnText, { color: colors.textInverse }]}>
                          {pauseStaleMutation.isPending
                            ? 'Pausing...'
                            : isOffline
                            ? 'Needs a Connection'
                            : 'Pause All'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {isAuditExpanded && (
                    <View style={[styles.auditExpandedContent, { borderTopColor: colors.borderSubtle }]}>
                      <Text style={[styles.auditExpandedHeader, { color: colors.textSecondary }]}>
                        Top Commitments
                      </Text>
                      {audit.subscriptions.slice(0, 3).map((sub) => (
                        <View key={sub.id} style={styles.auditSubRow}>
                          <View style={styles.auditSubInfo}>
                            <View style={styles.auditSubNameRow}>
                              <Text style={[styles.auditSubName, { color: colors.textPrimary }]} numberOfLines={1}>
                                {sub.name}
                              </Text>
                              {sub.top_spend && (
                                <View style={[styles.topSpendBadge, { backgroundColor: `${colors.primary}20` }]}>
                                  <Text style={[styles.topSpendBadgeText, { color: colors.primary }]}>Top</Text>
                                </View>
                              )}
                              {sub.stale && (
                                <View style={[styles.staleBadge, { backgroundColor: `${colors.warning}20` }]}>
                                  <Text style={[styles.staleBadgeText, { color: colors.warning }]}>Stale</Text>
                                </View>
                              )}
                            </View>
                            <Text style={[styles.auditSubMeta, { color: colors.textMuted }]}>
                              <MoneyText value={Number(sub.amount)} currency={currency} variant="sm" tone="muted" /> / {sub.frequency}
                            </Text>
                          </View>
                          <View style={styles.auditSubAmountCol}>
                            <Text style={[styles.auditSubBurn, { color: colors.textPrimary }]}>
                              <MoneyText value={Number(sub.yearly_amount)} currency={currency} variant="sm" tone="neutral" />/yr
                            </Text>
                            <Text style={[styles.auditSubPaid, { color: colors.textMuted }]}>
                              <MoneyText value={Number(sub.paid_90d)} currency={currency} variant="sm" tone="muted" /> (90d)
                            </Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  )}
                </Card>
              )}

              {/* Filter pills — inline above the rules list */}
              <View style={styles.inlineFilterSection}>
                <View style={styles.inlineFilterRow}>
                  {filterTabs.map((tab) => {
                    const isActive = selectedFilter === tab.value;
                    return (
                      <TouchableOpacity
                        key={tab.value}
                        style={[
                          styles.filterPill,
                          {
                            backgroundColor: isActive ? colors.surfaceElevated : colors.surface,
                            borderColor: isActive ? colors.primary : colors.borderSubtle,
                          },
                        ]}
                        onPress={() => setSelectedFilter(tab.value)}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.filterPillText,
                            { color: isActive ? colors.textPrimary : colors.textMuted },
                            isActive && { fontWeight: '600' },
                          ]}
                        >
                          {tab.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                {selectedFilter !== 'all' && (
                  <Text style={[styles.filterResultCount, { color: colors.textMuted }]}>
                    {filteredItems.length} rule{filteredItems.length !== 1 ? 's' : ''}
                  </Text>
                )}
              </View>
            </>
          }
          renderItem={({ item }) => (
            <Card
              style={[
                styles.cardWrapper,
                {
                  borderColor: colors.border,
                  elevation: 1,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 1 },
                  shadowOpacity: 0.05,
                  shadowRadius: 2,
                },
              ]}
            >
              <RecurringItem
                item={item}
                currency={currency}
                isLast={true}
                onHistory={handleHistory}
              />
            </Card>
          )}
          ListEmptyComponent={
            <EmptyState
              title="No Recurring Rules"
              message={
                selectedFilter === 'all'
                  ? 'Automate subscriptions, rent, salary, and other repeating transactions.'
                  : `No ${selectedFilter} recurring rules logged yet.`
              }
              actionText={selectedFilter === 'all' ? 'Add First Rule' : 'Clear Filter'}
              onAction={
                selectedFilter === 'all'
                  ? () => router.push('/modal/recurring-form')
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
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerRule: {
    height: 1,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 12,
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
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 6,
  },
  addButtonText: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '600',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  inlineFilterSection: {
    paddingBottom: 8,
  },
  inlineFilterRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
    paddingBottom: 6,
  },
  filterResultCount: {
    ...typography.body.sm,
    fontSize: 11,
    paddingLeft: 2,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    borderWidth: 1,
  },
  filterPillText: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '500',
  },
  listContent: {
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  summaryBadgeSub: {
    ...typography.body.xs,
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
  auditCard: {
    padding: 14,
    marginBottom: 12,
  },
  staleIndicatorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  staleIndicatorText: {
    ...typography.body.xs,
    fontSize: 10,
    fontWeight: '600',
  },
  expandAuditButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  expandAuditText: {
    ...typography.body.xs,
    fontWeight: '600',
  },
  auditStaleAlert: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    borderRadius: 6,
    borderWidth: 1,
    marginTop: 12,
  },
  auditStaleAlertLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  auditStaleAlertText: {
    ...typography.body.xs,
    fontWeight: '500',
  },
  pauseAllStaleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
  },
  pauseAllStaleBtnText: {
    ...typography.body.xs,
    fontWeight: '700',
  },
  auditExpandedContent: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 8,
  },
  auditExpandedHeader: {
    ...typography.body.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontWeight: '600',
    marginBottom: 4,
  },
  auditSubRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  auditSubInfo: {
    flex: 1,
    gap: 2,
  },
  auditSubNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  auditSubName: {
    ...typography.body.sm,
    fontWeight: '600',
  },
  topSpendBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 3,
  },
  topSpendBadgeText: {
    ...typography.body.xs,
    fontSize: 9,
    fontWeight: '700',
  },
  staleBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 3,
  },
  staleBadgeText: {
    ...typography.body.xs,
    fontSize: 9,
    fontWeight: '700',
  },
  auditSubMeta: {
    ...typography.body.xs,
  },
  auditSubAmountCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  auditSubBurn: {
    ...typography.body.sm,
    fontWeight: '600',
  },
  auditSubPaid: {
    ...typography.body.xs,
  },
  cardWrapper: {
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 2,
  },
});