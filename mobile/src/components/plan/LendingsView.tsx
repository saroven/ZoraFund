import { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Platform,
  type TextStyle,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Handshake, Search, X } from 'lucide-react-native';
import { useLendings } from '../../api/hooks/useLendings';
import { LoanRow } from './LoanRow';
import { MoneyText } from '../ui/MoneyText';
import { Skeleton } from '../ui/Skeleton';
import { ErrorState, EmptyState } from '../ui/QueryState';
import { useTheme } from '../../theme/useTheme';
import { useCurrency } from '../../hooks/useCurrency';
import { useTranslation } from '../../store/languageStore';
import { typography } from '../../theme/typography';
import { TAB_SCROLL_PADDING_BOTTOM } from '../../theme/layout';
import { getErrorMessage } from '../../utils/errorMessage';
import type { Lending } from '../../api/client';

type FilterTab = 'all' | 'active' | 'overdue' | 'settled' | 'written_off';

function isLendingOverdue(l: Lending): boolean {
  if (l.is_overdue) return true;
  if (l.status !== 'active' || !l.due_date) return false;
  const due = new Date(l.due_date);
  return !Number.isNaN(due.getTime()) && due.getTime() < Date.now();
}

export function LendingsView() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { currency } = useCurrency();
  const [filter, setFilter] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const { data: lendings = [], isLoading, isError, error, refetch, isRefetching } = useLendings();

  const summary = useMemo(() => {
    const active = lendings.filter((l) => l.status === 'active');
    const stillOwed = active.reduce((s, l) => s + Number(l.outstanding_balance ?? 0), 0);
    const gotBack = lendings.reduce(
      (s, l) => s + Math.max(0, Number(l.principal_amount ?? 0) - Number(l.outstanding_balance ?? 0)),
      0
    );
    return { stillOwed, gotBack, activeCount: active.length };
  }, [lendings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lendings.filter((l) => {
      if (filter === 'active' && l.status !== 'active') return false;
      if (filter === 'overdue' && !isLendingOverdue(l)) return false;
      if (filter === 'settled' && l.status !== 'settled') return false;
      if (filter === 'written_off' && l.status !== 'written_off') return false;
      if (q) {
        const nameMatch = (l.borrower_name ?? '').toLowerCase().includes(q);
        const purposeMatch = (l.purpose ?? '').toLowerCase().includes(q);
        if (!nameMatch && !purposeMatch) return false;
      }
      return true;
    });
  }, [lendings, filter, search]);

  const statusLabel = (l: Lending) => {
    if (l.status === 'settled') return { text: t('plan.filterPaidBack'), color: colors.income };
    if (l.status === 'written_off') return { text: t('plan.filterLost'), color: colors.textMuted };
    if (isLendingOverdue(l)) return { text: t('plan.filterOverdue'), color: colors.expense };
    return { text: t('plan.filterActive'), color: colors.textSecondary };
  };

  if (isLoading && lendings.length === 0) {
    return (
      <View style={styles.content}>
        <Skeleton.Card height={72} style={{ marginBottom: 12 }} />
        <Skeleton.Row />
        <Skeleton.Row />
        <Skeleton.Row />
      </View>
    );
  }

  if (isError && lendings.length === 0) {
    return (
      <ErrorState
        message={getErrorMessage(error, 'Could not load lent money.')}
        onRetry={() => refetch()}
      />
    );
  }

  const filterTabs: { key: FilterTab; label: string }[] = [
    { key: 'all', label: t('plan.filterAll') },
    { key: 'active', label: t('plan.filterActive') },
    { key: 'overdue', label: t('plan.filterOverdue') },
    { key: 'settled', label: t('plan.filterPaidBack') },
    { key: 'written_off', label: t('plan.filterLost') },
  ];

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
            <View
              style={[
                styles.summaryShelf,
                { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
              ]}
            >
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>
                  {t('plan.stillOwed')}
                </Text>
                <MoneyText value={summary.stillOwed} currency={currency} variant="sm" tone="neutral" />
              </View>
              <View style={[styles.summaryDivider, { backgroundColor: colors.borderSubtle }]} />
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>
                  {t('plan.gotBack')}
                </Text>
                <MoneyText value={summary.gotBack} currency={currency} variant="sm" tone="income" />
              </View>
              <View style={[styles.summaryDivider, { backgroundColor: colors.borderSubtle }]} />
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>
                  {t('plan.active')}
                </Text>
                <Text style={[styles.summaryValue, { color: colors.textPrimary }]}>{summary.activeCount}</Text>
              </View>
            </View>
          )}

          {/* Search Bar */}
          <View
            style={[
              styles.searchBar,
              {
                backgroundColor: colors.surface,
                borderColor: isSearchFocused ? colors.primary : colors.borderStrong,
              },
            ]}
          >
            <Search size={15} color={isSearchFocused ? colors.primary : colors.textMuted} />
            <TextInput
              style={[
                styles.searchInput,
                { color: colors.textPrimary },
                Platform.OS === 'web' && ({ outlineStyle: 'none', outlineWidth: 0 } as TextStyle),
              ]}
              placeholder={t('plan.searchLoans')}
              placeholderTextColor={colors.textMuted}
              value={search}
              onChangeText={setSearch}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
              autoCapitalize="none"
              autoCorrect={false}
              selectionColor={colors.primary}
            />
            {search.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearch('')}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
              >
                <X size={15} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.filterRow}>
            {filterTabs.map((tab) => {
              const active = filter === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => setFilter(tab.key)}
                  hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.filterChip,
                    {
                      borderColor: active ? colors.primary : colors.borderSubtle,
                      backgroundColor: active ? colors.surfaceElevated : colors.surface,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: active ? colors.textPrimary : colors.textMuted },
                      active && { fontWeight: '600' },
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
          title={lendings.length === 0 ? t('plan.noLentTitle') : t('plan.filterAll')}
          message={lendings.length === 0 ? t('plan.noLentMsg') : t('plan.noMatch')}
          actionText={lendings.length === 0 ? t('plan.lendMoney') : undefined}
          onAction={lendings.length === 0 ? () => router.push('/modal/lending-form') : undefined}
        />
      }
      renderItem={({ item, index }) => {
        const principal = Number(item.principal_amount ?? 0);
        const owed = Number(item.outstanding_balance ?? 0);
        const recovered = Math.max(0, principal - owed);
        const st = statusLabel(item);
        const isFirst = index === 0;
        const isLast = index === filtered.length - 1;
        const isSettled = item.status === 'settled';
        const isOverdue = isLendingOverdue(item);

        const subtitleParts = [
          item.purpose || null,
          item.due_date ? item.due_date.split('T')[0] : null,
        ].filter(Boolean);

        return (
          <View
            style={[
              styles.rowWrapper,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderSubtle,
                borderTopLeftRadius: isFirst ? 6 : 0,
                borderTopRightRadius: isFirst ? 6 : 0,
                borderBottomLeftRadius: isLast ? 6 : 0,
                borderBottomRightRadius: isLast ? 6 : 0,
                borderTopWidth: isFirst ? 1 : 0,
                borderBottomWidth: isLast ? 1 : 0,
                borderLeftWidth: 1,
                borderRightWidth: 1,
              },
            ]}
          >
            <LoanRow
              title={item.borrower_name}
              subtitle={subtitleParts.join(' · ') || `${Math.round((recovered / Math.max(principal, 1)) * 100)}%`}
              amount={owed}
              currency={currency}
              tone={isSettled ? 'income' : 'neutral'}
              icon={Handshake}
              iconBg={isOverdue ? colors.expenseMuted : colors.incomeMuted}
              iconColor={isOverdue ? colors.expense : colors.income}
              progress={recovered}
              progressMax={Math.max(principal, 1)}
              progressTone="income"
              statusText={st.text}
              statusColor={st.color}
              isLast={isLast}
              accessibilityLabel={`${item.borrower_name}, ${owed}, ${st.text}`}
              onPress={() => router.push({ pathname: '/modal/lending-detail', params: { id: item.id } })}
            />
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: TAB_SCROLL_PADDING_BOTTOM,
  },
  summaryShelf: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 6,
    paddingVertical: 11,
    paddingHorizontal: 8,
    marginBottom: 10,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  summaryLabel: {
    ...typography.body.xs,
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  summaryValue: {
    ...typography.tabular.sm,
    fontSize: 14,
    fontWeight: '700',
  },
  summaryDivider: {
    width: 1,
    height: 26,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 12,
    minHeight: 42,
    gap: 8,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    ...typography.body.sm,
    fontSize: 13,
    paddingVertical: 8,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  filterChip: {
    minHeight: 34,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  filterChipText: {
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: '500',
  },
  rowWrapper: {
    overflow: 'hidden',
  },
});
