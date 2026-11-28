import { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  TextInput,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Users, Search, X } from 'lucide-react-native';
import { useContacts } from '../../api/hooks/useContacts';
import { useLendings } from '../../api/hooks/useLendings';
import { useDebts } from '../../api/hooks/useDebts';
import { Card } from '../ui/Card';
import { MoneyText } from '../ui/MoneyText';
import { ErrorState, EmptyState } from '../ui/QueryState';
import { Skeleton } from '../ui/Skeleton';
import { useTheme } from '../../theme/useTheme';
import { useTranslation } from '../../store/languageStore';
import { typography } from '../../theme/typography';
import { TAB_SCROLL_PADDING_BOTTOM } from '../../theme/layout';
import { useCurrency } from '../../hooks/useCurrency';
import { getErrorMessage } from '../../utils/errorMessage';

export function ContactsView() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { currency } = useCurrency();
  const { data: contacts = [], isLoading, isError, error, refetch, isRefetching } = useContacts();
  const { data: lendings = [], refetch: refetchLendings } = useLendings();
  const { data: debts = [], refetch: refetchDebts } = useDebts();
  const [search, setSearch] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refetch();
      refetchLendings();
      refetchDebts();
    }, [refetch, refetchLendings, refetchDebts])
  );

  const enriched = useMemo(() => {
    return contacts.map((c) => {
      const theyOweYou = lendings
        .filter((l) => l.contact_id === c.id && l.status === 'active')
        .reduce((s, l) => s + Number(l.outstanding_balance ?? 0), 0);
      const youOweThem = debts
        .filter((d) => d.contact_id === c.id && d.status === 'active')
        .reduce((s, d) => s + Number(d.current_balance ?? 0), 0);
      return {
        ...c,
        they_owe_you: theyOweYou,
        you_owe_them: youOweThem,
        net_balance: theyOweYou - youOweThem,
      };
    });
  }, [contacts, lendings, debts]);

  const totals = useMemo(() => {
    const theyOwe = enriched.reduce((s, c) => s + c.they_owe_you, 0);
    const youOwe = enriched.reduce((s, c) => s + c.you_owe_them, 0);
    return { theyOwe, youOwe, net: theyOwe - youOwe };
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return enriched;
    return enriched.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.phone && c.phone.toLowerCase().includes(q)) ||
        (c.relationship && c.relationship.toLowerCase().includes(q))
    );
  }, [enriched, search]);

  if (isLoading && contacts.length === 0) {
    return (
      <View style={styles.content}>
        <Skeleton.Card height={100} style={{ marginBottom: 12 }} />
        <Skeleton.Row />
        <Skeleton.Row />
        <Skeleton.Row />
      </View>
    );
  }

  if (isError && contacts.length === 0) {
    return (
      <ErrorState
        message={getErrorMessage(error, 'Could not load people.')}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <FlatList
      data={filtered}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={() => refetch()}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
      ListHeaderComponent={
        <>
          {contacts.length > 0 && (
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
                  <Users size={15} color={colors.primary} />
                  <Text style={[styles.summaryTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                    {t('plan.peopleSummary')}
                  </Text>
                </View>
                <MoneyText
                  value={totals.net}
                  currency={currency}
                  variant="md"
                  tone={totals.net >= 0 ? 'income' : 'expense'}
                  style={{ flexShrink: 0 }}
                />
              </View>

              <View style={styles.summaryMetricsGrid}>
                <View style={styles.metricCol}>
                  <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>{t('plan.theyOweYou')}</Text>
                  <MoneyText value={totals.theyOwe} currency={currency} variant="sm" tone="income" />
                </View>
                <View style={[styles.metricDivider, { backgroundColor: colors.borderSubtle }]} />
                <View style={styles.metricCol}>
                  <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>{t('plan.youOweThem')}</Text>
                  <MoneyText value={totals.youOwe} currency={currency} variant="sm" tone="expense" />
                </View>
                <View style={[styles.metricDivider, { backgroundColor: colors.borderSubtle }]} />
                <View style={styles.metricCol}>
                  <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>{t('plan.people')}</Text>
                  <Text style={[styles.metricValue, { color: colors.textPrimary }]}>{contacts.length}</Text>
                </View>
              </View>
            </Card>
          )}

          <View
            style={[
              styles.searchBox,
              {
                borderColor: isSearchFocused ? colors.primary : colors.borderSubtle,
                backgroundColor: colors.surface,
              },
            ]}
          >
            <Search size={15} color={colors.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
              placeholder="Search person or phone..."
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Search people or phone"
              style={[styles.searchInput, { color: colors.textPrimary }]}
            />
            {search.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearch('')}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
              >
                <X size={15} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        </>
      }
      ListEmptyComponent={
        <EmptyState
          icon={<Users size={28} color={colors.textMuted} />}
          title="No people added yet"
          message="People you lend to or borrow from appear here automatically."
        />
      }
      renderItem={({ item, index }) => {
        const net = item.net_balance;
        const isFirst = index === 0;
        const isLast = index === filtered.length - 1;
        return (
          <View
            style={[
              styles.rowCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderSubtle,
                borderTopLeftRadius: isFirst ? 10 : 0,
                borderTopRightRadius: isFirst ? 10 : 0,
                borderBottomLeftRadius: isLast ? 10 : 0,
                borderBottomRightRadius: isLast ? 10 : 0,
                borderTopWidth: isFirst ? 1 : 0,
                borderBottomWidth: 1,
                borderLeftWidth: 1,
                borderRightWidth: 1,
              },
            ]}
          >
            <TouchableOpacity
              style={styles.row}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={item.name}
              onPress={() => router.push({ pathname: '/modal/contact-detail', params: { id: item.id } })}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={[styles.sub, { color: colors.textMuted }]} numberOfLines={1}>
                  {item.relationship || 'Contact'}
                  {item.phone ? ` · ${item.phone}` : ''}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                {net > 0 ? (
                  <>
                    <MoneyText value={net} currency={currency} variant="sm" tone="income" />
                    <Text style={[styles.statusText, { color: colors.income }]}>Owes you</Text>
                  </>
                ) : net < 0 ? (
                  <>
                    <MoneyText value={Math.abs(net)} currency={currency} variant="sm" tone="expense" />
                    <Text style={[styles.statusText, { color: colors.expense }]}>You owe</Text>
                  </>
                ) : (
                  <Text style={[styles.statusText, { color: colors.textMuted }]}>No dues</Text>
                )}
              </View>
            </TouchableOpacity>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: TAB_SCROLL_PADDING_BOTTOM,
  },
  summaryCard: {
    padding: 14,
    marginBottom: 12,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  summaryTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  summaryTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  summaryMetricsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricCol: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  metricLabel: {
    fontSize: 11,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  metricDivider: {
    width: StyleSheet.hairlineWidth,
    height: 28,
  },
  searchBox: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    padding: 0,
  },
  rowCard: {
    paddingHorizontal: 14,
  },
  row: {
    minHeight: 56,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  name: { ...typography.body.md, fontWeight: '700' },
  sub: { ...typography.body.sm, marginTop: 2 },
  statusText: { fontSize: 11, fontWeight: '600', marginTop: 2 },
});
