import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { formatCurrency } from '../../utils/currency';

interface CategorySpendItem {
  category: string;
  amount: number;
  color?: string;
}

interface CategoryDistributionWidgetProps {
  items?: CategorySpendItem[];
  currency?: string;
}

export function CategoryDistributionWidget({
  items = [],
  currency = 'BDT',
}: CategoryDistributionWidgetProps) {
  if (!items || items.length === 0) {
    return null;
  }

  const totalSpent = items.reduce((sum, item) => sum + (item.amount || 0), 0) || 1;

  const defaultColors = [colors.primary, '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4'];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.monoLabel}>SPENDING DISTRIBUTION BY CATEGORY</Text>
          <Text style={styles.title}>Category Breakdown</Text>
        </View>
        <Text style={styles.totalText}>{formatCurrency(totalSpent, currency)}</Text>
      </View>

      {/* Stacked Progress Bar */}
      <View style={styles.stackedBar}>
        {items.map((item, idx) => {
          const pct = ((item.amount / totalSpent) * 100).toFixed(1);
          const barColor = item.color || defaultColors[idx % defaultColors.length];
          return (
            <View
              key={idx}
              style={{
                width: `${pct}%` as any,
                height: '100%',
                backgroundColor: barColor,
              }}
            />
          );
        })}
      </View>

      {/* Legend Items Grid */}
      <View style={styles.legendGrid}>
        {items.map((item, idx) => {
          const pct = Math.round((item.amount / totalSpent) * 100);
          const itemColor = item.color || defaultColors[idx % defaultColors.length];

          return (
            <View key={idx} style={styles.legendItem}>
              <View style={styles.legendHeader}>
                <View style={styles.legendDotRow}>
                  <View style={[styles.dot, { backgroundColor: itemColor }]} />
                  <Text style={styles.legendName} numberOfLines={1}>
                    {item.category.toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.legendPct}>{pct}%</Text>
              </View>
              <Text style={styles.legendAmount}>{formatCurrency(item.amount, currency)}</Text>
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
    marginTop: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  monoLabel: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textMuted,
  },
  title: {
    ...typography.display.md,
    fontSize: 18,
    color: colors.textPrimary,
    marginTop: 2,
  },
  totalText: {
    ...typography.monoPrimary.lg,
    fontSize: 18,
    color: colors.textPrimary,
  },
  stackedBar: {
    flexDirection: 'row',
    height: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 16,
  },
  legendGrid: {
    gap: 10,
  },
  legendItem: {
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  legendHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  legendDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 1,
  },
  legendName: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textPrimary,
  },
  legendPct: {
    ...typography.monoPrimary.sm,
    fontSize: 11,
    color: colors.textMuted,
  },
  legendAmount: {
    ...typography.monoPrimary.sm,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    marginLeft: 14,
  },
});
