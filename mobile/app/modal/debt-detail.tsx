import { useState } from 'react';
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
import {
  X,
  Trash2,
  Wallet,
  Zap,
  Edit2,
  Scale,
} from 'lucide-react-native';
import { useDebt, useDeleteDebt, useRecordDebtPayment } from '../../src/api/hooks/useDebts';
import { useAccounts } from '../../src/api/hooks/useAccounts';
import type { Account } from '../../src/api/client';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { validateAmountText, parseValidatedAmount } from '../../src/utils/moneyValidation';
import { Card } from '../../src/components/ui/Card';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { Progress } from '../../src/components/ui/Progress';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { ErrorState } from '../../src/components/ui/QueryState';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../src/theme/useTheme';
import { useTranslation } from '../../src/store/languageStore';
import { typography } from '../../src/theme/typography';
import { useCurrency } from '../../src/hooks/useCurrency';
import { useToastStore } from '../../src/store/toastStore';

export default function DebtDetailModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { format: formatBase, resolveCurrency } = useCurrency();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentAccountId, setPaymentAccountId] = useState<string | null>(null);

  const { data: debt, isLoading, isError, error, refetch } = useDebt(id);
  const debtCurrency = resolveCurrency(debt?.currency || debt?.account?.currency);
  const format = (val: number | string | null | undefined) => formatBase(val, debtCurrency);
  const { data: accountsData } = useAccounts();
  const accounts = Array.isArray(accountsData?.accounts) ? accountsData.accounts : [];

  const paymentMutation = useRecordDebtPayment();
  const deleteMutation = useDeleteDebt();
  const isPending = paymentMutation.isPending || deleteMutation.isPending;

  if (isLoading && !debt) {
    return (
      <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
        <Skeleton.Detail rows={3} />
      </ModalSheet>
    );
  }

  if (isError && !debt) {
    return (
      <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
        <ErrorState
          message={getErrorMessage(error, 'Could not load this debt.')}
          onRetry={() => refetch()}
        />
      </ModalSheet>
    );
  }

  if (!debt) {
    return (
      <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Debt Record Not Found</Text>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <X size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <View style={styles.notFoundContainer}>
          <Text style={[styles.notFoundText, { color: colors.textSecondary }]}>
            The requested debt obligation could not be found.
          </Text>
          <Button title="Close" onPress={() => router.back()} style={{ marginTop: 16 }} />
        </View>
      </ModalSheet>
    );
  }

  const currentBalance = Number(debt.current_balance ?? 0);
  const originalBalance = Number(debt.total_amount ?? debt.original_balance ?? currentBalance);
  const paidOff = Math.max(0, originalBalance - currentBalance);
  const pctPaid = originalBalance > 0 ? Math.min(100, Math.round((paidOff / originalBalance) * 100)) : 0;
  const isPaidOff = currentBalance <= 0;

  const interestRate = Number(debt.interest_rate ?? 0);
  const minPayment = debt.minimum_payment ? Number(debt.minimum_payment) : null;
  const isHighInterest = interestRate >= 15;

  const monthlyInterest = (currentBalance * (interestRate / 100)) / 12;
  const estimatedMonths =
    minPayment && minPayment > monthlyInterest
      ? Math.ceil(currentBalance / (minPayment - monthlyInterest))
      : null;

  const handleRepayment = () => {
    if (paymentMutation.isPending) return;
    const amountErr = validateAmountText(paymentAmount, { label: 'Payment amount' });
    if (amountErr) {
      return useToastStore.getState().showToast({
        type: 'warning',
        title: 'Validation Error',
        message: amountErr,
      });
    }
    const amountToPay = parseValidatedAmount(paymentAmount);
    const accountId =
      paymentAccountId !== null
        ? (paymentAccountId || null)
        : (debt.linked_account_id || debt.account_id || accounts[0]?.id || null);
    const cappedAmount = Math.min(amountToPay, currentBalance || amountToPay);

    paymentMutation.mutate(
      {
        id: debt.id!,
        payload: { amount: cappedAmount, account_id: accountId },
      },
      {
        onSuccess: () => {
          setPaymentAmount('');
          useToastStore.getState().showToast({
            type: 'success',
            title: 'Repayment Logged',
            message: `Applied ${format(cappedAmount)} to ${debt.name}.${
              cappedAmount >= currentBalance ? ' Debt fully paid off!' : ''
            }`,
          });
        },
        onError: (e: unknown) =>
          useToastStore.getState().showToast({
            type: 'error',
            title: 'Repayment Failed',
            message: getErrorMessage(e, 'Failed to log debt payment.'),
          }),
      }
    );
  };

  const handleEdit = () => {
    router.push({ pathname: '/modal/debt-form', params: { id: debt.id } });
  };

  const handleDelete = () => {
    useToastStore.getState().showConfirm({
      title: 'Delete Debt Record',
      message: `Are you sure you want to remove "${debt.name}"? This obligation will be deleted.`,
      confirmText: 'Delete',
      isDestructive: true,
      onConfirm: () => {
        deleteMutation.mutate(debt.id!, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Debt Deleted',
              message: `"${debt.name}" was removed.`,
            });
            router.back();
          },
          onError: (e: unknown) =>
            useToastStore.getState().showToast({
              type: 'error',
              title: 'Delete Failed',
              message: getErrorMessage(e, 'Failed to delete debt record.'),
            }),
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
        {/* ── Header ─────────────────────────────────────────────────── */}
        <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              Borrowed Details
            </Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={handleEdit}
              style={[
                styles.editBtn,
                { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
              ]}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Edit debt obligation"
            >
              <Edit2 size={13} color={colors.textPrimary} />
              <Text style={[styles.editBtnText, { color: colors.textPrimary }]}>Edit</Text>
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
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom + 24, 36) },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Unboxed Hero Section ──────────────────────────────────── */}
          <View style={styles.heroSection}>
            <View
              style={[
                styles.typeIconBox,
                {
                  backgroundColor: isPaidOff ? `${colors.income}15` : isHighInterest ? `${colors.warning}15` : `${colors.expense}15`,
                  borderColor: isPaidOff ? `${colors.income}30` : isHighInterest ? `${colors.warning}30` : `${colors.expense}30`,
                },
              ]}
            >
              <Scale size={24} color={isPaidOff ? colors.income : isHighInterest ? colors.warning : colors.expense} />
            </View>

            <MoneyText
              value={currentBalance}
              currency={debtCurrency}
              variant="hero"
              tone={isPaidOff ? 'income' : 'expense'}
              showSign={false}
            />

            <Text style={[styles.heroTitleText, { color: colors.textPrimary }]} numberOfLines={2}>
              {debt.name}
            </Text>

            <View style={styles.badgeRow}>
              <View
                style={[
                  styles.statusBadge,
                  isPaidOff
                    ? { borderColor: `${colors.income}40`, backgroundColor: `${colors.income}15` }
                    : { borderColor: `${colors.expense}40`, backgroundColor: `${colors.expense}15` },
                ]}
              >
                <Text style={[styles.statusBadgeText, { color: isPaidOff ? colors.income : colors.expense }]}>
                  {isPaidOff ? 'Paid Off' : 'Active'}
                </Text>
              </View>
              <View style={[styles.rateBadge, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
                <Text style={[styles.rateBadgeText, { color: isHighInterest ? colors.warning : colors.textSecondary }]}>
                  {interestRate.toFixed(1)}% Interest
                </Text>
              </View>
            </View>
          </View>

          {/* ── Payoff Progress Card ──────────────────────────────────── */}
          <Card style={[styles.repaymentCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
            <View style={styles.progressHeaderRow}>
              <Text style={[styles.balanceLabel, { color: colors.textMuted }]}>Payoff Progress</Text>
              <Text style={[styles.progressPctText, { color: colors.income }]}>{pctPaid}%</Text>
            </View>
            <Progress
              value={paidOff}
              max={originalBalance}
              tone="income"
              height={6}
              style={{ marginVertical: 8 }}
            />
            <Text style={[styles.progressFooterText, { color: colors.textMuted }]}>
              {format(paidOff)} paid of {format(originalBalance)}
            </Text>
          </Card>

          {/* ── Repayment Card ────────────────────────────────────────── */}
          {!isPaidOff && (
            <Card style={[styles.repaymentCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
              <View style={styles.cardHeader}>
                <Wallet size={15} color={colors.primary} />
                <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Record Repayment</Text>
              </View>

              <Input
                label="Payment Amount"
                placeholder="e.g. 250"
                value={paymentAmount}
                onChangeText={setPaymentAmount}
                keyboardType="decimal-pad"
              />

              {accounts.length > 0 && (
                <View style={styles.accountSection}>
                  <Text style={[styles.accountLabel, { color: colors.textSecondary }]}>Pay from Account</Text>
                  <View style={styles.accountRow}>
                    <TouchableOpacity
                      style={[
                        styles.accountChip,
                        {
                          borderColor: paymentAccountId === '' ? colors.primary : colors.borderSubtle,
                          backgroundColor: paymentAccountId === '' ? `${colors.primary}15` : colors.surfaceElevated,
                        },
                      ]}
                      onPress={() => setPaymentAccountId('')}
                    >
                      <Text
                        style={[
                          styles.accountChipText,
                          { color: paymentAccountId === '' ? colors.primary : colors.textSecondary },
                        ]}
                      >
                        No account
                      </Text>
                    </TouchableOpacity>
                    {accounts.map((acc: Account) => {
                      const fallback = debt.linked_account_id || debt.account_id || accounts[0]?.id;
                      const activeAccountId = paymentAccountId !== null ? paymentAccountId : fallback;
                      const selected = activeAccountId === acc.id;
                      return (
                        <TouchableOpacity
                          key={acc.id}
                          style={[
                            styles.accountChip,
                            {
                              borderColor: selected ? colors.primary : colors.borderSubtle,
                              backgroundColor: selected ? `${colors.primary}15` : colors.surfaceElevated,
                            },
                          ]}
                          onPress={() => setPaymentAccountId(acc.id ?? '')}
                        >
                          <Text
                            style={[
                              styles.accountChipText,
                              { color: selected ? colors.primary : colors.textSecondary },
                            ]}
                          >
                            {acc.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Quick Preset Buttons */}
              <View style={styles.presetRow}>
                {[50, 100, 250, 500].map((preset) => (
                  <TouchableOpacity
                    key={`pay-${preset}`}
                    style={[
                      styles.presetChip,
                      { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle },
                    ]}
                    onPress={() => {
                      const currentVal = Number(paymentAmount) || 0;
                      setPaymentAmount(String(currentVal + preset));
                    }}
                    disabled={isPending}
                  >
                    <Text style={[styles.presetChipText, { color: colors.textPrimary }]}>
                      +{format(preset).replace('.00', '')}
                    </Text>
                  </TouchableOpacity>
                ))}

                {minPayment && minPayment > 0 ? (
                  <TouchableOpacity
                    style={[
                      styles.presetChipMin,
                      { backgroundColor: `${colors.primary}15`, borderColor: colors.primary },
                    ]}
                    onPress={() => setPaymentAmount(String(minPayment))}
                    disabled={isPending}
                  >
                    <Text style={[styles.presetChipMinText, { color: colors.primary }]}>
                      Min ({format(minPayment).replace('.00', '')})
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              <Button
                title={
                  paymentMutation.isPending
                    ? t('common.loading')
                    : t('detail.applyRepayment')
                }
                onPress={handleRepayment}
                loading={paymentMutation.isPending}
                disabled={paymentMutation.isPending}
                variant="primary"
                style={{ marginTop: 12 }}
              />
            </Card>
          )}

          {/* ── Analytics & Projections Shelf ─────────────────────────── */}
          <Card style={[styles.analyticsCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
            <View style={styles.cardHeader}>
              <Zap size={15} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Payoff Intelligence</Text>
            </View>

            <View style={styles.metricsGrid}>
              <View style={styles.gridCol}>
                <Text style={[styles.gridLabel, { color: colors.textMuted }]}>Min Payment</Text>
                <Text style={[styles.gridValue, { color: colors.textPrimary }]}>
                  {minPayment ? format(minPayment) : 'N/A'}
                </Text>
              </View>
              <View style={[styles.gridDivider, { backgroundColor: colors.borderSubtle }]} />
              <View style={styles.gridCol}>
                <Text style={[styles.gridLabel, { color: colors.textMuted }]}>Est. Mo. Interest</Text>
                <Text
                  style={[
                    styles.gridValue,
                    { color: isHighInterest ? colors.danger : colors.warning },
                  ]}
                >
                  {format(monthlyInterest)}
                </Text>
              </View>
              <View style={[styles.gridDivider, { backgroundColor: colors.borderSubtle }]} />
              <View style={styles.gridCol}>
                <Text style={[styles.gridLabel, { color: colors.textMuted }]}>Payoff Timeline</Text>
                <Text style={[styles.gridValue, { color: colors.primary }]}>
                  {estimatedMonths ? `${estimatedMonths} mos` : 'N/A'}
                </Text>
              </View>
            </View>
          </Card>

          {/* ── Destructive Action ────────────────────────────────────── */}
          <TouchableOpacity
            style={[
              styles.deleteBtn,
              { borderColor: `${colors.danger}30`, backgroundColor: `${colors.danger}0A` },
              deleteMutation.isPending && { opacity: 0.5 },
            ]}
            onPress={handleDelete}
            disabled={deleteMutation.isPending}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Delete debt record"
          >
            <Trash2 size={15} color={colors.danger} />
            <Text style={[styles.deleteBtnText, { color: colors.danger }]}>
              {deleteMutation.isPending ? t('common.loading') : t('detail.deleteLoan')}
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    ...typography.heading.md,
    fontWeight: '700',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  editBtnText: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '600',
  },
  closeBtn: {
    padding: 4,
  },
  content: {
    padding: 16,
    gap: 16,
  },
  notFoundContainer: {
    padding: 32,
    alignItems: 'center',
  },
  notFoundText: {
    ...typography.body.md,
    textAlign: 'center',
  },
  heroCard: {
    padding: 16,
    borderRadius: 8,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  heroIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroTitleGroup: {
    flex: 1,
    gap: 2,
  },
  debtName: {
    ...typography.heading.sm,
    fontSize: 16,
    fontWeight: '700',
  },
  heroSubtitle: {
    ...typography.body.xs,
    fontSize: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusBadgeText: {
    ...typography.body.xs,
    fontSize: 10,
    fontWeight: '600',
  },
  balanceDisplay: {
    alignItems: 'center',
    paddingVertical: 8,
    gap: 4,
  },
  balanceLabel: {
    ...typography.body.xs,
    fontSize: 12,
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: 18,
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
  heroTitleText: {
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
  rateBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
  },
  rateBadgeText: {
    ...typography.body.xs,
    fontWeight: '600',
  },
  progressHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressPctText: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '700',
  },
  progressFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  progressFooterText: {
    ...typography.body.xs,
    fontSize: 12,
  },
  repaymentCard: {
    padding: 16,
    borderRadius: 8,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  cardTitle: {
    ...typography.heading.sm,
    fontSize: 14,
    fontWeight: '600',
  },
  accountSection: {
    gap: 6,
  },
  accountLabel: {
    ...typography.body.xs,
    fontSize: 12,
  },
  accountRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  accountChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  accountChipText: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '500',
  },
  presetRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
    marginTop: 2,
  },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  presetChipText: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '600',
  },
  presetChipMin: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  presetChipMinText: {
    ...typography.body.xs,
    fontSize: 11,
    fontWeight: '700',
  },
  analyticsCard: {
    padding: 16,
    borderRadius: 8,
    gap: 12,
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  gridCol: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  gridDivider: {
    width: 1,
    height: 32,
  },
  gridLabel: {
    ...typography.body.xs,
    fontSize: 11,
    textAlign: 'center',
  },
  gridValue: {
    ...typography.tabular.sm,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 4,
  },
  deleteBtnText: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '600',
  },
});
