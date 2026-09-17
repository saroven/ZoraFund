import React from 'react';
import { View, Text, StyleSheet, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { MoneyText, type MoneyTone, type MoneyVariant } from './MoneyText';

export interface FinancialStatProps {
  label: string;
  value: number | string | null | undefined;
  currency?: string;
  tone?: MoneyTone;
  showSign?: boolean;
  privacy?: boolean;
  trend?: {
    value: string | number;
    isPositive?: boolean;
    label?: string;
  };
  variant?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
}

/**
 * Clean financial statistic block without nested card clutter.
 * Used on metric shelves, balance overviews, and account breakdowns.
 */
export function FinancialStat({
  label,
  value,
  currency,
  tone = 'neutral',
  showSign = false,
  privacy = false,
  trend,
  variant = 'md',
  style,
}: FinancialStatProps) {
  const { colors } = useTheme();

  const moneyVariant: MoneyVariant = variant === 'lg' ? 'xl' : variant === 'md' ? 'lg' : 'sm';

  return (
    <View style={[styles.container, style]}>
      <Text style={[styles.label, { color: colors.textMuted }]}>
        {label}
      </Text>

      <MoneyText
        value={value}
        currency={currency}
        variant={moneyVariant}
        tone={tone}
        showSign={showSign}
        privacy={privacy}
      />

      {trend ? (
        <View style={styles.trendRow}>
          <Text
            style={[
              styles.trendValue,
              { color: trend.isPositive ? colors.income : colors.expense },
            ]}
          >
            {trend.isPositive ? '↑ ' : '↓ '}
            {trend.value}
          </Text>
          {trend.label ? (
            <Text style={[styles.trendLabel, { color: colors.textMuted }]}>
              {trend.label}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-start',
  },
  label: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  trendValue: {
    ...typography.tabular.sm,
    fontSize: 11,
    fontWeight: '600',
  },
  trendLabel: {
    ...typography.body.sm,
    fontSize: 11,
  },
});

