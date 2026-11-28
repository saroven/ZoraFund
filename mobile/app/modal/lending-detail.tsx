import { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Edit2, Trash2, ArrowUpRight, ArrowDownLeft } from 'lucide-react-native';
import { useNetworkStore } from '../../src/store/networkStore';
import { OfflineEditNotice } from '../../src/components/common/OfflineEditNotice';
import {
  useLending,
  useTopUpLending,
  useRecordRepayment,
  useWriteOffLending,
  useDeleteLending,
} from '../../src/api/hooks/useLendings';
import { useAccounts } from '../../src/api/hooks/useAccounts';
import { api, type Lending } from '../../src/api/client';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { Progress } from '../../src/components/ui/Progress';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { useTheme } from '../../src/theme/useTheme';
import { useCurrency } from '../../src/hooks/useCurrency';
import { typography } from '../../src/theme/typography';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';

export default function LendingDetailModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { currency } = useCurrency();
  const isOffline = useNetworkStore((s) => !s.isConnected);
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data: localLending, refetch } = useLending(id);
  const { data: accountsData } = useAccounts();
  const accounts = Array.isArray(accountsData) ? accountsData : (accountsData?.accounts ?? []);

  const [detail, setDetail] = useState<Lending | null>(null);
  const lending = detail ?? localLending;

  const [mode, setMode] = useState<'none' | 'repay' | 'topup'>('none');
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState('');

  const topUp = useTopUpLending();
  const repay = useRecordRepayment();
  const writeOff = useWriteOffLending();
  const deleteLending = useDeleteLending();

  useEffect(() => {
    if (id && !isOffline) {
      api.getLending(id).then((res) => setDetail(res.data)).catch(() => {});
    }
  }, [id, isOffline]);

  useEffect(() => {
    if (lending && !accountId) {
      setAccountId(lending.linked_account_id || accounts[0]?.id || '');
    }
  }, [lending, accounts, accountId]);

  if (!lending) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + 20 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <X size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={{ color: colors.textMuted, padding: 20 }}>Loading loan...</Text>
      </View>
    );
  }

  const principal = Number(lending.principal_amount ?? 0);
  const owed = Number(lending.outstanding_balance ?? 0);
  const recovered = Math.max(0, principal - owed);

  const handleActionSubmit = () => {
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0 || !accountId) {
      useToastStore.getState().showToast({ type: 'error', title: 'Invalid Input', message: 'Enter a valid amount and account.' });
      return;
    }

    if (mode === 'repay') {
      repay.mutate(
        { id: lending.id, payload: { amount: num, account_id: accountId } },
        {
          onSuccess: () => {
            useToastStore.getState().showToast({ type: 'success', title: 'Saved', message: 'Payment received recorded.' });
            setMode('none');
            setAmount('');
            refetch();
            api.getLending(lending.id).then((res) => setDetail(res.data)).catch(() => {});
          },
          onError: (e) => useToastStore.getState().showToast({ type: 'error', title: 'Failed', message: getErrorMessage(e, 'Could not record payment.') }),
        }
      );
    } else if (mode === 'topup') {
      topUp.mutate(
        { id: lending.id, payload: { amount: num, account_id: accountId } },
        {
          onSuccess: () => {
            useToastStore.getState().showToast({ type: 'success', title: 'Saved', message: 'Additional amount added.' });
            setMode('none');
            setAmount('');
            refetch();
            api.getLending(lending.id).then((res) => setDetail(res.data)).catch(() => {});
          },
          onError: (e) => useToastStore.getState().showToast({ type: 'error', title: 'Failed', message: getErrorMessage(e, 'Could not add amount.') }),
        }
      );
    }
  };

  const handleWriteOff = () => {
    useToastStore.getState().showConfirm({
      title: 'Mark as Lost',
      message: `Mark the remaining amount from ${lending.borrower_name} as lost? Your account balance will not change.`,
      confirmText: 'Mark as Lost',
      isDestructive: true,
      onConfirm: () => {
        writeOff.mutate(
          { id: lending.id },
          {
            onSuccess: () => {
              useToastStore.getState().showToast({ type: 'success', title: 'Updated', message: 'Loan marked as lost.' });
              router.back();
            },
            onError: (e) => useToastStore.getState().showToast({ type: 'error', title: 'Failed', message: getErrorMessage(e, 'Could not mark as lost.') }),
          }
        );
      },
    });
  };

  const handleDelete = () => {
    useToastStore.getState().showConfirm({
      title: 'Delete Loan',
      message: `Delete loan record for ${lending.borrower_name}?`,
      confirmText: 'Delete',
      isDestructive: true,
      onConfirm: () => {
        deleteLending.mutate(lending.id, {
          onSuccess: () => {
            useToastStore.getState().showToast({ type: 'success', title: 'Deleted', message: 'Loan record deleted.' });
            router.back();
          },
          onError: (e) => useToastStore.getState().showToast({ type: 'error', title: 'Cannot Delete', message: getErrorMessage(e, 'Could not delete loan.') }),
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
          {lending.borrower_name}
        </Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity onPress={() => router.push({ pathname: '/modal/lending-form', params: { id: lending.id } })} style={styles.iconBtn}>
            <Edit2 size={18} color={colors.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleDelete} style={styles.iconBtn}>
            <Trash2 size={18} color={colors.expense} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32 }}>
        {isOffline && <OfflineEditNotice />}

        <Text style={[styles.caption, { color: colors.textMuted }]}>Still owed to you</Text>
        <MoneyText value={owed} currency={currency} variant="hero" tone="neutral" />
        <Progress value={recovered} max={Math.max(principal, 1)} tone="income" height={6} style={{ marginVertical: 12 }} />

        <View style={styles.metaRow}>
          <View>
            <Text style={[styles.caption, { color: colors.textMuted }]}>Total lent</Text>
            <MoneyText value={principal} currency={currency} variant="sm" tone="neutral" />
          </View>
          <View>
            <Text style={[styles.caption, { color: colors.textMuted }]}>Got back</Text>
            <MoneyText value={recovered} currency={currency} variant="sm" tone="income" />
          </View>
          <View>
            <Text style={[styles.caption, { color: colors.textMuted }]}>Due date</Text>
            <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: '600' }}>
              {lending.due_date ? lending.due_date.split('T')[0] : 'None'}
            </Text>
          </View>
        </View>

        {lending.status === 'active' && owed > 0 && !isOffline && (
          <View style={styles.actionsRow}>
            <Button
              title="Got Paid Back"
              onPress={() => {
                setMode(mode === 'repay' ? 'none' : 'repay');
                setAmount(String(owed));
              }}
              style={{ flex: 1 }}
            />
            <Button
              title="Give More"
              variant="secondary"
              onPress={() => {
                setMode(mode === 'topup' ? 'none' : 'topup');
                setAmount('');
              }}
              style={{ flex: 1 }}
            />
          </View>
        )}

        {mode !== 'none' && (
          <View style={[styles.actionBox, { borderColor: colors.borderSubtle, backgroundColor: colors.surface }]}>
            <Text style={{ color: colors.textPrimary, fontWeight: '700', marginBottom: 8 }}>
              {mode === 'repay' ? 'Record Payment Received' : 'Lend More Money'}
            </Text>
            <Input
              label="Amount"
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
              placeholder="0.00"
            />
            <Text style={[styles.caption, { color: colors.textSecondary, marginBottom: 6 }]}>
              {mode === 'repay' ? 'Put into account' : 'Give from account'}
            </Text>
            <View style={styles.chipRow}>
              {accounts.map((acc) => {
                const selected = accountId === acc.id;
                return (
                  <TouchableOpacity
                    key={acc.id}
                    onPress={() => setAccountId(acc.id)}
                    style={[
                      styles.chip,
                      {
                        borderColor: selected ? colors.primary : colors.borderSubtle,
                        backgroundColor: selected ? `${colors.primary}15` : 'transparent',
                      },
                    ]}
                  >
                    <Text style={{ color: selected ? colors.primary : colors.textSecondary, fontSize: 12 }}>
                      {acc.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Button
              title={mode === 'repay' ? 'Save Payment' : 'Add Amount'}
              onPress={handleActionSubmit}
              loading={repay.isPending || topUp.isPending}
            />
          </View>
        )}

        {lending.status === 'active' && owed > 0 && !isOffline && (
          <TouchableOpacity onPress={handleWriteOff} style={styles.writeOffBtn}>
            <Text style={{ color: colors.expense, fontSize: 13, fontWeight: '600' }}>
              Mark as Lost (Won't get back)
            </Text>
          </TouchableOpacity>
        )}

        {/* History Timeline */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Money History</Text>
        {(lending.transactions ?? []).length === 0 ? (
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>No account transactions recorded yet.</Text>
        ) : (
          (lending.transactions ?? []).map((tx) => {
            const isDebit = tx.type === 'debit';
            return (
              <View key={tx.id} style={[styles.txRow, { borderBottomColor: colors.borderSubtle }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                  {isDebit ? (
                    <ArrowUpRight size={16} color={colors.expense} />
                  ) : (
                    <ArrowDownLeft size={16} color={colors.income} />
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: '600' }}>
                      {tx.action === 'top_up' ? 'Gave More' : isDebit ? 'Money Given' : 'Got Paid Back'}
                    </Text>
                    <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                      {tx.transaction_date?.split('T')[0]}
                      {tx.account_name ? ` · ${tx.account_name}` : ''}
                    </Text>
                  </View>
                </View>
                <MoneyText value={Number(tx.amount)} currency={currency} variant="sm" tone={isDebit ? 'neutral' : 'income'} />
              </View>
            );
          })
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
  closeBtn: { padding: 16 },
  title: { ...typography.heading.md, flex: 1, textAlign: 'center', marginHorizontal: 8 },
  caption: { fontSize: 12 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  actionsRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  actionBox: { padding: 14, borderRadius: 10, borderWidth: 1, marginBottom: 14 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  writeOffBtn: { alignSelf: 'center', paddingVertical: 10, marginBottom: 16 },
  sectionTitle: { ...typography.heading.sm, marginTop: 8, marginBottom: 8 },
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
