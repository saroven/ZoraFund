import { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Edit2, Trash2 } from 'lucide-react-native';
import { useContact, useDeleteContact } from '../../src/api/hooks/useContacts';
import { useLendings } from '../../src/api/hooks/useLendings';
import { useDebts } from '../../src/api/hooks/useDebts';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { Button } from '../../src/components/ui/Button';
import { useTheme } from '../../src/theme/useTheme';
import { useCurrency } from '../../src/hooks/useCurrency';
import { typography } from '../../src/theme/typography';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';

export default function ContactDetailModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { currency } = useCurrency();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data: contact } = useContact(id);
  const { data: allLendings = [] } = useLendings();
  const { data: allDebts = [] } = useDebts();
  const deleteContact = useDeleteContact();

  const personLendings = useMemo(() => allLendings.filter((l) => l.contact_id === id), [allLendings, id]);
  const personDebts = useMemo(() => allDebts.filter((d) => d.contact_id === id), [allDebts, id]);

  const theyOweYou = useMemo(
    () => personLendings.filter((l) => l.status === 'active').reduce((s, l) => s + Number(l.outstanding_balance ?? 0), 0),
    [personLendings]
  );
  const youOweThem = useMemo(
    () => personDebts.filter((d) => d.status === 'active').reduce((s, d) => s + Number(d.current_balance ?? 0), 0),
    [personDebts]
  );

  if (!contact) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + 20 }]}>
        <TouchableOpacity onPress={() => router.back()} style={{ padding: 16 }}>
          <X size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={{ color: colors.textMuted, padding: 20 }}>Loading person...</Text>
      </View>
    );
  }

  const handleDelete = () => {
    useToastStore.getState().showConfirm({
      title: 'Remove Person',
      message: `Remove "${contact.name}" from People? Their loan records will still be kept.`,
      confirmText: 'Remove',
      isDestructive: true,
      onConfirm: () => {
        deleteContact.mutate(contact.id, {
          onSuccess: () => {
            useToastStore.getState().showToast({ type: 'success', title: 'Removed', message: 'Person removed.' });
            router.back();
          },
          onError: (e) => useToastStore.getState().showToast({ type: 'error', title: 'Failed', message: getErrorMessage(e, 'Could not remove person.') }),
        });
      },
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 12, borderBottomColor: colors.borderSubtle }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <X size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
          {contact.name}
        </Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity onPress={() => router.push({ pathname: '/modal/contact-form', params: { id: contact.id } })} style={styles.iconBtn}>
            <Edit2 size={18} color={colors.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleDelete} style={styles.iconBtn}>
            <Trash2 size={18} color={colors.expense} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32 }}>
        <View style={styles.summaryRow}>
          <View>
            <Text style={[styles.caption, { color: colors.textMuted }]}>They owe you</Text>
            <MoneyText value={theyOweYou} currency={currency} variant="lg" tone="income" />
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.caption, { color: colors.textMuted }]}>You owe them</Text>
            <MoneyText value={youOweThem} currency={currency} variant="lg" tone="expense" />
          </View>
        </View>

        <Button
          title={`Lend Money to ${contact.name}`}
          onPress={() => router.push({ pathname: '/modal/lending-form', params: { contact_id: contact.id } })}
          style={{ marginVertical: 14 }}
        />

        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Money You Lent Them</Text>
        {personLendings.length === 0 ? (
          <Text style={{ color: colors.textMuted, fontSize: 13, marginBottom: 16 }}>No money lent yet.</Text>
        ) : (
          personLendings.map((l) => (
            <TouchableOpacity
              key={l.id}
              style={[styles.row, { borderBottomColor: colors.borderSubtle }]}
              onPress={() => router.push({ pathname: '/modal/lending-detail', params: { id: l.id } })}
            >
              <View>
                <Text style={{ color: colors.textPrimary, fontWeight: '600', fontSize: 13 }}>
                  {l.purpose || 'Personal loan'}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                  Given {l.lent_on?.split('T')[0]} · {l.status === 'settled' ? 'Paid Back' : l.status === 'written_off' ? 'Lost' : 'Active'}
                </Text>
              </View>
              <MoneyText value={Number(l.outstanding_balance ?? 0)} currency={currency} variant="sm" tone="neutral" />
            </TouchableOpacity>
          ))
        )}

        <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginTop: 18 }]}>Money You Borrowed From Them</Text>
        {personDebts.length === 0 ? (
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>No money borrowed from them.</Text>
        ) : (
          personDebts.map((d) => (
            <TouchableOpacity
              key={d.id}
              style={[styles.row, { borderBottomColor: colors.borderSubtle }]}
              onPress={() => router.push({ pathname: '/modal/debt-detail', params: { id: d.id } })}
            >
              <View>
                <Text style={{ color: colors.textPrimary, fontWeight: '600', fontSize: 13 }}>{d.name}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                  {d.status === 'paid_off' ? 'Paid Back' : 'Active'}
                </Text>
              </View>
              <MoneyText value={Number(d.current_balance ?? 0)} currency={currency} variant="sm" tone="expense" />
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBtn: { padding: 6 },
  title: { ...typography.heading.md, flex: 1, textAlign: 'center', marginHorizontal: 8 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  caption: { fontSize: 12 },
  sectionTitle: { ...typography.heading.sm, marginBottom: 8 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
