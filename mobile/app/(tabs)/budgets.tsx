import React from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { AlertCircle, CheckCircle2 } from 'lucide-react-native';
import { useBudgets } from '../../src/api/hooks/useBudgets';
import { Card } from '../../src/components/ui/Card';
import { colors } from '../../src/theme/colors';
import { formatCurrency } from '../../src/utils/currency';

export default function BudgetsScreen() {
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  const { data: budgets, isLoading, refetch, isRefetching } = useBudgets(currentMonth, currentYear);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Monthly Budgets</Text>
        <Text style={styles.subtitle}>
          Track category limits and monitor your spending thresholds
        </Text>
      </View>

      {isLoading && !budgets ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={budgets || []}
          keyExtractor={(item) => item.id || Math.random().toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          renderItem={({ item }) => {
            const percentage = item.percentage_used || 0;
            const isOver = item.is_over_budget || percentage > 100;
            const isWarning = percentage >= 80 && !isOver;

            const progressColor = isOver
              ? colors.danger
              : isWarning
              ? colors.warning
              : colors.primary;

            return (
              <Card style={styles.budgetCard}>
                <View style={styles.titleRow}>
                  <Text style={styles.categoryName}>{item.category_name || 'Category'}</Text>
                  <View style={styles.statusBadge}>
                    {isOver ? (
                      <>
                        <AlertCircle size={14} color={colors.danger} />
                        <Text style={[styles.statusText, { color: colors.danger }]}>
                          Over Budget ({Math.round(percentage)}%)
                        </Text>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={14} color={isWarning ? colors.warning : colors.primary} />
                        <Text
                          style={[
                            styles.statusText,
                            { color: isWarning ? colors.warning : colors.primary },
                          ]}
                        >
                          {Math.round(percentage)}% used
                        </Text>
                      </>
                    )}
                  </View>
                </View>

                {/* Progress bar */}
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

                {/* Amounts row */}
                <View style={styles.amountsRow}>
                  <Text style={styles.amountLabel}>
                    Spent: <Text style={styles.amountValue}>{formatCurrency(item.spent || 0)}</Text>
                  </Text>
                  <Text style={styles.amountLabel}>
                    Limit: <Text style={styles.amountValue}>{formatCurrency(item.amount || 0)}</Text>
                  </Text>
                </View>
              </Card>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyTitle}>No budgets set for this month</Text>
              <Text style={styles.emptySubtitle}>
                Create category spending limits to take control of your cash flow.
              </Text>
            </View>
          }
        />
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
    paddingHorizontal: 20,
    paddingTop: 54,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  listContent: {
    padding: 20,
    paddingBottom: 100,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  budgetCard: {
    marginBottom: 10,
    padding: 16,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  progressBarBackground: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.background,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  amountsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  amountLabel: {
    fontSize: 12,
    color: colors.textMuted,
  },
  amountValue: {
    color: colors.textSecondary,
    fontWeight: '600',
  },
  emptyContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emptySubtitle: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 4,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
});
