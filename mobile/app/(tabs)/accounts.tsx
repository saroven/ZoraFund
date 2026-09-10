import React from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Landmark, CreditCard, PiggyBank, Briefcase, Plus } from 'lucide-react-native';
import { useAccounts } from '../../src/api/hooks/useAccounts';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { formatCurrency } from '../../src/utils/currency';

export default function AccountsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [selectedFilter, setSelectedFilter] = React.useState<string>('all');
  const { data, isLoading, refetch, isRefetching } = useAccounts();

  const accounts = Array.isArray(data?.accounts) ? data.accounts : [];

  // Filter accounts by type if filter active
  const filteredAccounts = selectedFilter === 'all'
    ? accounts
    : accounts.filter((a) => a.type === selectedFilter);

  // Total balance sum
  const totalBalance = accounts.reduce((sum, a) => sum + Number(a.balance || 0), 0);

  const filterTabs = [
    { label: 'ALL', value: 'all' },
    { label: 'BANK', value: 'bank' },
    { label: 'WALLET', value: 'wallet' },
    { label: 'CASH', value: 'cash' },
    { label: 'CREDIT CARD', value: 'credit_card' },
  ];

  const getAccountIcon = (type?: string) => {
    switch (type) {
      case 'bank':
        return <Landmark size={20} color={colors.primary} />;
      case 'wallet':
        return <PiggyBank size={20} color={colors.secondary} />;
      case 'credit_card':
        return <CreditCard size={20} color={colors.danger} />;
      case 'cash':
        return <Briefcase size={20} color={colors.textPrimary} />;
      default:
        return <Landmark size={20} color={colors.textPrimary} />;
    }
  };

  return (
    <View style={styles.container}>
      {/* Header — mono ACCOUNTS PORTFOLIO label + sharp Add button */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <View style={styles.headerLeft}>
          <Text style={styles.commandLabel}>ACCOUNTS PORTFOLIO</Text>
          <Text style={styles.title}>Accounts</Text>
          <Text style={styles.subtitle}>
            {accounts.length} linked accounts
          </Text>
        </View>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push('/modal/account-form')}
          activeOpacity={0.8}
          accessibilityLabel="Add new account"
          accessibilityRole="button"
        >
          <Plus size={15} color={colors.textInverse} />
          <Text style={styles.addButtonText}>ADD</Text>
        </TouchableOpacity>
      </View>
      {/* Hard bottom rule */}
      <View style={styles.headerRule} />

      {isLoading && !data ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredAccounts}
          keyExtractor={(item) => item.id ?? `account-${item.name}`}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View style={styles.summaryContainer}>
              {/* Total Accounts Balance Card */}
              <View style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>TOTAL ACCOUNTS BALANCE</Text>
                <Text style={styles.summaryAmount}>{formatCurrency(totalBalance, 'BDT')}</Text>
              </View>

              {/* Type Filter Pills */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
                {filterTabs.map((t) => (
                  <TouchableOpacity
                    key={t.value}
                    style={[styles.filterPill, selectedFilter === t.value && styles.filterPillActive]}
                    onPress={() => setSelectedFilter(t.value)}
                  >
                    <Text style={[styles.filterPillText, selectedFilter === t.value && styles.filterPillTextActive]}>
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          }
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() =>
                router.push({
                  pathname: '/modal/account-form',
                  params: { id: item.id },
                })
              }
            >
              <Card style={styles.accountCard}>
                <View style={styles.accountRow}>
                  <View
                    style={[
                      styles.iconBox,
                      { backgroundColor: item.color ? `${item.color}25` : `${colors.primary}20` },
                    ]}
                  >
                    {getAccountIcon(item.type)}
                  </View>

                  <View style={styles.details}>
                    <Text style={styles.accountName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.institutionName} numberOfLines={1}>
                      {item.institution_name || item.type?.toUpperCase()}
                    </Text>
                  </View>

                  <View style={styles.balanceContainer}>
                    <Text
                      style={[
                        styles.balance,
                        { color: (item.balance || 0) < 0 ? colors.danger : colors.textPrimary },
                      ]}
                    >
                      {formatCurrency(item.balance || 0, item.currency || 'BDT')}
                    </Text>
                    <Text style={styles.currencyTag}>{item.currency || 'BDT'}</Text>
                  </View>
                </View>
              </Card>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No accounts added yet.</Text>
              <Text style={styles.emptySubtext}>
                Add your bank, cash, or mobile wallet accounts to start tracking your finances.
              </Text>
              <Button
                title="Add First Account"
                onPress={() => router.push('/modal/account-form')}
                style={styles.emptyButton}
              />
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  // ── Header ──────────────────────────────────────────────────────
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerLeft: { flex: 1 },
  commandLabel: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    marginBottom: 2,
  },
  headerRule: {
    height: 2,
    backgroundColor: colors.borderStrong,
  },
  title: {
    ...typography.display.lg,
    fontSize: 22,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.body.sm,
    color: colors.textMuted,
    marginTop: 2,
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

  listContent: { padding: 16, paddingBottom: 110 },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  summaryContainer: { marginBottom: 14 },
  summaryCard: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 14,
    borderRadius: 2,
    marginBottom: 12,
  },
  summaryLabel: { ...typography.monoPrimary.label, fontSize: 10, color: colors.textMuted },
  summaryAmount: { ...typography.monoPrimary.hero, fontSize: 24, color: colors.textPrimary, marginTop: 2 },

  filterRow: { flexDirection: 'row', marginBottom: 4 },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 8,
  },
  filterPillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterPillText: { ...typography.monoPrimary.label, fontSize: 10, color: colors.textMuted },
  filterPillTextActive: { color: '#FFFFFF', fontWeight: '700' },

  accountCard: { marginBottom: 6, padding: 14 },
  accountRow: { flexDirection: 'row', alignItems: 'center' },
  iconBox: {
    width: 38, height: 38, borderRadius: 2, borderWidth: 1.5,
    borderColor: colors.borderStrong, justifyContent: 'center',
    alignItems: 'center', marginRight: 12,
  },
  details: { flex: 1 },
  accountName: { fontSize: 14, fontWeight: '700', color: colors.textPrimary, marginBottom: 1 },
  institutionName: { ...typography.monoPrimary.tiny, color: colors.textMuted, fontSize: 10 },
  balanceContainer: { alignItems: 'flex-end' },
  balance: { ...typography.monoPrimary.md, marginBottom: 1 },
  currencyTag: { ...typography.monoPrimary.tiny, color: colors.textMuted, fontSize: 9 },

  emptyContainer: { paddingVertical: 60, alignItems: 'center', paddingHorizontal: 20 },
  emptyText: { ...typography.display.md, fontSize: 15, color: colors.textPrimary, marginBottom: 6 },
  emptySubtext: {
    ...typography.body.sm, color: colors.textMuted,
    textAlign: 'center', marginBottom: 20, lineHeight: 18,
  },
  emptyButton: { minWidth: 200 },
});

