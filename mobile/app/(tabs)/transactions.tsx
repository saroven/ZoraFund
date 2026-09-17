import React, { useState, useMemo, useEffect } from 'react';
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
import { useRouter } from 'expo-router';
import { Plus, Search, X, Calendar, ChevronDown, Check } from 'lucide-react-native';
import { useTransactions, useTransactionSummary, useTransactionTags } from '../../src/api/hooks/useTransactions';
import { TransactionItem } from '../../src/components/transactions/TransactionItem';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { TAB_SCROLL_PADDING_BOTTOM } from '../../src/theme/layout';
import { useCurrency } from '../../src/hooks/useCurrency';
import { DatePicker } from '../../src/components/ui/DatePicker';
import { LoadingState, ErrorState } from '../../src/components/ui/QueryState';
import { getErrorMessage } from '../../src/utils/errorMessage';

type DatePreset = 'all' | 'this_month' | 'last_month' | 'last_30_days' | 'custom';

function toYMDLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const FILTER_TABS = [
  { label: 'All', value: 'all' },
  { label: 'Income', value: 'income' },
  { label: 'Expense', value: 'expense' },
  { label: 'Transfer', value: 'transfer' },
];

const DATE_PRESETS: { label: string; value: DatePreset }[] = [
  { label: 'All Time', value: 'all' },
  { label: 'This Month', value: 'this_month' },
  { label: 'Last Month', value: 'last_month' },
  { label: 'Last 30 Days', value: 'last_30_days' },
  { label: 'Custom Range', value: 'custom' },
];

export default function TransactionsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { format, currency } = useCurrency();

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

  // Debounce search input changes (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Calculate date range strings based on preset
  const { dateFrom, dateTo } = useMemo(() => {
    const now = new Date();
    if (datePreset === 'this_month') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      return {
        dateFrom: toYMDLocal(start),
        dateTo: toYMDLocal(now),
      };
    }
    if (datePreset === 'last_month') {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0);
      return {
        dateFrom: toYMDLocal(start),
        dateTo: toYMDLocal(end),
      };
    }
    if (datePreset === 'last_30_days') {
      const start = new Date(now);
      start.setDate(start.getDate() - 30);
      return {
        dateFrom: toYMDLocal(start),
        dateTo: toYMDLocal(now),
      };
    }
    if (datePreset === 'custom') {
      return {
        dateFrom: customFrom || undefined,
        dateTo: customTo || undefined,
      };
    }
    return { dateFrom: undefined, dateTo: undefined };
  }, [datePreset, customFrom, customTo]);

  // Construct query params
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
  const { data: summaryData } = useTransactionSummary(queryParams);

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

  return (
    <View style={styles.container}>
      {/* ── Fixed Control Header ──────────────────────────────────────── */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <View style={styles.headerTopRow}>
          <View>
            <Text style={styles.title}>Transactions</Text>
            <Text style={styles.subtitle}>
              {searching
                ? `Search results · ${items.length} record${items.length === 1 ? '' : 's'}`
                : `${recordCount} total record${recordCount === 1 ? '' : 's'}`}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => router.push('/modal/add-transaction')}
            activeOpacity={0.8}
            accessibilityLabel="Record new entry"
            accessibilityRole="button"
          >
            <Plus size={15} color={colors.brandPrimaryText} strokeWidth={2.5} />
            <Text style={styles.addButtonText}>Record Entry</Text>
          </TouchableOpacity>
        </View>

        {/* Search & Date Filter Bar */}
        <View style={styles.controlRow}>
          <View style={[styles.searchBar, isSearchFocused && styles.searchBarFocused]}>
            <Search size={15} color={isSearchFocused ? colors.primary : colors.textMuted} style={styles.searchIcon} />
            <TextInput
              style={[
                styles.searchInput,
                Platform.OS === 'web' && ({ outlineStyle: 'none', outlineWidth: 0 } as TextStyle),
              ]}
              placeholder="Search description, payee..."
              placeholderTextColor={colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
              autoCapitalize="none"
              autoCorrect={false}
              selectionColor={colors.primary}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <X size={15} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[styles.dateTriggerBtn, datePreset !== 'all' && styles.dateTriggerBtnActive]}
            onPress={() => setShowDropdown(true)}
            activeOpacity={0.8}
          >
            <Calendar size={13} color={datePreset !== 'all' ? colors.primary : colors.textMuted} />
            <Text style={[styles.dateTriggerText, datePreset !== 'all' && styles.dateTriggerTextActive]} numberOfLines={1}>
              {datePreset === 'custom' ? 'Custom' : DATE_PRESETS.find((dp) => dp.value === datePreset)?.label || 'All Time'}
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
                style={[styles.filterPill, isActive && styles.filterPillActive]}
                onPress={() => setSelectedType(tab.value)}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterPillText, isActive && styles.filterPillTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Tag Filters (if available) */}
        {allTags.length > 0 && (
          <View style={styles.tagRow}>
            {allTags.slice(0, 15).map((tag) => {
              const isSelected = selectedTags.includes(tag);
              return (
                <TouchableOpacity
                  key={tag}
                  style={[styles.tagPill, isSelected && styles.tagPillActive]}
                  onPress={() =>
                    setSelectedTags((prev) =>
                      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                    )
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Filter by tag ${tag}`}
                >
                  <Text style={[styles.tagPillText, isSelected && styles.tagPillTextActive]}>
                    #{tag}
                  </Text>
                </TouchableOpacity>
              );
            })}
            {selectedTags.length > 0 && (
              <TouchableOpacity
                style={styles.tagClearBtn}
                onPress={() => setSelectedTags([])}
                accessibilityRole="button"
                accessibilityLabel="Clear tag filters"
              >
                <Text style={styles.tagClearText}>Clear</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Custom Date Range Picker */}
        {datePreset === 'custom' && (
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
        )}
      </View>

      <View style={styles.headerRule} />

      {/* ── Date Preset Modal ─────────────────────────────────────────── */}
      <Modal
        visible={showDropdown}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDropdown(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowDropdown(false)}>
          <View style={styles.dropdownCard}>
            <View style={styles.dropdownHeader}>
              <Text style={styles.dropdownTitle}>Filter by Date Range</Text>
              <TouchableOpacity onPress={() => setShowDropdown(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <X size={16} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {DATE_PRESETS.map((dp) => {
              const isSelected = datePreset === dp.value;
              return (
                <TouchableOpacity
                  key={dp.value}
                  style={[styles.dropdownItem, isSelected && styles.dropdownItemActive]}
                  onPress={() => {
                    setDatePreset(dp.value);
                    setShowDropdown(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.dropdownItemText, isSelected && styles.dropdownItemTextActive]}>
                    {dp.label}
                  </Text>
                  {isSelected && <Check size={14} color={colors.primary} />}
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      </Modal>

      {/* ── Main Ledger List ──────────────────────────────────────────── */}
      {isLoading && !data ? (
        <LoadingState message="LOADING TRANSACTIONS" />
      ) : isError && !data ? (
        <ErrorState
          message={getErrorMessage(error, 'Could not load transactions.')}
          onRetry={() => refetch()}
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item, idx) => item.id || `tx-${idx}`}
          contentContainerStyle={styles.listContent}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) fetchNextPage();
          }}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isFetchingNextPage ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={colors.textMuted} />
              </View>
            ) : null
          }
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListHeaderComponent={
            items.length > 0 ? (
              <View style={styles.summaryShelf}>
                <View style={styles.summaryCol}>
                  <Text style={styles.summaryLabel}>Inflow</Text>
                  <Text style={[styles.summaryValue, { color: colors.income }]}>
                    +{format(totalIncomeNum)}
                  </Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryCol}>
                  <Text style={styles.summaryLabel}>Outflow</Text>
                  <Text style={[styles.summaryValue, { color: colors.expense }]}>
                    -{format(totalExpenseNum)}
                  </Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryCol}>
                  <Text style={styles.summaryLabel}>Net Cashflow</Text>
                  <Text style={[styles.summaryValue, { color: netTotal >= 0 ? colors.income : colors.expense }]}>
                    {netTotal >= 0 ? '+' : ''}{format(netTotal)}
                  </Text>
                </View>
              </View>
            ) : null
          }
          renderItem={({ item, index }) => {
            const isFirst = index === 0;
            const isLast = index === items.length - 1;
            return (
              <View
                style={[
                  styles.ledgerItemWrapper,
                  isFirst && styles.ledgerItemFirst,
                  isLast && styles.ledgerItemLast,
                ]}
              >
                <TransactionItem transaction={item} isLast={isLast} currency={currency} showActions={false} />
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyTitle}>No transactions found</Text>
              <Text style={styles.emptySubtitle}>
                {searchQuery
                  ? `No records matching "${searchQuery}"`
                  : selectedType === 'all'
                  ? 'Get started by recording your first transaction.'
                  : `No ${selectedType} transactions logged yet.`}
              </Text>
              {searching || selectedType !== 'all' || datePreset !== 'all' || selectedTags.length > 0 ? (
                <TouchableOpacity
                  style={styles.clearFiltersBtn}
                  onPress={() => {
                    setSearchQuery('');
                    setSelectedType('all');
                    setDatePreset('all');
                    setSelectedTags([]);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.clearFiltersText}>Reset Filters</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          }
          removeClippedSubviews={Platform.OS !== 'web'}
          maxToRenderPerBatch={15}
          windowSize={7}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: colors.background,
  },
  headerRule: {
    height: 1,
    backgroundColor: colors.borderSubtle,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    ...typography.display.lg,
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.body.sm,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 1,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: colors.brandPrimary,
    borderRadius: 4,
  },
  addButtonText: {
    fontFamily: typography.sans,
    color: colors.brandPrimaryText,
    fontSize: 12,
    fontWeight: '600',
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: 6,
    paddingHorizontal: 12,
    height: 40,
  },
  searchBarFocused: {
    borderColor: colors.textSecondary,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    ...typography.body.sm,
    fontSize: 13,
    color: colors.textPrimary,
    paddingVertical: Platform.OS === 'ios' ? 8 : 4,
  },
  dateTriggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    height: 40,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surface,
  },
  dateTriggerBtnActive: {
    borderColor: 'rgba(16, 185, 129, 0.4)',
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  dateTriggerText: {
    ...typography.body.sm,
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  dateTriggerTextActive: {
    color: colors.income,
    fontWeight: '600',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surface,
  },
  filterPillActive: {
    backgroundColor: colors.surfaceElevated,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  filterPillText: {
    ...typography.body.sm,
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '500',
  },
  filterPillTextActive: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  tagPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surface,
  },
  tagPillActive: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.textSecondary,
  },
  tagPillText: {
    ...typography.body.sm,
    fontSize: 11,
    color: colors.textMuted,
  },
  tagPillTextActive: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  tagClearBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    justifyContent: 'center',
    borderRadius: 4,
    backgroundColor: colors.surfaceElevated,
  },
  tagClearText: {
    ...typography.body.sm,
    fontSize: 11,
    color: colors.textSecondary,
  },
  customDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  dropdownCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: 6,
    padding: 16,
  },
  dropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  dropdownTitle: {
    ...typography.body.md,
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  dropdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 4,
    marginBottom: 2,
  },
  dropdownItemActive: {
    backgroundColor: colors.surfaceElevated,
  },
  dropdownItemText: {
    ...typography.body.sm,
    fontSize: 13,
    color: colors.textSecondary,
  },
  dropdownItemTextActive: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: TAB_SCROLL_PADDING_BOTTOM,
  },
  summaryShelf: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: 6,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  summaryCol: {
    flex: 1,
    alignItems: 'center',
  },
  summaryDivider: {
    width: 1,
    height: 24,
    backgroundColor: colors.borderSubtle,
  },
  summaryLabel: {
    ...typography.body.sm,
    fontSize: 11,
    color: colors.textMuted,
    marginBottom: 3,
    fontWeight: '500',
  },
  summaryValue: {
    ...typography.tabular.sm,
    fontSize: 13,
    fontWeight: '600',
  },
  ledgerItemWrapper: {
    backgroundColor: colors.surface,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: 14,
  },
  ledgerItemFirst: {
    borderTopWidth: 1,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  ledgerItemLast: {
    borderBottomWidth: 1,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
  },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  footerLoader: { paddingVertical: 16, alignItems: 'center' },
  emptyContainer: { paddingVertical: 60, alignItems: 'center' },
  emptyTitle: {
    ...typography.display.md,
    fontSize: 16,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  emptySubtitle: {
    ...typography.body.sm,
    color: colors.textMuted,
    marginTop: 4,
    textAlign: 'center',
  },
  clearFiltersBtn: {
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surfaceElevated,
  },
  clearFiltersText: {
    ...typography.body.sm,
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
});
