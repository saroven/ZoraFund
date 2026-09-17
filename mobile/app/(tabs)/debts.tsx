import React from "react";
import {
  View, Text, FlatList, StyleSheet, Platform,
  TouchableOpacity, RefreshControl, ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from "expo-router";
import { Plus, Scale, AlertTriangle, TrendingDown, Calculator } from "lucide-react-native";
import { useDebts, useDeleteDebt } from "../../src/api/hooks/useDebts";
import { DebtCard } from "../../src/components/debts/DebtCard";
import { OfflineBanner } from "../../src/components/common/OfflineBanner";
import { Card } from "../../src/components/ui/Card";
import { HeaderTag } from "../../src/components/ui/HeaderTag";
import { Button } from "../../src/components/ui/Button";
import { colors } from "../../src/theme/colors";
import { typography } from "../../src/theme/typography";
import { TAB_SCROLL_PADDING_BOTTOM } from "../../src/theme/layout";
import { useCurrency } from "../../src/hooks/useCurrency";
import { useToastStore } from "../../src/store/toastStore";
import { getErrorMessage } from "../../src/utils/errorMessage";
import type { Debt } from "../../src/api/client";

export default function DebtsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { format, currency } = useCurrency();
  const { data: debts = [], isLoading, refetch, isRefetching } = useDebts();
  const deleteMutation = useDeleteDebt();

  const totalBalance = debts.reduce((s, d) => s + Number(d.current_balance ?? 0), 0);
  const highInterestCount = debts.filter((d) => Number(d.interest_rate ?? 0) >= 15).length;
  const avgRate = debts.length > 0
    ? debts.reduce((s, d) => s + Number(d.interest_rate ?? 0), 0) / debts.length
    : 0;

  const handleDelete = (debt: Debt) => {
    if (!debt.id) return;
    useToastStore.getState().showConfirm({
      title: "Delete Debt",
      message: "Remove " + (debt.name ?? "this debt") + "?",
      confirmText: "DELETE",
      isDestructive: true,
      onConfirm: () =>
        deleteMutation.mutate(debt.id!, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: "success",
              title: "Debt Deleted",
              message: `"${debt.name || 'Debt'}" was deleted.`,
            });
          },
          onError: (e: unknown) =>
            useToastStore.getState().showToast({
              type: "error",
              title: "Delete Failed",
              message: getErrorMessage(e, "Failed to delete debt."),
            }),
        }),
    });
  };

  const handleEdit = (debt: Debt) => {
    router.push({ pathname: "/modal/debt-form", params: { id: debt.id } });
  };

  const handlePress = (debt: Debt) => {
    router.push({ pathname: '/modal/debt-detail', params: { id: debt.id } });
  };

  return (
    <View style={styles.container}>
      <OfflineBanner />
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerLeft}>
          <HeaderTag label="DEBT OBLIGATIONS" />
          <Text style={styles.title}>Debt Tracker</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <TouchableOpacity
            style={styles.simBtn}
            onPress={() => router.push("/modal/debt-simulator")}
            activeOpacity={0.8}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Open payoff simulator"
            accessibilityRole="button"
          >
            <Calculator size={14} color={colors.primary} strokeWidth={2.5} />
            <Text style={styles.simBtnText}>SIMULATE</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => router.push("/modal/debt-form")}
            activeOpacity={0.8}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Add new debt"
            accessibilityRole="button"
          >
            <Plus size={14} color={colors.textInverse} strokeWidth={2.5} />
            <Text style={styles.addBtnText}>ADD DEBT</Text>
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.headerRule} />

      {isLoading && debts.length === 0 ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={debts}
          keyExtractor={(debt) => debt.id ?? `debt-${debt.name}`}
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} colors={[colors.primary]} />}
          ListHeaderComponent={
            <>
              {debts && debts.length > 0 ? (
                <Card style={styles.summaryCard}>
                  <View style={styles.summaryTopRow}>
                    <View style={styles.summaryTitleGroup}>
                      <TrendingDown size={14} color={colors.expense} />
                      <Text style={styles.summaryTitle}>TOTAL DEBT OUTSTANDING</Text>
                    </View>
                    <View style={[styles.summaryBadge, { borderColor: `${colors.expense}60`, backgroundColor: `${colors.expense}15` }]}>
                      <Text style={[styles.summaryBadgeText, { color: colors.expense }]}>
                        {format(totalBalance)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.summaryMetricsGrid}>
                    <View style={styles.metricCol}>
                      <Text style={styles.metricLabel}>AVG. APR</Text>
                      <Text style={styles.metricValue}>{avgRate.toFixed(1)}%</Text>
                    </View>
                    <View style={styles.metricDivider} />
                    <View style={styles.metricCol}>
                      <Text style={styles.metricLabel}>HIGH INTEREST</Text>
                      <Text style={[styles.metricValue, highInterestCount > 0 ? { color: colors.warning } : {}]}>{highInterestCount}</Text>
                    </View>
                    <View style={styles.metricDivider} />
                    <View style={styles.metricCol}>
                      <Text style={styles.metricLabel}>TOTAL DEBTS</Text>
                      <Text style={styles.metricValue}>{debts.length}</Text>
                    </View>
                  </View>
                </Card>
              ) : null}

              {highInterestCount > 0 && (
                <View style={styles.warningBanner}>
                  <AlertTriangle size={12} color={colors.warning} />
                  <Text style={styles.warningText}>
                    {highInterestCount} debt{highInterestCount > 1 ? "s" : ""} with 15%+ interest - consider prioritizing payoff.
                  </Text>
                </View>
              )}
            </>
          }
          renderItem={({ item: debt }) => (
            <DebtCard debt={debt} currency={currency} onPress={handlePress} onEdit={handleEdit} onDelete={handleDelete} />
          )}
          ListEmptyComponent={
            <Card style={styles.emptyCard}>
              <View style={styles.emptyIconBox}>
                <Scale size={36} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>No Debts Tracked</Text>
              <Text style={styles.emptySubtitle}>
                Track loans, credit cards, and other obligations to plan your payoff strategy.
              </Text>
              <Button
                title="ADD FIRST DEBT"
                onPress={() => router.push("/modal/debt-form")}
                style={{ marginTop: 12 }}
              />
            </Card>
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
    color: colors.textInverse,
  },
  simBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: colors.surface,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  simBtnText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
  },
  content: {
    padding: 16,
    paddingBottom: TAB_SCROLL_PADDING_BOTTOM,
  },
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
  warningBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(245, 158, 11, 0.12)",
    borderWidth: 1,
    borderColor: colors.warning,
    borderRadius: 2,
    padding: 8,
    marginBottom: 12,
  },
  warningText: {
    ...typography.monoPrimary.tiny,
    color: colors.warning,
    flex: 1,
  },
  emptyCard: {
    alignItems: "center",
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
});