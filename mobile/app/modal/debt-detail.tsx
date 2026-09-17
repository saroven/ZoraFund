import React, { useState } from 'react';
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
  TrendingDown,
  Trash2,
  CheckCircle2,
  Wallet,
  AlertTriangle,
  Zap,
} from 'lucide-react-native';
import { useDebt, useDeleteDebt, useRecordDebtPayment } from '../../src/api/hooks/useDebts';
import { useAccounts } from '../../src/api/hooks/useAccounts';
import type { Account } from '../../src/api/client';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { validateAmountText, parseValidatedAmount } from '../../src/utils/moneyValidation';
import { Card } from '../../src/components/ui/Card';
import { HeaderTag } from '../../src/components/ui/HeaderTag';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { LoadingState, ErrorState } from '../../src/components/ui/QueryState';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { useCurrency } from '../../src/hooks/useCurrency';
import { useToastStore } from '../../src/store/toastStore';

export default function DebtDetailModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { format: formatBase, resolveCurrency } = useCurrency();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentAccountId, setPaymentAccountId] = useState('');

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
      <ModalSheet style={styles.container}>
        <LoadingState message="LOADING DEBT" />
      </ModalSheet>
    );
  }

  if (isError && !debt) {
    return (
      <ModalSheet style={styles.container}>
        <ErrorState
          message={getErrorMessage(error, 'Could not load this debt.')}
          onRetry={() => refetch()}
        />
      </ModalSheet>
    );
  }

  if (!debt) {
    return (
      <ModalSheet style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Debt Record Not Found</Text>
          <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <X size={22} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
        <View style={styles.notFoundContainer}>
          <Text style={styles.notFoundText}>The requested debt record could not be loaded.</Text>
          <Button title="CLOSE" onPress={() => router.back()} style={{ marginTop: 16 }} />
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

  // Monthly interest estimate calculation
  const monthlyInterest = (currentBalance * (interestRate / 100)) / 12;
  const estimatedMonths = minPayment && minPayment > monthlyInterest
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
      paymentAccountId || debt.linked_account_id || debt.account_id || accounts[0]?.id;
    if (!accountId) {
      return useToastStore.getState().showToast({
        type: 'warning',
        title: 'Validation Error',
        message: 'Please select a pay-from account.',
      });
    }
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
            title: 'Repayment Logged!',
            message: `Successfully applied ${format(cappedAmount)} to ${debt.name}.${
              cappedAmount < amountToPay ? ` Capped at outstanding ${format(currentBalance)}.` : ''
            }${cappedAmount >= currentBalance ? ' Debt Fully Paid Off!' : ''}`,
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

  const handleDelete = () => {
    useToastStore.getState().showConfirm({
      title: 'Delete Debt Record',
      message: `Are you sure you want to remove "${debt.name}"?`,
      confirmText: 'DELETE',
      isDestructive: true,
      onConfirm: () => {
        deleteMutation.mutate(debt.id!, {
          onSuccess: () => {
            useToastStore.getState().showToast({
              type: 'success',
              title: 'Debt Deleted',
              message: `"${debt.name}" was deleted.`,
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
    <ModalSheet style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
      >

      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <HeaderTag label="DEBT OBLIGATION TRACKER" />
          <Text style={styles.headerTitle} numberOfLines={1}>
            {debt.name}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Close tracker"
        >
          <X size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom + 20, 32) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Status & APR Badges Row */}
        <View style={styles.badgeRow}>
          <View
            style={[
              styles.statusBadge,
              {
                borderColor: isPaidOff ? `${colors.primary}60` : `${colors.expense}60`,
                backgroundColor: isPaidOff ? `${colors.primary}15` : `${colors.expense}15`,
              },
            ]}
          >
            {isPaidOff ? (
              <CheckCircle2 size={11} color={colors.primary} style={{ marginRight: 4 }} />
            ) : (
              <TrendingDown size={11} color={colors.expense} style={{ marginRight: 4 }} />
            )}
            <Text
              style={[
                styles.statusBadgeText,
                { color: isPaidOff ? colors.primary : colors.expense },
              ]}
            >
              {isPaidOff ? 'FULLY PAID OFF' : 'ACTIVE DEBT'}
            </Text>
          </View>

          <View
            style={[
              styles.aprBadge,
              { borderColor: isHighInterest ? colors.warning : colors.borderStrong },
            ]}
          >
            <Text
              style={[
                styles.aprBadgeText,
                { color: isHighInterest ? colors.warning : colors.textPrimary },
              ]}
            >
              {interestRate.toFixed(1)}% APR
            </Text>
          </View>

          {isHighInterest && (
            <View style={styles.warningTag}>
              <AlertTriangle size={10} color={colors.warning} style={{ marginRight: 3 }} />
              <Text style={styles.warningTagText}>HIGH INTEREST</Text>
            </View>
          )}
        </View>

        {/* Hero Debt Balance Display */}
        <Card style={[styles.heroCard, isHighInterest ? styles.heroCardWarning : null]}>
          <View style={styles.heroTopRow}>
            <View>
              <Text style={styles.heroLabel}>OUTSTANDING BALANCE</Text>
              <Text style={styles.heroAmount}>{format(currentBalance)}</Text>
            </View>
            <View style={styles.percentagePill}>
              <Text style={styles.percentageText}>{pctPaid}% PAID</Text>
            </View>
          </View>

          {/* Payoff Progress Bar */}
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${pctPaid}%`,
                  backgroundColor: isPaidOff ? colors.primary : colors.primary,
                },
              ]}
            />
          </View>

          <View style={styles.heroFooterRow}>
            <Text style={styles.heroFooterText}>
              Paid: <Text style={{ color: colors.primary, fontWeight: '700' }}>{format(paidOff)}</Text>
            </Text>
            <Text style={styles.heroFooterText}>
              Original: <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>{format(originalBalance)}</Text>
            </Text>
          </View>
        </Card>

        {/* Repayment Log Form Box */}
        {!isPaidOff && (
          <Card style={styles.repaymentCard}>
            <View style={styles.cardHeader}>
              <Wallet size={14} color={colors.primary} />
              <Text style={styles.cardTitle}>LOG REPAYMENT DEPOSIT</Text>
            </View>

            <Input
              label="Repayment Amount"
              placeholder="e.g. 250"
              value={paymentAmount}
              onChangeText={setPaymentAmount}
              keyboardType="decimal-pad"
            />

            <Text style={styles.accountLabel}>Pay From Account</Text>
            <View style={styles.accountRow}>
              {accounts.map((acc: Account) => {
                const fallback = debt.linked_account_id || debt.account_id || accounts[0]?.id;
                const selected = (paymentAccountId || fallback) === acc.id;
                return (
                  <TouchableOpacity
                    key={acc.id}
                    style={[styles.accountChip, selected && styles.accountChipActive]}
                    onPress={() => setPaymentAccountId(acc.id ?? '')}
                  >
                    <Text style={[styles.accountChipText, selected && styles.accountChipTextActive]}>
                      {(acc.name || '').toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Quick Preset Buttons */}
            <View style={styles.presetRow}>
              {[50, 100, 250, 500].map((preset) => (
                <TouchableOpacity
                  key={`pay-${preset}`}
                  style={styles.presetChip}
                  onPress={() => {
                    const currentVal = Number(paymentAmount) || 0;
                    setPaymentAmount(String(currentVal + preset));
                  }}
                  disabled={isPending}
                >
                  <Text style={styles.presetChipText}>+{format(preset).replace('.00', '')}</Text>
                </TouchableOpacity>
              ))}
              {minPayment && minPayment > 0 ? (
                <TouchableOpacity
                  style={[styles.presetChip, styles.presetChipMin]}
                  onPress={() => {
                    const currentVal = Number(paymentAmount) || 0;
                    setPaymentAmount(String(currentVal + minPayment));
                  }}
                  disabled={isPending}
                >
                  <Text style={styles.presetChipMinText}>+MIN ({format(minPayment).replace('.00', '')})</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            <Button
              title="APPLY DEBT REPAYMENT"
              onPress={() => handleRepayment()}
              loading={isPending}
              style={{ marginTop: 6 }}
            />
          </Card>
        )}

        {/* Analytics & Payoff Projections */}
        <Card style={styles.analyticsCard}>
          <View style={styles.cardHeader}>
            <Zap size={14} color={colors.primary} />
            <Text style={styles.cardTitle}>PAYOFF METRICS & INTEREST</Text>
          </View>

          <View style={styles.metricsGrid}>
            <View style={styles.gridCol}>
              <Text style={styles.gridLabel}>MIN PAYMENT</Text>
              <Text style={styles.gridValue}>
                {minPayment ? format(minPayment) : 'N/A'}
              </Text>
            </View>
            <View style={styles.gridDivider} />
            <View style={styles.gridCol}>
              <Text style={styles.gridLabel}>EST. MO. INTEREST</Text>
              <Text style={[styles.gridValue, { color: isHighInterest ? colors.danger : colors.warning }]}>
                {format(monthlyInterest)}
              </Text>
            </View>
            <View style={styles.gridDivider} />
            <View style={styles.gridCol}>
              <Text style={styles.gridLabel}>PAYOFF TIMELINE</Text>
              <Text style={[styles.gridValue, { color: colors.primary }]}>
                {estimatedMonths ? `${estimatedMonths} mos` : 'N/A'}
              </Text>
            </View>
          </View>
        </Card>

        {/* Bottom Action Stack */}
        <View style={styles.actionStack}>
          <Button
            title="EDIT DEBT DETAILS"
            onPress={() => {
              router.back();
              router.push({ pathname: '/modal/debt-form', params: { id: debt.id } });
            }}
          />

          <TouchableOpacity
            style={[styles.deleteBtn, isPending && { opacity: 0.5 }]}
            onPress={handleDelete}
            disabled={isPending}
          >
            <Trash2 size={16} color={colors.danger} />
            <Text style={styles.deleteBtnText}>DELETE DEBT RECORD</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 2,
    borderBottomColor: colors.borderStrong,
  },
  headerSubtitle: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
    marginBottom: 2,
  },
  headerTitle: {
    ...typography.heading.lg,
    color: colors.textPrimary,
  },
  notFoundContainer: {
    padding: 24,
    alignItems: 'center',
  },
  notFoundText: {
    ...typography.body.md,
    color: colors.textMuted,
    textAlign: 'center',
  },
  content: {
    padding: 16,
    paddingBottom: 60,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 2,
    borderWidth: 1,
  },
  statusBadgeText: {
    ...typography.monoPrimary.tiny,
    fontSize: 10,
    fontWeight: '700',
  },
  aprBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 2,
    borderWidth: 1,
    backgroundColor: colors.surface,
  },
  aprBadgeText: {
    ...typography.monoPrimary.tiny,
    fontSize: 10,
    fontWeight: '700',
  },
  warningTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: `${colors.warning}60`,
    backgroundColor: `${colors.warning}15`,
  },
  warningTagText: {
    ...typography.monoPrimary.tiny,
    fontSize: 9.5,
    color: colors.warning,
    fontWeight: '700',
  },
  heroCard: {
    padding: 16,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  heroCardWarning: {
    borderColor: colors.warning,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  heroLabel: {
    ...typography.monoPrimary.tiny,
    fontSize: 9,
    color: colors.textMuted,
    marginBottom: 2,
  },
  heroAmount: {
    ...typography.display.lg,
    fontSize: 28,
    color: colors.expense,
  },
  percentagePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: `${colors.primary}60`,
    backgroundColor: `${colors.primary}15`,
  },
  percentageText: {
    ...typography.monoPrimary.label,
    fontSize: 13,
    color: colors.primary,
    fontWeight: '700',
  },
  progressTrack: {
    height: 10,
    backgroundColor: colors.background,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    borderRadius: 1,
  },
  heroFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroFooterText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textMuted,
  },
  repaymentCard: {
    padding: 14,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  cardTitle: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.textPrimary,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  presetChip: {
    flex: 1,
    minWidth: 55,
    paddingVertical: 8,
    borderRadius: 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
  },
  presetChipText: {
    ...typography.monoPrimary.label,
    fontSize: 10.5,
    color: colors.primary,
    fontWeight: '700',
  },
  presetChipMin: {
    borderColor: `${colors.primary}60`,
    backgroundColor: `${colors.primary}15`,
    paddingHorizontal: 8,
    flexGrow: 1.5,
  },
  presetChipMinText: {
    ...typography.monoPrimary.label,
    fontSize: 10,
    color: colors.primary,
    fontWeight: '700',
  },
  accountLabel: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 8,
    marginTop: 4,
  },
  accountRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  accountChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  accountChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  accountChipText: { ...typography.monoPrimary.label, fontSize: 11, color: colors.textMuted },
  accountChipTextActive: { color: colors.white },
  analyticsCard: {
    padding: 14,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  metricsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  gridCol: {
    flex: 1,
    alignItems: 'center',
  },
  gridDivider: {
    width: 1,
    height: 24,
    backgroundColor: colors.borderStrong,
  },
  gridLabel: {
    ...typography.monoPrimary.tiny,
    fontSize: 8.5,
    color: colors.textMuted,
    marginBottom: 2,
  },
  gridValue: {
    ...typography.monoPrimary.sm,
    fontSize: 11.5,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  actionStack: {
    gap: 10,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: `${colors.danger}60`,
    backgroundColor: `${colors.danger}15`,
  },
  deleteBtnText: {
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.danger,
  },
});
