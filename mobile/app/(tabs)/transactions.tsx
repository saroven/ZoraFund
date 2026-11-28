import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
  Platform,
  Modal,
  Pressable,
  type TextStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Plus, Search, X, Calendar, ChevronDown, Check, Download } from 'lucide-react-native';
import { downloadTransactionsExport } from '../../src/utils/reportExport';
import { useTransactions, useTransactionSummary, useTransactionTags } from '../../src/api/hooks/useTransactions';
import { TransactionRow } from '../../src/components/ui/TransactionRow';
import { Card } from '../../src/components/ui/Card';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { type TranslationKey } from '../../src/i18n/translations';
import { typography } from '../../src/theme/typography';
import { TAB_SCROLL_PADDING_BOTTOM } from '../../src/theme/layout';
import { useCurrency } from '../../src/hooks/useCurrency';
import { DatePicker } from '../../src/components/ui/DatePicker';
import { ErrorState, EmptyState } from '../../src/components/ui/QueryState';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { runSync } from '../../src/sync/engine';
import type { Transaction } from '../../src/api/client';

type DatePreset = 'all' | 'this_month' | 'last_month' | 'last_30_days' | 'custom';

function toYMDLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const FILTER_TABS: { labelKey: TranslationKey; value: string }[] = [
  { labelKey: 'transactions.all', value: 'all' },
  { labelKey: 'transactions.income', value: 'income' },
  { labelKey: 'transactions.expense', value: 'expense' },
  { labelKey: 'transactions.transfer', value: 'transfer' },
];

const DATE_PRESETS: { labelKey: TranslationKey; value: DatePreset }[] = [
  { labelKey: 'transactions.allTime', value: 'all' },
  { labelKey: 'transactions.thisMonth', value: 'this_month' },
  { labelKey: 'transactions.lastMonth', value: 'last_month' },
  { labelKey: 'transactions.last30Days', value: 'last_30_days' },
  { labelKey: 'transactions.customRange', value: 'custom' },
];

export default function TransactionsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { currency } = useCurrency();

  const [selectedType, setSelectedType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState<string>('');
  const [isSearchFocused, setIsSearchFocused] = useState<boolean>(false);
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [showDropdown, setShowDropdown] = useState<boolean>(false);
  const [customFrom, setCustomFrom] = useState<string>('');
  const [customTo, setCustomTo] = useState<string>('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const { data: allTags = [] } = useTransactionTags();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const { dateFrom, dateTo } = useMemo(() => {
    const now = new Date();
    if (datePreset === 'this_month') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      return { dateFrom: toYMDLocal(start), dateTo: toYMDLocal(now) };
    }
    if (datePreset === 'last_month') {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0);
      return { dateFrom: toYMDLocal(start), dateTo: toYMDLocal(end) };
    }
    if (datePreset === 'last_30_days') {
      const start = new Date(now);
      start.setDate(start.getDate() - 30);
      return { dateFrom: toYMDLocal(start), dateTo: toYMDLocal(now) };
    }
    if (datePreset === 'custom') {
      return { dateFrom: customFrom || undefined, dateTo: customTo || undefined };
    }
    return { dateFrom: undefined, dateTo: undefined };
  }, [datePreset, customFrom, customTo]);

  const queryParams = useMemo(() => {
    const params: Record<string, string | string[]> = {};
    if (selectedType !== 'all') {
      params.type = selectedType === 'income' ? 'credit' : selectedType === 'expense' ? 'debit' : selectedType;
    }
    if (debouncedSearchQuery.trim()) {
      params.search = debouncedSearchQuery.trim();
    }
    if (dateFrom) params.date_from = dateFrom;
    if (dateTo) params.date_to = dateTo;
    if (selectedTags.length > 0) {
      params.tags = selectedTags.map((t) => t.trim().toLowerCase()).filter(Boolean);
    }
    return Object.keys(params).length > 0 ? params : undefined;
  }, [selectedType, debouncedSearchQuery, dateFrom, dateTo, selectedTags]);

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useTransactions(queryParams);
  const { data: summaryData, refetch: refetchSummary } = useTransactionSummary(queryParams);

  const [isSyncRefreshing, setIsSyncRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refetch();
      refetchSummary();
    }, [refetch, refetchSummary])
  );

  const handleRefresh = useCallback(async () => {
    setIsSyncRefreshing(true);
    try {
      await runSync();
      await Promise.all([refetch(), refetchSummary()]);
    } finally {
      setIsSyncRefreshing(false);
    }
  }, [refetch, refetchSummary]);

  const items = useMemo(() => data?.pages.flatMap((p) => p.items) ?? [], [data]);
  const searching = debouncedSearchQuery.trim().length > 0;
  const summary = searching ? null : summaryData ?? null;

  const { totalIncomeNum, totalExpenseNum, netTotal } = useMemo(() => {
    const inflow = summary?.inflow != null ? Number(summary.inflow) : null;
    const outflow = summary?.outflow != null ? Number(summary.outflow) : null;
    const income =
      inflow ??
      items.filter((i) => i.type === 'credit').reduce((sum, i) => sum + Number(i.amount || 0), 0);
    const expense =
      outflow ??
      items.filter((i) => i.type === 'debit').reduce((sum, i) => sum + Number(i.amount || 0), 0);
    const net = summary?.net != null ? Number(summary.net) : income - expense;
    return { totalIncomeNum: income, totalExpenseNum: expense, netTotal: net };
  }, [summary, items]);

  const recordCount = !searching && typeof summary?.total_count === 'number' ? summary.total_count : items.length;

  // Stable identities: the screen re-renders on every keystroke/filter tap
  // while `items` is unchanged, and a fresh handler per row would make the
  // memoized TransactionRow re-render anyway.
  const openTransaction = useCallback(
    (tx: Transaction) => {
      if (!tx.id) return;
      router.push({ pathname: '/modal/transaction-detail', params: { id: tx.id } });
    },
    [router]
  );

  const renderTransaction = useCallback(
    ({ item }: { item: Transaction }) => (
      <Card style={styles.cardWrapper}>
        <TransactionRow
          transaction={item}
          isLast={true}
          onPress={openTransaction}
          currency={currency}
        />
      </Card>
    ),
    [openTransaction, currency]
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Control Header */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <View style={styles.headerTopRow}>
          <View>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{t('transactions.title')}</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {searching
                ? `Search results · ${items.length} record${items.length === 1 ? '' : 's'}`
                : `${recordCount} total record${recordCount === 1 ? '' : 's'}`}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TouchableOpacity
              style={{
                width: 34,
                height: 34,
                borderRadius: 6,
                borderWidth: 1,
                borderColor: colors.borderSubtle,
                backgroundColor: colors.surface,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              onPress={() =>
                downloadTransactionsExport({
                  date_from: dateFrom,
                  date_to: dateTo,
                  filename: 'transactions-filtered.csv',
                })
              }
              activeOpacity={0.8}
              accessibilityLabel={t('transactions.exportCsv')}
              accessibilityRole="button"
            >
              <Download size={15} color={colors.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: colors.brandPrimary }]}
              onPress={() => router.push('/modal/add-transaction')}
              activeOpacity={0.8}
              accessibilityLabel={t('transactions.add')}
              accessibilityRole="button"
            >
              <Plus size={15} color={colors.brandPrimaryText} strokeWidth={2.5} />
              <Text style={[styles.addButtonText, { color: colors.brandPrimaryText }]}>{t('transactions.add')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Search & Date Filter Bar */}
        <View style={styles.controlRow}>
          <View
            style={[
              styles.searchBar,
              {
                backgroundColor: colors.surface,
                borderColor: isSearchFocused ? colors.primary : colors.borderStrong,
              },
            ]}
          >
            <Search size={15} color={isSearchFocused ? colors.primary : colors.textMuted} style={styles.searchIcon} />
            <TextInput
              style={[
                styles.searchInput,
                { color: colors.textPrimary },
                Platform.OS === 'web' && ({ outlineStyle: 'none', outlineWidth: 0 } as TextStyle),
              ]}
              placeholder={t('transactions.searchPlaceholder')}
              placeholderTextColor={colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
              autoCapitalize="none"
              autoCorrect={false}
              selectionColor={colors.primary}
            />
            {searchQuery.length > 0 ? (
              <TouchableOpacity
                onPress={() => setSearchQuery('')}
                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
              >
                <X size={15} color={colors.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>

          <TouchableOpacity
            style={[
              styles.dateTriggerBtn,
              {
                backgroundColor: colors.surface,
                borderColor: datePreset !== 'all' ? colors.primary : colors.borderStrong,
              },
            ]}
            onPress={() => setShowDropdown(true)}
            activeOpacity={0.8}
          >
            <Calendar size={13} color={datePreset !== 'all' ? colors.primary : colors.textMuted} />
            <Text
              style={[
                styles.dateTriggerText,
                { color: datePreset !== 'all' ? colors.primary : colors.textSecondary },
              ]}
              numberOfLines={1}
            >
              {datePreset === 'custom'
                ? t('transactions.custom')
                : t(DATE_PRESETS.find((dp) => dp.value === datePreset)?.labelKey || 'transactions.allTime')}
            </Text>
            <ChevronDown size={12} color={datePreset !== 'all' ? colors.primary : colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Type Filter Pills */}
        <View style={styles.filterRow}>
          {FILTER_TABS.map((tab) => {
            const isActive = selectedType === tab.value;
            return (
              <TouchableOpacity
                key={tab.value}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: isActive ? colors.surfaceElevated : colors.surface,
                    borderColor: isActive ? colors.primary : colors.borderSubtle,
                  },
                ]}
                onPress={() => setSelectedType(tab.value)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    { color: isActive ? colors.textPrimary : colors.textMuted },
                    isActive && { fontWeight: '600' },
                  ]}
                >
                  {t(tab.labelKey)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Tag Filters */}
        {allTags.length > 0 ? (
          <View style={styles.tagRow}>
            {allTags.slice(0, 15).map((tag) => {
              const isSelected = selectedTags.includes(tag);
              return (
                <TouchableOpacity
                  key={tag}
                  style={[
                    styles.tagPill,
                    {
                      backgroundColor: isSelected ? colors.incomeMuted : colors.surface,
                      borderColor: isSelected ? colors.income : colors.borderSubtle,
                    },
                  ]}
                  onPress={() =>
                    setSelectedTags((prev) =>
                      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                    )
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Filter by tag ${tag}`}
                >
                  <Text
                    style={[
                      styles.tagPillText,
                      { color: isSelected ? colors.income : colors.textMuted },
                    ]}
                  >
                    #{tag}
                  </Text>
                </TouchableOpacity>
              );
            })}
            {selectedTags.length > 0 ? (
              <TouchableOpacity
                style={styles.tagClearBtn}
                onPress={() => setSelectedTags([])}
                accessibilityRole="button"
                accessibilityLabel="Clear tag filters"
              >
                <Text style={[styles.tagClearText, { color: colors.primary }]}>Clear</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        {/* Custom Date Range Picker */}
        {datePreset === 'custom' ? (
          <View style={styles.customDateRow}>
            <View style={{ flex: 1 }}>
              <DatePicker
                label="From Date"
                value={customFrom}
                onChange={setCustomFrom}
                allowClear
                containerStyle={{ marginBottom: 0 }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <DatePicker
                label="To Date"
                value={customTo}
                onChange={setCustomTo}
                allowClear
                containerStyle={{ marginBottom: 0 }}
              />
            </View>
          </View>
        ) : null}
      </View>

      <View style={[styles.headerRule, { backgroundColor: colors.borderSubtle }]} />

      {/* Main List */}
      {isLoading && !data ? (
        <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
          <Skeleton.Row />
          <Skeleton.Row />
          <Skeleton.Row />
          <Skeleton.Row />
          <Skeleton.Row />
        </View>
      ) : isError && !data ? (
        <ErrorState
          message={getErrorMessage(error, 'Could not load your transactions.')}
          onRetry={() => refetch()}
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item: Transaction, idx: number) => item.id ?? `tx-${idx}`}
          contentContainerStyle={styles.listContent}
          initialNumToRender={12}
          maxToRenderPerBatch={12}
          windowSize={5}
          refreshControl={
            <RefreshControl
              refreshing={isSyncRefreshing || isRefetching}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListHeaderComponent={
            summary ? (
              <View
                style={[
                  styles.summaryShelf,
                  { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
                ]}
              >
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>Inflow</Text>
                  <MoneyText
                    value={totalIncomeNum}
                    currency={currency}
                    tone="income"
                    showSign={true}
                    variant="sm"
                  />
                </View>
                <View style={[styles.summaryDivider, { backgroundColor: colors.borderSubtle }]} />
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>Outflow</Text>
                  <MoneyText
                    value={totalExpenseNum}
                    currency={currency}
                    tone="expense"
                    showSign={true}
                    variant="sm"
                  />
                </View>
                <View style={[styles.summaryDivider, { backgroundColor: colors.borderSubtle }]} />
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>Net</Text>
                  <MoneyText
                    value={netTotal}
                    currency={currency}
                    tone="auto"
                    showSign={true}
                    variant="sm"
                  />
                </View>
              </View>
            ) : null
          }
          renderItem={renderTransaction}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) {
              fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            isFetchingNextPage ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={colors.primary} />
              </View>
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              title={t('transactions.emptyTitle')}
              message={
                searching || selectedType !== 'all' || datePreset !== 'all'
                  ? t('transactions.emptyFiltered')
                  : t('transactions.emptyDefault')
              }
              actionText={
                searching || selectedType !== 'all' || datePreset !== 'all'
                  ? t('transactions.resetFilters')
                  : t('transactions.add')
              }
              onAction={
                searching || selectedType !== 'all' || datePreset !== 'all'
                  ? () => {
                      setSearchQuery('');
                      setSelectedType('all');
                      setDatePreset('all');
                      setSelectedTags([]);
                    }
                  : () => router.push('/modal/add-transaction')
              }
            />
          }
        />
      )}

      {/* Date Preset Dropdown Modal */}
      <Modal visible={showDropdown} transparent animationType="fade" onRequestClose={() => setShowDropdown(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowDropdown(false)}>
          <View
            style={[
              styles.dropdownMenu,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.borderStrong },
            ]}
          >
            <Text style={[styles.dropdownHeader, { color: colors.textSecondary }]}>Filter by Date Range</Text>
            {DATE_PRESETS.map((preset) => {
              const isSelected = datePreset === preset.value;
              return (
                <TouchableOpacity
                  key={preset.value}
                  style={[
                    styles.dropdownItem,
                    isSelected && { backgroundColor: colors.surface },
                  ]}
                  onPress={() => {
                    setDatePreset(preset.value);
                    setShowDropdown(false);
                  }}
                >
                  <Text
                    style={[
                      styles.dropdownItemText,
                      { color: isSelected ? colors.primary : colors.textPrimary },
                      isSelected && { fontWeight: '600' },
                    ]}
                  >
                    {t(preset.labelKey)}
                  </Text>
                  {isSelected ? <Check size={14} color={colors.primary} /> : null}
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    ...typography.display.lg,
    fontSize: 22,
    fontWeight: '700',
  },
  subtitle: {
    ...typography.body.sm,
    fontSize: 12,
    marginTop: 1,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 6,
    minHeight: 38,
  },
  addButtonText: {
    fontFamily: typography.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  controlRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 10,
  },
  searchIcon: {
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    ...typography.body.md,
    fontSize: 13,
    padding: 0,
  },
  dateTriggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: 4,
  },
  dateTriggerText: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '500',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    borderWidth: 1,
  },
  filterPillText: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '500',
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  tagPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
  },
  tagPillText: {
    ...typography.tabular.sm,
    fontSize: 11,
    fontWeight: '500',
  },
  tagClearBtn: {
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  tagClearText: {
    ...typography.body.sm,
    fontSize: 11,
    fontWeight: '600',
  },
  customDateRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  headerRule: {
    height: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: TAB_SCROLL_PADDING_BOTTOM,
  },
  summaryShelf: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginVertical: 10,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  summaryDivider: {
    width: 1,
    height: 22,
  },
  summaryLabel: {
    ...typography.body.sm,
    fontSize: 11,
    fontWeight: '500',
  },
  footerLoader: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  dropdownMenu: {
    width: '100%',
    maxWidth: 320,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    overflow: 'hidden',
  },
  dropdownHeader: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  dropdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  dropdownItemText: {
    ...typography.body.md,
    fontSize: 14,
  },
  cardWrapper: {
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 2,
  },
});
