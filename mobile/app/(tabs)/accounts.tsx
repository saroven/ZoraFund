import { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Plus, ArrowLeftRight, Wallet } from 'lucide-react-native';
import { useAccounts, useTrashedAccounts } from '../../src/api/hooks/useAccounts';
import type { Account } from '../../src/api/client';
import { Card } from '../../src/components/ui/Card';
import { AccountRow } from '../../src/components/ui/AccountRow';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { ErrorState, EmptyState } from '../../src/components/ui/QueryState';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { typography } from '../../src/theme/typography';
import { TAB_SCROLL_PADDING_BOTTOM } from '../../src/theme/layout';
import { useCurrency } from '../../src/hooks/useCurrency';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { runSync } from '../../src/sync/engine';

type AccountFilter = 'all' | 'bank' | 'wallet' | 'cash' | 'credit_card' | 'trashed';

export default function AccountsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { currency } = useCurrency();
  const [selectedFilter, setSelectedFilter] = useState<AccountFilter>('all');

  const { data, isLoading, isError, error, refetch, isRefetching } = useAccounts();
  const [isSyncRefreshing, setIsSyncRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setIsSyncRefreshing(true);
    try {
      await runSync();
      await refetch();
    } finally {
      setIsSyncRefreshing(false);
    }
  }, [refetch]);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );
  const isTrashedView = selectedFilter === 'trashed';
  const {
    data: trashedAccounts = [],
    isLoading: isTrashedLoading,
    refetch: refetchTrashed,
  } = useTrashedAccounts(isTrashedView);

  const accounts = useMemo(() => (Array.isArray(data?.accounts) ? data.accounts : []), [data?.accounts]);

  const filteredAccounts = useMemo(() => {
    if (isTrashedView) return trashedAccounts;
    if (selectedFilter === 'all') return accounts;
    return accounts.filter((a) => a.type === selectedFilter);
  }, [isTrashedView, selectedFilter, accounts, trashedAccounts]);

  const totalBalance = useMemo(
    () => accounts.reduce((sum, a) => sum + Number(a.balance || 0), 0),
    [accounts]
  );

  const bankTotal = useMemo(
    () => accounts.filter((a) => a.type === 'bank').reduce((sum, a) => sum + Number(a.balance || 0), 0),
    [accounts]
  );
  const walletTotal = useMemo(
    () => accounts.filter((a) => a.type === 'wallet').reduce((sum, a) => sum + Number(a.balance || 0), 0),
    [accounts]
  );
  const cashTotal = useMemo(
    () => accounts.filter((a) => a.type === 'cash').reduce((sum, a) => sum + Number(a.balance || 0), 0),
    [accounts]
  );

  // Stable identities so the memoized AccountRow can bail out when the screen
  // re-renders (filter taps, refetches) with unchanged account data.
  const openAccount = useCallback(
    (account: Account) => {
      if (!account.id) return;
      router.push({ pathname: '/modal/account-detail', params: { id: account.id } });
    },
    [router]
  );

  const renderAccount = useCallback(
    ({ item }: { item: Account }) => (
      <Card
        style={[
          styles.cardWrapper,
          {
            borderColor: colors.border,
            elevation: 1,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.05,
            shadowRadius: 2,
          },
        ]}
      >
        <AccountRow account={item} isLast={true} onPress={openAccount} currency={currency} />
      </Card>
    ),
    [openAccount, currency, colors.border]
  );

  const filterTabs = [
    { label: t('accounts.filterAll'), value: 'all' as AccountFilter },
    { label: t('accounts.filterBank'), value: 'bank' as AccountFilter },
    { label: t('accounts.filterWallet'), value: 'wallet' as AccountFilter },
    { label: t('accounts.filterCash'), value: 'cash' as AccountFilter },
    { label: t('accounts.filterCards'), value: 'credit_card' as AccountFilter },
    { label: t('accounts.filterTrash'), value: 'trashed' as AccountFilter },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <View style={styles.headerTopRow}>
          <View>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{t('accounts.title')}</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {t('accounts.subtitle')}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[
                styles.actionBtnSecondary,
                { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
              ]}
              onPress={() => router.push('/modal/account-transfer')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={t('accounts.transfer')}
            >
              <ArrowLeftRight size={13} color={colors.textPrimary} />
              <Text style={[styles.actionBtnSecondaryText, { color: colors.textPrimary }]}>
                {t('accounts.transfer')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtnPrimary, { backgroundColor: colors.brandPrimary }]}
              onPress={() => router.push('/modal/account-form')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={t('accounts.add')}
            >
              <Plus size={14} color={colors.brandPrimaryText} strokeWidth={2.5} />
              <Text style={[styles.actionBtnPrimaryText, { color: colors.brandPrimaryText }]}>
                {t('accounts.add')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Filter Pills — same pattern as Transactions page */}
        <View style={styles.filterRow}>
          {filterTabs.map((tab) => {
            const isActive = selectedFilter === tab.value;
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
                onPress={() => setSelectedFilter(tab.value as AccountFilter)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    { color: isActive ? colors.textPrimary : colors.textMuted },
                    isActive && { fontWeight: '600' },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={[styles.headerRule, { backgroundColor: colors.borderSubtle }]} />

      {isLoading && !data ? (
        <View style={styles.listContent}>
          <Skeleton.Card height={120} style={{ marginBottom: 14 }} />
          <Skeleton.Row />
          <Skeleton.Row />
          <Skeleton.Row />
          <Skeleton.Row />
        </View>
      ) : isError && !data ? (
        <ErrorState
          message={getErrorMessage(error, 'Could not load your accounts.')}
          onRetry={() => refetch()}
        />
      ) : (
        <FlatList
          data={filteredAccounts}
          keyExtractor={(item: Account, idx: number) => item.id ?? `account-${idx}`}
          contentContainerStyle={styles.listContent}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={5}
          refreshControl={
            <RefreshControl
              refreshing={isSyncRefreshing || (isTrashedView ? isTrashedLoading : isRefetching)}
              onRefresh={isTrashedView ? refetchTrashed : handleRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListHeaderComponent={
            !isTrashedView ? (
              <>
                <Card
                  style={[
                    styles.summaryCard,
                    {
                      borderColor: colors.border,
                      elevation: 1,
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 1 },
                      shadowOpacity: 0.06,
                      shadowRadius: 2,
                    },
                  ]}
                >
                  <View style={styles.summaryTopRow}>
                    <View style={styles.summaryTitleGroup}>
                      <Wallet size={15} color={colors.textSecondary} />
                      <Text
                        style={[styles.summaryTitle, { color: colors.textSecondary }]}
                        numberOfLines={1}
                      >
                        {t('accounts.totalBalance')}
                      </Text>
                    </View>
                    <MoneyText
                      value={totalBalance}
                      currency={currency}
                      variant="lg"
                      tone={totalBalance < 0 ? 'expense' : 'neutral'}
                      adjustsFontSizeToFit={true}
                      style={{ flexShrink: 0 }}
                    />
                  </View>

                  {accounts.length > 0 ? (
                    <View style={styles.distributionBox}>
                      <View style={styles.distributionTrack}>
                        {bankTotal > 0 && (
                          <View
                            style={{
                              flex: Math.max(1, bankTotal),
                              backgroundColor: colors.primary,
                              height: '100%',
                            }}
                          />
                        )}
                        {walletTotal > 0 && (
                          <View
                            style={{
                              flex: Math.max(1, walletTotal),
                              backgroundColor: colors.secondary,
                              height: '100%',
                            }}
                          />
                        )}
                        {cashTotal > 0 && (
                          <View
                            style={{
                              flex: Math.max(1, cashTotal),
                              backgroundColor: colors.textPrimary,
                              height: '100%',
                            }}
                          />
                        )}
                      </View>

                      <View style={styles.distributionLegend}>
                        <Text style={[styles.legendItem, { color: colors.textMuted }]}>
                          <Text style={{ color: colors.primary }}>■</Text> {t('accounts.filterBank')}
                        </Text>
                        <Text style={[styles.legendItem, { color: colors.textMuted }]}>
                          <Text style={{ color: colors.secondary }}>■</Text> {t('accounts.filterWallet')}
                        </Text>
                        <Text style={[styles.legendItem, { color: colors.textMuted }]}>
                          <Text style={{ color: colors.textPrimary }}>■</Text> {t('accounts.filterCash')}
                        </Text>
                      </View>
                    </View>
                  ) : null}
                </Card>
              </>
            ) : null
          }
          renderItem={renderAccount}
          ListEmptyComponent={
            <EmptyState
              title={isTrashedView ? 'No trashed accounts' : 'No accounts found'}
              message={
                isTrashedView
                  ? 'No deleted accounts in the trash bin.'
                  : 'Tap Add above to link or create your first account.'
              }
              actionText={!isTrashedView ? 'Add Account' : undefined}
              onAction={!isTrashedView ? () => router.push('/modal/account-form') : undefined}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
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
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 6,
    minHeight: 38,
  },
  actionBtnPrimaryText: {
    fontFamily: typography.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  actionBtnSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 6,
    minHeight: 38,
  },
  actionBtnSecondaryText: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '500',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
    flexWrap: 'wrap',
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
  headerRule: {
    height: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: TAB_SCROLL_PADDING_BOTTOM,
  },
  summaryCard: {
    marginBottom: 14,
    padding: 14,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  summaryTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginRight: 12,
    flexShrink: 1,
  },
  summaryTitle: {
    ...typography.body.md,
    fontSize: 13,
    fontWeight: '500',
  },
  distributionBox: {
    marginTop: 12,
  },
  distributionTrack: {
    flexDirection: 'row',
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  distributionLegend: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: 16,
    marginTop: 8,
  },
  legendItem: {
    ...typography.body.sm,
    fontSize: 11,
  },
  cardWrapper: {
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 2,
  },
});
