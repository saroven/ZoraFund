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
    return { stillOwed, gotBack, activeCount: active.length };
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
      <View style={styles.skeletonWrap}>
        <Skeleton height={72} borderRadius={8} />
        <Skeleton height={72} borderRadius={8} />
      </View>
    );
  }

  if (isError) {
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
      contentContainerStyle={{ paddingBottom: TAB_SCROLL_PADDING_BOTTOM, paddingHorizontal: 16 }}
      refreshControl={
        <RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} tintColor={colors.primary} />
      }
      ListHeaderComponent={
        <View style={styles.headerBlock}>
          {/* Hero Totals directly on background (no heavy card boxes) */}
          <View style={styles.heroRow}>
            <View style={styles.heroCol}>
              <Text style={[styles.heroLabel, { color: colors.textMuted }]}>Still owed to you</Text>
              <MoneyText value={summary.stillOwed} currency={currency} variant="xl" tone="neutral" />
            </View>
            <View style={styles.heroCol}>
              <Text style={[styles.heroLabel, { color: colors.textMuted }]}>Got back so far</Text>
              <MoneyText value={summary.gotBack} currency={currency} variant="lg" tone="income" />
            </View>
          </View>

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
        </View>
      }
      ListEmptyComponent={
        <EmptyState
          icon={<Handshake size={28} color={colors.textMuted} />}
          title="No loans given yet"
          message="Tap Lend Money above when you lend cash to someone."
        />
      }
      ItemSeparatorComponent={() => (
        <View style={[styles.separator, { backgroundColor: colors.borderSubtle }]} />
      )}
      renderItem={({ item }) => {
        const principal = Number(item.principal_amount ?? 0);
        const owed = Number(item.outstanding_balance ?? 0);
        const recovered = Math.max(0, principal - owed);
        const st = statusLabel(item);
        return (
          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.75}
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
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  skeletonWrap: { padding: 16, gap: 12 },
  headerBlock: { paddingTop: 12, paddingBottom: 8 },
  heroRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 14 },
  heroCol: { gap: 2 },
  heroLabel: { ...typography.body.sm, fontSize: 12 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  filterChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, borderWidth: 1 },
  filterChipText: { fontSize: 12, fontWeight: '600' },
  row: { paddingVertical: 14 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  name: { ...typography.body.md, fontWeight: '700' },
  sub: { ...typography.body.sm, marginTop: 2 },
  statusText: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  separator: { height: StyleSheet.hairlineWidth },
});
