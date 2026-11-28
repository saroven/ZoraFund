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
import { Users, Search } from 'lucide-react-native';
import { useContacts } from '../../api/hooks/useContacts';
import { useLendings } from '../../api/hooks/useLendings';
import { useDebts } from '../../api/hooks/useDebts';
import { MoneyText } from '../ui/MoneyText';
import { ErrorState, EmptyState } from '../ui/QueryState';
import { Skeleton } from '../ui/Skeleton';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { TAB_SCROLL_PADDING_BOTTOM } from '../../theme/layout';
import { useCurrency } from '../../hooks/useCurrency';
import { getErrorMessage } from '../../utils/errorMessage';

export function ContactsView() {
  const router = useRouter();
  const { colors } = useTheme();
  const { currency } = useCurrency();
  const { data: contacts = [], isLoading, isError, error, refetch, isRefetching } = useContacts();
  const { data: lendings = [], refetch: refetchLendings } = useLendings();
  const { data: debts = [], refetch: refetchDebts } = useDebts();
  const [search, setSearch] = useState('');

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
    return { theyOwe, youOwe };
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
      <View style={styles.skeletonWrap}>
        <Skeleton height={64} borderRadius={8} />
        <Skeleton height={64} borderRadius={8} />
      </View>
    );
  }

  if (isError) {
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
      contentContainerStyle={{ paddingBottom: TAB_SCROLL_PADDING_BOTTOM, paddingHorizontal: 16 }}
      refreshControl={
        <RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} tintColor={colors.primary} />
      }
      ListHeaderComponent={
        <View style={styles.headerBlock}>
          <View style={styles.heroRow}>
            <View>
              <Text style={[styles.heroLabel, { color: colors.textMuted }]}>They owe you</Text>
              <MoneyText value={totals.theyOwe} currency={currency} variant="lg" tone="income" />
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.heroLabel, { color: colors.textMuted }]}>You owe them</Text>
              <MoneyText value={totals.youOwe} currency={currency} variant="lg" tone="expense" />
            </View>
          </View>

          <View style={[styles.searchBox, { borderColor: colors.borderSubtle, backgroundColor: colors.surface }]}>
            <Search size={14} color={colors.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search person or phone..."
              placeholderTextColor={colors.textMuted}
              style={[styles.searchInput, { color: colors.textPrimary }]}
            />
          </View>
        </View>
      }
      ListEmptyComponent={
        <EmptyState
          icon={<Users size={28} color={colors.textMuted} />}
          title="No people added yet"
          message="People you lend to or borrow from appear here automatically."
        />
      }
      ItemSeparatorComponent={() => (
        <View style={[styles.separator, { backgroundColor: colors.borderSubtle }]} />
      )}
      renderItem={({ item }) => {
        const net = item.net_balance;
        return (
          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.75}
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
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  skeletonWrap: { padding: 16, gap: 12 },
  headerBlock: { paddingTop: 12, paddingBottom: 8 },
  heroRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  heroLabel: { ...typography.body.sm, fontSize: 12 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 4,
  },
  searchInput: { flex: 1, fontSize: 13, padding: 0 },
  row: { paddingVertical: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  name: { ...typography.body.md, fontWeight: '700' },
  sub: { ...typography.body.sm, marginTop: 2 },
  statusText: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  separator: { height: StyleSheet.hairlineWidth },
});
