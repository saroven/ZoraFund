import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { TrendingUp, BarChart2, PieChart } from 'lucide-react-native';
import { NetWorthChart } from './NetWorthChart';
import { CashflowComparisonChart } from './CashflowComparisonChart';
import { CategoryDistributionWidget } from './CategoryDistributionWidget';
import type { CategoryBreakdownItem } from '../../api/client';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';

interface AnalyticsSegmentHubProps {
  netWorth: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  // Canonical backend rows — forwarded to CategoryDistributionWidget untouched.
  categoryBreakdown?: CategoryBreakdownItem[];
  monthlyTrend?: Array<{ month: string; income: number; expense: number; net: number }>;
  periodLabel?: string;
  currency?: string;
}

type TabType = 'trajectory' | 'cashflow' | 'breakdown';

export function AnalyticsSegmentHub({
  netWorth = 0,
  monthlyIncome = 0,
  monthlyExpenses = 0,
  categoryBreakdown = [],
  monthlyTrend = [],
  periodLabel,
  currency = 'BDT',
}: AnalyticsSegmentHubProps) {
  const [activeTab, setActiveTab] = useState<TabType>('trajectory');

  const tabs = React.useMemo(
    () => [
      { id: 'trajectory' as TabType, label: 'Net Worth', icon: TrendingUp },
      { id: 'cashflow' as TabType, label: 'Cash Flow', icon: BarChart2 },
      { id: 'breakdown' as TabType, label: 'Spending', icon: PieChart },
    ],
    []
  );

  return (
    <View style={styles.container}>
      {/* Segment Tab Bar */}
      <View style={styles.segmentTabBar}>
        {tabs.map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <TouchableOpacity
              key={t.id}
              style={[styles.segmentTab, isActive && styles.segmentTabActive]}
              onPress={() => setActiveTab(t.id)}
              activeOpacity={0.8}
            >
              <Icon size={13} color={isActive ? colors.textPrimary : colors.textMuted} />
              <Text style={[styles.segmentTabText, isActive && styles.segmentTabTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Dynamic Tab Body */}
      <View style={styles.bodyContainer}>
        {activeTab === 'trajectory' && (
          <NetWorthChart
            netWorth={netWorth}
            monthlyIncome={monthlyIncome}
            monthlyExpenses={monthlyExpenses}
            trend={monthlyTrend}
            currency={currency}
          />
        )}

        {activeTab === 'cashflow' && (
          <CashflowComparisonChart
            monthlyIncome={monthlyIncome}
            monthlyExpenses={monthlyExpenses}
            periodLabel={periodLabel}
            currency={currency}
          />
        )}

        {activeTab === 'breakdown' && (
          <CategoryDistributionWidget
            items={categoryBreakdown}
            periodLabel={periodLabel}
            currency={currency}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 14,
  },
  segmentTabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: 6,
    padding: 3,
    gap: 4,
  },
  segmentTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 7,
    borderRadius: 4,
  },
  segmentTabActive: {
    backgroundColor: colors.surfaceElevated,
  },
  segmentTabText: {
    ...typography.body.sm,
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '500',
  },
  segmentTabTextActive: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  bodyContainer: {
    marginTop: 0,
  },
});
