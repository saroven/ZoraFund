import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  X,
  Edit2,
  Trash2,
  ArrowUpRight,
  ArrowDownLeft,
  Handshake,
  Calendar,
  FileText,
  User,
  Wallet,
  Clock,
} from 'lucide-react-native';
import { formatDate } from '../../src/utils/dates';
import { useTranslation } from '../../src/store/languageStore';
import { useNetworkStore } from '../../src/store/networkStore';
import {
  useLending,
  useTopUpLending,
  useRecordRepayment,
  useWriteOffLending,
  useDeleteLending,
} from '../../src/api/hooks/useLendings';
import { useAccounts } from '../../src/api/hooks/useAccounts';
import { api, type Lending } from '../../src/api/client';
import { Card } from '../../src/components/ui/Card';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { Progress } from '../../src/components/ui/Progress';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { useTheme } from '../../src/theme/useTheme';
import { useCurrency } from '../../src/hooks/useCurrency';
import { typography } from '../../src/theme/typography';
import { useToastStore } from '../../src/store/toastStore';
import { getErrorMessage } from '../../src/utils/errorMessage';

export default function LendingDetailModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { currency, format } = useCurrency();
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
  const hasInitializedAccount = useRef(false);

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
    if (lending && !hasInitializedAccount.current) {
      hasInitializedAccount.current = true;
      setAccountId(lending.linked_account_id || accounts[0]?.id || '');
    }
  }, [lending, accounts]);

  if (!lending) {
    return (
      <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
        <Skeleton.Detail rows={3} />
      </ModalSheet>
    );
  }

  const principal = Number(lending.principal_amount ?? 0);
  const owed = Number(lending.outstanding_balance ?? 0);
  const recovered = Math.max(0, principal - owed);
  const pctRecovered = principal > 0 ? Math.min(100, Math.round((recovered / principal) * 100)) : 100;
  const isSettled = lending.status === 'settled' || owed <= 0;
  const isLost = lending.status === 'written_off';

  const handleActionSubmit = () => {
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      useToastStore.getState().showToast({ type: 'warning', title: 'Invalid Input', message: 'Enter a valid amount.' });
      return;
    }

    if (mode === 'repay') {
      repay.mutate(
        { id: lending.id, payload: { amount: num, account_id: accountId || null } },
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
        { id: lending.id, payload: { amount: num, account_id: accountId || null } },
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
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
      >
        {/* Header matching debt-detail.tsx */}
        <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              {t('detail.lending')}
            </Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => router.push({ pathname: '/modal/lending-form', params: { id: lending.id } })}
              style={[styles.editBtn, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Edit loan"
            >
              <Edit2 size={13} color={colors.textPrimary} />
              <Text style={[styles.editBtnText, { color: colors.textPrimary }]}>{t('common.edit')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.back()}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel="Close modal"
            >
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 24, 36) }]}
          keyboardShouldPersistTaps="handled"
        >
          {/* Unboxed Hero Section matching transaction-detail & settlement-history */}
          <View style={styles.heroSection}>
            <View
              style={[
                styles.typeIconBox,
                {
                  backgroundColor: isSettled && !isLost ? `${colors.income}15` : isLost ? colors.surfaceElevated : `${colors.primary}15`,
                  borderColor: isSettled && !isLost ? `${colors.income}30` : isLost ? colors.borderSubtle : `${colors.primary}30`,
                },
              ]}
            >
              <Handshake size={24} color={isSettled && !isLost ? colors.income : isLost ? colors.textMuted : colors.primary} />
            </View>

            <MoneyText
              value={owed}
              currency={currency}
              variant="hero"
              tone={isSettled && !isLost ? 'income' : 'neutral'}
              showSign={false}
            />

            <Text style={[styles.descriptionText, { color: colors.textPrimary }]} numberOfLines={2}>
              {lending.borrower_name}
            </Text>

            <View style={styles.badgeRow}>
              <View
                style={[
                  styles.statusBadge,
                  isSettled && !isLost
                    ? { borderColor: `${colors.income}40`, backgroundColor: `${colors.income}15` }
                    : isLost
                      ? { borderColor: colors.borderSubtle, backgroundColor: colors.surfaceElevated }
                      : { borderColor: `${colors.primary}40`, backgroundColor: `${colors.primary}15` },
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText,
                    { color: isSettled && !isLost ? colors.income : isLost ? colors.textMuted : colors.primary },
                  ]}
                >
                  {isLost ? 'Lost' : isSettled ? 'Paid Back' : 'Active'}
                </Text>
              </View>

              {lending.purpose ? (
                <View style={[styles.categoryBadge, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
                  <Text style={[styles.categoryBadgeText, { color: colors.textPrimary }]}>{lending.purpose}</Text>
                </View>
              ) : null}
            </View>
          </View>

          {/* Progress Card */}
          <Card style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
            <View style={styles.progressHeader}>
              <Text style={[styles.progressLabel, { color: colors.textMuted }]}>Paid Back Progress</Text>
              <Text style={[styles.progressPct, { color: colors.income }]}>{pctRecovered}%</Text>
            </View>
            <Progress value={recovered} max={Math.max(principal, 1)} tone="income" height={6} style={{ marginVertical: 8 }} />
            <Text style={[styles.progressFooterText, { color: colors.textMuted }]}>
              {format(recovered)} got back of {format(principal)}
            </Text>
          </Card>

          {/* Details Ledger Card matching transaction-detail & settlement-history */}
          <Card style={[styles.detailsCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
            <View style={styles.detailRow}>
              <View style={styles.detailLabelRow}>
                <User size={15} color={colors.textMuted} />
                <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Person</Text>
              </View>
              <Text style={[styles.detailValue, { color: colors.textPrimary }]}>{lending.borrower_name}</Text>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

            <View style={styles.detailRow}>
              <View style={styles.detailLabelRow}>
                <Calendar size={15} color={colors.textMuted} />
                <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Lent On</Text>
              </View>
              <Text style={[styles.detailValue, { color: colors.textPrimary }]}>
                {lending.lent_on ? formatDate(lending.lent_on) : 'N/A'}
              </Text>
            </View>

            {lending.due_date ? (
              <>
                <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
                <View style={styles.detailRow}>
                  <View style={styles.detailLabelRow}>
                    <Clock size={15} color={colors.textMuted} />
                    <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Due Date</Text>
                  </View>
                  <Text style={[styles.detailValue, { color: colors.textPrimary }]}>{formatDate(lending.due_date)}</Text>
                </View>
              </>
            ) : null}

            <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

            <View style={styles.detailRow}>
              <View style={styles.detailLabelRow}>
                <Wallet size={15} color={colors.textMuted} />
                <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Original Loan</Text>
              </View>
              <MoneyText value={principal} currency={currency} variant="sm" tone="neutral" />
            </View>

            {lending.notes ? (
              <>
                <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
                <View style={styles.detailRow}>
                  <View style={styles.detailLabelRow}>
                    <FileText size={15} color={colors.textMuted} />
                    <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Notes</Text>
                  </View>
                  <Text style={[styles.detailValue, { color: colors.textSecondary, flex: 1, textAlign: 'right', marginLeft: 16 }]}>
                    {lending.notes}
                  </Text>
                </View>
              </>
            ) : null}
          </Card>

          {/* Actions Card */}
          {lending.status === 'active' && owed > 0 && !isOffline && (
            <Card style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
              <View style={styles.cardHeader}>
                <Wallet size={15} color={colors.primary} />
                <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Update Balance</Text>
              </View>

              <View style={styles.actionsRow}>
                <Button
                  title="Got Paid Back"
                  variant={mode === 'repay' ? 'primary' : 'secondary'}
                  onPress={() => {
                    setMode(mode === 'repay' ? 'none' : 'repay');
                    setAmount(String(owed));
                  }}
                  style={{ flex: 1 }}
                />
                <Button
                  title="Give More"
                  variant={mode === 'topup' ? 'primary' : 'secondary'}
                  onPress={() => {
                    setMode(mode === 'topup' ? 'none' : 'topup');
                    setAmount('');
                  }}
                  style={{ flex: 1 }}
                />
              </View>

              {mode !== 'none' && (
                <View style={{ marginTop: 14 }}>
                  <Input
                    label="Amount"
                    keyboardType="decimal-pad"
                    value={amount}
                    onChangeText={setAmount}
                    placeholder="0.00"
                  />
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                    {mode === 'repay' ? 'Put into account' : 'Give from account'}
                  </Text>
                  <View style={styles.chipRow}>
                    <TouchableOpacity
                      onPress={() => setAccountId('')}
                      hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: accountId === '' }}
                      accessibilityLabel="No account"
                      style={[
                        styles.chip,
                        {
                          borderColor: accountId === '' ? colors.primary : colors.borderSubtle,
                          backgroundColor: accountId === '' ? `${colors.primary}15` : 'transparent',
                        },
                      ]}
                    >
                      <Text style={{ color: accountId === '' ? colors.primary : colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
                        No account
                      </Text>
                    </TouchableOpacity>
                    {accounts.map((acc) => {
                      const selected = accountId === acc.id;
                      return (
                        <TouchableOpacity
                          key={acc.id}
                          onPress={() => setAccountId(acc.id)}
                          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          accessibilityLabel={acc.name}
                          style={[
                            styles.chip,
                            {
                              borderColor: selected ? colors.primary : colors.borderSubtle,
                              backgroundColor: selected ? `${colors.primary}15` : 'transparent',
                            },
                          ]}
                        >
                          <Text style={{ color: selected ? colors.primary : colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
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
            </Card>
          )}

          {/* Money History Card */}
          <Card style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary, marginBottom: 8 }]}>Money History</Text>
            {(lending.transactions ?? []).length === 0 ? (
              <Text style={{ color: colors.textMuted, fontSize: 13 }}>No account transactions recorded yet.</Text>
            ) : (
              (lending.transactions ?? []).map((tx, idx) => {
                const isDebit = tx.type === 'debit';
                const isLast = idx === (lending.transactions ?? []).length - 1;
                return (
                  <View
                    key={tx.id}
                    style={[
                      styles.txRow,
                      !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSubtle },
                    ]}
                  >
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
          </Card>

          {/* Bottom Actions matching transaction-detail & settlement-history */}
          {lending.status === 'active' && owed > 0 && !isOffline && (
            <Button
              title="Mark as Lost (Won't get back)"
              variant="secondary"
              onPress={handleWriteOff}
              style={{ marginBottom: 4 }}
            />
          )}

          <TouchableOpacity
            style={[
              styles.deleteBtn,
              { borderColor: `${colors.danger}30`, backgroundColor: `${colors.danger}0A` },
              deleteLending.isPending && { opacity: 0.5 },
            ]}
            onPress={handleDelete}
            disabled={deleteLending.isPending}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Delete loan record"
          >
            <Trash2 size={15} color={colors.danger} />
            <Text style={[styles.deleteBtnText, { color: colors.danger }]}>
              {deleteLending.isPending ? 'Deleting...' : 'Delete Loan Record'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: { ...typography.heading.md, fontWeight: '700' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  editBtnText: { ...typography.body.sm, fontSize: 12, fontWeight: '600' },
  closeBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16 },
  heroSection: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  typeIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  descriptionText: {
    ...typography.heading.sm,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    maxWidth: '85%',
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
  },
  statusBadgeText: { ...typography.body.xs, fontWeight: '600' },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
  },
  categoryBadgeText: { ...typography.body.xs, fontWeight: '600' },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: { ...typography.body.sm, fontSize: 12 },
  progressPct: { ...typography.body.sm, fontSize: 12, fontWeight: '700' },
  progressFooterText: { ...typography.body.xs, fontSize: 12 },
  detailsCard: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  detailLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailLabel: { ...typography.body.sm, fontSize: 13 },
  detailValue: { ...typography.body.sm, fontSize: 13, fontWeight: '600' },
  divider: { height: 1 },
  sectionCard: { padding: 14, marginBottom: 12 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  cardTitle: { fontSize: 14, fontWeight: '700' },
  actionsRow: { flexDirection: 'row', gap: 10 },
  fieldLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6, marginTop: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  txRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 11 },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    paddingVertical: 13,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 12,
  },
  deleteBtnText: { ...typography.body.sm, fontSize: 13, fontWeight: '600' },
});
