import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Platform, Share } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft, Download, Scale, ShieldCheck } from 'lucide-react-native';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { useFinancialPosition } from '../../src/api/hooks/useReports';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { Card } from '../../src/components/ui/Card';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { ErrorState } from '../../src/components/ui/QueryState';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { useToastStore } from '../../src/store/toastStore';
import { api } from '../../src/api/client';

export default function FinancialPositionReport() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { data, isLoading, isError, error, refetch, isRefetching } = useFinancialPosition();

  const handleExportCsv = async () => {
    try {
      useToastStore.getState().showToast({
        type: 'info',
        title: 'Exporting CSV',
        message: 'Preparing statement export...',
      });
      if (Platform.OS === 'web') {
        window.open('/api/v1/reports/export-transactions', '_blank');
      } else {
        await Share.share({
          title: 'Financial Position Statement',
          url: `${api.getBaseUrl()}/reports/export-transactions`,
        });
      }
    } catch {
      useToastStore.getState().showToast({
        type: 'error',
        title: 'Export Failed',
        message: 'Could not export statement at this time.',
      });
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity
          style={[styles.backBtn, { borderColor: colors.borderSubtle, backgroundColor: colors.surface }]}
          onPress={() => router.back()}
          accessibilityLabel="Go back"
          accessibilityRole="button"
        >
          <ArrowLeft size={18} color={colors.textPrimary} />
        </TouchableOpacity>

        <View style={styles.headerTitleCol}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Statement of Financial Position</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Balance Sheet • {data?.as_of_date || new Date().toISOString().split('T')[0]}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.exportBtn, { borderColor: colors.borderSubtle, backgroundColor: colors.surface }]}
          onPress={handleExportCsv}
          accessibilityLabel="Export CSV"
          accessibilityRole="button"
        >
          <Download size={16} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <View style={[styles.headerRule, { backgroundColor: colors.borderSubtle }]} />

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 32 }]}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {isLoading && !data ? (
          <View style={{ gap: 16 }}>
            <Skeleton width="40%" height={24} />
            <Skeleton width="70%" height={36} />
            <Skeleton.Card height={140} />
            <Skeleton.Card height={140} />
          </View>
        ) : isError && !data ? (
          <ErrorState
            message={getErrorMessage(error, 'Could not load balance sheet statement.')}
            onRetry={() => refetch()}
          />
        ) : (
          <>
            {/* Net Position Hero */}
            <View style={[styles.heroCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
              <View style={styles.heroTopRow}>
                <Text style={[styles.heroLabel, { color: colors.textMuted }]}>EQUITY / NET POSITION</Text>
                <View style={styles.heroBadge}>
                  <ShieldCheck size={12} color={colors.primary} />
                  <Text style={[styles.heroBadgeText, { color: colors.primary }]}>VERIFIED</Text>
                </View>
              </View>

              <MoneyText
                value={data?.net_worth ?? 0}
                variant="hero"
                tone="neutral"
                style={styles.heroAmount}
              />

              <View style={[styles.heroDivider, { backgroundColor: colors.borderSubtle }]} />

              <View style={styles.heroStatsRow}>
                <View style={styles.heroStatCol}>
                  <Text style={[styles.heroStatLabel, { color: colors.textMuted }]}>Total Assets</Text>
                  <MoneyText value={data?.total_assets ?? 0} variant="md" tone="income" />
                </View>

                <View style={[styles.verticalDivider, { backgroundColor: colors.borderSubtle }]} />

                <View style={styles.heroStatCol}>
                  <Text style={[styles.heroStatLabel, { color: colors.textMuted }]}>Total Liabilities</Text>
                  <MoneyText value={data?.total_liabilities ?? 0} variant="md" tone="expense" />
                </View>
              </View>
            </View>

            {/* Assets Section */}
            <Text style={[styles.sectionHeading, { color: colors.textMuted }]}>ASSETS BREAKDOWN</Text>

            {/* Liquid Assets Shelf */}
            <Card style={styles.groupCard}>
              <View style={styles.groupHeaderRow}>
                <Text style={[styles.groupTitle, { color: colors.textPrimary }]}>Liquid & Cash Assets</Text>
                <MoneyText
                  value={data?.asset_breakdown?.liquid?.total ?? 0}
                  variant="md"
                  tone="income"
                />
              </View>

              {(data?.asset_breakdown?.liquid?.accounts ?? []).map((acc) => (
                <View key={acc.id} style={[styles.itemRow, { borderTopColor: colors.borderSubtle }]}>
                  <View style={styles.itemTitleCol}>
                    <Text style={[styles.itemName, { color: colors.textPrimary }]}>{acc.name}</Text>
                    <Text style={[styles.itemType, { color: colors.textMuted }]}>{acc.type.toUpperCase()}</Text>
                  </View>
                  <MoneyText value={acc.balance} variant="sm" tone="neutral" />
                </View>
              ))}
            </Card>

            {/* Savings & Investments Shelf */}
            {(data?.asset_breakdown?.savings_investments?.accounts?.length ?? 0) > 0 && (
              <Card style={styles.groupCard}>
                <View style={styles.groupHeaderRow}>
                  <Text style={[styles.groupTitle, { color: colors.textPrimary }]}>Savings, DPS & Investments</Text>
                  <MoneyText
                    value={data?.asset_breakdown?.savings_investments?.total ?? 0}
                    variant="md"
                    tone="income"
                  />
                </View>

                {(data?.asset_breakdown?.savings_investments?.accounts ?? []).map((acc) => (
                  <View key={acc.id} style={[styles.itemRow, { borderTopColor: colors.borderSubtle }]}>
                    <View style={styles.itemTitleCol}>
                      <Text style={[styles.itemName, { color: colors.textPrimary }]}>{acc.name}</Text>
                      <Text style={[styles.itemType, { color: colors.textMuted }]}>{acc.type.toUpperCase()}</Text>
                    </View>
                    <MoneyText value={acc.balance} variant="sm" tone="neutral" />
                  </View>
                ))}
              </Card>
            )}

            {/* Liabilities Section */}
            <Text style={[styles.sectionHeading, { color: colors.textMuted }]}>LIABILITIES & DEBTS</Text>

            <Card style={styles.groupCard}>
              <View style={styles.groupHeaderRow}>
                <Text style={[styles.groupTitle, { color: colors.textPrimary }]}>Outstanding Obligations</Text>
                <MoneyText
                  value={data?.total_liabilities ?? 0}
                  variant="md"
                  tone="expense"
                />
              </View>

              {(data?.liability_breakdown?.debts ?? []).length === 0 ? (
                <Text style={[styles.emptyNote, { color: colors.textMuted }]}>
                  No active debt liabilities recorded.
                </Text>
              ) : (
                (data?.liability_breakdown?.debts ?? []).map((debt) => (
                  <View key={debt.id} style={[styles.itemRow, { borderTopColor: colors.borderSubtle }]}>
                    <View style={styles.itemTitleCol}>
                      <Text style={[styles.itemName, { color: colors.textPrimary }]}>{debt.name}</Text>
                      <Text style={[styles.itemType, { color: colors.textMuted }]}>
                        {debt.lender_name} • {debt.interest_rate ?? 0}% APR
                      </Text>
                    </View>
                    <MoneyText value={debt.current_balance} variant="sm" tone="expense" />
                  </View>
                ))
              )}
            </Card>

            {/* Invariant Footer */}
            <View style={[styles.footerAudit, { borderColor: colors.borderSubtle }]}>
              <Scale size={14} color={colors.textMuted} />
              <Text style={[styles.footerAuditText, { color: colors.textMuted }]}>
                Accounting Invariant: Net Worth = Total Assets − Total Liabilities
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleCol: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...typography.heading.sm,
    fontSize: 16,
    fontWeight: '700',
  },
  subtitle: {
    ...typography.body.xs,
    fontSize: 11,
  },
  exportBtn: {
    width: 36,
    height: 36,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRule: {
    height: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 14,
  },
  heroCard: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 16,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  heroLabel: {
    ...typography.tabular.sm,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  heroBadgeText: {
    ...typography.tabular.sm,
    fontSize: 10,
    fontWeight: '700',
  },
  heroAmount: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 12,
  },
  heroDivider: {
    height: 1,
    marginBottom: 12,
  },
  heroStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroStatCol: {
    flex: 1,
    gap: 2,
  },
  heroStatLabel: {
    ...typography.body.xs,
    fontSize: 11,
  },
  verticalDivider: {
    width: 1,
    height: 28,
    marginHorizontal: 12,
  },
  sectionHeading: {
    ...typography.tabular.sm,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
    marginTop: 6,
    paddingHorizontal: 4,
  },
  groupCard: {
    padding: 14,
  },
  groupHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  groupTitle: {
    fontFamily: typography.sans,
    fontSize: 14,
    fontWeight: '600',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  itemTitleCol: {
    flex: 1,
    gap: 2,
  },
  itemName: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '500',
  },
  itemType: {
    ...typography.body.xs,
    fontSize: 10,
  },
  emptyNote: {
    fontFamily: typography.sans,
    fontSize: 12,
    paddingVertical: 8,
  },
  footerAudit: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderWidth: 1,
    borderRadius: 6,
    borderStyle: 'dashed',
    marginTop: 8,
  },
  footerAuditText: {
    ...typography.body.xs,
    fontSize: 11,
  },
});

