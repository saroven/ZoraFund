import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
  Platform,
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
            <Plus size={15} color={colors.textInverse} />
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
      {/* Hard bottom rule */}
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
                      NET {netTotal >= 0 ? '+' : ''}{formatCurrency(netTotal)}
                    </Text>
                  </View>
                </View>

                <View style={styles.summaryMetricsGrid}>
                  <View style={styles.metricCol}>
                    <Text style={styles.metricLabel}>TOTAL INFLOW</Text>
                    <Text style={[styles.metricValue, { color: colors.income }]}>+{formatCurrency(totalIncome)}</Text>
                  </View>
                  <View style={styles.metricDivider} />
                  <View style={styles.metricCol}>
                    <Text style={styles.metricLabel}>TOTAL OUTFLOW</Text>
                    <Text style={[styles.metricValue, { color: colors.expense }]}>-{formatCurrency(totalExpense)}</Text>
                  </View>
                  <View style={styles.metricDivider} />
                  <View style={styles.metricCol}>
                    <Text style={styles.metricLabel}>RECORDS</Text>
                    <Text style={styles.metricValue}>{items.length}</Text>
                  </View>
                </View>
              </Card>
            ) : null
          }
          renderItem={({ item, index }) => (
            <View style={index === 0 ? styles.ledgerContainer : styles.ledgerItemWrapper}>
              <TransactionItem transaction={item} isLast={index === items.length - 1} />
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyTitle}>No transactions found</Text>
              <Text style={styles.emptySubtitle}>
                {selectedType === 'all'
                  ? 'Get started by tapping ADD RECORD above.'
                  : `No ${selectedType} transactions logged yet.`}
              </Text>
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
  filterRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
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
    color: '#FFFFFF',
    fontWeight: '700',
  },
  listContent: { padding: 16, paddingBottom: 110 },
  summaryCard: {
    padding: 12,
    marginBottom: 12,
  },
  ledgerContainer: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
  ledgerItemWrapper: {
    backgroundColor: colors.surface,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: colors.borderStrong,
    paddingHorizontal: 12,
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
  emptyContainer: { paddingVertical: 60, alignItems: 'center' },
  emptyTitle: { ...typography.heading.md, fontSize: 16, color: colors.textPrimary },
  emptySubtitle: { ...typography.body.sm, color: colors.textMuted, marginTop: 4 },
});
