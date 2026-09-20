import React from 'react';
import { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { MoneyText } from '../ui/MoneyText';
import type { CategoryBreakdownItem } from '../../api/client';

interface CategoryDistributionWidgetProps {
  items?: CategoryBreakdownItem[];
  periodLabel?: string;
  currency?: string;
}

interface DisplaySlice {
  key: string;
  name: string;
  amount: number;
  color: string;
}

function CategoryDistributionWidgetBase({
  items = [],
  periodLabel,
  currency = 'BDT',
}: CategoryDistributionWidgetProps) {
  const { colors } = useTheme();

  const defaultColors = [colors.primary, '#8b5cf6', '#ec4899', colors.warning, '#06b6d4', colors.secondary];

  const slices = useMemo<DisplaySlice[]>(
    () =>
      (items ?? []).map((c, idx) => ({
        key: c.category_id ?? `row-${idx}`,
        name: (c.category_name ?? '').trim() || 'Uncategorized',
        amount: typeof c.total === 'number' ? c.total : Number(c.total ?? 0) || 0,
        color: c.category_color || defaultColors[idx % defaultColors.length],
      })),
    [items, colors.primary, colors.warning, colors.secondary]
  );

  // Sorting/collapsing into the top-N + "Other" slice ran on every render
  // even when the underlying category data hadn't changed — tie it to the
  // same inputs `slices` already depends on.
  const { totalSpent, displayItems } = useMemo(() => {
    const total = slices.reduce((sum, item) => sum + (item.amount || 0), 0);
    if (slices.length === 0 || total <= 0) {
      return { totalSpent: total, displayItems: null as DisplaySlice[] | null };
    }

    const MAX_SLICES = 7;
    const sorted = [...slices].sort((a, b) => (b.amount || 0) - (a.amount || 0));
    let items: DisplaySlice[] = sorted;
    if (sorted.length > MAX_SLICES) {
      const top = sorted.slice(0, MAX_SLICES - 1);
      const rest = sorted.slice(MAX_SLICES - 1);
      const restTotal = rest.reduce((sum, item) => sum + (item.amount || 0), 0);
      items = [
        ...top,
        { key: '__other', name: `Other (${rest.length} more)`, amount: restTotal, color: colors.textMuted },
      ];
    }
    return { totalSpent: total, displayItems: items };
  }, [slices, colors.textMuted]);

  if (!displayItems) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
        ]}
      >
        <Text style={[styles.chartTitle, { color: colors.textSecondary }]}>
          Spending Breakdown{periodLabel ? ` · ${periodLabel}` : ''}
        </Text>
        <MoneyText
          value={0}
          currency={currency}
          variant="lg"
          style={{ marginTop: 2 }}
        />
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
          No spending recorded{periodLabel ? ` for ${periodLabel}` : ' yet'}.
        </Text>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.chartTitle, { color: colors.textSecondary }]}>
            Spending Breakdown{periodLabel ? ` · ${periodLabel}` : ''}
          </Text>
          <MoneyText
            value={totalSpent}
            currency={currency}
            variant="lg"
            style={{ marginTop: 2 }}
          />
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle },
          ]}
        >
          <Text style={[styles.badgeText, { color: colors.textSecondary }]}>
            {slices.length} {slices.length === 1 ? 'category' : 'categories'}
          </Text>
        </View>
      </View>

      {/* Stacked bar visualization */}
      <View style={styles.vizBlock}>
        <View style={[styles.stackedBar, { backgroundColor: colors.surfaceElevated }]}>
          {displayItems.map((item) => {
            const pct = ((item.amount / totalSpent) * 100).toFixed(1);
            return (
              <View
                key={item.key}
                style={{
                  width: `${Number(pct)}%`,
                  height: '100%',
                  backgroundColor: item.color,
                }}
              />
            );
          })}
        </View>

        {/* Breakdown rows */}
        {displayItems.map((item) => {
          const pct = Math.round((item.amount / totalSpent) * 100);
          const itemColor = item.color;
          const isLast = item.key === displayItems[displayItems.length - 1].key;

          return (
            <View
              key={item.key}
              style={[
                styles.row,
                { borderBottomColor: colors.borderSubtle },
                isLast && { borderBottomWidth: 0 },
              ]}
            >
              <View style={[styles.iconMark, { backgroundColor: `${itemColor}18` }]}>
                <View style={[styles.iconDot, { backgroundColor: itemColor }]} />
              </View>
              <View style={styles.details}>
                <Text style={[styles.description, { color: colors.textPrimary }]} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={[styles.shareText, { color: colors.textMuted }]}>{pct}% of total</Text>
              </View>
              <MoneyText
                value={item.amount}
                currency={currency}
                variant="sm"
                tone="neutral"
              />
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Props are plain primitives/small arrays — safe to bail out on an
 *  unrelated parent re-render. */
export const CategoryDistributionWidget = React.memo(CategoryDistributionWidgetBase);

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    padding: 16,
    borderRadius: 6,
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  chartTitle: {
    ...typography.body.md,
    fontSize: 13,
    fontWeight: '500',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
  },
  badgeText: {
    ...typography.tabular.sm,
    fontSize: 11,
    fontWeight: '500',
  },
  vizBlock: {
    marginTop: 4,
  },
  stackedBar: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  iconMark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  details: {
    flex: 1,
    gap: 2,
  },
  description: {
    ...typography.body.bold,
    fontSize: 13,
    fontWeight: '600',
  },
  shareText: {
    ...typography.body.sm,
    fontSize: 11,
  },
  emptyText: {
    ...typography.body.md,
    fontSize: 13,
    marginTop: 8,
  },
});
