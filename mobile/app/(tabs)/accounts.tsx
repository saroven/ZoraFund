import React from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Landmark, CreditCard, PiggyBank, Briefcase } from 'lucide-react-native';
import { useAccounts } from '../../src/api/hooks/useAccounts';
import { Card } from '../../src/components/ui/Card';
import { colors } from '../../src/theme/colors';
import { formatCurrency } from '../../src/utils/currency';

export default function AccountsScreen() {
  const { data, isLoading, refetch, isRefetching } = useAccounts();

  const getAccountIcon = (type?: string) => {
    switch (type) {
      case 'savings':
        return <PiggyBank size={20} color={colors.primary} />;
      case 'credit_card':
        return <CreditCard size={20} color={colors.danger} />;
      case 'investment':
        return <Briefcase size={20} color={colors.secondary} />;
      default:
        return <Landmark size={20} color={colors.textPrimary} />;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Accounts</Text>
        <Text style={styles.subtitle}>
          Total {data?.meta?.total_accounts || 0} financial accounts linked
        </Text>
      </View>

      {isLoading && !data ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={data?.accounts || []}
          keyExtractor={(item) => item.id || Math.random().toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          renderItem={({ item }) => (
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
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No accounts added yet.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 54,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  listContent: {
    padding: 20,
    paddingBottom: 100,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  accountCard: {
    marginBottom: 8,
    padding: 16,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  details: {
    flex: 1,
  },
  accountName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  institutionName: {
    fontSize: 12,
    color: colors.textMuted,
  },
  balanceContainer: {
    alignItems: 'flex-end',
  },
  balance: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 2,
  },
  currencyTag: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
  },
  emptyContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 15,
    color: colors.textMuted,
  },
});
