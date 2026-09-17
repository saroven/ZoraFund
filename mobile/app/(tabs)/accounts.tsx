import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Landmark, CreditCard, PiggyBank, Briefcase, Plus, Edit2, Trash2, Wallet, ArrowLeftRight, RotateCcw } from 'lucide-react-native';
import { useAccounts, useDeleteAccount, useTrashedAccounts, useRestoreAccount } from '../../src/api/hooks/useAccounts';
import type { Account } from '../../src/api/client';
import { Card } from '../../src/components/ui/Card';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { Button } from '../../src/components/ui/Button';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { TAB_SCROLL_PADDING_BOTTOM } from '../../src/theme/layout';
import { useCurrency } from '../../src/hooks/useCurrency';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';

export default function AccountsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { format, formatWith, resolveCurrency } = useCurrency();
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const { data, isLoading, refetch, isRefetching } = useAccounts();
  const deleteMutation = useDeleteAccount();
  const restoreMutation = useRestoreAccount();
  const isTrashedView = selectedFilter === 'trashed';
  const { data: trashedAccounts = [], isLoading: isTrashedLoading, refetch: refetchTrashed } = useTrashedAccounts(isTrashedView);

  const accounts = Array.isArray(data?.accounts) ? data.accounts : [];

  // Filter accounts by type if filter active
  const filteredAccounts = isTrashedView
    ? []
    : selectedFilter === 'all'
    ? accounts
    : accounts.filter((a) => a.type === selectedFilter);

  // Total balance sum
  const totalBalance = accounts.reduce((sum, a) => sum + Number(a.balance || 0), 0);

  // Category totals for asset distribution
  const bankTotal = accounts.filter((a) => a.type === 'bank').reduce((sum, a) => sum + Number(a.balance || 0), 0);
  const walletTotal = accounts.filter((a) => a.type === 'wallet').reduce((sum, a) => sum + Number(a.balance || 0), 0);
  const cashTotal = accounts.filter((a) => a.type === 'cash').reduce((sum, a) => sum + Number(a.balance || 0), 0);

  const filterTabs = [
    { label: 'ALL', value: 'all' },
    { label: 'BANK', value: 'bank' },
    { label: 'WALLET', value: 'wallet' },
    { label: 'CASH', value: 'cash' },
    { label: 'CREDIT CARD', value: 'credit_card' },
    { label: 'TRASHED', value: 'trashed' },
  ];

  const getAccountIcon = (type?: string) => {
    switch (type) {
      case 'bank':
        return <Landmark size={14} color={colors.primary} />;
      case 'wallet':
        return <PiggyBank size={14} color={colors.secondary} />;
      case 'credit_card':
        return <CreditCard size={14} color={colors.danger} />;
      case 'cash':
        return <Briefcase size={14} color={colors.textPrimary} />;
      default:
        return <Landmark size={14} color={colors.textPrimary} />;
    }
  };

  const handleDelete = (id?: string, name?: string) => {
    if (!id) return;
    useToastStore.getState().showConfirm({
      title: 'Delete Account',
      message: `Are you sure you want to delete "${name || 'this account'}"? Historical transactions will remain preserved.`,
      confirmText: 'DELETE',
      isDestructive: true,
      onConfirm: () =>
        deleteMutation.mutate(id, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Account Deleted',
              message: `"${name || 'Account'}" was moved to trash.`,
            });
          },
          onError: (err: unknown) => {
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Delete Failed',
              message: getErrorMessage(err, 'Failed to delete account.'),
            });
          },
        }),
    });
  };

  const handleRestore = (id?: string, name?: string) => {
    if (!id) return;
    useToastStore.getState().showConfirm({
      title: 'Restore Account',
      message: `Restore "${name || 'this account'}" to your portfolio?`,
      confirmText: 'RESTORE',
      isDestructive: false,
      onConfirm: () =>
        restoreMutation.mutate(id, {
          onSuccess: () => {
            refetchTrashed();
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Restored',
              message: `"${name || 'Account'}" is back in your portfolio.`,
            });
          },
          onError: (e: unknown) =>
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Restore Failed',
              message: getErrorMessage(e, 'Failed to restore account.'),
            }),
        }),
    });
  };

  return (
    <View style={styles.container}>
      {/* Header — Identical layout to Transactions page */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerTopRow}>
          <View>
            <HeaderTag label="ACCOUNTS PORTFOLIO" />
            <Text style={styles.title}>Accounts</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <TouchableOpacity
              style={styles.transferButton}
              onPress={() => router.push('/modal/account-transfer')}
              activeOpacity={0.8}
            >
              <ArrowLeftRight size={13} color={colors.primary} />
              <Text style={styles.transferButtonText}>TRANSFER</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.addButton}
              onPress={() => router.push('/modal/account-form')}
              activeOpacity={0.8}
              accessibilityLabel="Add new account"
              accessibilityRole="button"
            >
              <Plus size={14} color={colors.textInverse} />
              <Text style={styles.addButtonText}>ADD</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Filter tabs */}
        <View style={styles.filterRow}>
          {filterTabs.map((tab) => (
            <TouchableOpacity
              key={tab.value}
              style={[
                styles.filterPill,
                selectedFilter === tab.value ? styles.filterPillActive : null,
              ]}
              onPress={() => setSelectedFilter(tab.value)}
            >
              <Text
                style={[
                  styles.filterPillText,
                  selectedFilter === tab.value ? styles.filterPillTextActive : null,
                ]}
              >
                {tab.label}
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
          data={isTrashedView ? trashedAccounts : filteredAccounts}
          keyExtractor={(item: Account, idx: number) => item.id ?? `account-${idx}`}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isTrashedView ? isTrashedLoading : isRefetching}
              onRefresh={isTrashedView ? refetchTrashed : refetch}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListHeaderComponent={
            <Card style={styles.summaryCard}>
              <View style={styles.summaryTopRow}>
                <View style={styles.summaryTitleGroup}>
                  <Wallet size={14} color={colors.primary} />
                  <Text style={styles.summaryTitle}>PORTFOLIO SUMMARY</Text>
                </View>
                <View style={[styles.summaryBadge, { borderColor: `${colors.primary}60`, backgroundColor: `${colors.primary}15` }]}>
                  <Text style={[styles.summaryBadgeText, { color: colors.primary }]}>
                    NET {format(totalBalance)}
                  </Text>
                </View>
              </View>

              <View style={styles.summaryMetricsGrid}>
                <View style={styles.metricCol}>
                  <Text style={styles.metricLabel}>TOTAL BALANCE</Text>
                  <Text style={[styles.metricValue, { color: totalBalance >= 0 ? colors.income : colors.expense }]}>{format(totalBalance)}</Text>
                </View>
                <View style={styles.metricDivider} />
                <View style={styles.metricCol}>
                  <Text style={styles.metricLabel}>FILTERED</Text>
                  <Text style={[styles.metricValue, { color: colors.primary }]}>{filteredAccounts.length}</Text>
                </View>
                <View style={styles.metricDivider} />
                <View style={styles.metricCol}>
                  <Text style={styles.metricLabel}>TOTAL ACCOUNTS</Text>
                  <Text style={styles.metricValue}>{accounts.length}</Text>
                </View>
              </View>

              {accounts.length > 0 && (
                <View style={styles.distributionBox}>
                  <Text style={styles.distributionLabel}>ASSET ALLOCATION DISTRIBUTIONS</Text>
                  <View style={styles.distributionTrack}>
                    {bankTotal > 0 && <View style={{ flex: Math.max(1, bankTotal), backgroundColor: colors.primary, height: '100%' }} />}
                    {walletTotal > 0 && <View style={{ flex: Math.max(1, walletTotal), backgroundColor: colors.secondary, height: '100%' }} />}
                    {cashTotal > 0 && <View style={{ flex: Math.max(1, cashTotal), backgroundColor: colors.textPrimary, height: '100%' }} />}
                  </View>

                  <View style={styles.distributionLegend}>
                    <Text style={styles.legendItem}>
                      <Text style={{ color: colors.primary }}>■</Text> BANK ({format(bankTotal)})
                    </Text>
                    <Text style={styles.legendItem}>
                      <Text style={{ color: colors.secondary }}>■</Text> WALLET ({format(walletTotal)})
                    </Text>
                    <Text style={styles.legendItem}>
                      <Text style={{ color: colors.textPrimary }}>■</Text> CASH ({format(cashTotal)})
                    </Text>
                  </View>
                </View>
              )}
            </Card>
          }
          renderItem={({ item, index }: { item: Account; index: number }) => {
            const list = (isTrashedView ? trashedAccounts : filteredAccounts) as Account[];
            const first = index === 0;
            const last = index === list.length - 1;
            return (
              <View
                style={[
                  styles.ledgerRow,
                  first && styles.ledgerRowFirst,
                  last && styles.ledgerRowLast,
                ]}
              >
                {isTrashedView ? (
                  <View style={[styles.row, last && { borderBottomWidth: 0 }]}>
                    <View
                      style={[
                        styles.iconMark,
                        { backgroundColor: `${colors.primary}20` },
                      ]}
                    >
                      {getAccountIcon(item.type)}
                    </View>

                    <View style={styles.details}>
                      <View style={styles.titleRow}>
                        <Text style={styles.accountName} numberOfLines={1}>
                          {item.name}
                        </Text>
                      </View>
                      <Text style={styles.institutionName} numberOfLines={1}>
                        {item.provider || item.type?.toUpperCase()}
                      </Text>
                    </View>

                    <View style={styles.rightGroup}>
                      <TouchableOpacity
                        style={styles.restoreButton}
                        onPress={() => handleRestore(item.id, item.name)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        accessibilityRole="button"
                        accessibilityLabel={`Restore ${item.name ?? 'account'}`}
                      >
                        <RotateCcw size={12} color={colors.primary} />
                        <Text style={styles.restoreButtonText}>RESTORE</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <View style={[styles.row, last && { borderBottomWidth: 0 }]}>
                    <TouchableOpacity
                      style={styles.mainPressable}
                      activeOpacity={0.75}
                      onPress={() =>
                        router.push({
                          pathname: '/modal/account-detail',
                          params: { id: item.id },
                        })
                      }
                      accessibilityRole="button"
                      accessibilityLabel={`Account ${item.name ?? ''}`}
                      accessibilityHint="Opens account details"
                    >
                      <View
                        style={[
                          styles.iconMark,
                          { backgroundColor: `${colors.primary}20` },
                        ]}
                        accessible={false}
                      >
                        {getAccountIcon(item.type)}
                      </View>

                      <View style={styles.details}>
                        <View style={styles.titleRow}>
                          <Text style={styles.accountName} numberOfLines={1}>
                            {item.name}
                          </Text>
                          {item.is_active === false && (
                            <View style={styles.inactiveBadge}>
                              <Text style={styles.inactiveBadgeText}>INACTIVE</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.institutionName} numberOfLines={1}>
                          {item.provider || item.type?.toUpperCase()}
                          {item.account_number ? ` • **** ${String(item.account_number).slice(-4)}` : ''}
                        </Text>
                      </View>

                      <View style={styles.rightInfo}>
                        <Text
                          style={[
                            styles.balance,
                            { color: (item.balance || 0) < 0 ? colors.danger : colors.textPrimary },
                          ]}
                        >
                          {formatWith(item.balance || 0, item.currency)}
                        </Text>
                        <Text style={styles.currencyTag}>{resolveCurrency(item.currency)}</Text>
                      </View>
                    </TouchableOpacity>

                    <View style={styles.actions}>
                      <TouchableOpacity
                        style={styles.actionBtn}
                        onPress={() => {
                          router.push({
                            pathname: '/modal/account-form',
                            params: { id: item.id },
                          });
                        }}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        accessibilityRole="button"
                        accessibilityLabel={`Edit ${item.name ?? 'account'}`}
                      >
                        <Edit2 size={16} color={colors.textMuted} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.actionBtn, deleteMutation.isPending && { opacity: 0.5 }]}
                        onPress={() => {
                          handleDelete(item.id, item.name);
                        }}
                        disabled={deleteMutation.isPending}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        accessibilityRole="button"
                        accessibilityLabel={`Delete ${item.name ?? 'account'}`}
                        accessibilityHint="Asks for confirmation"
                      >
                        <Trash2 size={16} color={colors.danger} />
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            );
          }}
          ListEmptyComponent={
            isTrashedView ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyTitle}>Trash is empty</Text>
                <Text style={styles.emptySubtitle}>
                  Deleted accounts will appear here for restore.
                </Text>
              </View>
            ) : (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyTitle}>No accounts found</Text>
                <Text style={styles.emptySubtitle}>
                  {selectedFilter === 'all'
                    ? 'Add your bank, cash, or mobile wallet accounts to start tracking your finances.'
                    : `No ${selectedFilter.replace('_', ' ')} accounts added yet.`}
                </Text>
                <Button
                  title="ADD FIRST ACCOUNT"
                  onPress={() => router.push('/modal/account-form')}
                  style={styles.emptyButton}
                />
              </View>
            )
          }
          removeClippedSubviews={Platform.OS !== 'web'}
          initialNumToRender={12}
          maxToRenderPerBatch={15}
          windowSize={7}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  // ── Header — Identical to Transactions screen ────────────────────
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

  listContent: { padding: 16, paddingBottom: TAB_SCROLL_PADDING_BOTTOM },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // ── Summary Card — Identical to Transactions page ────────────────
  summaryCard: {
    padding: 12,
    marginBottom: 12,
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

  ledgerRow: {
    backgroundColor: colors.surface,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: colors.borderStrong,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
  ledgerRowFirst: {
    borderTopWidth: 1.5,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  ledgerRowLast: {
    borderBottomWidth: 1.5,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderStrong,
    gap: 8,
  },
  mainPressable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  iconMark: {
    width: 32,
    height: 32,
    borderRadius: 2,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  details: {
    flex: 1,
    gap: 3,
    paddingRight: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  accountName: {
    ...typography.heading.card,
    color: colors.textPrimary,
  },
  institutionName: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 9,
  },
  inactiveBadge: {
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 2,
    backgroundColor: `${colors.borderStrong}60`,
  },
  inactiveBadgeText: {
    ...typography.monoPrimary.tiny,
    fontSize: 8,
    color: colors.textMuted,
  },

  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rightInfo: {
    alignItems: 'flex-end',
    gap: 2,
  },
  balance: {
    ...typography.monoPrimary.sm,
  },
  currencyTag: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 8,
  },

  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtn: {
    width: 28,
    height: 28,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyContainer: { paddingVertical: 60, alignItems: 'center' },
  emptyTitle: { ...typography.heading.md, fontSize: 16, color: colors.textPrimary },
  emptySubtitle: { ...typography.body.sm, color: colors.textMuted, marginTop: 4, textAlign: 'center', marginBottom: 14 },
  emptyButton: { minWidth: 200 },

  transferButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  transferButtonText: {
    ...typography.monoPrimary.label,
    fontSize: 9.5,
    color: colors.primary,
    fontWeight: '800',
  },
  restoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: `${colors.primary}15`,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: `${colors.primary}60`,
  },
  restoreButtonText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
    fontWeight: '800',
  },
  distributionBox: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderStrong,
  },
  distributionLabel: {
    ...typography.monoPrimary.tiny,
    fontSize: 8.5,
    color: colors.textMuted,
    marginBottom: 6,
  },
  distributionTrack: {
    height: 8,
    backgroundColor: colors.background,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: 'hidden',
    flexDirection: 'row',
    marginBottom: 6,
  },
  distributionLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  legendItem: {
    ...typography.monoPrimary.tiny,
    fontSize: 8.5,
    color: colors.textMuted,
  },
});
