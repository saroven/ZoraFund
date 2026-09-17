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
import { Plus, Receipt, Search, X, Calendar, ChevronDown, Check } from 'lucide-react-native';
import { useTransactions, useTransactionSummary, useTransactionTags } from '../../src/api/hooks/useTransactions';
import { TransactionItem } from '../../src/components/transactions/TransactionItem';
import { Card } from '../../src/components/ui/Card';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { TAB_SCROLL_PADDING_BOTTOM } from '../../src/theme/layout';
import { useCurrency } from '../../src/hooks/useCurrency';
import { DatePicker } from '../../src/components/ui/DatePicker';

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
  { label: 'ALL TIME', value: 'all' },
  { label: 'THIS MONTH', value: 'this_month' },
  { label: 'LAST MONTH', value: 'last_month' },
  { label: '30 DAYS', value: 'last_30_days' },
  { label: 'CUSTOM RANGE', value: 'custom' },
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

  // 300ms Debounce search input changes
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Calculate date range strings based on preset (local timezone)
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

  // Construct backend query params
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
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerTopRow}>
          <View>
            <HeaderTag label="TRANSACTION LEDGER" />
            <Text style={styles.title}>Transactions</Text>
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => router.push('/modal/add-transaction')}
            activeOpacity={0.8}
            accessibilityLabel="Add new transaction"
            accessibilityRole="button"
          >
            <Plus size={15} color={colors.textInverse} />
            <Text style={styles.addButtonText}>ADD RECORD</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.controlRow}>
          <View style={[styles.searchBar, isSearchFocused ? styles.searchBarFocused : null]}>
            <Search size={15} color={isSearchFocused ? colors.primary : colors.textMuted} style={styles.searchIcon} />
            <TextInput
              style={[
                styles.searchInput,
                Platform.OS === 'web' && ({ outlineStyle: 'none', outlineWidth: 0 } as TextStyle),
              ]}
              placeholder="Search description, category..."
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
            style={[styles.dateTriggerBtn, datePreset !== 'all' ? styles.dateTriggerBtnActive : null]}
            onPress={() => setShowDropdown(true)}
            activeOpacity={0.8}
          >
            <Calendar size={13} color={datePreset !== 'all' ? colors.primary : colors.textMuted} />
            <Text style={[styles.dateTriggerText, datePreset !== 'all' ? styles.dateTriggerTextActive : null]} numberOfLines={1}>
              {datePreset === 'custom' ? 'CUSTOM' : DATE_PRESETS.find((dp) => dp.value === datePreset)?.label || 'ALL TIME'}
            </Text>
            <ChevronDown size={12} color={datePreset !== 'all' ? colors.primary : colors.textMuted} />
          </TouchableOpacity>
        </View>

        <View style={styles.filterRow}>
          {FILTER_TABS.map((tab) => (
            <TouchableOpacity
              key={tab.value}
              style={[
                styles.filterPill,
                selectedType === tab.value ? styles.filterPillActive : null,
              ]}
              onPress={() => setSelectedType(tab.value)}
            >
              <Text
                style={[
                  styles.filterPillText,
                  selectedType === tab.value ? styles.filterPillTextActive : null,
                ]}
              >
                {tab.label.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {allTags.length > 0 && (
          <View style={styles.tagRow}>
            {allTags.slice(0, 20).map((tag) => {
              const isSelected = selectedTags.includes(tag);
              return (
                <TouchableOpacity
                  key={tag}
                  style={[styles.tagPill, isSelected ? styles.tagPillActive : null]}
                  onPress={() =>
                    setSelectedTags((prev) =>
                      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                    )
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Filter by tag ${tag}`}
                  accessibilityState={{ selected: isSelected }}
                >
                  <Text style={[styles.tagPillText, isSelected ? styles.tagPillTextActive : null]}>
                    #{tag.toUpperCase()}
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
                <Text style={styles.tagClearText}>CLEAR</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {datePreset === 'custom' && (
          <View style={styles.customDateRow}>
            <View style={{ flex: 1 }}>
              <DatePicker
                label="FROM DATE"
                value={customFrom}
                onChange={setCustomFrom}
                allowClear
                containerStyle={{ marginBottom: 0 }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <DatePicker
                label="TO DATE"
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

      <Modal
        visible={showDropdown}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDropdown(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowDropdown(false)}>
          <View style={styles.dropdownCard}>
            <View style={styles.dropdownHeader}>
              <Text style={styles.dropdownTitle}>FILTER BY DATE RANGE</Text>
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
      <View style={styles.headerRule} />

      {isLoading && !data ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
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
                <ActivityIndicator size="small" color={colors.primary} />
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
              <Card style={styles.summaryCard}>
                <View style={styles.summaryTopRow}>
                  <View style={styles.summaryTitleGroup}>
                    <Receipt size={14} color={colors.primary} />
                    <Text style={styles.summaryTitle}>LEDGER SUMMARY</Text>
                  </View>
                  <View
                    style={[
                      styles.summaryBadge,
                      {
                        borderColor: netTotal >= 0 ? `${colors.income}60` : `${colors.expense}60`,
                        backgroundColor: netTotal >= 0 ? `${colors.income}15` : `${colors.expense}15`,
                      },
                    ]}
                  >
                    <Text style={[styles.summaryBadgeText, { color: netTotal >= 0 ? colors.income : colors.expense }]}>
                      NET {netTotal >= 0 ? '+' : ''}{format(netTotal)}
                    </Text>
                  </View>
                </View>

                <View style={styles.summaryMetricsGrid}>
                  <View style={styles.metricCol}>
                    <Text style={styles.metricLabel}>TOTAL INFLOW</Text>
                    <Text style={[styles.metricValue, { color: colors.income }]}>+{format(totalIncomeNum)}</Text>
                  </View>
                  <View style={styles.metricDivider} />
                  <View style={styles.metricCol}>
                    <Text style={styles.metricLabel}>TOTAL OUTFLOW</Text>
                    <Text style={[styles.metricValue, { color: colors.expense }]}>-{format(totalExpenseNum)}</Text>
                  </View>
                  <View style={styles.metricDivider} />
                  <View style={styles.metricCol}>
                    <Text style={styles.metricLabel}>RECORDS</Text>
                    <Text style={styles.metricValue}>{recordCount}</Text>
                  </View>
                </View>
              </Card>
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
                <TransactionItem transaction={item} isLast={isLast} currency={currency} />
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
                  ? 'Get started by tapping ADD RECORD above.'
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
                  <Text style={styles.clearFiltersText}>CLEAR SEARCH & FILTERS</Text>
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
    height: 2,
    backgroundColor: colors.borderStrong,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 12,
  },
  headerSubtitle: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    marginBottom: 2,
  },
  title: {
    ...typography.display.lg,
    fontSize: 22,
    color: colors.textPrimary,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.primary,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: colors.primaryDark,
  },
  addButtonText: {
    ...typography.monoPrimary.label,
    color: colors.textInverse,
    fontSize: 10,
    letterSpacing: 1.2,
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
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 2,
    paddingHorizontal: 12,
    height: 42,
  },
  searchBarFocused: {
    borderColor: colors.primary,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    ...typography.monoPrimary.sm,
    fontSize: 12,
    color: colors.textPrimary,
    paddingVertical: Platform.OS === 'ios' ? 8 : 4,
    paddingHorizontal: 4,
  },
  dateTriggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  dateTriggerBtnActive: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}15`,
  },
  dateTriggerText: {
    ...typography.monoPrimary.tiny,
    fontSize: 9.5,
    color: colors.textMuted,
    fontWeight: '700',
  },
  dateTriggerTextActive: {
    color: colors.primary,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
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
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 2,
    padding: 14,
    boxShadow: '0px 4px 8px #00000066',
    elevation: 8,
  },
  dropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderStrong,
  },
  dropdownTitle: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
  },
  dropdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 2,
    marginBottom: 4,
  },
  dropdownItemActive: {
    backgroundColor: `${colors.primary}15`,
  },
  dropdownItemText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textSecondary,
  },
  dropdownItemTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  customDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  customDateInput: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 2,
    paddingHorizontal: 8,
    height: 32,
    ...typography.monoPrimary.tiny,
    fontSize: 10,
    color: colors.textPrimary,
  },
  customDateSeparator: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
  },
  filterPill: {
    paddingHorizontal: 12,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  filterPillActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  filterPillText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textMuted,
  },
  filterPillTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  tagPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    minHeight: 32,
    justifyContent: 'center',
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  tagPillActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  tagPillText: {
    ...typography.monoPrimary.label,
    fontSize: 9,
    color: colors.textMuted,
  },
  tagPillTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
  tagClearBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    justifyContent: 'center',
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}15`,
  },
  tagClearText: {
    ...typography.monoPrimary.label,
    fontSize: 9,
    color: colors.primary,
  },
  listContent: { padding: 16, paddingBottom: TAB_SCROLL_PADDING_BOTTOM },
  summaryCard: {
    padding: 12,
    marginBottom: 12,
  },
  ledgerItemWrapper: {
    backgroundColor: colors.surface,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: colors.borderStrong,
    paddingHorizontal: 12,
  },
  ledgerItemFirst: {
    borderTopWidth: 1.5,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  ledgerItemLast: {
    borderBottomWidth: 1.5,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  summaryTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summaryTitle: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textPrimary,
  },
  summaryBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 2,
    borderWidth: 1,
  },
  summaryBadgeText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    fontWeight: '700',
  },
  summaryMetricsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  metricCol: {
    flex: 1,
    alignItems: 'center',
  },
  metricDivider: {
    width: 1,
    height: 22,
    backgroundColor: colors.borderStrong,
  },
  metricLabel: {
    ...typography.monoPrimary.tiny,
    fontSize: 8.5,
    color: colors.textMuted,
    marginBottom: 2,
  },
  metricValue: {
    ...typography.monoPrimary.sm,
    fontSize: 11.5,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  footerLoader: { paddingVertical: 16, alignItems: 'center' },
  emptyContainer: { paddingVertical: 60, alignItems: 'center' },
  clearFiltersBtn: {
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}15`,
  },
  clearFiltersText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
  },
  emptyTitle: { ...typography.heading.md, fontSize: 16, color: colors.textPrimary },
  emptySubtitle: { ...typography.body.sm, color: colors.textMuted, marginTop: 4 },
});
