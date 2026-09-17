import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { formatCurrency } from '../../utils/currency';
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

const DEFAULT_COLORS = [colors.primary, '#8b5cf6', '#ec4899', colors.warning, colors.primary, '#06b6d4'];

export function CategoryDistributionWidget({
  items = [],
  periodLabel,
  currency = 'BDT',
}: CategoryDistributionWidgetProps) {
  const slices = useMemo<DisplaySlice[]>(
    () =>
      (items ?? []).map((c, idx) => ({
        key: c.category_id ?? `row-${idx}`,
        name: (c.category_name ?? '').trim() || 'Uncategorized',
        amount: typeof c.total === 'number' ? c.total : Number(c.total ?? 0) || 0,
        color: c.category_color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
      })),
    [items]
  );

  const totalSpent = slices.reduce((sum, item) => sum + (item.amount || 0), 0);

  if (slices.length === 0 || totalSpent <= 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.monoLabel}>
          SPENDING DISTRIBUTION{periodLabel ? ` · ${periodLabel}` : ''}
        </Text>
        <Text style={styles.heroAmount}>{formatCurrency(0, currency)}</Text>
        <Text style={styles.emptyText}>
          No spending recorded{periodLabel ? ` for ${periodLabel}` : ' yet'}.
        </Text>
      </View>
    );
  }

  // Collapse the long tail into a single "Other" bucket so the card
  // stays scannable no matter how many categories exist.
  const MAX_SLICES = 7;
  const sorted = [...slices].sort((a, b) => (b.amount || 0) - (a.amount || 0));
  let displayItems: DisplaySlice[] = sorted;
  if (sorted.length > MAX_SLICES) {
    const top = sorted.slice(0, MAX_SLICES - 1);
    const rest = sorted.slice(MAX_SLICES - 1);
    const restTotal = rest.reduce((sum, item) => sum + (item.amount || 0), 0);
    displayItems = [
      ...top,
      { key: '__other', name: `Other (${rest.length} more)`, amount: restTotal, color: colors.textMuted },
    ];
  }

  return (
    <View style={styles.container}>
      {/* ── Header (same recipe as Trajectory / Cashflow) ──────── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.monoLabel}>
            SPENDING DISTRIBUTION{periodLabel ? ` · ${periodLabel}` : ''}
          </Text>
          <Text style={styles.heroAmount}>{formatCurrency(totalSpent, currency)}</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {slices.length} CATEGOR{slices.length === 1 ? 'Y' : 'IES'}
          </Text>
        </View>
      </View>

      {/* ── Stacked bar ────────────────────────────────────────── */}
      <View style={styles.vizBlock}>
        <View style={styles.stackedBar}>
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

        {/* ── Ledger rows (same geometry as RecurringItem) ─────── */}
        {displayItems.map((item) => {
          const pct = Math.round((item.amount / totalSpent) * 100);
          const itemColor = item.color;
          const isLast = item.key === displayItems[displayItems.length - 1].key;

          return (
            <View key={item.key} style={[styles.row, isLast && { borderBottomWidth: 0 }]}>
              <View style={[styles.iconMark, { backgroundColor: `${itemColor}18` }]}>
                <View style={[styles.iconDot, { backgroundColor: itemColor }]} />
              </View>
              <View style={styles.details}>
                <Text style={styles.description} numberOfLines={1}>
                  {item.name}
                </Text>
                <View style={styles.metaRow}>
                  <View style={styles.sharePill}>
                    <Text style={styles.sharePillText}>{pct}% OF SPEND</Text>
                  </View>
                </View>
              </View>
              <Text style={styles.amount}>
                {formatCurrency(item.amount, currency)}
              </Text>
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
    marginBottom: 16,
  },
  monoLabel: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textMuted,
  },
  heroAmount: {
    ...typography.monoPrimary.lg,
    fontSize: 22,
    color: colors.textPrimary,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 2,
    borderWidth: 1,
    backgroundColor: 'rgba(56,189,248,0.12)',
    borderColor: 'rgba(56,189,248,0.35)',
  },
  badgeText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.secondary,
  },
  vizBlock: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 16,
  },
  stackedBar: {
    flexDirection: 'row',
    height: 10,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderStrong,
    gap: 8,
  },
  iconMark: {
    width: 32,
    height: 32,
    borderRadius: 2,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  iconDot: {
    width: 10,
    height: 10,
    borderRadius: 1,
  },
  details: {
    flex: 1,
    gap: 3,
    paddingRight: 4,
  },
  description: {
    flex: 1,
    ...typography.heading.card,
    color: colors.textPrimary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  sharePill: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderWidth: 1,
    borderRadius: 2,
    borderColor: colors.secondary,
    backgroundColor: 'rgba(56,189,248,0.12)',
  },
  sharePillText: {
    ...typography.monoPrimary.tiny,
    textTransform: 'uppercase',
    color: colors.secondary,
  },
  amount: {
    ...typography.monoPrimary.sm,
    color: colors.textPrimary,
  },
  emptyText: {
    ...typography.body.sm,
    color: colors.textMuted,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
  },
});
