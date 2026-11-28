import { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Handshake } from 'lucide-react-native';
import { useLendings } from '../../api/hooks/useLendings';
import { Card } from '../ui/Card';
import { MoneyText } from '../ui/MoneyText';
import { Progress } from '../ui/Progress';
import { ErrorState, EmptyState } from '../ui/QueryState';
import { Skeleton } from '../ui/Skeleton';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { TAB_SCROLL_PADDING_BOTTOM } from '../../theme/layout';
import { useCurrency } from '../../hooks/useCurrency';
import { getErrorMessage } from '../../utils/errorMessage';
import type { Lending } from '../../api/client';

type FilterTab = 'all' | 'active' | 'overdue' | 'settled' | 'written_off';

function isLendingOverdue(l: Lending): boolean {
  if (l.status !== 'active' || !l.due_date) return false;
  const due = l.due_date.split('T')[0];
  const today = new Date().toISOString().split('T')[0];
  return due < today;
}

export function LendingsView() {
  const router = useRouter();
  const { colors } = useTheme();
  const { currency } = useCurrency();
  const { data: lendings = [], isLoading, isError, error, refetch, isRefetching } = useLendings();
  const [filter, setFilter] = useState<FilterTab>('all');

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  const summary = useMemo(() => {
    const active = lendings.filter((l) => l.status === 'active');
    const stillOwed = active.reduce((s, l) => s + Number(l.outstanding_balance ?? 0), 0);
    const totalLent = lendings
      .filter((l) => l.status !== 'written_off')
      .reduce((s, l) => s + Number(l.principal_amount ?? 0), 0);
    const gotBack = Math.max(0, totalLent - stillOwed);
    const overdueCount = active.filter(isLendingOverdue).length;
    return { stillOwed, gotBack, activeCount: active.length, overdueCount };
  }, [lendings]);

  const filtered = useMemo(() => {
    return lendings.filter((l) => {
      if (filter === 'active') return l.status === 'active';
      if (filter === 'overdue') return isLendingOverdue(l);
      if (filter === 'settled') return l.status === 'settled';
      if (filter === 'written_off') return l.status === 'written_off';
      return true;
    });
  }, [lendings, filter]);

  const statusLabel = (l: Lending) => {
    if (l.status === 'settled') return { text: 'Paid Back', color: colors.income };
    if (l.status === 'written_off') return { text: 'Lost', color: colors.textMuted };
    if (isLendingOverdue(l)) return { text: 'Overdue', color: colors.expense };
    return { text: 'Active', color: colors.textSecondary };
  };

  if (isLoading && lendings.length === 0) {
    return (
      <View style={styles.content}>
        <Skeleton.Card height={100} style={{ marginBottom: 12 }} />
        <Skeleton.Row />
        <Skeleton.Row />
        <Skeleton.Row />
      </View>
    );
  }

  if (isError && lendings.length === 0) {
    return (
      <ErrorState
        message={getErrorMessage(error, 'Could not load loans given.')}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <FlatList
      data={filtered}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={() => refetch()}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
      ListHeaderComponent={
        <>
          {lendings.length > 0 && (
            <Card
              style={[
                styles.summaryCard,
                {
                  borderColor: colors.border,
                  elevation: 1,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 1 },
                  shadowOpacity: 0.06,
                  shadowRadius: 2,
                },
              ]}
            >
              <View style={styles.summaryTopRow}>
                <View style={styles.summaryTitleGroup}>
                  <Handshake size={15} color={colors.primary} />
                  <Text style={[styles.summaryTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                    Still Owed to You
                  </Text>
                </View>
                <MoneyText
                  value={summary.stillOwed}
                  currency={currency}
                  variant="md"
                  tone="neutral"
                  style={{ flexShrink: 0 }}
                />
              </View>

              <View style={styles.summaryMetricsGrid}>
                <View style={styles.metricCol}>
                  <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Got Back</Text>
                  <MoneyText value={summary.gotBack} currency={currency} variant="sm" tone="income" />
                </View>
                <View style={[styles.metricDivider, { backgroundColor: colors.borderSubtle }]} />
                <View style={styles.metricCol}>
                  <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Active</Text>
                  <Text style={[styles.metricValue, { color: colors.textPrimary }]}>{summary.activeCount}</Text>
                </View>
                <View style={[styles.metricDivider, { backgroundColor: colors.borderSubtle }]} />
                <View style={styles.metricCol}>
                  <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Overdue</Text>
                  <Text
                    style={[
                      styles.metricValue,
                      { color: summary.overdueCount > 0 ? colors.expense : colors.textPrimary },
                    ]}
                  >
                    {summary.overdueCount}
                  </Text>
                </View>
              </View>
            </Card>
          )}

          <View style={styles.filterRow}>
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'active', label: 'Active' },
                { key: 'overdue', label: 'Overdue' },
                { key: 'settled', label: 'Paid Back' },
                { key: 'written_off', label: 'Lost' },
              ] as const
            ).map((tab) => {
              const active = filter === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => setFilter(tab.key)}
                  hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Filter by ${tab.label}`}
                  style={[
                    styles.filterChip,
                    {
                      borderColor: active ? colors.primary : colors.borderSubtle,
                      backgroundColor: active ? colors.surface : 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: active ? colors.textPrimary : colors.textMuted },
                    ]}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      }
      ListEmptyComponent={
        <EmptyState
          icon={<Handshake size={28} color={colors.textMuted} />}
          title="No loans given yet"
          message="Tap Add Lend Money above when you lend cash to someone."
        />
      }
      renderItem={({ item, index }) => {
        const principal = Number(item.principal_amount ?? 0);
        const owed = Number(item.outstanding_balance ?? 0);
        const recovered = Math.max(0, principal - owed);
        const st = statusLabel(item);
        const isFirst = index === 0;
        const isLast = index === filtered.length - 1;
        return (
          <View
            style={[
              styles.rowCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderSubtle,
                borderTopLeftRadius: isFirst ? 10 : 0,
                borderTopRightRadius: isFirst ? 10 : 0,
                borderBottomLeftRadius: isLast ? 10 : 0,
                borderBottomRightRadius: isLast ? 10 : 0,
                borderTopWidth: isFirst ? 1 : 0,
                borderBottomWidth: 1,
                borderLeftWidth: 1,
                borderRightWidth: 1,
              },
            ]}
          >
            <TouchableOpacity
              style={styles.row}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={`${item.borrower_name}, ${owed} still owed, ${st.text}`}
              onPress={() => router.push({ pathname: '/modal/lending-detail', params: { id: item.id } })}
            >
              <View style={styles.rowTop}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
                    {item.borrower_name}
                  </Text>
                  <Text style={[styles.sub, { color: colors.textMuted }]} numberOfLines={1}>
                    {item.purpose || 'Personal loan'}
                    {item.due_date ? ` · Due ${item.due_date.split('T')[0]}` : ''}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <MoneyText value={owed} currency={currency} variant="sm" tone="neutral" />
                  <Text style={[styles.statusText, { color: st.color }]}>{st.text}</Text>
                </View>
              </View>
              <Progress value={recovered} max={Math.max(principal, 1)} tone="income" height={4} style={{ marginTop: 8 }} />
            </TouchableOpacity>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: TAB_SCROLL_PADDING_BOTTOM,
  },
  summaryCard: {
    padding: 14,
    marginBottom: 12,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  summaryTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  summaryTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  summaryMetricsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricCol: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  metricLabel: {
    fontSize: 11,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  metricDivider: {
    width: StyleSheet.hairlineWidth,
    height: 28,
  },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  filterChip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  filterChipText: { fontSize: 12, fontWeight: '600' },
  rowCard: { paddingHorizontal: 14 },
  row: { paddingVertical: 14 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  name: { ...typography.body.md, fontWeight: '700' },
  sub: { ...typography.body.sm, marginTop: 2 },
  statusText: { fontSize: 11, fontWeight: '600', marginTop: 2 },
});
