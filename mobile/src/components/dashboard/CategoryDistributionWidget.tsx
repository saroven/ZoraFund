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
      {/* Header: title block left, total block right */}
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          <Text style={styles.monoLabel}>SPENDING DISTRIBUTION BY CATEGORY</Text>
          <Text style={styles.title}>Category Breakdown</Text>
        </View>
        <View style={styles.totalBlock}>
          <Text style={styles.totalLabel}>TOTAL SPENT</Text>
          <Text style={styles.totalText}>{formatCurrency(totalSpent, currency)}</Text>
        </View>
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

      {/* Ledger rows: swatch + name left, amount + share right */}
      <View style={styles.ledger}>
        {items.map((item, idx) => {
          const pct = Math.round((item.amount / totalSpent) * 100);
          const itemColor = item.color || defaultColors[idx % defaultColors.length];
          const isLast = idx === items.length - 1;

          return (
            <View key={idx} style={[styles.row, isLast && { borderBottomWidth: 0 }]}>
              <View style={styles.leftGroup}>
                <View style={[styles.swatch, { backgroundColor: itemColor }]} />
                <Text style={styles.rowName} numberOfLines={1}>
                  {item.category.toUpperCase()}
                </Text>
              </View>
              <View style={styles.rightGroup}>
                <Text style={styles.rowAmount}>
                  {formatCurrency(item.amount, currency)}
                </Text>
                <Text style={styles.rowPct}>{pct}% SHARE</Text>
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
    marginTop: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 14,
  },
  titleBlock: {
    flex: 1,
  },
  monoLabel: {
    ...typography.monoPrimary.label,
    fontSize: 9,
    color: colors.textMuted,
    letterSpacing: 1.1,
  },
  title: {
    ...typography.display.md,
    fontSize: 18,
    color: colors.textPrimary,
    marginTop: 3,
  },
  totalBlock: {
    alignItems: 'flex-end',
    flexShrink: 0,
  },
  totalLabel: {
    ...typography.monoPrimary.tiny,
    fontSize: 8,
    color: colors.textMuted,
    letterSpacing: 1.2,
  },
  totalText: {
    ...typography.monoPrimary.sm,
    fontSize: 14,
    color: colors.textPrimary,
    marginTop: 3,
  },
  stackedBar: {
    flexDirection: 'row',
    height: 10,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 8,
  },
  ledger: {
    marginTop: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 10,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 1,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    flexShrink: 0,
  },
  rowName: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textPrimary,
    flex: 1,
  },
  rightGroup: {
    alignItems: 'flex-end',
    gap: 1,
    flexShrink: 0,
  },
  rowAmount: {
    ...typography.monoPrimary.sm,
    fontSize: 12,
    color: colors.textPrimary,
  },
  rowPct: {
    ...typography.monoPrimary.tiny,
    fontSize: 8,
    color: colors.textMuted,
    letterSpacing: 1,
  },
});
