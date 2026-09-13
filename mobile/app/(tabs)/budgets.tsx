import React from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { AlertCircle, CheckCircle2, Plus, Edit2, PieChart, Wallet } from 'lucide-react-native';
import { useBudgets } from '../../src/api/hooks/useBudgets';
import { Card } from '../../src/components/ui/Card';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { Button } from '../../src/components/ui/Button';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { formatCurrency } from '../../src/utils/currency';

export default function BudgetsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const { data: budgets, isLoading, refetch, isRefetching } = useBudgets(currentMonth, currentYear);

  const monthNames = [
    'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
    'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
  ];
  const currentMonthLabel = `${monthNames[currentMonth - 1]} ${currentYear}`;

  const totalSpent = (budgets || []).reduce((sum: number, b: any) => sum + Number(b.spent || 0), 0);
  const totalLimit = (budgets || []).reduce((sum: number, b: any) => sum + Number(b.amount || 0), 0);
  const totalRemaining = Math.max(0, totalLimit - totalSpent);
  const overallPercentage = totalLimit > 0 ? Math.min(100, Math.round((totalSpent / totalLimit) * 100)) : 0;
  const isOverallOver = totalSpent > totalLimit && totalLimit > 0;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerLeft}>
          <HeaderTag label={`${currentMonthLabel} BUDGET POOL`} />
          <Text style={styles.title}>Category Budgets</Text>
        </View>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push('/modal/budget-form')}
          activeOpacity={0.8}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Add new budget"
          accessibilityRole="button"
        >
          <Plus size={14} color="#090D16" strokeWidth={2.5} />
          <Text style={styles.addButtonText}>ADD BUDGET</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.headerRule} />

      {isLoading && !budgets ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        >
          {budgets && budgets.length > 0 ? (
            /* Ultra-Compact Monthly Pool Summary Card */
            <Card style={styles.summaryCard}>
              <View style={styles.summaryTopRow}>
                <View style={styles.summaryTitleGroup}>
                  <Wallet size={14} color={colors.primary} />
                  <Text style={styles.summaryTitle}>TOTAL POOL BURN</Text>
                </View>
                <View style={[styles.summaryBadge, { borderColor: isOverallOver ? `${colors.danger}60` : `${colors.primary}60`, backgroundColor: isOverallOver ? `${colors.danger}15` : `${colors.primary}15` }]}>
                  <Text style={[styles.summaryBadgeText, { color: isOverallOver ? colors.danger : colors.primary }]}>
                    {overallPercentage}% USED
                  </Text>
                </View>
              </View>

              {/* Overall pool bar */}
              <View style={styles.poolTrack}>
                <View
                  style={[
                    styles.poolFill,
                    {
                      width: `${overallPercentage}%`,
                      backgroundColor: isOverallOver ? colors.danger : colors.primary,
                    },
                  ]}
                />
              </View>

              <View style={styles.summaryMetricsGrid}>
                <View style={styles.metricCol}>
                  <Text style={styles.metricLabel}>TOTAL SPENT</Text>
                  <Text style={[styles.metricValue, { color: isOverallOver ? colors.danger : colors.textPrimary }]}>{formatCurrency(totalSpent)}</Text>
                </View>
                <View style={styles.metricDivider} />
                <View style={styles.metricCol}>
                  <Text style={styles.metricLabel}>BUDGET POOL</Text>
                  <Text style={styles.metricValue}>{formatCurrency(totalLimit)}</Text>
                </View>
                <View style={styles.metricDivider} />
                <View style={styles.metricCol}>
                  <Text style={styles.metricLabel}>REMAINING</Text>
                  <Text style={[styles.metricValue, { color: colors.primary }]}>{formatCurrency(totalRemaining)}</Text>
                </View>
              </View>
            </Card>
          ) : null}

          {budgets && budgets.length > 0 ? (
            budgets.map((item: any) => {
              const percentage = item.percentage_used || 0;
              const isOver = item.is_over_budget || percentage > 100;
              const isWarning = percentage >= 80 && !isOver;

              const spent = Number(item.spent || 0);
              const limit = Number(item.amount || 0);
              const remaining = Math.max(0, limit - spent);

              const progressColor = isOver
                ? colors.danger
                : isWarning
                ? colors.warning
                : colors.primary;

              const statusLabel = isOver
                ? `OVER (${Math.round(percentage)}%)`
                : isWarning
                ? `WARN (${Math.round(percentage)}%)`
                : `${Math.round(percentage)}%`;

              return (
                <TouchableOpacity
                  key={item.id ?? `budget-${item.category_id}`}
                  activeOpacity={0.75}
                  onPress={() =>
                    router.push({
                      pathname: '/modal/budget-form',
                      params: {
                        id: item.id || '',
                        categoryId: item.category_id || '',
                        categoryName: item.category_name || '',
                        amount: String(item.amount || ''),
                      },
                    })
                  }
                >
                  <Card style={[styles.budgetCard, isOver ? styles.budgetCardOver : null]}>
                    {/* Title & Status Header Row */}
                    <View style={styles.titleRow}>
                      <Text style={styles.categoryName} numberOfLines={1}>
                        {item.category_name || 'Category'}
                      </Text>

                      <View style={styles.statusGroup}>
                        <View
                          style={[
                            styles.statusBadge,
                            {
                              borderColor: isOver ? colors.danger : isWarning ? colors.warning : `${colors.primary}60`,
                              backgroundColor: isOver ? `${colors.danger}15` : isWarning ? `${colors.warning}15` : `${colors.primary}12`,
                            },
                          ]}
                        >
                          {isOver ? (
                            <AlertCircle size={10} color={colors.danger} style={{ marginRight: 3 }} />
                          ) : (
                            <CheckCircle2 size={10} color={progressColor} style={{ marginRight: 3 }} />
                          )}
                          <Text style={[styles.statusText, { color: progressColor }]}>
                            {statusLabel}
                          </Text>
                        </View>

                        <View style={styles.editBtn}>
                          <Edit2 size={12} color={colors.textSecondary} />
                        </View>
                      </View>
                    </View>

                    {/* Dynamic High-Contrast Progress Bar */}
                    <View style={styles.progressBarBackground}>
                      <View
                        style={[
                          styles.progressBarFill,
                          {
                            width: `${Math.min(percentage, 100)}%`,
                            backgroundColor: progressColor,
                          },
                        ]}
                      />
                    </View>

                    {/* Monospaced Figures Row */}
                    <View style={styles.amountsRow}>
                      <Text style={styles.amountText}>
                        <Text style={{ color: colors.textMuted }}>SPENT: </Text>
                        <Text style={{ color: isOver ? colors.danger : colors.textPrimary, fontWeight: '700' }}>
                          {formatCurrency(spent)}
                        </Text>
                        <Text style={{ color: colors.textMuted }}> / {formatCurrency(limit)}</Text>
                      </Text>

                      <Text style={styles.remainingText}>
                        {isOver ? (
                          <Text style={{ color: colors.danger, fontWeight: '700' }}>+{formatCurrency(spent - limit)} OVER</Text>
                        ) : (
                          <Text style={{ color: colors.primary, fontWeight: '700' }}>{formatCurrency(remaining)} LEFT</Text>
                        )}
                      </Text>
                    </View>
                  </Card>
                </TouchableOpacity>
              );
            })
          ) : (
            <Card style={styles.emptyCard}>
              <View style={styles.emptyIconBox}>
                <PieChart size={30} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>No Budgets Set For {monthNames[currentMonth - 1]}</Text>
              <Text style={styles.emptySubtitle}>
                Set category limits to track monthly spending thresholds.
              </Text>
              <Button
                title="SET CATEGORY BUDGET"
                onPress={() => router.push('/modal/budget-form')}
                style={styles.emptyButton}
              />
            </Card>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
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
  addButton: {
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
  addButtonText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: '#090D16',
  },
  listContent: {
    padding: 16,
    paddingBottom: 80,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryCard: {
    padding: 12,
    marginBottom: 12,
  },
  ledgerContainer: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 2,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
  budgetRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderStrong,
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
  poolTrack: {
    height: 6,
    backgroundColor: colors.background,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: 'hidden',
    marginBottom: 10,
  },
  poolFill: {
    height: '100%',
    borderRadius: 1,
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
  budgetCard: {
    marginBottom: 10,
    padding: 12,
  },
  budgetCardOver: {
    borderColor: colors.danger,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryName: {
    ...typography.heading.card,
    color: colors.textPrimary,
    flex: 1,
    paddingRight: 8,
  },
  statusGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 2,
    borderWidth: 1,
  },
  statusText: {
    ...typography.monoPrimary.tiny,
  },
  editBtn: {
    width: 28,
    height: 28,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressBarBackground: {
    height: 6,
    borderRadius: 2,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 1,
  },
  amountsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amountText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
  },
  remainingText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
  },
  emptyCard: {
    alignItems: 'center',
    padding: 24,
    marginTop: 10,
  },
  emptyIconBox: {
    width: 48,
    height: 48,
    borderRadius: 2,
    backgroundColor: `${colors.primary}15`,
    borderWidth: 1,
    borderColor: `${colors.primary}40`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    ...typography.display.md,
    fontSize: 16,
    color: colors.textPrimary,
    marginBottom: 4,
    textAlign: 'center',
  },
  emptySubtitle: {
    ...typography.body.sm,
    color: colors.textMuted,
    textAlign: 'center',
    maxWidth: 260,
    marginBottom: 12,
  },
  emptyButton: {
    marginTop: 4,
  },
});


