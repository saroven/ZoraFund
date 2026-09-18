import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, CheckCircle, AlertTriangle } from 'lucide-react-native';
import { useAccounts } from '../../src/api/hooks/useAccounts';
import { useTheme } from '../../src/theme/useTheme';
import { typography } from '../../src/theme/typography';
import { ModalSheet } from '../../src/components/ui/ModalDragHandle';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { parseValidatedAmount } from '../../src/utils/moneyValidation';
import { safeSub } from '../../src/utils/currency';
import { api } from '../../src/api/client';
import { useToastStore } from '../../src/store/toastStore';
import { useQueryClient } from '@tanstack/react-query';
import { getErrorMessage } from '../../src/utils/errorMessage';
import { useNetworkStore } from '../../src/store/networkStore';

export default function ReconcileAccountModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const isConnected = useNetworkStore((state) => state.isConnected);
  const { id } = useLocalSearchParams<{ id?: string }>();

  const { data: accountsData } = useAccounts();
  const accounts = Array.isArray(accountsData?.accounts) ? accountsData.accounts : [];
  const account = accounts.find((a) => a.id === id);

  const recordedBalance = Number(account?.balance ?? 0);
  const [statementBalanceStr, setStatementBalanceStr] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const enteredStatementBalance = parseValidatedAmount(statementBalanceStr);
  const hasEnteredBalance = statementBalanceStr.trim().length > 0 && !isNaN(enteredStatementBalance);
  const delta = hasEnteredBalance ? safeSub(enteredStatementBalance, recordedBalance) : 0;

  const handleSubmit = async () => {
    if (!isConnected) {
      useToastStore.getState().showToast({
        type: 'warning',
        title: 'Connection Required',
        message: 'Account balance reconciliation requires an active network connection to lock balances.',
      });
      return;
    }

    if (!account?.id) {
      useToastStore.getState().showToast({
        type: 'error',
        title: 'Account Error',
        message: 'No account selected for reconciliation.',
      });
      return;
    }

    if (!hasEnteredBalance) {
      useToastStore.getState().showToast({
        type: 'warning',
        title: 'Validation Error',
        message: 'Please enter the statement balance from your bank.',
      });
      return;
    }

    const accountId = account.id;

    useToastStore.getState().showConfirm({
      title: 'Confirm Reconciliation',
      message:
        delta === 0
          ? `Verify account "${account.name}" with balance ${enteredStatementBalance.toLocaleString()} BDT? No adjustment transaction is needed.`
          : `Reconcile account "${account.name}" to ${enteredStatementBalance.toLocaleString()} BDT? An adjustment transaction of ${Math.abs(delta).toLocaleString()} BDT will be recorded.`,
      confirmText: 'Confirm Reconciliation',
      isDestructive: false,
      onConfirm: async () => {
        setIsSubmitting(true);
        try {
          await api.reconcileAccount(accountId, {
            actual_balance: enteredStatementBalance,
            reason: reason.trim() || 'Periodic Statement Reconciliation',
            reconciliation_date: new Date().toISOString().split('T')[0],
          });

          await queryClient.invalidateQueries({ queryKey: ['accounts'] });
          await queryClient.invalidateQueries({ queryKey: ['transactions'] });
          await queryClient.invalidateQueries({ queryKey: ['dashboard'] });

          useToastStore.getState().showToast({
            type: 'success',
            title: 'Reconciliation Complete',
            message: `Account "${account.name}" is now reconciled.`,
          });

          router.back();
        } catch (e: unknown) {
          useToastStore.getState().showToast({
            type: 'error',
            title: 'Reconciliation Failed',
            message: getErrorMessage(e, 'Could not reconcile account.'),
          });
        } finally {
          setIsSubmitting(false);
        }
      },
    });
  };

  return (
    <ModalSheet style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Reconcile Balance</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Match system record with bank statement
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.closeBtn, { backgroundColor: colors.surfaceElevated }]}
          onPress={() => router.back()}
          accessibilityLabel="Close reconciliation modal"
          accessibilityRole="button"
        >
          <X size={18} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <View style={[styles.headerRule, { backgroundColor: colors.borderSubtle }]} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Account Info Shelf */}
        <Card style={styles.accountCard}>
          <Text style={[styles.accountLabel, { color: colors.textMuted }]}>ACCOUNT</Text>
          <Text style={[styles.accountName, { color: colors.textPrimary }]}>
            {account?.name || 'Select Account'}
          </Text>
          <View style={styles.balanceRow}>
            <Text style={[styles.recordedLabel, { color: colors.textSecondary }]}>Current Recorded Balance:</Text>
            <MoneyText value={recordedBalance} variant="md" tone="neutral" />
          </View>
        </Card>

        {/* Actual Statement Balance Input */}
        <Card style={styles.inputCard}>
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            Actual Statement Balance (BDT) *
          </Text>
          <TextInput
            style={[
              styles.amountInput,
              {
                backgroundColor: colors.surfaceDeep,
                color: colors.textPrimary,
                borderColor: colors.borderStrong,
              },
            ]}
            placeholder="0.00"
            placeholderTextColor={colors.textMuted}
            keyboardType="decimal-pad"
            value={statementBalanceStr}
            onChangeText={setStatementBalanceStr}
          />

          <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 14 }]}>
            Audit Reason / Reference (Optional)
          </Text>
          <TextInput
            style={[
              styles.textInput,
              {
                backgroundColor: colors.surfaceDeep,
                color: colors.textPrimary,
                borderColor: colors.borderSubtle,
              },
            ]}
            placeholder="e.g. Monthly Bank Statement Audit"
            placeholderTextColor={colors.textMuted}
            value={reason}
            onChangeText={setReason}
          />
        </Card>

        {/* Real-Time Live Delta Preview */}
        {hasEnteredBalance && (
          <Card style={[styles.deltaCard, { borderColor: delta === 0 ? colors.income : colors.warning }]}>
            <View style={styles.deltaHeader}>
              {delta === 0 ? (
                <CheckCircle size={18} color={colors.income} />
              ) : (
                <AlertTriangle size={18} color={colors.warning} />
              )}
              <Text style={[styles.deltaTitle, { color: colors.textPrimary }]}>
                {delta === 0 ? 'Balances Match Perfectly' : 'Adjustment Required'}
              </Text>
            </View>

            <View style={styles.deltaValueRow}>
              <Text style={[styles.deltaText, { color: colors.textSecondary }]}>Calculated Delta:</Text>
              <MoneyText
                value={delta}
                variant="md"
                tone={delta > 0 ? 'income' : delta < 0 ? 'expense' : 'neutral'}
                showSign={true}
              />
            </View>

            <Text style={[styles.deltaExplanation, { color: colors.textMuted }]}>
              {delta === 0
                ? 'Zero discrepancy found. The reconciliation audit record will be logged with no adjustment transactions.'
                : delta > 0
                ? `System records ৳${Math.abs(delta).toLocaleString()} less than statement. A credit adjustment transaction will be recorded.`
                : `System records ৳${Math.abs(delta).toLocaleString()} more than statement. A debit adjustment transaction will be recorded.`}
            </Text>
          </Card>
        )}

        {/* Action Button */}
        <Button
          title={isSubmitting ? 'Reconciling...' : 'Confirm Reconciliation'}
          onPress={handleSubmit}
          loading={isSubmitting}
          disabled={!hasEnteredBalance || isSubmitting}
          style={{ marginTop: 8 }}
        />
      </ScrollView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  title: {
    ...typography.heading.md,
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    ...typography.body.sm,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRule: {
    height: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 14,
  },
  accountCard: {
    padding: 14,
    gap: 6,
  },
  accountLabel: {
    ...typography.tabular.sm,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.8,
  },
  accountName: {
    fontFamily: typography.sans,
    fontSize: 16,
    fontWeight: '700',
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  recordedLabel: {
    fontFamily: typography.sans,
    fontSize: 13,
  },
  inputCard: {
    padding: 16,
  },
  inputLabel: {
    fontFamily: typography.sans,
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 6,
  },
  amountInput: {
    height: 48,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 14,
    fontFamily: typography.sans,
    fontSize: 18,
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
  },
  textInput: {
    height: 44,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 14,
    fontFamily: typography.sans,
    fontSize: 13,
  },
  deltaCard: {
    padding: 14,
    gap: 8,
    borderWidth: 1,
  },
  deltaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  deltaTitle: {
    fontFamily: typography.sans,
    fontSize: 14,
    fontWeight: '600',
  },
  deltaValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  deltaText: {
    fontFamily: typography.sans,
    fontSize: 13,
  },
  deltaExplanation: {
    fontFamily: typography.sans,
    fontSize: 12,
    lineHeight: 16,
  },
});
