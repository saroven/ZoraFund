import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Plus, Receipt, ArrowDownLeft, ArrowUpRight } from 'lucide-react-native';
import { useTransactions } from '../../src/api/hooks/useTransactions';
import { TransactionItem } from '../../src/components/transactions/TransactionItem';
import { Card } from '../../src/components/ui/Card';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { formatCurrency } from '../../src/utils/currency';

export default function TransactionsScreen() {
  const router = useRouter();
  const [selectedType, setSelectedType] = useState<string>('all');
  const insets = useSafeAreaInsets();

  const apiType = selectedType === 'income' ? 'credit' : selectedType === 'expense' ? 'debit' : selectedType;
  const queryParams = selectedType === 'all' ? undefined : { type: apiType };
  const { data, isLoading, refetch, isRefetching } = useTransactions(queryParams);

  const items = data?.items || [];

  const totalIncome = items
    .filter((i) => i.type === 'income' || (i as any).type === 'credit')
    .reduce((sum, i) => sum + Number(i.amount || 0), 0);

  const totalExpense = items
    .filter((i) => i.type === 'expense' || (i as any).type === 'debit')
    .reduce((sum, i) => sum + Number(i.amount || 0), 0);

  const netTotal = totalIncome - totalExpense;

  const filterTabs = [
    { label: 'All', value: 'all' },
    { label: 'Income', value: 'income' },
    { label: 'Expense', value: 'expense' },
    { label: 'Transfer', value: 'transfer' },
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerTopRow}>
          <View>
            <Text style={styles.headerSubtitle}>[ TRANSACTION LEDGER ]</Text>
            <Text style={styles.title}>Transactions</Text>
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => router.push('/modal/add-transaction')}
            activeOpacity={0.8}
            accessibilityLabel="Add new transaction"
            accessibilityRole="button"
          >
            <Plus size={14} color="#090D16" strokeWidth={2.5} />
            <Text style={styles.addButtonText}>ADD RECORD</Text>
          </TouchableOpacity>
        </View>

        {/* Filter tabs */}
        <View style={styles.filterRow}>
          {filterTabs.map((tab) => (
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
      </View>

      {isLoading && !data ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id ?? `tx-${item.created_at}`}
          renderItem={({ item }) => <TransactionItem transaction={item} />}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            items.length > 0 ? (
              <Card style={styles.summaryCard}>
                <View style={styles.summaryTopRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Receipt size={14} color={colors.primary} />
                    <Text style={styles.summaryTitle}>LEDGER SUMMARY</Text>
                  </View>
                  <Text style={[styles.summaryPercent, { color: netTotal >= 0 ? colors.income : colors.expense }]}>
                    NET: {netTotal >= 0 ? '+' : ''}{formatCurrency(netTotal)}
                  </Text>
                </View>

                <View style={styles.summaryMetricsRow}>
                  <Text style={styles.summaryMetricText}>
                    In: <Text style={{ color: colors.income, fontWeight: '700' }}>+{formatCurrency(totalIncome)}</Text>
                  </Text>
                  <Text style={styles.summaryMetricText}>
                    Out: <Text style={{ color: colors.expense, fontWeight: '700' }}>-{formatCurrency(totalExpense)}</Text>
                  </Text>
                  <Text style={styles.summaryMetricText}>
                    Count: <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>{items.length}</Text>
                  </Text>
                </View>
              </Card>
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
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyTitle}>No transactions found</Text>
              <Text style={styles.emptySubtitle}>
                {selectedType === 'all'
                  ? 'Start by recording your first transaction.'
                  : `No ${selectedType} transactions logged yet.`}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: colors.background,
    borderBottomWidth: 2,
    borderBottomColor: colors.border,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  headerSubtitle: {
    ...typography.monoPrimary.label,
    fontSize: 9,
    color: colors.primary,
    marginBottom: 1,
  },
  title: {
    ...typography.heading.md,
    color: colors.textPrimary,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: colors.primary,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  addButtonText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: '#090D16',
  },
  filterRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  filterPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  filterPillActive: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(16,185,129,0.12)',
  },
  filterPillText: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
  },
  filterPillTextActive: {
    color: colors.primary,
  },
  listContent: { padding: 16, paddingBottom: 110 },
  summaryCard: {
    padding: 12,
    marginBottom: 12,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  summaryTitle: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textPrimary,
  },
  summaryPercent: {
    ...typography.monoPrimary.label,
    fontSize: 10,
  },
  summaryMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryMetricText: {
    ...typography.monoPrimary.label,
    fontSize: 9,
    color: colors.textMuted,
  },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: { paddingVertical: 60, alignItems: 'center' },
  emptyTitle: { ...typography.heading.md, fontSize: 16, color: colors.textPrimary },
  emptySubtitle: { ...typography.body.sm, color: colors.textMuted, marginTop: 4 },
});
