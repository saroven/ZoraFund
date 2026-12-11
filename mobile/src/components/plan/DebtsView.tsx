import { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  Platform,
  TouchableOpacity,
  RefreshControl,
  type TextStyle,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Scale, Calculator, Search, X } from 'lucide-react-native';
import { useDebts } from '../../api/hooks/useDebts';
import { LoanRow } from './LoanRow';
import { MoneyText } from '../ui/MoneyText';
import { ErrorState, EmptyState } from '../ui/QueryState';
import { Skeleton } from '../ui/Skeleton';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { TAB_SCROLL_PADDING_BOTTOM } from '../../theme/layout';
import { useCurrency } from '../../hooks/useCurrency';
import { useTranslation } from '../../store/languageStore';
import { getErrorMessage } from '../../utils/errorMessage';
import type { Debt } from '../../api/client';

type DebtFilter = 'all' | 'active' | 'paid_off' | 'paused';

export function DebtsView() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { currency, resolveCurrency } = useCurrency();
  const { data: debts = [], isLoading, isError, error, refetch, isRefetching } = useDebts();

  const [filter, setFilter] = useState<DebtFilter>('all');
  const [search, setSearch] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  const totalBalance = debts.reduce((s, d) => s + Number(d.current_balance ?? 0), 0);
  const activeCount = debts.filter((d) => d.status === 'active').length;
  const avgRate = (() => {
    const owing = debts.filter((d) => d.status !== 'paid_off' && Number(d.current_balance ?? 0) > 0);
    const total = owing.reduce((s, d) => s + Number(d.current_balance ?? 0), 0);
    return total > 0
      ? owing.reduce((s, d) => s + Number(d.current_balance ?? 0) * Number(d.interest_rate ?? 0), 0) / total
      : 0;
  })();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return debts.filter((d) => {
      if (filter !== 'all' && d.status !== filter) return false;
      if (q) {
        const nameMatch = (d.name ?? '').toLowerCase().includes(q);
        const lenderMatch = (d.lender_name ?? '').toLowerCase().includes(q);
        if (!nameMatch && !lenderMatch) return false;
      }
      return true;
    });
  }, [debts, filter, search]);

  const handlePress = (debt: Debt) => {
    router.push({ pathname: '/modal/debt-detail', params: { id: debt.id } });
  };

  const filterChips: { key: DebtFilter; label: string }[] = [
    { key: 'all', label: t('plan.filterAll') },
    { key: 'active', label: t('plan.filterActive') },
    { key: 'paid_off', label: t('plan.filterPaidOff') },
    { key: 'paused', label: t('plan.filterPaused') },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {isLoading && debts.length === 0 ? (
        <View style={styles.content}>
          <Skeleton.Card height={72} style={{ marginBottom: 12 }} />
          <Skeleton.Row />
          <Skeleton.Row />
          <Skeleton.Row />
        </View>
      ) : isError && debts.length === 0 ? (
        <ErrorState
          message={getErrorMessage(error, 'Could not load borrowed loans.')}
          onRetry={() => refetch()}
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(debt, idx) => debt.id ?? `debt-${idx}`}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListHeaderComponent={
            <>
              {debts.length > 0 && (
                <View
                  style={[
                    styles.summaryShelf,
                    { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
                  ]}
                >
                  <View style={styles.summaryItem}>
                    <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>
                      {t('plan.debtTotal')}
                    </Text>
                    <MoneyText value={totalBalance} currency={currency} variant="sm" tone="expense" />
                  </View>
                  <View style={[styles.summaryDivider, { backgroundColor: colors.borderSubtle }]} />
                  <View style={styles.summaryItem}>
                    <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>
                      {t('plan.avgApr')}
                    </Text>
                    <Text style={[styles.summaryValue, { color: colors.textPrimary }]}>
                      {avgRate.toFixed(1)}%
                    </Text>
                  </View>
                  <View style={[styles.summaryDivider, { backgroundColor: colors.borderSubtle }]} />
                  <View style={styles.summaryItem}>
                    <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>
                      {t('plan.active')}
                    </Text>
                    <Text style={[styles.summaryValue, { color: colors.textPrimary }]}>{activeCount}</Text>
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

              {/* Filter Chips + Simulator Shortcut */}
              <View style={styles.filterRow}>
                {filterChips.map((chip) => {
                  const active = filter === chip.key;
                  return (
                    <TouchableOpacity
                      key={chip.key}
                      onPress={() => setFilter(chip.key)}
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
                        {chip.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}

                {debts.length > 0 && (
                  <TouchableOpacity
                    onPress={() => router.push('/modal/debt-simulator')}
                    hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                    accessibilityRole="button"
                    accessibilityLabel={t('plan.simulator')}
                    style={[
                      styles.simPill,
                      { borderColor: `${colors.primary}40`, backgroundColor: `${colors.primary}12` },
                    ]}
                  >
                    <Calculator size={12} color={colors.primary} />
                    <Text style={[styles.simPillText, { color: colors.primary }]}>
                      {t('plan.simulator')}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </>
          }
          renderItem={({ item, index }) => {
            const debtCurrency = resolveCurrency(currency || item.currency || item.account?.currency);
            const balance = Number(item.current_balance ?? 0);
            const original = Number(item.total_amount ?? item.original_balance ?? balance);
            const paid = Math.max(0, original - balance);
            const rate = Number(item.interest_rate ?? 0);
            const isPaidOff = item.status === 'paid_off';
            const isPaused = item.status === 'paused';
            const isFirst = index === 0;
            const isLast = index === filtered.length - 1;

            const statusText = isPaidOff
              ? t('plan.filterPaidOff')
              : isPaused
                ? t('plan.filterPaused')
                : rate > 0
                  ? `${rate.toFixed(1)}%`
                  : t('plan.filterActive');

            const statusColor = isPaidOff
              ? colors.income
              : isPaused
                ? colors.textMuted
                : rate >= 15
                  ? colors.warning
                  : colors.textSecondary;

            const subtitleParts = [
              item.lender_name || (item.type ? item.type.replace(/_/g, ' ') : null),
              item.next_payment_date ? item.next_payment_date.split('T')[0] : null,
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
                  title={item.name || 'Loan'}
                  subtitle={subtitleParts.join(' · ') || `${Math.round((paid / Math.max(original, 1)) * 100)}%`}
                  amount={balance}
                  currency={debtCurrency}
                  tone={isPaidOff ? 'income' : 'expense'}
                  icon={Scale}
                  iconBg={isPaidOff ? colors.incomeMuted : colors.expenseMuted}
                  iconColor={isPaidOff ? colors.income : colors.expense}
                  progress={paid}
                  progressMax={Math.max(original, 1)}
                  progressTone="income"
                  statusText={statusText}
                  statusColor={statusColor}
                  isLast={isLast}
                  accessibilityLabel={`${item.name}, ${balance}`}
                  onPress={() => handlePress(item)}
                />
              </View>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon={<Scale size={28} color={colors.textMuted} />}
              title={debts.length === 0 ? t('plan.noBorrowedTitle') : t('plan.filterAll')}
              message={debts.length === 0 ? t('plan.noBorrowedMsg') : t('plan.noMatch')}
              actionText={debts.length === 0 ? t('plan.addLoan') : undefined}
              onAction={debts.length === 0 ? () => router.push('/modal/debt-form') : undefined}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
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
    alignItems: 'center',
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
  simPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 34,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    marginLeft: 'auto',
  },
  simPillText: {
    ...typography.body.xs,
    fontSize: 12,
    fontWeight: '600',
  },
  rowWrapper: {
    overflow: 'hidden',
  },
});
