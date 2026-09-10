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
import { useTransactions } from '../../src/api/hooks/useTransactions';
import { TransactionItem } from '../../src/components/transactions/TransactionItem';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';

export default function TransactionsScreen() {
  const [selectedType, setSelectedType] = useState<string>('all');
  const insets = useSafeAreaInsets();

  const apiType = selectedType === 'income' ? 'credit' : selectedType === 'expense' ? 'debit' : selectedType;
  const queryParams = selectedType === 'all' ? undefined : { type: apiType };
  const { data, isLoading, refetch, isRefetching } = useTransactions(queryParams);

  const filterTabs = [
    { label: 'All', value: 'all' },
    { label: 'Income', value: 'income' },
    { label: 'Expense', value: 'expense' },
    { label: 'Transfer', value: 'transfer' },
  ];

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <Text style={styles.commandLabel}>TRANSACTION LEDGER</Text>
        <Text style={styles.title}>Transactions</Text>

        {/* Filter tabs — sharp mono pills matching web's StatusPill */}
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
          data={data?.items || []}
          keyExtractor={(item) => item.id ?? `tx-${item.created_at}`}
          renderItem={({ item }) => <TransactionItem transaction={item} />}
          contentContainerStyle={styles.listContent}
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
    paddingBottom: 12,
    backgroundColor: colors.background,
  },
  headerRule: {
    height: 2,
    backgroundColor: colors.borderStrong,
  },
  commandLabel: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    marginBottom: 2,
  },
  title: {
    ...typography.display.lg,
    fontSize: 22,
    color: colors.textPrimary,
    marginBottom: 12,
  },
  filterRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  // Sharp mono filter badge — matches web's StatusPill component
  filterPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 1,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: 'transparent',
  },
  filterPillActive: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(16,185,129,0.12)',
  },
  filterPillText: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  filterPillTextActive: {
    color: colors.primary,
  },
  listContent: { paddingHorizontal: 16, paddingBottom: 110 },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: { paddingVertical: 60, alignItems: 'center' },
  emptyTitle: { ...typography.display.md, fontSize: 14, color: colors.textPrimary },
  emptySubtitle: { ...typography.body.sm, color: colors.textMuted, marginTop: 4 },
});
