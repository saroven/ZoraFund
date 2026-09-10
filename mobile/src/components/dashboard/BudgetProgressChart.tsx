import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { formatCurrency } from '../../utils/currency';

interface BudgetCategory {
  name: string;
  spent: number;
  limit: number;
}

interface BudgetProgressChartProps {
  categories?: BudgetCategory[];
  currency?: string;
}

export function BudgetProgressChart({
  categories,
  currency = 'BDT',
}: BudgetProgressChartProps) {
  if (!categories || categories.length === 0) {
    return null; // Do not render fake budget chart when no categories exist
  }
  return (
    <View style={styles.container}>
      <Text style={styles.monoLabel}>CATEGORY SPENDING VS BUDGET LIMITS</Text>

      <View style={styles.chartBody}>
        {categories.map((cat, idx) => {
          const ratio = Math.min(cat.spent / (cat.limit || 1), 1.0);
          const isOver = cat.spent > cat.limit;
          const barColor = isOver ? colors.expense : ratio > 0.8 ? colors.warning : colors.primary;

          return (
            <View key={idx} style={styles.itemRow}>
              <View style={styles.itemHeader}>
                <Text style={styles.catName} numberOfLines={1}>{cat.name}</Text>
                <Text style={styles.catAmount}>
                  <Text style={{ color: barColor }}>{formatCurrency(cat.spent, currency)}</Text>
                  {' / '}
                  <Text style={{ color: colors.textMuted }}>{formatCurrency(cat.limit, currency)}</Text>
                </Text>
              </View>

              {/* Progress Track */}
              <View style={styles.trackContainer}>
                <Svg width="100%" height={10}>
                  {/* Background Track */}
                  <Rect
                    x="0"
                    y="0"
                    width="100%"
                    height="10"
                    fill={colors.surface}
                    rx={1}
                  />
                  {/* Fill Bar */}
                  <Rect
                    x="0"
                    y="0"
                    width={`${Math.round(ratio * 100)}%`}
                    height="10"
                    fill={barColor}
                    rx={1}
                  />
                </Svg>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 16,
    borderRadius: 2,
    marginTop: 16,
  },
  monoLabel: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textMuted,
    marginBottom: 12,
  },
  chartBody: {
    gap: 14,
  },
  itemRow: {
    gap: 4,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  catName: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textPrimary,
  },
  catAmount: {
    ...typography.monoPrimary.sm,
    fontSize: 11,
  },
  trackContainer: {
    height: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
});
