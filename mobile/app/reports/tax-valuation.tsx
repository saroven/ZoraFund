import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Platform, Share } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft, Download, Calendar } from 'lucide-react-native';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { useTaxValuation } from '../../src/api/hooks/useReports';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { Card } from '../../src/components/ui/Card';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { ErrorState } from '../../src/components/ui/QueryState';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { useToastStore } from '../../src/store/toastStore';
import { api } from '../../src/api/client';

const TAX_YEARS = ['2024-2025', '2023-2024', '2022-2023'];

export default function TaxValuationReport() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [selectedYear, setSelectedYear] = useState<string>('2024-2025');

  const { data, isLoading, isError, error, refetch, isRefetching } = useTaxValuation(selectedYear);

  const handleExportCsv = async () => {
    try {
      useToastStore.getState().showToast({
        type: 'info',
        title: 'Exporting Tax Schedule',
        message: 'Preparing IT-10B schedule export...',
      });
      if (Platform.OS === 'web') {
        window.open(`/api/v1/reports/export-transactions?tax_year=${selectedYear}`, '_blank');
      } else {
        await Share.share({
          title: `NBR IT-10B Statement (${selectedYear})`,
          url: `${api.getBaseUrl()}/reports/export-transactions?tax_year=${selectedYear}`,
        });
      }
    } catch {
      useToastStore.getState().showToast({
        type: 'error',
        title: 'Export Failed',
        message: 'Could not export schedule.',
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
          <Text style={[styles.title, { color: colors.textPrimary }]}>NBR IT-10B Wealth Statement</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            National Board of Revenue • Bangladesh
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

      {/* Fiscal Year Tabs */}
      <View style={[styles.yearSelectorRow, { borderBottomColor: colors.borderSubtle }]}>
        {TAX_YEARS.map((yr) => {
          const isActive = selectedYear === yr;
          return (
            <TouchableOpacity
              key={yr}
              style={[
                styles.yearPill,
                isActive && [styles.yearPillActive, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }],
              ]}
              onPress={() => setSelectedYear(yr)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.yearPillText,
                  {
                    color: isActive ? colors.textPrimary : colors.textMuted,
                    fontWeight: isActive ? '600' : '500',
                  },
                ]}
              >
                FY {yr}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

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
            <Skeleton width="50%" height={24} />
            <Skeleton width="80%" height={36} />
            <Skeleton.Card height={120} />
            <Skeleton.Card height={120} />
          </View>
        ) : isError && !data ? (
          <ErrorState
            message={getErrorMessage(error, 'Could not load tax statement.')}
            onRetry={() => refetch()}
          />
        ) : (
          <>
            {/* Period Callout */}
            <View style={[styles.periodBadge, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
              <Calendar size={14} color={colors.secondary} />
              <Text style={[styles.periodText, { color: colors.textSecondary }]}>
                Assessment Period: {data?.period_start} to {data?.period_end}
              </Text>
            </View>

            {/* Inflows & Outflows Shelf */}
            <Card style={styles.summaryShelf}>
              <View style={styles.shelfStat}>
                <Text style={[styles.shelfLabel, { color: colors.textMuted }]}>Gross Income</Text>
                <MoneyText value={data?.gross_income ?? 0} variant="lg" tone="income" />
              </View>

              <View style={[styles.shelfDivider, { backgroundColor: colors.borderSubtle }]} />

              <View style={styles.shelfStat}>
                <Text style={[styles.shelfLabel, { color: colors.textMuted }]}>Annual Expenses</Text>
                <MoneyText value={data?.total_expenses ?? 0} variant="lg" tone="expense" />
              </View>

              <View style={[styles.shelfDivider, { backgroundColor: colors.borderSubtle }]} />

              <View style={styles.shelfStat}>
                <Text style={[styles.shelfLabel, { color: colors.textMuted }]}>Net Inflow</Text>
                <MoneyText value={data?.net_savings ?? 0} variant="lg" tone="neutral" />
              </View>
            </Card>

            {/* Net Wealth Position */}
            <View style={[styles.wealthCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
              <Text style={[styles.wealthLabel, { color: colors.textMuted }]}>TOTAL NET WEALTH AT PERIOD CLOSE</Text>
              <MoneyText value={data?.net_wealth ?? 0} variant="hero" tone="neutral" />

              <View style={styles.wealthBreakdownRow}>
                <Text style={[styles.wealthSubText, { color: colors.textSecondary }]}>
                  Assets: <Text style={{ color: colors.income, fontWeight: '600' }}>BDT {data?.total_assets.toLocaleString()}</Text>
                </Text>
                <Text style={[styles.wealthSubText, { color: colors.textSecondary }]}>
                  Liabilities: <Text style={{ color: colors.expense, fontWeight: '600' }}>BDT {data?.total_liabilities.toLocaleString()}</Text>
                </Text>
              </View>
            </View>

            {/* Bank Balances Schedule */}
            <Text style={[styles.sectionHeading, { color: colors.textMuted }]}>SCHEDULE: BANK DEPOSITS & WALLETS</Text>
            <Card style={styles.scheduleCard}>
              {(data?.liquid_accounts ?? []).map((acc) => (
                <View key={acc.id} style={[styles.scheduleRow, { borderBottomColor: colors.borderSubtle }]}>
                  <Text style={[styles.scheduleName, { color: colors.textPrimary }]}>{acc.name}</Text>
                  <MoneyText value={acc.balance} variant="sm" tone="neutral" />
                </View>
              ))}
            </Card>

            {/* Liabilities Schedule */}
            <Text style={[styles.sectionHeading, { color: colors.textMuted }]}>SCHEDULE: OUTSTANDING LIABILITIES</Text>
            <Card style={styles.scheduleCard}>
              {(data?.liabilities ?? []).length === 0 ? (
                <Text style={[styles.emptySchedule, { color: colors.textMuted }]}>
                  No reportable liabilities at close of fiscal year.
                </Text>
              ) : (
                (data?.liabilities ?? []).map((l) => (
                  <View key={l.id} style={[styles.scheduleRow, { borderBottomColor: colors.borderSubtle }]}>
                    <Text style={[styles.scheduleName, { color: colors.textPrimary }]}>{l.name}</Text>
                    <MoneyText value={l.current_balance} variant="sm" tone="expense" />
                  </View>
                ))
              )}
            </Card>

            {/* Disclaimer */}
            <Text style={[styles.disclaimerText, { color: colors.textMuted }]}>
              Note: This statement is compiled from recorded ledger entries and bank balances in accordance with Section 167 of the Bangladesh Income Tax Act 2023. Verify with an accredited tax practitioner prior to official submission.
            </Text>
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
  yearSelectorRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
  },
  yearPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  yearPillActive: {
    borderWidth: 1,
  },
  yearPillText: {
    fontFamily: typography.sans,
    fontSize: 12,
  },
  scrollContent: {
    padding: 16,
    gap: 14,
  },
  periodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
  },
  periodText: {
    fontFamily: typography.sans,
    fontSize: 12,
  },
  summaryShelf: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
  },
  shelfStat: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  shelfLabel: {
    ...typography.body.xs,
    fontSize: 11,
  },
  shelfDivider: {
    width: 1,
    height: 32,
  },
  wealthCard: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  wealthLabel: {
    ...typography.tabular.sm,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
  },
  wealthBreakdownRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 4,
  },
  wealthSubText: {
    fontFamily: typography.sans,
    fontSize: 12,
  },
  sectionHeading: {
    ...typography.tabular.sm,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
    marginTop: 6,
    paddingHorizontal: 4,
  },
  scheduleCard: {
    paddingHorizontal: 14,
  },
  scheduleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  scheduleName: {
    fontFamily: typography.sans,
    fontSize: 13,
  },
  emptySchedule: {
    fontFamily: typography.sans,
    fontSize: 12,
    paddingVertical: 12,
  },
  disclaimerText: {
    ...typography.body.xs,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 8,
    textAlign: 'center',
  },
});
