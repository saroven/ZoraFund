import { useMemo, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Plus, AlertCircle, CheckCircle2, Wallet, ChevronRight } from 'lucide-react-native';
import { useBudgets } from '../../api/hooks/useBudgets';
import { Card } from '../ui/Card';
import { MoneyText } from '../ui/MoneyText';
import { Progress } from '../ui/Progress';
import { Skeleton } from '../ui/Skeleton';
import { ErrorState, EmptyState } from '../ui/QueryState';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { TAB_SCROLL_PADDING_BOTTOM } from '../../theme/layout';
import { useCurrency } from '../../hooks/useCurrency';
import { getErrorMessage } from '../../utils/errorMessage';
import type { BudgetCategoryItem } from '../../api/client';

export function BudgetsView({ hideHeader = true }: { hideHeader?: boolean } = {}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { currency, format } = useCurrency();

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const { data: overview, isLoading, isError, error, refetch, isRefetching } = useBudgets(currentMonth, currentYear);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );
  const categories: BudgetCategoryItem[] = overview?.categories ?? [];

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const currentMonthLabel = `${monthNames[currentMonth - 1]} ${currentYear}`;

  const totalSpent = useMemo(
    () => categories.reduce((sum, b) => sum + Number(b.spent_amount ?? 0), 0),
    [categories]
  );
  const totalLimit = useMemo(
    () => categories.reduce((sum, b) => sum + Number(b.budget_amount ?? 0), 0),
    [categories]
  );
  const totalRemaining = Math.max(0, totalLimit - totalSpent);
  const overallPercentage = totalLimit > 0 ? Math.min(100, Math.round((totalSpent / totalLimit) * 100)) : 0;
  const isOverallOver = totalSpent > totalLimit && totalLimit > 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {!hideHeader && (
        <>
          <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
            <View style={styles.headerLeft}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>Category Budgets</Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{currentMonthLabel}</Text>
            </View>

            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: colors.brandPrimary }]}
              onPress={() => router.push('/modal/budget-form')}
              activeOpacity={0.8}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel="Add new budget"
              accessibilityRole="button"
            >
              <Plus size={14} color={colors.brandPrimaryText} strokeWidth={2.5} />
              <Text style={[styles.addButtonText, { color: colors.brandPrimaryText }]}>Add Budget</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.headerRule, { backgroundColor: colors.borderSubtle }]} />
        </>
      )}

      {isLoading && !overview ? (
        <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
          <Skeleton.Card height={120} style={{ marginBottom: 16 }} />
          <Skeleton.Row />
          <Skeleton.Row />
          <Skeleton.Row />
        </View>
      ) : isError && !overview ? (
        <ErrorState
          message={getErrorMessage(error, 'Could not load your budgets.')}
          onRetry={() => refetch()}
        />
      ) : (
        <FlatList
          data={categories}
          keyExtractor={(item) => item.id ?? `budget-${item.category_id}`}
          contentContainerStyle={styles.listContent}
          removeClippedSubviews={Platform.OS !== 'web'}
          initialNumToRender={12}
          maxToRenderPerBatch={15}
          windowSize={7}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListHeaderComponent={
            categories.length > 0 ? (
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
                    <Wallet size={15} color={colors.textSecondary} />
                    <Text style={[styles.summaryTitle, { color: colors.textSecondary }]}>
                      Total Monthly Burn
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.summaryBadge,
                      {
                        backgroundColor: isOverallOver ? colors.expenseMuted : colors.incomeMuted,
                        borderColor: isOverallOver ? colors.danger : colors.primary,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.summaryBadgeText,
                        { color: isOverallOver ? colors.danger : colors.primary },
                      ]}
                    >
                      {overallPercentage}% Used
                    </Text>
                  </View>
                </View>

                <Progress
                  value={totalSpent}
                  max={totalLimit}
                  tone="auto"
                  height={6}
                  style={{ marginVertical: 12 }}
                />

                <View style={styles.summaryMetricsGrid}>
                  <View style={styles.metricCol}>
                    <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Total Spent</Text>
                    <MoneyText
                      value={totalSpent}
                      currency={currency}
                      variant="md"
                      tone={isOverallOver ? 'expense' : 'neutral'}
                    />
                  </View>
                  <View style={[styles.metricDivider, { backgroundColor: colors.borderSubtle }]} />
                  <View style={styles.metricCol}>
                    <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Budget Pool</Text>
                    <MoneyText
                      value={totalLimit}
                      currency={currency}
                      variant="md"
                      tone="neutral"
                    />
                  </View>
                  <View style={[styles.metricDivider, { backgroundColor: colors.borderSubtle }]} />
                  <View style={styles.metricCol}>
                    <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Remaining</Text>
                    <MoneyText
                      value={totalRemaining}
                      currency={currency}
                      variant="md"
                      tone={totalRemaining === 0 ? 'expense' : 'income'}
                    />
                  </View>
                </View>
              </Card>
            ) : null
          }
          renderItem={({ item }) => {
            const spent = Number(item.spent_amount ?? 0);
            const limit = Number(item.budget_amount ?? 0);
            const hasBudget = limit > 0;
            const isExplicitZero = item.id != null && limit === 0;
            const isUnbudgeted = item.status === 'unbudgeted' || (!item.id && limit === 0);
            const isOver = hasBudget ? spent > limit : isExplicitZero ? spent > 0 : false;
            const pct = hasBudget ? Math.round((spent / limit) * 100) : 0;
            const remaining = hasBudget ? Math.max(0, limit - spent) : 0;

            return (
              <Card
                style={[
                  styles.budgetItemCard,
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
                <TouchableOpacity
                  onPress={() =>
                    router.push({
                      pathname: '/modal/budget-detail',
                      params: {
                        id: item.id || '',
                        categoryId: item.category_id || '',
                        categoryName: item.category_name || '',
                      },
                    })
                  }
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.category_name || 'Category'} budget: ${
                    hasBudget
                      ? `${format(spent)} of ${format(limit)}, ${isOver ? 'over budget' : `${format(remaining)} remaining`}`
                      : isUnbudgeted
                      ? `Unbudgeted, ${format(spent)} spent`
                      : `${format(0)} budget, ${format(spent)} spent`
                  }`}
                  accessibilityHint="Tap to view budget details and breakdown"
                >
                {/* Header Row: Category & Amounts */}
                <View style={styles.budgetHeader}>
                  <View style={styles.categoryInfo}>
                    {item.category_color ? (
                      <View style={[styles.colorDot, { backgroundColor: item.category_color }]} />
                    ) : null}
                    <Text style={[styles.categoryName, { color: colors.textPrimary }]} numberOfLines={1}>
                      {item.category_name || 'Category'}
                    </Text>
                  </View>

                  <View style={styles.budgetAmounts}>
                    {hasBudget ? (
                      <View style={styles.amountGroup}>
                        <MoneyText
                          value={spent}
                          currency={currency}
                          variant="md"
                          tone={isOver ? 'expense' : 'neutral'}
                        />
                        <Text style={[styles.limitText, { color: colors.textMuted }]}>
                          {' of '}
                          <MoneyText value={limit} currency={currency} variant="sm" tone="muted" />
                        </Text>
                      </View>
                    ) : isExplicitZero ? (
                      <View style={styles.amountGroup}>
                        <MoneyText
                          value={spent}
                          currency={currency}
                          variant="md"
                          tone={spent > 0 ? 'expense' : 'neutral'}
                        />
                        <Text style={[styles.limitText, { color: colors.textMuted }]}>
                          {` (${format(0)} limit)`}
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.amountGroup}>
                        <MoneyText
                          value={spent}
                          currency={currency}
                          variant="md"
                          tone="neutral"
                        />
                        <Text style={[styles.limitText, { color: colors.textMuted }]}>
                          {' spent'}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>

                {/* Progress bar only for categories with actual budget limits */}
                {hasBudget ? (
                  <Progress
                    value={spent}
                    max={limit}
                    tone="auto"
                    height={4}
                    style={{ marginTop: 8, marginBottom: 2 }}
                  />
                ) : null}

                {/* Footer Status Row */}
                <View style={[styles.budgetFooter, !hasBudget && { marginTop: 4 }]}>
                  {hasBudget ? (
                    <>
                      <View style={styles.footerLeft}>
                        {isOver ? (
                          <View style={styles.statusGroup}>
                            <AlertCircle size={12} color={colors.danger} />
                            <Text style={[styles.overText, { color: colors.danger }]}>
                              Over by <MoneyText value={spent - limit} currency={currency} variant="tiny" tone="expense" />
                            </Text>
                          </View>
                        ) : (
                          <View style={styles.statusGroup}>
                            <CheckCircle2 size={12} color={colors.income} />
                            <Text style={[styles.safeText, { color: colors.textSecondary }]}>
                              <MoneyText value={remaining} currency={currency} variant="tiny" tone="income" /> remaining
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={[styles.pctLabel, { color: isOver ? colors.danger : colors.textSecondary }]}>
                        {pct}%
                      </Text>
                    </>
                  ) : isExplicitZero ? (
                    <>
                      <Text style={[styles.footerStatusText, { color: spent > 0 ? colors.danger : colors.textSecondary }]}>
                        {spent > 0 ? 'Exceeded zero budget limit' : `On track (${format(0)} limit)`}
                      </Text>
                      <View style={styles.footerActionGroup}>
                        <Text style={[styles.footerActionText, { color: colors.textSecondary }]}>Edit</Text>
                        <ChevronRight size={13} color={colors.textMuted} />
                      </View>
                    </>
                  ) : (
                    <>
                      <Text style={[styles.footerStatusText, { color: colors.textMuted }]}>Unbudgeted</Text>
                      <View style={styles.footerActionGroup}>
                        <Text style={[styles.footerActionText, { color: colors.textSecondary }]}>Set limit</Text>
                        <ChevronRight size={13} color={colors.textMuted} />
                      </View>
                    </>
                  )}
                </View>
              </TouchableOpacity>
            </Card>
          );
          }}
          ListEmptyComponent={
            <EmptyState
              title="No budgets configured"
              message={`You haven't set any spending limits for ${currentMonthLabel}. Create category budgets to track and cap your outflow.`}
              actionText="Create Budget"
              onAction={() => router.push('/modal/budget-form')}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerLeft: {
    gap: 2,
  },
  title: {
    ...typography.display.lg,
    fontSize: 22,
    fontWeight: '700',
  },
  subtitle: {
    ...typography.body.sm,
    fontSize: 12,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 6,
    minHeight: 38,
  },
  addButtonText: {
    fontFamily: typography.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  headerRule: {
    height: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: TAB_SCROLL_PADDING_BOTTOM,
  },
  summaryCard: {
    marginBottom: 16,
    padding: 16,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summaryTitle: {
    ...typography.body.md,
    fontSize: 13,
    fontWeight: '500',
  },
  summaryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  summaryBadgeText: {
    ...typography.tabular.sm,
    fontSize: 11,
    fontWeight: '600',
  },
  summaryMetricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  metricCol: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  metricDivider: {
    width: 1,
    height: 24,
  },
  metricLabel: {
    ...typography.body.sm,
    fontSize: 11,
  },
  budgetItemCard: {
    marginBottom: 10,
    padding: 14,
  },
  colorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  amountGroup: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
  },
  budgetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  categoryInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  categoryName: {
    ...typography.body.bold,
    fontSize: 14,
    fontWeight: '600',
  },
  categoryMeta: {
    ...typography.body.sm,
    fontSize: 11,
  },
  budgetAmounts: {
    alignItems: 'flex-end',
    gap: 1,
  },
  limitText: {
    ...typography.body.sm,
    fontSize: 11,
  },
  budgetFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  safeText: {
    ...typography.body.sm,
    fontSize: 11,
  },
  overText: {
    ...typography.body.sm,
    fontSize: 11,
    fontWeight: '600',
  },
  pctLabel: {
    ...typography.tabular.sm,
    fontSize: 11,
    fontWeight: '600',
  },
  // Shared footer text styles — replaces anonymous inline styles in zero/unbudgeted branches
  footerStatusText: {
    ...typography.body.sm,
    fontSize: 11,
  },
  footerActionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  footerActionText: {
    ...typography.body.sm,
    fontSize: 11,
    fontWeight: '500',
  },
});
