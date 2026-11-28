import React from 'react';
import { useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { TrendingUp, BarChart2, PieChart } from 'lucide-react-native';
import { NetWorthChart } from './NetWorthChart';
import { CashflowComparisonChart } from './CashflowComparisonChart';
import { CategoryDistributionWidget } from './CategoryDistributionWidget';
import type { CategoryBreakdownItem } from '../../api/client';
import { useTheme } from '../../theme/useTheme';
import { useTranslation } from '../../store/languageStore';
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
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<TabType>('trajectory');

  const tabs = React.useMemo(
    () => [
      { id: 'trajectory' as TabType, label: t('overview.chartNetWorth'), icon: TrendingUp },
      { id: 'cashflow' as TabType, label: t('overview.chartCashFlow'), icon: BarChart2 },
      { id: 'breakdown' as TabType, label: t('overview.chartSpending'), icon: PieChart },
    ],
    [t]
  );

  return (
    <View style={{ marginTop: 14 }}>
      {/* Segment Tab Bar */}
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: colors.surfaceDeep,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 8,
          padding: 3,
          gap: 4,
        }}
      >
        {tabs.map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <TouchableOpacity
              key={t.id}
              style={[
                {
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 8,
                  borderRadius: 6,
                },
                isActive
                  ? {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      borderWidth: 1,
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 1 },
                      shadowOpacity: 0.08,
                      shadowRadius: 2,
                      elevation: 1,
                    }
                  : {
                      backgroundColor: 'transparent',
                    },
              ]}
              onPress={() => setActiveTab(t.id)}
              activeOpacity={0.8}
            >
              <Icon size={13} color={isActive ? colors.textPrimary : colors.textMuted} />
              <Text
                style={{
                  ...(typography.body.sm as object),
                  fontSize: 12,
                  color: isActive ? colors.textPrimary : colors.textMuted,
                  fontWeight: isActive ? '600' : '500',
                }}
              >
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Dynamic Tab Body */}
      <View>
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
