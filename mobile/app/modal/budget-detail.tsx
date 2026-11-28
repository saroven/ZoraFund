import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useNetworkStore } from '../../src/store/networkStore';
import {
  X,
  PieChart,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Edit2,
  Trash2,
  TrendingUp,
} from 'lucide-react-native';
import { useBudgets, useBudgetDetail, useDeleteBudget } from '../../src/api/hooks/useBudgets';
import { useTransactions } from '../../src/api/hooks/useTransactions';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { Progress } from '../../src/components/ui/Progress';
import { TransactionRow } from '../../src/components/ui/TransactionRow';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { ErrorState } from '../../src/components/ui/QueryState';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { typography } from '../../src/theme/typography';
import { useCurrency } from '../../src/hooks/useCurrency';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';
import type { Transaction } from '../../src/api/client';

export default function BudgetDetailModal() {
  const router = useRouter();
  const isOffline = useNetworkStore((state) => !state.isConnected);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { currency, format } = useCurrency();
  const params = useLocalSearchParams<{
    id?: string;
    categoryId?: string;
    categoryName?: string;
  }>();

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const monthStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;
  const totalDaysInMonth = new Date(currentYear, currentMonth, 0).getDate();
  const currentDay = now.getDate();
  const daysRemainingFallback = Math.max(1, totalDaysInMonth - currentDay + 1);

  // Dedicated Budget Detail API hook
  const targetId = params.id || params.categoryId;
  const {
    data: detail,
    isLoading: isDetailLoading,
    isError: isDetailError,
    error: detailError,
    refetch: refetchDetail,
  } = useBudgetDetail(targetId, monthStr);

  // Fallback only once the dedicated detail endpoint has settled without
  // giving us anything — fetching it unconditionally meant opening a single
  // budget also pulled down the full budget list every time.
  const { data: overview, isLoading: isOverviewLoading } = useBudgets(currentMonth, currentYear, {
    enabled: !detail && !isDetailLoading,
  });
  const deleteMutation = useDeleteBudget();

  const fallbackItem = overview?.categories?.find(
    (c) =>
      (params.id && c.id === params.id) ||
      (params.categoryId && c.category_id === params.categoryId)
  );

  const categoryId = detail?.category_id || fallbackItem?.category_id || params.categoryId;
  const categoryName =
    detail?.category?.name || fallbackItem?.category_name || params.categoryName || 'Category Budget';
  const categoryColor = detail?.category?.color || fallbackItem?.category_color || colors.primary;

  // Transactions: prefer direct backend detail response, fallback to useTransactions if needed
  const { data: txData, isLoading: isTxFallbackLoading } = useTransactions(
    !detail && categoryId ? { category_id: categoryId, per_page: 25 } : undefined
  );
  const transactions: Transaction[] =
    detail?.recent_transactions ??
    txData?.pages.flatMap((page) => page.items) ??
    [];

  // Either query still in flight keeps the loader up: the fallback is disabled
  // until the detail settles, so requiring both would flash empty content.
  const isLoading = (isDetailLoading || isOverviewLoading) && !detail && !fallbackItem;

  // Declared above the early returns below — hooks must stay unconditional.
  const openTransaction = React.useCallback(
    (tx: Transaction) => {
      if (!tx.id) return;
      router.push({ pathname: '/modal/transaction-detail', params: { id: tx.id } });
    },
    [router]
  );

  if (isLoading) {
    return (
      <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
        <Skeleton.Detail rows={3} />
      </ModalSheet>
    );
  }

  if (isDetailError && !detail && !fallbackItem) {
    return (
      <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
        <ErrorState
          message={getErrorMessage(detailError, 'Could not load budget details.')}
          onRetry={() => refetchDetail()}
        />
      </ModalSheet>
    );
  }

  const spent = Number(detail?.spent_amount ?? fallbackItem?.spent_amount ?? 0);
  const limit = Number(detail?.budget_amount ?? fallbackItem?.budget_amount ?? 0);
  const hasBudget = limit > 0;
  const isOver = hasBudget ? spent > limit : spent > 0;
  const remaining = hasBudget ? Math.max(0, limit - spent) : 0;
  const overAmount = hasBudget && isOver ? spent - limit : 0;
  const pct = hasBudget ? Math.round((spent / limit) * 100) : 0;

  // Pacing calculations (from backend or fallback)
  const daysRemaining = detail?.pacing?.days_remaining ?? daysRemainingFallback;
  const safeDailySpend =
    detail?.pacing?.safe_daily_spend ??
    (hasBudget && !isOver && daysRemaining > 0 ? remaining / daysRemaining : 0);
  const projectedSpend =
    detail?.pacing?.projected_spend ??
    (currentDay > 0 ? (spent / currentDay) * totalDaysInMonth : spent);

  const budgetRecordId = detail?.id || fallbackItem?.id || params.id;

  const handleEdit = () => {
    router.push({
      pathname: '/modal/budget-form',
      params: {
        id: budgetRecordId || '',
        categoryId: categoryId || '',
        categoryName,
        amount: hasBudget ? String(limit) : '',
      },
    });
  };

  const handleDelete = () => {
    if (!budgetRecordId) return;
    useToastStore.getState().showConfirm({
      title: 'Remove Budget Limit',
      message: `Remove the monthly budget limit for "${categoryName}"? The category will return to an unbudgeted state.`,
      confirmText: 'Remove Limit',
      isDestructive: true,
      onConfirm: () => {
        deleteMutation.mutate(budgetRecordId, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Budget Limit Removed',
              message: `Monthly budget limit for "${categoryName}" was removed.`,
            });
            router.back();
          },
          onError: (e: unknown) =>
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Removal Failed',
              message: getErrorMessage(e, 'Failed to remove budget limit.'),
            }),
        });
      },
    });
  };

  // Historical trend data
  const history = detail?.history ?? [];
  const maxHistorySpend = Math.max(...history.map((h) => h.spent_amount ?? 0), 1);

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ── Header ─────────────────────────────────────────────────── */}
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            {useTranslation().t('detail.budget')}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={handleEdit}
            style={[
              styles.editBtn,
              { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
            ]}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Edit budget"
          >
            <Edit2 size={13} color={colors.textPrimary} />
            <Text style={[styles.editBtnText, { color: colors.textPrimary }]}>
              {hasBudget ? useTranslation().t('common.edit') : 'Set Limit'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Close modal"
          >
            <X size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 24, 36) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Unboxed Centered Hero ─────────────────────────────────── */}
        <View style={[styles.heroSection, { borderBottomColor: colors.borderSubtle }]}>
          <View style={styles.heroTopRow}>
            <View style={[styles.categoryColorDot, { backgroundColor: categoryColor }]} />
            <Text style={[styles.categoryName, { color: colors.textPrimary }]} numberOfLines={1}>
              {categoryName}
            </Text>

            {hasBudget && (
              <View
                style={[
                  styles.statusBadge,
                  isOver
                    ? { borderColor: `${colors.expense}40`, backgroundColor: `${colors.expense}15` }
                    : { borderColor: `${colors.income}40`, backgroundColor: `${colors.income}15` },
                ]}
              >
                {isOver ? (
                  <AlertTriangle size={10} color={colors.expense} style={{ marginRight: 3 }} />
                ) : (
                  <CheckCircle2 size={10} color={colors.income} style={{ marginRight: 3 }} />
                )}
                <Text
                  style={[
                    styles.statusBadgeText,
                    { color: isOver ? colors.expense : colors.income },
                  ]}
                >
                  {isOver ? useTranslation().t('detail.overBudget') : useTranslation().t('detail.onTrack')}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.amountDisplay}>
            <Text style={[styles.amountLabel, { color: colors.textMuted }]}>
              {hasBudget ? useTranslation().t('detail.spentThisMonth') : useTranslation().t('detail.totalSpent')}
            </Text>
            <MoneyText
              value={spent}
              currency={currency}
              variant="hero"
              tone={isOver ? 'expense' : 'neutral'}
              showSign={false}
            />

            {hasBudget ? (
              <Text style={[styles.limitSubtext, { color: colors.textSecondary }]}>
                of <MoneyText value={limit} currency={currency} variant="sm" tone="neutral" /> monthly limit
              </Text>
            ) : null}
          </View>

          {hasBudget ? (
            <>
              <Progress
                value={spent}
                max={limit}
                tone={isOver ? 'expense' : pct >= 80 ? 'warning' : 'income'}
                height={6}
                style={{ marginVertical: 10 }}
              />

              <View style={styles.progressMetaRow}>
                <Text
                  style={[
                    styles.remainingText,
                    { color: isOver ? colors.expense : colors.income },
                  ]}
                >
                  {isOver
                    ? `Over budget by ${format(overAmount)}`
                    : `${format(remaining)} remaining`}
                </Text>
                <Text style={[styles.percentageText, { color: colors.textMuted }]}>
                  {pct}% consumed
                </Text>
              </View>
            </>
          ) : (
            <View style={[styles.unbudgetedNotice, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
              <Text style={[styles.unbudgetedText, { color: colors.textSecondary }]}>
                No spending limit set for this category. Set a limit to monitor consumption and daily safe pace.
              </Text>
              <Button
                title="Set Monthly Limit"
                onPress={handleEdit}
                variant="primary"
                style={{ marginTop: 10 }}
              />
            </View>
          )}
        </View>

        {/* ── Monthly Pacing & Safe Spend Shelf ─────────────────────── */}
        {hasBudget && (
          <Card style={[styles.pacingCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
            <View style={styles.cardHeader}>
              <Clock size={15} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Monthly Pacing</Text>
            </View>

            <View style={styles.metricsGrid}>
              <View style={styles.gridCol}>
                <Text style={[styles.gridLabel, { color: colors.textMuted }]}>Days Remaining</Text>
                <Text style={[styles.gridValue, { color: colors.textPrimary }]}>
                  {daysRemaining} day{daysRemaining !== 1 ? 's' : ''}
                </Text>
              </View>
              <View style={[styles.gridDivider, { backgroundColor: colors.borderSubtle }]} />
              <View style={styles.gridCol}>
                <Text style={[styles.gridLabel, { color: colors.textMuted }]}>Safe Daily Spend</Text>
                <Text
                  style={[
                    styles.gridValue,
                    { color: isOver ? colors.expense : colors.primary },
                  ]}
                >
                  {isOver ? format(0) : format(safeDailySpend)}
                </Text>
              </View>
              <View style={[styles.gridDivider, { backgroundColor: colors.borderSubtle }]} />
              <View style={styles.gridCol}>
                <Text style={[styles.gridLabel, { color: colors.textMuted }]}>Projected Total</Text>
                <Text
                  style={[
                    styles.gridValue,
                    { color: projectedSpend > limit ? colors.expense : colors.textPrimary },
                  ]}
                >
                  {format(Math.round(projectedSpend))}
                </Text>
              </View>
            </View>
          </Card>
        )}

        {/* ── 6-Month Spending Trend Shelf ──────────────────────────── */}
        {history.length > 0 && (
          <Card style={[styles.historyCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
            <View style={styles.cardHeader}>
              <TrendingUp size={15} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>6-Month Spending Trend</Text>
            </View>

            <View style={styles.historyChartRow}>
              {history.map((hist) => {
                const isCurrent = hist.month === monthStr;
                const spendVal = Number(hist.spent_amount ?? 0);
                const barHeightPct =
                  maxHistorySpend > 0 ? Math.max(8, Math.min(100, Math.round((spendVal / maxHistorySpend) * 100))) : 8;

                return (
                  <View key={hist.month} style={styles.historyCol}>
                    <View style={[styles.barTrack, { backgroundColor: colors.borderStrong }]}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            height: `${barHeightPct}%`,
                            backgroundColor: isCurrent ? colors.primary : colors.borderHard,
                          },
                        ]}
                      />
                    </View>
                    <Text
                      style={[
                        styles.historyMonthLabel,
                        { color: isCurrent ? colors.textPrimary : colors.textMuted },
                        isCurrent && { fontWeight: '700' },
                      ]}
                      numberOfLines={1}
                    >
                      {hist.month_label.split(' ')[0]}
                    </Text>
                    <Text
                      style={[
                        styles.historyAmountText,
                        { color: isCurrent ? colors.primary : colors.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {spendVal > 0 ? format(Math.round(spendVal)) : '—'}
                    </Text>
                  </View>
                );
              })}
            </View>
          </Card>
        )}

        {/* ── Category Transactions List ────────────────────────────── */}
        <View style={styles.txHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            Category Transactions
          </Text>
          <Text style={[styles.txCount, { color: colors.textMuted }]}>
            {transactions.length} record{transactions.length !== 1 ? 's' : ''}
          </Text>
        </View>

        {isTxFallbackLoading && transactions.length === 0 ? (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: 16 }} />
        ) : transactions.length > 0 ? (
          <View style={styles.transactionsList}>
            {transactions.map((tx) => (
              <Card key={tx.id} style={styles.txCardWrapper}>
                <TransactionRow
                  transaction={tx}
                  isLast={true}
                  onPress={openTransaction}
                  currency={currency}
                />
              </Card>
            ))}
          </View>
        ) : (
          <Card style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
            <PieChart size={28} color={colors.textMuted} style={{ marginBottom: 8 }} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No Category Spending</Text>
            <Text style={[styles.emptySub, { color: colors.textMuted }]}>
              Transactions recorded in {categoryName} will appear here.
            </Text>
          </Card>
        )}

        {/* ── Destructive Action ────────────────────────────────────── */}
        {hasBudget && budgetRecordId ? (
          <TouchableOpacity
            style={[
              styles.deleteBtn,
              { borderColor: `${colors.danger}30`, backgroundColor: `${colors.danger}0A` },
              (deleteMutation.isPending || isOffline) && { opacity: 0.5 },
            ]}
            onPress={handleDelete}
            disabled={deleteMutation.isPending || isOffline}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Remove budget limit"
          >
            <Trash2 size={15} color={colors.danger} />
            <Text style={[styles.deleteBtnText, { color: colors.danger }]}>
              {deleteMutation.isPending
                ? 'Removing...'
                : isOffline
                ? 'Needs a Connection'
                : 'Remove Budget Limit'}
            </Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    ...typography.heading.md,
    fontWeight: '700',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  editBtnText: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '600',
  },
  closeBtn: {
    padding: 4,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  heroSection: {
    paddingVertical: 8,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  categoryColorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  categoryName: {
    ...typography.heading.sm,
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusBadgeText: {
    ...typography.body.xs,
    fontSize: 10,
    fontWeight: '600',
  },
  amountDisplay: {
    alignItems: 'center',
    paddingVertical: 8,
    gap: 4,
  },
  amountLabel: {
    ...typography.body.xs,
    fontSize: 11,
    letterSpacing: 0.5,
  },
  limitSubtext: {
    ...typography.body.sm,
    fontSize: 13,
    marginTop: 2,
  },
  progressMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  remainingText: {
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: '600',
  },
  percentageText: {
    ...typography.body.xs,
    fontSize: 12,
  },
  unbudgetedNotice: {
    padding: 14,
    borderRadius: 6,
    borderWidth: 1,
    marginTop: 8,
  },
  unbudgetedText: {
    ...typography.body.sm,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  pacingCard: {
    padding: 16,
    borderRadius: 8,
    gap: 12,
  },
  historyCard: {
    padding: 16,
    borderRadius: 8,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  cardTitle: {
    ...typography.heading.sm,
    fontSize: 14,
    fontWeight: '600',
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  gridCol: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  gridDivider: {
    width: 1,
    height: 32,
  },
  gridLabel: {
    ...typography.body.xs,
    fontSize: 11,
    textAlign: 'center',
  },
  gridValue: {
    ...typography.tabular.sm,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  historyChartRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 90,
    paddingTop: 8,
  },
  historyCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  barTrack: {
    width: 16,
    height: 48,
    borderRadius: 3,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 3,
  },
  historyMonthLabel: {
    ...typography.body.xs,
    fontSize: 10,
  },
  historyAmountText: {
    ...typography.tabular.sm,
    fontSize: 10,
  },
  txHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  sectionTitle: {
    ...typography.heading.sm,
    fontSize: 14,
    fontWeight: '600',
  },
  txCount: {
    ...typography.body.xs,
    fontSize: 12,
  },
  transactionsList: {
    gap: 8,
  },
  txCardWrapper: {
    paddingHorizontal: 12,
    paddingVertical: 2,
  },
  emptyCard: {
    padding: 24,
    alignItems: 'center',
    borderRadius: 8,
  },
  emptyTitle: {
    ...typography.heading.sm,
    fontSize: 14,
    marginBottom: 4,
  },
  emptySub: {
    ...typography.body.sm,
    fontSize: 12,
    textAlign: 'center',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 8,
  },
  deleteBtnText: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '600',
  },
});
